import os
from datetime import datetime
from flask_login import UserMixin
from sqlalchemy.orm import selectinload
from app import db, cache
from app.models import (
    Pasta, Projeto, Apresentacao, Slide, Templates, Indicador, Usuario, Ods,
    LogoInstitucional, CorPadrao, FontePadrao, IconePadrao
)


# ==============================================================================
# OBJETO LEVE DE SESSÃO DO USUÁRIO PARA CACHE (EVITA QUERY A CADA REQUEST)
# ==============================================================================

class CachedUser(UserMixin):
    """
    Representação leve e segura do usuário autenticado em memória (SimpleCache).
    Armazena apenas atributos não-sensíveis de sessão para o Flask-Login,
    evitando idas repetidas ao PostgreSQL/Supabase a cada requisição HTTP
    e prevenindo DetachedInstanceError.
    """
    __slots__ = ('id', 'nome', 'email', 'admin', 'status')

    def __init__(self, id, nome, email, admin=False, status=True):
        self.id = int(id)
        self.nome = nome or ''
        self.email = email or ''
        self.admin = bool(admin)
        self.status = bool(status)

    @property
    def iniciais(self):
        """Retorna as iniciais do nome do usuário (ex: 'Equipe de DEV' -> 'ED')."""
        if not self.nome or not self.nome.strip():
            return "US"
        import re
        sem_parenteses = re.sub(r'\([^)]*\)', ' ', self.nome)
        palavras = re.findall(r'[^\W\d_]+', sem_parenteses, flags=re.UNICODE)
        if not palavras:
            palavras = re.findall(r'[^\W\d_]+', self.nome, flags=re.UNICODE)
        if not palavras:
            return "US"
        partes = [p for p in palavras if p.lower() not in ('de', 'da', 'do', 'dos', 'das', 'e')]
        if not partes:
            partes = palavras
        if len(partes) >= 2:
            return (partes[0][0] + partes[-1][0]).upper()
        return partes[0][:2].upper()

    @property
    def is_active(self):
        """Contas desativadas (status=False) são barradas pelo Flask-Login."""
        return bool(self.status)

    def to_dict(self):
        return {
            'id': self.id,
            'nome': self.nome,
            'email': self.email,
            'admin': self.admin,
            'status': self.status,
        }

    @classmethod
    def from_dict(cls, data):
        return cls(
            id=data['id'],
            nome=data.get('nome', ''),
            email=data.get('email', ''),
            admin=data.get('admin', False),
            status=data.get('status', True),
        )


def get_user_session_cache_key(user_id):
    return f"user_session_{user_id}"


def obter_usuario_sessao_cacheado(user_id, ttl=120):
    """
    Recupera o objeto CachedUser a partir do SimpleCache (TTL padrão: 120s).
    Em caso de cache miss, consulta o banco via SQLAlchemy ORM (db.session.get)
    e grava apenas os metadados leves no cache.
    """
    try:
        uid = int(user_id)
    except (ValueError, TypeError):
        return None

    cache_key = get_user_session_cache_key(uid)
    cached = cache.get(cache_key)
    if cached is not None:
        return CachedUser.from_dict(cached)

    usuario_db = db.session.get(Usuario, uid)
    if not usuario_db:
        return None

    user_obj = CachedUser(
        id=usuario_db.id,
        nome=usuario_db.nome,
        email=usuario_db.email,
        admin=usuario_db.admin,
        status=usuario_db.status,
    )
    cache.set(cache_key, user_obj.to_dict(), timeout=ttl)
    return user_obj


def limpar_cache_usuario_sessao(user_id):
    """Invalida imediatamente o cache de sessão de um usuário após alterações no banco."""
    if not user_id:
        return
    cache.delete(get_user_session_cache_key(user_id))

# ==============================================================================
# ESTRUTURA COMPATÍVEL COM JINJA2 E SERIALIZAÇÃO JSON
# ==============================================================================

class DictObject(dict):
    """
    Estrutura flexível que permite acesso a chaves tanto via notação de ponto
    (ex: obj.nome, obj.apresentacoes) quanto via índice de dicionário (obj['nome']).
    Garante 100% de compatibilidade com os templates Jinja2 e previne erros de
    DetachedInstanceError ao restaurar dados do cache SimpleCache.
    """
    def __getattr__(self, name):
        try:
            val = self[name]
            if isinstance(val, dict):
                return DictObject(val)
            if isinstance(val, list):
                return [DictObject(x) if isinstance(x, dict) else x for x in val]
            return val
        except KeyError:
            # Coleções comuns vazias para prevenir TypeErrors em loops Jinja2
            if name in ('campos', 'slides', 'apresentacoes', 'projetos', 'pastas'):
                return []
            return None

    def __setattr__(self, name, value):
        self[name] = value


# ==============================================================================
# GESTÃO DE CACHE DE PASTAS E PROJETOS DO USUÁRIO (ISOLAMENTO E SEGURANÇA)
# ==============================================================================

def get_user_pastas_cache_key(user_id):
    """
    Gera a chave de cache segura contendo obrigatoriamente o ID do usuário.
    Garante o isolamento multi-tenant, evitando vazamento de dados entre usuários.
    """
    return f"user_pastas_{user_id}"


def obter_pastas_usuario_cacheadas(user_id, is_admin=False, as_objects=True):
    """
    Recupera a lista de pastas e apresentações do usuário autenticado a partir do SimpleCache.
    A chave de cache inclui estritamente o ID do usuário (ex: 'user_pastas_1').
    Se não estiver em cache, consulta o banco via SQLAlchemy ORM, serializa os dados
    e armazena no cache pelo tempo configurado (default: 300 segundos).
    """
    if not user_id:
        return []

    cache_key = "admin_pastas_todas" if is_admin else get_user_pastas_cache_key(user_id)
    cached_data = cache.get(cache_key)

    if cached_data is not None:
        if as_objects:
            return [DictObject(p) for p in cached_data]
        return cached_data

    # Consulta otimizada via SQLAlchemy ORM com Eager Loading (selectinload):
    # Reduz dezenas de queries N+1 para apenas 3 queries (Pasta -> Apresentacao -> Slide)
    # e evita carregar s.campos (especialmente imagens Base64 pesadas) na listagem de pastas.
    base_query = Pasta.query.options(
        selectinload(Pasta.apresentacoes).selectinload(Apresentacao.slides)
    )
    if is_admin:
        pastas = base_query.order_by(Pasta.nome.asc()).all()
    else:
        pastas = base_query.filter_by(usuario_id=user_id).order_by(Pasta.nome.asc()).all()

    pastas_data = []
    for p in pastas:
        apresentacoes_data = []
        for ap in p.apresentacoes:
            # Armazena apenas metadados leves dos slides (id e ordem), sem trafegar s.campos / Base64
            slides_data = [
                {'id': s.id, 'ordem': s.ordem}
                for s in ap.slides
            ]

            apresentacoes_data.append({
                'id': ap.id,
                'pasta_id': ap.pasta_id,
                'projeto_id': ap.pasta_id,
                'nome': ap.nome,
                'data_criacao': ap.data_criacao,
                'total_slides': len(slides_data),
                'slides': slides_data,
                'pasta': {'id': p.id, 'nome': p.nome, 'capa_uri': p.capa_uri},
                'projeto': {'id': p.id, 'nome': p.nome, 'capa_uri': p.capa_uri}
            })

        # Ordena apresentações por data de criação mais recente
        apresentacoes_data.sort(
            key=lambda x: x['data_criacao'] if x['data_criacao'] else datetime.min,
            reverse=True
        )

        pastas_data.append({
            'id': p.id,
            'usuario_id': p.usuario_id,
            'nome': p.nome,
            'descricao': p.descricao or '',
            'capa_uri': p.capa_uri or '#0052ff',
            'total_apresentacoes': len(apresentacoes_data),
            'apresentacoes': apresentacoes_data
        })

    # Armazena na chave principal e em chaves de redundância
    cache.set(cache_key, pastas_data, timeout=300)
    if not is_admin:
        cache.set(f"user_{user_id}_pastas", pastas_data, timeout=300)
        cache.set(f"user_projetos_{user_id}", pastas_data, timeout=300)

    if as_objects:
        return [DictObject(p) for p in pastas_data]
    return pastas_data


def limpar_cache_pastas_usuario(user_id):
    """
    Invalida o cache de pastas e projetos do usuário informado para evitar dados desatualizados.
    Garante que ao criar, editar ou deletar uma pasta, a listagem seja imediatamente renovada.
    """
    if not user_id:
        return

    chaves_para_remover = [
        get_user_pastas_cache_key(user_id),
        f"user_{user_id}_pastas",
        f"user_projetos_{user_id}",
        f"user_{user_id}_projetos",
        "admin_pastas_todas"
    ]
    for k in chaves_para_remover:
        cache.delete(k)


# ==============================================================================
# GESTÃO DE CACHE DOS TEMPLATES DE SLIDES
# ==============================================================================

def get_templates_slides_cache_key():
    return "templates_slides_catalogo"


def obter_templates_slides_cacheados():
    """
    Recupera o catálogo oficial de Templates de Slides do SimpleCache.
    Evita queries repetidas à tabela apresentacao.templates durante navegação e edição.
    """
    cache_key = get_templates_slides_cache_key()
    cached_tpls = cache.get(cache_key)

    if cached_tpls is not None:
        return cached_tpls

    templates = Templates.query.order_by(Templates.id.asc()).all()
    tpls_data = [{
        'id': t.id,
        'nome': t.nome,
        'codigo': t.codigo,
        'descricao': t.descricao
    } for t in templates]

    cache.set(cache_key, tpls_data, timeout=3600)  # 1 hora
    return tpls_data


def limpar_cache_templates():
    """Limpa o cache dos templates de slides caso um template seja adicionado ou alterado."""
    cache.delete(get_templates_slides_cache_key())


# ==============================================================================
# GESTÃO DE CACHE DOS INDICADORES MUNICIPAIS
# ==============================================================================

def get_indicadores_municipais_cache_key():
    return "indicadores_municipais_catalogo"


def obter_indicadores_municipais_cacheados():
    """
    Recupera os Indicadores Municipais tratados de Barueri do SimpleCache.
    Alimenta os gráficos, popups de mapa e cards de indicadores em tempo real.
    """
    cache_key = get_indicadores_municipais_cache_key()
    cached_inds = cache.get(cache_key)

    if cached_inds is not None:
        return cached_inds

    indicadores_db = Indicador.query.order_by(Indicador.id.asc()).all()

    icones_secretaria = {
        'Inovação e Tecnologia (CIT)': 'bi-cpu',
        'Saúde': 'bi-heart-pulse',
        'Educação': 'bi-mortarboard',
        'Segurança Urbana': 'bi-shield-check',
        'Finanças e Planejamento': 'bi-graph-up-arrow',
        'Mobilidade Urbana': 'bi-cone-striped',
        'Meio Ambiente e Sustentabilidade': 'bi-tree',
        'Assistência Social': 'bi-people'
    }

    cores_secretaria = {
        'Inovação e Tecnologia (CIT)': '#0052ff',
        'Saúde': '#ef4444',
        'Educação': '#f59e0b',
        'Segurança Urbana': '#10b981',
        'Finanças e Planejamento': '#6366f1',
        'Mobilidade Urbana': '#06b6d4',
        'Meio Ambiente e Sustentabilidade': '#16a34a',
        'Assistência Social': '#ec4899'
    }

    resultado = []
    for ind in indicadores_db:
        icone = icones_secretaria.get(ind.secretaria, 'bi-graph-up')
        cor = cores_secretaria.get(ind.secretaria, '#0052ff')
        valor_str = f"{ind.valor_numerico:g} {ind.unidade_medida}".strip() if ind.unidade_medida else f"{ind.valor_numerico:g}"
        resultado.append({
            'id': ind.id,
            'id_padrao': ind.id,
            'secretaria': ind.secretaria,
            'nome': ind.nome_metrica,
            'nome_metrica': ind.nome_metrica,
            'valor': valor_str,
            'valor_numerico': ind.valor_numerico,
            'unidade_medida': ind.unidade_medida or '',
            'icone': icone,
            'cor': cor,
            'historico': ind.historico_json or []
        })

    cache.set(cache_key, resultado, timeout=1800)  # 30 minutos
    cache.set("indicadores_municipais", resultado, timeout=1800)
    return resultado


def limpar_cache_indicadores():
    """Limpa o cache de indicadores municipais ao atualizar dados no painel administrativo."""
    cache.delete(get_indicadores_municipais_cache_key())
    cache.delete("indicadores_municipais")


# ==============================================================================
# GESTÃO DE CACHE DOS PROJETOS OFICIAIS DO CIT (ELIMINA N+1 DE 114 QUERIES)
# ==============================================================================

def get_projetos_cit_cache_key():
    return "projetos_cit_catalogo"


def obter_projetos_cit_cacheados():
    """
    Recupera todos os Projetos Oficiais do CIT com contagem agregada de slides do kit
    em UMA única query SQL (LEFT JOIN + GROUP BY), armazenada em SimpleCache (TTL 10 min).
    Elimina o gargalo N+1 de 21+ segundos ao abrir o catálogo ou o modal de reúso.
    """
    cache_key = get_projetos_cit_cache_key()
    cached = cache.get(cache_key)
    if cached is not None:
        return cached

    rows = (
        db.session.query(Projeto, db.func.count(Slide.id).label('total_slides'))
        .outerjoin(Slide, Slide.projeto_id == Projeto.id)
        .group_by(Projeto.id)
        .order_by(Projeto.nome.asc())
        .all()
    )

    resultado = []
    for p, total_slides in rows:
        resultado.append({
            'id': p.id,
            'nome': p.nome,
            'slug': p.slug,
            'secretaria': p.secretaria_principal or 'Secretaria de Inovação e Tecnologia (SIT)',
            'resumo': p.resumo or '',
            'descricao_completa': p.descricao_completa or '',
            'foto_url': p.foto_url or '',
            'destaques': p.destaques or [],
            'beneficios': p.beneficios or [],
            'data_implantacao': p.data_implantacao or '',
            'status_operacional': p.status_operacional or 'Em Operação',
            'ods_vinculados': p.ods_vinculados or [],
            'total_slides': int(total_slides or 0),
            'criado_em': p.criado_em.strftime('%d/%m/%Y %H:%M') if p.criado_em else '—'
        })

    cache.set(cache_key, resultado, timeout=600)
    return resultado


def limpar_cache_projetos_cit():
    """Invalida o cache do catálogo de projetos oficiais do CIT após nova sincronização."""
    cache.delete(get_projetos_cit_cache_key())


# ==============================================================================
# GESTÃO DE CACHE DO CATÁLOGO DOS 17 ODS DA ONU
# ==============================================================================

def get_ods_cache_key():
    return "ods_catalogo_oficial"


def obter_ods_cacheados():
    """
    Recupera os 17 Objetivos de Desenvolvimento Sustentável (ODS) da tabela apresentacao.ods
    via SimpleCache (TTL 1 hora), evitando leituras repetidas de lookup estático.
    """
    cache_key = get_ods_cache_key()
    cached = cache.get(cache_key)
    if cached is not None:
        return cached

    ods_db = Ods.query.order_by(Ods.numero.asc()).all()
    resultado = [{
        'id': o.id,
        'numero': o.numero,
        'titulo': o.titulo,
        'descricao': o.descricao or '',
        'icone_url': o.icone_url or '',
        'cor_hex': o.cor_hex or '#0052ff'
    } for o in ods_db]

    cache.set(cache_key, resultado, timeout=3600)
    return resultado


def limpar_cache_ods():
    """Limpa o cache do catálogo de ODS."""
    cache.delete(get_ods_cache_key())


# ==============================================================================
# GESTÃO DE CACHE DE LOGOS INSTITUCIONAIS, CORES E TIPOGRAFIAS PADRÃO
# ==============================================================================

def get_logos_cache_key():
    return "logos_institucionais_catalogo"


def obter_logos_institucionais_cacheados(apenas_ativos=False):
    """Retorna os logos e selos institucionais cadastrados em apresentacao.logo_institucional."""
    cache_key = get_logos_cache_key()
    cached = cache.get(cache_key)
    if cached is None:
        registros = LogoInstitucional.query.order_by(
            LogoInstitucional.ordem.asc(), LogoInstitucional.id.asc()
        ).all()
        cached = [{
            'id': r.id,
            'codigo': r.codigo,
            'nome': r.nome,
            'categoria': r.categoria or 'Identidade Institucional',
            'uso': r.uso or '',
            'imagem_url': r.imagem_url or '',
            'icone': r.icone or 'bi-shield-check',
            'cor': r.cor or '#0C2E4E',
            'ativo': bool(r.ativo),
            'ordem': r.ordem or 0,
        } for r in registros]
        cache.set(cache_key, cached, timeout=1800)

    if apenas_ativos:
        return [l for l in cached if l.get('ativo', True)]
    return cached


def limpar_cache_logos_institucionais():
    """Limpa o cache de logos e selos institucionais."""
    cache.delete(get_logos_cache_key())


def get_padroes_visuais_cache_key():
    return "padroes_visuais_barueri"


def obter_padroes_visuais_cacheados():
    """Retorna cores oficiais e tipografias cadastradas pelo Admin (PostgreSQL + SimpleCache)."""
    cache_key = get_padroes_visuais_cache_key()
    cached = cache.get(cache_key)
    if cached is not None:
        return cached

    cores_db = CorPadrao.query.order_by(CorPadrao.ordem.asc(), CorPadrao.id.asc()).all()
    fontes_db = FontePadrao.query.order_by(FontePadrao.ordem.asc(), FontePadrao.id.asc()).all()

    cores = [{
        'id': c.id,
        'nome': c.nome,
        'hex_valor': c.hex_valor,
        'ordem': c.ordem or 0,
    } for c in cores_db]

    if not cores:
        cores = [
            {'id': 0, 'nome': 'Azul Marinho Barueri', 'hex_valor': '#0C2E4E', 'ordem': 1},
            {'id': 0, 'nome': 'Azul Institucional', 'hex_valor': '#0052FF', 'ordem': 2},
            {'id': 0, 'nome': 'Ciano Barueri', 'hex_valor': '#39AFD3', 'ordem': 3},
            {'id': 0, 'nome': 'Grafite Institucional', 'hex_valor': '#414042', 'ordem': 4},
            {'id': 0, 'nome': 'Cinza Claro', 'hex_valor': '#F1F5F9', 'ordem': 5},
            {'id': 0, 'nome': 'Branco Puro', 'hex_valor': '#FFFFFF', 'ordem': 6},
        ]

    fontes = [{
        'id': f.id,
        'nome': f.nome,
        'familia_css': f.familia_css,
        'url_stylesheet': f.url_stylesheet or '',
        'ordem': f.ordem or 0,
    } for f in fontes_db]

    if not fontes:
        fontes = [
            {
                'id': 0,
                'nome': 'Inter',
                'familia_css': "'Inter', sans-serif",
                'url_stylesheet': 'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap',
                'ordem': 1,
            },
            {
                'id': 0,
                'nome': 'Montserrat',
                'familia_css': "'Montserrat', sans-serif",
                'url_stylesheet': 'https://fonts.googleapis.com/css2?family=Montserrat:wght@500;600;700;800;900&display=swap',
                'ordem': 2,
            },
        ]

    resultado = {'cores': cores, 'fontes': fontes}
    cache.set(cache_key, resultado, timeout=1800)
    return resultado


def limpar_cache_padroes_visuais():
    """Limpa o cache de cores e tipografias padrão."""
    cache.delete(get_padroes_visuais_cache_key())


def get_icones_padrao_cache_key():
    return "icones_padrao_catalogo"


def obter_icones_padrao_cacheados(apenas_ativos=False):
    """Retorna os ícones e selos cadastrados em apresentacao.icone_padrao."""
    cache_key = get_icones_padrao_cache_key()
    cached = cache.get(cache_key)
    if cached is None:
        try:
            registros = IconePadrao.query.order_by(
                IconePadrao.ordem.asc(), IconePadrao.id.asc()
            ).all()
            cached = [{
                'id': r.id,
                'nome': r.nome,
                'categoria': r.categoria or 'Prêmios e Selos',
                'classe_css': r.classe_css or '',
                'imagem_url': r.imagem_url or '',
                'cor': r.cor or '#0C2E4E',
                'ativo': bool(r.ativo),
                'ordem': r.ordem or 0,
            } for r in registros]
        except Exception:
            cached = []
        cache.set(cache_key, cached, timeout=1800)

    if apenas_ativos:
        return [i for i in cached if i.get('ativo', True)]
    return cached


def limpar_cache_icones_padrao():
    """Limpa o cache da biblioteca de ícones padrão."""
    cache.delete(get_icones_padrao_cache_key())


def obter_pacote_identidade_visual():
    """Agrega ODS, Logos ativos, Cores, Tipografias e Ícones para injeção direta no Editor e Player Público."""
    padroes = obter_padroes_visuais_cacheados()
    return {
        'ods': obter_ods_cacheados(),
        'logos': obter_logos_institucionais_cacheados(apenas_ativos=True),
        'cores': padroes['cores'],
        'fontes': padroes['fontes'],
        'icones': obter_icones_padrao_cacheados(apenas_ativos=True),
    }


