from datetime import datetime
from app import db, cache


class DictObject(dict):
    """
    Estrutura que estende dict permitindo acesso por atributos (dot notation)
    e compatibilidade total com Jinja2, getattr() e serialização JSON.
    """
    def __getattr__(self, name):
        if name in self:
            val = self[name]
            if isinstance(val, dict) and not isinstance(val, DictObject):
                val = DictObject(val)
                self[name] = val
            elif isinstance(val, list):
                val = [DictObject(i) if isinstance(i, dict) and not isinstance(i, DictObject) else i for i in val]
                self[name] = val
            return val
        # Aliases de compatibilidade para modelo relacional (Pasta x Projeto)
        if name in ('projeto', 'projeto_pai'):
            return self.get('pasta') or self.get('pasta_pai')
        if name in ('pasta', 'pasta_pai'):
            return self.get('projeto') or self.get('projeto_pai')
        if name == 'dono':
            return self.get('usuario')
        if name in ('slides', 'campos', 'apresentacoes', 'pastas', 'projetos'):
            return []
        return None

    def get(self, name, default=None):
        val = super().get(name)
        if val is not None:
            return val
        if name in ('projeto', 'projeto_pai'):
            return super().get('pasta') or super().get('pasta_pai') or default
        if name in ('pasta', 'pasta_pai'):
            return super().get('projeto') or super().get('projeto_pai') or default
        if name == 'dono':
            return super().get('usuario', default)
        return default

    def __getitem__(self, name):
        val = self.get(name)
        if val is not None:
            return val
        raise KeyError(name)

    def __setattr__(self, name, value):
        self[name] = value

    def __delattr__(self, name):
        try:
            del self[name]
        except KeyError:
            pass


def _converter_para_dict_object(pasta_dict):
    """Converte um dicionário de pasta e suas apresentações/slides aninhados em DictObject."""
    p_obj = DictObject(pasta_dict)
    # Garante aliases bidirecionais
    p_obj['pasta'] = p_obj
    p_obj['pasta_pai'] = p_obj
    p_obj['projeto'] = p_obj
    p_obj['projeto_pai'] = p_obj
    if 'dono' in pasta_dict and isinstance(pasta_dict['dono'], dict):
        p_obj['dono'] = DictObject(pasta_dict['dono'])

    apresentacoes_objs = []
    for ap in pasta_dict.get('apresentacoes', []):
        ap_obj = DictObject(ap)
        # Associa referência da pasta e do projeto pai
        ap_obj['pasta'] = p_obj
        ap_obj['pasta_pai'] = p_obj
        ap_obj['projeto'] = p_obj
        ap_obj['projeto_pai'] = p_obj

        slides_objs = []
        for s in ap.get('slides', []):
            s_obj = DictObject(s)
            s_obj['campos'] = [DictObject(c) for c in s.get('campos', [])]
            slides_objs.append(s_obj)

        ap_obj['slides'] = slides_objs
        apresentacoes_objs.append(ap_obj)

    p_obj['apresentacoes'] = apresentacoes_objs
    return p_obj


def obter_pastas_usuario_cacheadas(usuario_id, is_admin=False, as_objects=True):
    """
    Recupera as pastas e suas apresentações associadas do usuário via SimpleCache.
    Chave de cache isolada por ID de usuário ('user_pastas_<id>') para segurança e rapidez.
    """
    from app.models import Pasta

    cache_key = f"user_pastas_{usuario_id}_admin" if is_admin else f"user_pastas_{usuario_id}"
    dados_cacheados = cache.get(cache_key)

    if dados_cacheados is None:
        try:
            if is_admin:
                pastas_query = Pasta.query.order_by(Pasta.nome.asc()).all()
            else:
                pastas_query = Pasta.query.filter_by(usuario_id=usuario_id).order_by(Pasta.nome.asc()).all()

            dados_cacheados = []
            for pasta in pastas_query:
                dono_nome = getattr(pasta.dono, 'nome', 'Servidor Barueri') if getattr(pasta, 'dono', None) else 'Servidor Barueri'
                dono_iniciais = getattr(pasta.dono, 'iniciais', 'CB') if getattr(pasta, 'dono', None) else 'CB'

                ap_list = []
                for ap in getattr(pasta, 'apresentacoes', []):
                    slides_list = []
                    for s in getattr(ap, 'slides', []):
                        campos_list = []
                        for c in getattr(s, 'campos', []):
                            campos_list.append({
                                'id': c.id,
                                'chave_campo': c.chave_campo,
                                'valor_manual': c.valor_manual
                            })
                        slides_list.append({
                            'id': s.id,
                            'ordem': s.ordem,
                            'template_id': s.template_id,
                            'campos': campos_list
                        })
                    ap_list.append({
                        'id': ap.id,
                        'pasta_id': ap.pasta_id,
                        'projeto_id': ap.pasta_id,
                        'nome': ap.nome,
                        'data_criacao': ap.data_criacao,
                        'slides': slides_list
                    })

                dados_cacheados.append({
                    'id': pasta.id,
                    'usuario_id': pasta.usuario_id,
                    'nome': pasta.nome,
                    'descricao': pasta.descricao,
                    'capa_uri': pasta.capa_uri,
                    'dono': {
                        'nome': dono_nome,
                        'iniciais': dono_iniciais
                    },
                    'apresentacoes': ap_list
                })

            cache.set(cache_key, dados_cacheados, timeout=300)
        except Exception:
            db.session.rollback()
            dados_cacheados = []

    if as_objects:
        return [_converter_para_dict_object(p) for p in dados_cacheados]
    return dados_cacheados


def limpar_cache_pastas_usuario(usuario_id):
    """Invalida o cache de pastas e projetos de um usuário específico."""
    if not usuario_id:
        return
    cache.delete(f"user_pastas_{usuario_id}")
    cache.delete(f"user_pastas_{usuario_id}_admin")


def obter_templates_slides_cacheados():
    """
    Retorna o catálogo oficial de Templates de Slides do Conecta Barueri.
    Armazena em cache por 1 hora para alta performance no criador de slides.
    """
    from app.models import Templates

    cache_key = "catalogo_templates_slides"
    tpls = cache.get(cache_key)

    if tpls is None:
        try:
            templates_db = Templates.query.order_by(Templates.id.asc()).all()
            if templates_db:
                tpls = [
                    {
                        'id': t.id,
                        'nome': t.nome,
                        'codigo': t.codigo,
                        'descricao': t.descricao
                    }
                    for t in templates_db
                ]
            else:
                tpls = []
        except Exception:
            db.session.rollback()
            tpls = []

        # Se o banco ainda não tiver os templates cadastrados, provê catálogo padrão
        if not tpls:
            tpls = [
                {'id': 1, 'nome': 'Slide de Capa', 'codigo': 'capa', 'descricao': 'Capa institucional com título, subtítulo e brasão'},
                {'id': 2, 'nome': 'Imagem + Texto', 'codigo': 'imagem_texto', 'descricao': 'Layout dividido para fotografias de entregas e texto explicativo'},
                {'id': 3, 'nome': 'Indicadores & Métricas', 'codigo': 'indicadores', 'descricao': 'Cards de destaque para números e metas municipais'},
                {'id': 4, 'nome': 'Gráficos Chart.js', 'codigo': 'grafico', 'descricao': 'Visualização gráfica setorial com dados históricos'},
                {'id': 5, 'nome': 'Mapa Municipal', 'codigo': 'mapa', 'descricao': 'Mapa interativo de Barueri com marcadores e indicadores'},
                {'id': 6, 'nome': 'Vídeo Institucional', 'codigo': 'video', 'descricao': 'Exibição de vídeos oficiais do projeto'},
                {'id': 7, 'nome': 'Perfil / Apresentador', 'codigo': 'apresentador', 'descricao': 'Card de identificação de autoridades ou palestrantes'},
                {'id': 8, 'nome': 'Encerramento', 'codigo': 'encerramento', 'descricao': 'Slide final com contatos e QR Code institucional'}
            ]

        cache.set(cache_key, tpls, timeout=3600)

    return tpls


def obter_indicadores_municipais_cacheados():
    """
    Retorna os indicadores socioeconômicos e operacionais tratados do município de Barueri.
    Cache em memória de 10 minutos para alimentar gráficos e cards sem gargalo de I/O.
    """
    from app.models import Indicador

    cache_key = "indicadores_municipais_tratados"
    inds = cache.get(cache_key)

    if inds is None:
        try:
            indicadores_db = Indicador.query.order_by(Indicador.id.asc()).all()
            if indicadores_db:
                inds = [
                    {
                        'id': ind.id,
                        'secretaria': ind.secretaria,
                        'nome_metrica': ind.nome_metrica,
                        'valor_numerico': ind.valor_numerico,
                        'unidade_medida': ind.unidade_medida or '',
                        'data_atualizacao': ind.data_atualizacao.strftime('%d/%m/%Y') if ind.data_atualizacao else '',
                        'historico': ind.historico_json or []
                    }
                    for ind in indicadores_db
                ]
            else:
                inds = []
        except Exception:
            db.session.rollback()
            inds = []

        if not inds:
            inds = [
                {
                    'id': 1,
                    'secretaria': 'Saúde',
                    'nome_metrica': 'Atendimentos Realizados (Telemedicina)',
                    'valor_numerico': 45280,
                    'unidade_medida': 'consultas',
                    'data_atualizacao': '01/11/2026',
                    'historico': [32000, 38500, 41200, 45280]
                },
                {
                    'id': 2,
                    'secretaria': 'Educação',
                    'nome_metrica': 'Alunos Conectados / Tablets Entregues',
                    'valor_numerico': 68500,
                    'unidade_medida': 'alunos',
                    'data_atualizacao': '15/10/2026',
                    'historico': [50000, 58000, 64000, 68500]
                },
                {
                    'id': 3,
                    'secretaria': 'Segurança',
                    'nome_metrica': 'Câmeras Monitoradas no COI',
                    'valor_numerico': 850,
                    'unidade_medida': 'câmeras',
                    'data_atualizacao': '10/11/2026',
                    'historico': [600, 700, 780, 850]
                }
            ]

        cache.set(cache_key, inds, timeout=600)

    return inds


def limpar_cache_indicadores():
    """Invalida o cache do catálogo de indicadores municipais."""
    cache.delete("indicadores_municipais_tratados")
