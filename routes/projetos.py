import json
from datetime import datetime
from flask import Blueprint, render_template, request, redirect, url_for, flash, jsonify, abort, current_app
from flask_login import login_required, current_user
from sqlalchemy.orm import selectinload, joinedload
from app import db, cache
from app.models import Pasta, Projeto, Apresentacao, Slide, CampoPreenchido, Templates, LogIngestaoSit
from app.services.auth_utils import admin_required
from app.services.http_utils import responder_acao, normalizar_cor_hex
from app.services.sit_service import executar_sincronizacao_sit
from app.services.slides_service import (
    persistir_lista_slides,
    serializar_slides_kit_projeto,
    excluir_slides_fisicamente,
    VALID_PREMIOS_GRIDS,
    MAX_PREMIOS_MARCOS,
    MAX_APRES_CONQUISTAS,
)
from app.services.cache_service import (
    DictObject,
    obter_pastas_usuario_cacheadas,
    limpar_cache_pastas_usuario,
    obter_projetos_cit_cacheados,
    limpar_cache_projetos_cit,
    obter_ods_cacheados,
    obter_pacote_identidade_visual,
)

projetos_bp = Blueprint('projetos', __name__)

# ==============================================================================
# CATÁLOGO OFICIAL DE PROJETOS DO CIT (VITRINE DE INICIATIVAS MUNICIPAIS)
# ==============================================================================

@projetos_bp.route('/projetos')
@login_required
def projetos():
    """
    Vitrine / Catálogo Oficial de Projetos do CIT carregados pela automação do Portal SIT.
    Exibe cada iniciativa com sua foto de capa oficial do portal, secretaria, ODS vinculados,
    prévia do kit modular e acesso direto à edição dos 3 slides mestres do projeto.
    """
    catalogo = obter_projetos_cit_cacheados()
    ods_catalogo = obter_ods_cacheados()
    secretarias = sorted({
        (p.get('secretaria') or '').strip()
        for p in catalogo
        if (p.get('secretaria') or '').strip()
    })

    ultimo_log = LogIngestaoSit.query.order_by(LogIngestaoSit.executado_em.desc()).first()

    return render_template(
        'projetos/catalogo_projetos.html',
        projetos_cit=catalogo,
        ods_catalogo=ods_catalogo,
        secretarias=secretarias,
        total_projetos=len(catalogo),
        total_slides_kits=sum(int(p.get('total_slides') or 0) for p in catalogo),
        ultimo_log_sit=ultimo_log,
        is_admin=bool(getattr(current_user, 'admin', False)),
    )


@projetos_bp.route('/projetos/<int:projeto_id>/editar')
@login_required
@admin_required
def editar_kit_projeto(projeto_id):
    """
    Abre os 3 slides mestres editáveis de um Projeto do CIT diretamente no Editor de Slides.
    Restrito a Administradores para proteger a governança do catálogo oficial da Prefeitura.
    """
    projeto = db.get_or_404(Projeto, projeto_id)

    slides_mestres = (
        Slide.query.options(
            selectinload(Slide.campos),
            joinedload(Slide.template_usado)
        )
        .filter_by(projeto_id=projeto.id)
        .order_by(Slide.ordem.asc())
        .all()
    )
    slides_iniciais = serializar_slides_kit_projeto(projeto, slides_mestres)

    return render_template(
        'apresentacao/criar-apresentacao.html',
        apresentacao=None,
        projeto_kit=projeto,
        modo_editor='projeto_kit',
        salvar_url=url_for('projetos.salvar_kit_projeto', projeto_id=projeto.id),
        slides_iniciais=slides_iniciais,
        pastas=[],
        projetos=[],
        identidade_visual=obter_pacote_identidade_visual(),
    )


@projetos_bp.route('/projetos/<int:projeto_id>/salvar-slides', methods=['POST'])
@login_required
@admin_required
def salvar_kit_projeto(projeto_id):
    """
    Persiste as alterações dos slides mestres de um Projeto do CIT no PostgreSQL.
    Exclui fisicamente os slides mestres antigos (incluindo SlotFlexivel e referências)
    e grava a nova versão dentro da mesma transação.
    """
    projeto = db.session.get(Projeto, projeto_id)
    if not projeto:
        return jsonify({'status': 'erro', 'mensagem': 'Projeto da SIT não encontrado.'}), 404

    data = request.get_json(silent=True) or {}
    slides_data = data.get('slides')
    if not isinstance(slides_data, list) or len(slides_data) == 0:
        return jsonify({'status': 'erro', 'mensagem': 'O kit do projeto deve conter ao menos 1 slide.'}), 400

    novo_titulo = (data.get('titulo') or '').strip()

    try:
        if novo_titulo:
            projeto.nome = novo_titulo[:255]

        slide_ids_antigos = [
            sid for (sid,) in db.session.query(Slide.id)
            .filter_by(projeto_id=projeto.id)
            .all()
        ]
        excluir_slides_fisicamente(slide_ids_antigos)

        persistir_lista_slides(slides_data, apresentacao_id=None, projeto_id=projeto.id)
        db.session.commit()

        limpar_cache_projetos_cit()
        cache.delete(f"projeto_kit_publico_{projeto.id}")

        return jsonify({
            'status': 'sucesso',
            'projeto_id': projeto.id,
            'total_slides': len(slides_data),
            'mensagem': f'Kit de slides do projeto "{projeto.nome}" salvo com sucesso no PostgreSQL!'
        })
    except Exception as e:
        db.session.rollback()
        current_app.logger.exception("Erro ao salvar kit do projeto %s", projeto_id)
        return jsonify({'status': 'erro', 'mensagem': f'Erro ao salvar slides do projeto: {str(e)}'}), 500


@projetos_bp.route('/projetos/<int:projeto_id>/usar-kit', methods=['POST'])
@login_required
def usar_kit_em_nova_apresentacao(projeto_id):
    """
    Permite a qualquer usuário autenticado (Editor ou Admin) criar instantaneamente
    uma nova Apresentação pessoal clonando os slides oficiais do Kit deste Projeto do CIT.
    """
    projeto = db.get_or_404(Projeto, projeto_id)
    try:
        pasta_usuario = Pasta.query.filter_by(usuario_id=current_user.id).order_by(Pasta.id.asc()).first()
        if not pasta_usuario:
            pasta_usuario = Pasta(
                usuario_id=current_user.id,
                nome='Pasta Geral',
                descricao='Pasta principal de apresentações institucionais',
                capa_uri='#0052ff'
            )
            db.session.add(pasta_usuario)
            db.session.flush()

        nova_ap = Apresentacao(
            nome=f'{projeto.nome}',
            pasta_id=pasta_usuario.id
        )
        db.session.add(nova_ap)
        db.session.flush()

        slides_mestres = (
            Slide.query.options(
                selectinload(Slide.campos),
                joinedload(Slide.template_usado)
            )
            .filter_by(projeto_id=projeto.id)
            .order_by(Slide.ordem.asc())
            .all()
        )
        slides_serializados = serializar_slides_kit_projeto(projeto, slides_mestres)
        persistir_lista_slides(slides_serializados, apresentacao_id=nova_ap.id, projeto_id=None)
        db.session.commit()

        limpar_cache_pastas_usuario(current_user.id)

        editor_url = url_for('apresentacao.editar_apresentacao', id=nova_ap.id)
        return responder_acao(
            True,
            f'Apresentação criada a partir do kit "{projeto.nome}"!',
            'apresentacao.editar_apresentacao',
            dados={'apresentacao_id': nova_ap.id, 'editor_url': editor_url},
            id=nova_ap.id
        )
    except Exception as e:
        db.session.rollback()
        current_app.logger.exception("Erro ao clonar kit do projeto %s", projeto_id)
        return responder_acao(
            False,
            f'Erro ao criar apresentação a partir do kit: {str(e)}',
            'projetos.projetos',
            status_code=500
        )


@projetos_bp.route('/projetos/<int:projeto_id>/visualizar')
@login_required
def visualizar_kit_projeto(projeto_id):
    """Exibe o Kit de Slides de um Projeto do CIT em Modo Apresentação tela cheia."""
    projeto = db.get_or_404(Projeto, projeto_id)

    cache_key = f"projeto_kit_publico_{projeto.id}"
    slides_data = cache.get(cache_key)
    if slides_data is None:
        slides_mestres = (
            Slide.query.options(
                selectinload(Slide.campos),
                joinedload(Slide.template_usado)
            )
            .filter_by(projeto_id=projeto.id)
            .order_by(Slide.ordem.asc())
            .all()
        )
        slides_data = serializar_slides_kit_projeto(projeto, slides_mestres)
        cache.set(cache_key, slides_data, timeout=600)

    return render_template(
        'apresentacao/visualizar_publico.html',
        apresentacao=DictObject({'id': projeto.id, 'nome': f'{projeto.nome} — Kit Oficial SIT'}),
        slides_iniciais=slides_data,
        identidade_visual=obter_pacote_identidade_visual(),
    )


@projetos_bp.route('/api/projetos/sincronizar-portal', methods=['POST'])
@login_required
@admin_required
def api_sincronizar_portal():
    """Aciona o serviço centralizado de sincronização do Portal SIT (DRY)."""
    try:
        resultado = executar_sincronizacao_sit(usuario_id=current_user.id)
        return jsonify({'status': 'sucesso', **resultado})
    except Exception as e:
        db.session.rollback()
        current_app.logger.exception("Erro na sincronização do Portal SIT")
        return jsonify({'status': 'erro', 'mensagem': f'Erro na sincronização: {str(e)}'}), 500


# ==============================================================================
# GESTÃO DE PASTAS PESSOAIS (MIGRADAS PARA ABA INTERNA DE /apresentacao)
# ==============================================================================

@projetos_bp.route('/pastas')
@login_required
def pastas_redirect():
    """
    Rota de compatibilidade: redireciona para a aba de Pastas dentro de /apresentacao.
    """
    return redirect(url_for('apresentacao.apresentacao', view='pastas'))


@projetos_bp.route('/api/pastas', methods=['GET'])
@projetos_bp.route('/api/projetos-usuario', methods=['GET'])
@login_required
def api_pastas_usuario():
    """
    Retorna a listagem de pastas e apresentações do usuário autenticado em formato JSON.
    Recupera os dados via SimpleCache com isolamento estrito de segurança por ID de usuário.
    """
    is_admin = getattr(current_user, 'admin', False)
    pastas = obter_pastas_usuario_cacheadas(current_user.id, is_admin=is_admin, as_objects=False)

    pastas_json = []
    for p in pastas:
        p_copia = dict(p)
        ap_json = []
        for ap in p.get('apresentacoes', []):
            ap_dict = dict(ap)
            if isinstance(ap_dict.get('data_criacao'), datetime):
                ap_dict['data_criacao'] = ap_dict['data_criacao'].strftime('%d/%m/%Y %H:%M')
            ap_json.append(ap_dict)
        p_copia['apresentacoes'] = ap_json
        pastas_json.append(p_copia)

    return jsonify({
        'status': 'sucesso',
        'usuario_id': current_user.id,
        'total': len(pastas_json),
        'pastas': pastas_json,
        'projetos': pastas_json
    })


@projetos_bp.route('/pastas/criar', methods=['POST'])
@login_required
def criar_projeto():
    """Cria uma nova Pasta para o usuário autenticado."""
    data = request.get_json(silent=True) or request.form
    nome = (data.get('nome') or '').strip()
    descricao = (data.get('descricao') or '').strip()
    cor = normalizar_cor_hex(data.get('cor'))

    if not nome:
        return responder_acao(False, 'O nome da pasta é obrigatório.', 'apresentacao.apresentacao', view='pastas')

    nova_pasta = Pasta(
        usuario_id=current_user.id,
        nome=nome,
        descricao=descricao or 'Pasta de apresentações',
        capa_uri=cor
    )
    db.session.add(nova_pasta)
    db.session.commit()
    limpar_cache_pastas_usuario(current_user.id)

    return responder_acao(
        True,
        f'Pasta "{nome}" criada com sucesso!',
        'apresentacao.apresentacao',
        dados={'pasta_id': nova_pasta.id, 'projeto_id': nova_pasta.id, 'nome': nova_pasta.nome},
        view='pastas'
    )


@projetos_bp.route('/pastas/editar/<int:id>', methods=['POST'])
@login_required
def editar_projeto(id):
    """Atualiza dados de uma Pasta validando propriedade."""
    pasta = db.get_or_404(Pasta, id)
    if not getattr(current_user, 'admin', False) and pasta.usuario_id != current_user.id:
        return responder_acao(False, 'Permissão negada.', 'apresentacao.apresentacao', status_code=403, view='pastas')

    data = request.get_json(silent=True) or request.form
    nome = (data.get('nome') or '').strip()
    descricao = (data.get('descricao') or '').strip()
    cor = normalizar_cor_hex(data.get('cor'))

    if not nome:
        return responder_acao(False, 'O nome da pasta é obrigatório.', 'apresentacao.apresentacao', view='pastas')

    pasta.nome = nome
    pasta.descricao = descricao
    pasta.capa_uri = cor
    db.session.commit()

    limpar_cache_pastas_usuario(pasta.usuario_id)
    limpar_cache_pastas_usuario(current_user.id)

    return responder_acao(True, 'Pasta atualizada com sucesso!', 'apresentacao.apresentacao', view='pastas')


@projetos_bp.route('/pastas/deletar/<int:id>', methods=['POST', 'DELETE'])
@login_required
def deletar_projeto(id):
    """Exclui fisicamente uma Pasta e todas as suas apresentações, slides, campos e slots no PostgreSQL."""
    pasta = db.get_or_404(Pasta, id)
    if not getattr(current_user, 'admin', False) and pasta.usuario_id != current_user.id:
        return responder_acao(False, 'Permissão negada.', 'apresentacao.apresentacao', status_code=403, view='pastas')

    try:
        dono_id = pasta.usuario_id
        apresentacoes = Apresentacao.query.filter_by(pasta_id=id).all()
        ap_ids = [ap.id for ap in apresentacoes]
        if ap_ids:
            slide_ids = [
                sid for (sid,) in db.session.query(Slide.id)
                .filter(Slide.apresentacao_id.in_(ap_ids))
                .all()
            ]
            excluir_slides_fisicamente(slide_ids)
            for ap in apresentacoes:
                cache.delete(f"apresentacao_publica_{ap.id}")
                db.session.delete(ap)

        db.session.delete(pasta)
        db.session.commit()

        limpar_cache_pastas_usuario(dono_id)
        limpar_cache_pastas_usuario(current_user.id)

        return responder_acao(True, 'Pasta excluída fisicamente do banco de dados!', 'apresentacao.apresentacao', view='pastas')
    except Exception as e:
        db.session.rollback()
        current_app.logger.exception("Erro ao deletar pasta %s", id)
        return responder_acao(False, f'Erro ao deletar pasta: {str(e)}', 'apresentacao.apresentacao', status_code=500, view='pastas')


# ==============================================================================
# PROJETOS OFICIAIS DO CIT (KITS DE SLIDES)
# ==============================================================================

@projetos_bp.route('/api/projetos-cit', methods=['GET'])
@login_required
def api_projetos_cit():
    """
    Retorna a listagem dos Projetos Oficiais do CIT (Iniciativas Municipais).
    Permite busca por termo 'q' e filtro por 'secretaria'.
    Utiliza SimpleCache + query agregada (zero N+1) para resposta instantânea.
    """
    termo = (request.args.get('q') or '').strip().lower()
    secretaria = (request.args.get('secretaria') or '').strip().lower()

    catalogo = obter_projetos_cit_cacheados()

    resultado = []
    for p in catalogo:
        if termo:
            ok = (
                termo in (p.get('nome') or '').lower()
                or termo in (p.get('resumo') or '').lower()
                or termo in (p.get('secretaria') or '').lower()
            )
            if not ok:
                continue
        if secretaria and secretaria != 'todas':
            if secretaria not in (p.get('secretaria') or '').lower():
                continue
        resultado.append(p)

    return jsonify({
        'status': 'sucesso',
        'total': len(resultado),
        'projetos': resultado
    })


@projetos_bp.route('/api/projetos-cit/<int:projeto_id>/slides', methods=['GET'])
@login_required
def api_projeto_cit_slides(projeto_id):
    """
    Retorna os slides mestres que compõem o Kit do Projeto do CIT informado.
    Utiliza serializar_slides_kit_projeto() para suportar tanto os 3 slides ingeridos
    pelo portal quanto slides personalizados no editor.
    """
    projeto = Projeto.query.get_or_404(projeto_id)
    slides_mestres = (
        Slide.query.options(
            selectinload(Slide.campos),
            joinedload(Slide.template_usado)
        )
        .filter_by(projeto_id=projeto.id)
        .order_by(Slide.ordem.asc())
        .all()
    )

    slides_formatados = serializar_slides_kit_projeto(projeto, slides_mestres)

    return jsonify({
        'status': 'sucesso',
        'projeto': {
            'id': projeto.id,
            'nome': projeto.nome,
            'secretaria': projeto.secretaria_principal,
            'resumo': projeto.resumo,
            'foto_url': projeto.foto_url,
            'destaques': projeto.destaques or [],
            'beneficios': projeto.beneficios or [],
            'ods_vinculados': projeto.ods_vinculados or [],
            'status_operacional': projeto.status_operacional or 'Em Operação',
        },
        'total_slides': len(slides_formatados),
        'slides': slides_formatados
    })


# ==============================================================================
# ACERVO GLOBAL COMPARTILHADO (TODAS AS PASTAS E APRESENTAÇÕES)
# ==============================================================================

def _extrair_dados_slide(s, ap=None):
    """Função auxiliar para serializar um slide para o acervo compartilhado."""
    pasta_nome = 'Geral'
    pasta_id = None
    if ap and ap.pasta:
        pasta_nome = ap.pasta.nome
        pasta_id = ap.pasta.id

    tpl_cod_acervo = s.template_usado.codigo if s.template_usado else 'capa'
    slide_dict = {
        'slide_id': s.id,
        'apresentacao_id': ap.id if ap else None,
        'apresentacao_nome': ap.nome if ap else 'Kit SIT',
        'pasta_id': pasta_id,
        'pasta_nome': pasta_nome,
        'ordem': s.ordem,
        'template': tpl_cod_acervo,
        'template_nome': s.template_usado.nome if s.template_usado else 'Slide',
        'titulo': '',
        'subtitulo': '',
        'tamanhoTitulo': 4.0,
        'tamanhoSubtitulo': 1.8,
        'corTitulo': '#0f172a',
        'corSubtitulo': '#64748b',
        'corFundo': '#ffffff',
        'alinhamentoTexto': s.alinhamento_texto or ('center' if tpl_cod_acervo == 'grafico' else 'left'),
        'filtroFundo': s.filtro_fundo or 'nenhum',
        'capaTipo': 'geral',
        'capaBandeiras': False,
        'capaKicker': '',
        'capaDestaque': '',
        'capaDivisorIcone': 'bi-lightbulb',
        'posQr': 'top-right' if tpl_cod_acervo == 'apresentador' else 'bottom-right',
        'logos': ['barueri'],
        'customLogoImg': None,
        'ods': False,
        'odsNums': [],
        'qr': False,
        'qrLink': '',
        'qrTexto': '',
        'bgCapa': None,
        'bgGeral': None,
        'imgTexto': None,
        'itLayout': 'topo',
        'itFaixaCor': None,
        'itFaixaImg': None,
        'itImgRadius': '12px',
        'itMidiaTipo': 'imagem',
        'itVideoUrl': '',
        'videoUrl': '',
        'videoLayout': 'fullscreen',
        'chartType': 'line',
        'chartIndicador': 1,
        'chartFonte': 'manual',
        'chartCor': None,
        'chartNota': '',
        'chartUnidade': '',
        'chartMostrarValores': True,
        'chartMulticor': False,
        'chartDadosManuais': None,
        'periodo': 'Últimos 12 meses',
        'indicadores': [],
        'mapaTipo': 'barueri',
        'mapaModo': 'imagem',
        'mapaImagem': '',
        'mapaTelaCheia': False,
        'mapaPins': [],
        'mp_estilo': 'linha_tempo',
        'mp_qtd_itens': 3,
        'mp_fonte': '',
        'mp_imagem': '',
        'mpLateralCor': None,
        'mp_icones': ['bi-person-fill', 'bi-globe2', 'bi-currency-dollar', 'bi-heart-fill', 'bi-award-fill'],
        'mpFaixaNitida': False,
        'pilar_1_titulo': '',
        'pilar_1_texto': '',
        'pilar_2_titulo': '',
        'pilar_2_texto': '',
        'pilar_3_titulo': '',
        'pilar_3_texto': '',
        'pilar_4_titulo': '',
        'pilar_4_texto': '',
        'pilar_5_titulo': '',
        'pilar_5_texto': '',
        'apresCargo': 'Secretário Municipal',
        'apresSecretaria': 'Secretaria de Inovação e Tecnologia (SIT)',
        'apresFoto': None,
        'apresPrefixo': '',
        'apresConquistas': [],
        'premiosMarcos': [],
        'premiosHeaderCor': None,
        'premiosHeaderImg': None,
        'premiosGrid': '3x2',
        'encMostrarIcones': True,
        'indMostrarIcones': True
    }

    for campo in s.campos:
        val = campo.valor_manual
        k = campo.chave_campo
        if k in ('ods', 'qr', 'capaBandeiras', 'encMostrarIcones', 'indMostrarIcones', 'chartMostrarValores', 'chartMulticor', 'mapaTelaCheia', 'mpFaixaNitida'):
            if val is None:
                slide_dict[k] = k in ('encMostrarIcones', 'indMostrarIcones', 'chartMostrarValores')
            else:
                slide_dict[k] = str(val).strip().lower() in ('true', '1')
        elif k == 'videoLayout':
            slide_dict['videoLayout'] = val if val in ('fullscreen', 'smartphone', 'rodape_branco') else 'fullscreen'
        elif k == 'premiosGrid':
            slide_dict['premiosGrid'] = val if val in VALID_PREMIOS_GRIDS else '3x2'
        elif k in ('bgCapa', 'bgGeral'):
            slide_dict['bgCapa'] = val
            slide_dict['bgGeral'] = val
        elif k == 'imagem_fundo':
            slide_dict['bgCapa'] = val
            slide_dict['bgGeral'] = val
            slide_dict['imgTexto'] = val
        elif k in ('tamanhoTitulo', 'tamanhoSubtitulo'):
            try:
                slide_dict[k] = float(val) if val else 4.0
            except (ValueError, TypeError):
                slide_dict[k] = 4.0
        elif k in ('logos', 'odsNums', 'indicadores', 'mapaPins', 'apresConquistas', 'premiosMarcos', 'mp_icones'):
            try:
                parsed = json.loads(val) if val else []
                if isinstance(parsed, list):
                    if k == 'premiosMarcos':
                        parsed = parsed[:MAX_PREMIOS_MARCOS]
                    elif k == 'apresConquistas':
                        parsed = parsed[:MAX_APRES_CONQUISTAS]
                    slide_dict[k] = parsed
                else:
                    slide_dict[k] = []
            except Exception:
                slide_dict[k] = []
        elif k == 'mp_qtd_itens':
            try:
                slide_dict['mp_qtd_itens'] = max(1, min(5, int(val)))
            except (ValueError, TypeError):
                slide_dict['mp_qtd_itens'] = 3
        elif k == 'chartDadosManuais':
            try:
                slide_dict['chartDadosManuais'] = json.loads(val) if val else None
            except Exception:
                slide_dict['chartDadosManuais'] = None
        elif k == 'chartIndicador':
            try:
                slide_dict[k] = int(val) if val else 1
            except (ValueError, TypeError):
                slide_dict[k] = 1
        else:
            slide_dict[k] = val

    return slide_dict


@projetos_bp.route('/api/acervo/global', methods=['GET'])
@projetos_bp.route('/api/acervo', methods=['GET'])
@login_required
def acervo_global():
    """
    Retorna o acervo unificado da plataforma, permitindo compartilhamento de slides,
    mídias e dados manuais entre qualquer apresentação, sem restrição de pasta.
    Suporta filtros por 'pasta_id', 'template' e busca textual 'q'.
    """
    pasta_id_filtro = request.args.get('pasta_id', type=int)
    termo = (request.args.get('q') or '').strip().lower()
    template_filtro = (request.args.get('template') or '').strip().lower()

    # Pastas do usuário (ou todas se for admin)
    if getattr(current_user, 'admin', False):
        pastas_usuario = Pasta.query.order_by(Pasta.nome.asc()).all()
    else:
        pastas_usuario = Pasta.query.filter_by(usuario_id=current_user.id).order_by(Pasta.nome.asc()).all()

    pasta_ids = [p.id for p in pastas_usuario]

    # Query de apresentações com isolamento estrito para não-admin (corrige IDOR em ?pasta_id=)
    eh_admin = bool(getattr(current_user, 'admin', False))
    ap_query = Apresentacao.query.options(
        joinedload(Apresentacao.pasta_pai),
        selectinload(Apresentacao.slides).selectinload(Slide.campos),
        selectinload(Apresentacao.slides).joinedload(Slide.template_usado)
    )
    if not eh_admin:
        if not pasta_ids:
            ap_query = ap_query.filter(db.literal(False))
        elif pasta_id_filtro:
            if pasta_id_filtro in pasta_ids:
                ap_query = ap_query.filter(Apresentacao.pasta_id == pasta_id_filtro)
            else:
                ap_query = ap_query.filter(db.literal(False))
        else:
            ap_query = ap_query.filter(Apresentacao.pasta_id.in_(pasta_ids))
    elif pasta_id_filtro:
        ap_query = ap_query.filter(Apresentacao.pasta_id == pasta_id_filtro)

    apresentacoes = ap_query.order_by(Apresentacao.data_criacao.desc()).all()

    slides_compartilhados = []
    midias_coletadas = []
    textos_coletados = []
    links_coletados = []
    indicadores_coletados = []

    urls_vistas = set()
    textos_vistos = set()

    for ap in apresentacoes:
        slides = sorted(ap.slides, key=lambda x: x.ordem or 0)
        for s in slides:
            s_dict = _extrair_dados_slide(s, ap)

            # Filtros opcionais
            if template_filtro and s_dict['template'] != template_filtro:
                continue
            if termo:
                titulo_ok = termo in (s_dict['titulo'] or '').lower()
                subtitulo_ok = termo in (s_dict['subtitulo'] or '').lower()
                ap_nome_ok = termo in (ap.nome or '').lower()
                if not (titulo_ok or subtitulo_ok or ap_nome_ok):
                    continue

            slides_compartilhados.append(s_dict)

            # Coleta de mídias manuais para reuso avulso
            for campo in s.campos:
                k = campo.chave_campo
                val = campo.valor_manual
                if k in ('bgCapa', 'bgGeral', 'imgTexto', 'itFaixaImg', 'customLogoImg', 'imagem_fundo') and val and val.strip():
                    if val not in urls_vistas:
                        urls_vistas.add(val)
                        tipo_chave = 'bgCapa' if k in ('bgCapa', 'bgGeral', 'itFaixaImg', 'imagem_fundo') else k
                        midias_coletadas.append({
                            'tipo': tipo_chave,
                            'tipo_rotulo': 'Fundo' if tipo_chave == 'bgCapa' else ('Imagem' if tipo_chave == 'imgTexto' else 'Logotipo'),
                            'valor': val,
                            'campo_id': campo.id,
                            'apresentacao_nome': ap.nome,
                            'pasta_nome': ap.pasta.nome if ap.pasta else 'Geral',
                            'slide_ordem': s.ordem
                        })

                if k == 'qrLink' and val and val.strip() and val not in urls_vistas:
                    urls_vistas.add(val)
                    links_coletados.append({
                        'valor': val,
                        'campo_id': campo.id,
                        'apresentacao_nome': ap.nome
                    })

                if k in ('titulo', 'subtitulo') and val and len(val.strip()) > 3 and val not in textos_vistos:
                    textos_vistos.add(val)
                    textos_coletados.append({
                        'chave': k,
                        'valor': val,
                        'campo_id': campo.id,
                        'apresentacao_nome': ap.nome,
                        'pasta_nome': ap.pasta.nome if ap.pasta else 'Geral'
                    })

                if k == 'indicadores' and val:
                    try:
                        inds = json.loads(val)
                        if isinstance(inds, list):
                            for ind in inds:
                                nome_ind = ind.get('nome')
                                if nome_ind and nome_ind not in textos_vistos:
                                    textos_vistos.add(nome_ind)
                                    indicadores_coletados.append({
                                        'nome': nome_ind,
                                        'valor': ind.get('valor', ''),
                                        'icone': ind.get('icone', 'bi-graph-up'),
                                        'imagem': ind.get('imagem', ''),
                                        'cor': ind.get('cor', '#0284c7'),
                                        'campo_id': campo.id,
                                        'apresentacao_nome': ap.nome,
                                        'pasta_nome': ap.pasta.nome if ap.pasta else 'Geral'
                                    })
                    except Exception:
                        pass

    # Lista de pastas formatada para o select de filtro
    pastas_info = [{'id': p.id, 'nome': p.nome} for p in pastas_usuario]

    return jsonify({
        'status': 'sucesso',
        'total_slides': len(slides_compartilhados),
        'pastas': pastas_info,
        'slides': slides_compartilhados,
        'dados_manuais': {
            'midias': midias_coletadas,
            'textos': textos_coletados,
            'links': links_coletados,
            'indicadores': indicadores_coletados
        }
    })


@projetos_bp.route('/pastas/<int:id>/acervo', methods=['GET'])
@projetos_bp.route('/projetos/<int:id>/acervo', methods=['GET'])
@login_required
def acervo_projeto(id):
    """
    Retorna o acervo compartilhado filtrado por uma pasta específica,
    mantendo compatibilidade com chamadas legadas do frontend.
    """
    pasta = Pasta.query.get_or_404(id)
    if not getattr(current_user, 'admin', False) and pasta.usuario_id != current_user.id:
        return jsonify({'status': 'erro', 'mensagem': 'Permissão negada'}), 403

    # Reutiliza acervo global passando a pasta com eager loading (zero N+1)
    apresentacoes = (
        Apresentacao.query.options(
            joinedload(Apresentacao.pasta_pai),
            selectinload(Apresentacao.slides).selectinload(Slide.campos),
            selectinload(Apresentacao.slides).joinedload(Slide.template_usado)
        )
        .filter_by(pasta_id=id)
        .order_by(Apresentacao.data_criacao.desc())
        .all()
    )
    slides_compartilhados = []
    midias_coletadas = []
    textos_coletados = []
    links_coletados = []
    indicadores_coletados = []

    urls_vistas = set()
    textos_vistos = set()

    for ap in apresentacoes:
        slides = sorted(ap.slides, key=lambda x: x.ordem or 0)
        for s in slides:
            s_dict = _extrair_dados_slide(s, ap)
            slides_compartilhados.append(s_dict)

            for campo in s.campos:
                k = campo.chave_campo
                val = campo.valor_manual
                if k in ('bgCapa', 'bgGeral', 'imgTexto', 'itFaixaImg', 'customLogoImg', 'imagem_fundo') and val and val.strip():
                    if val not in urls_vistas:
                        urls_vistas.add(val)
                        tipo_chave = 'bgCapa' if k in ('bgCapa', 'bgGeral', 'itFaixaImg', 'imagem_fundo') else k
                        midias_coletadas.append({
                            'tipo': tipo_chave,
                            'tipo_rotulo': 'Fundo' if tipo_chave == 'bgCapa' else ('Imagem' if tipo_chave == 'imgTexto' else 'Logotipo'),
                            'valor': val,
                            'campo_id': campo.id,
                            'apresentacao_nome': ap.nome,
                            'slide_ordem': s.ordem
                        })

                if k in ('titulo', 'subtitulo') and val and len(val.strip()) > 3 and val not in textos_vistos:
                    textos_vistos.add(val)
                    textos_coletados.append({
                        'chave': k,
                        'valor': val,
                        'campo_id': campo.id,
                        'apresentacao_nome': ap.nome
                    })

                if k == 'indicadores' and val:
                    try:
                        inds = json.loads(val)
                        if isinstance(inds, list):
                            for ind in inds:
                                nome_ind = ind.get('nome')
                                if nome_ind and nome_ind not in textos_vistos:
                                    textos_vistos.add(nome_ind)
                                    indicadores_coletados.append({
                                        'nome': nome_ind,
                                        'valor': ind.get('valor', ''),
                                        'icone': ind.get('icone', 'bi-graph-up'),
                                        'imagem': ind.get('imagem', ''),
                                        'cor': ind.get('cor', '#0284c7'),
                                        'campo_id': campo.id,
                                        'apresentacao_nome': ap.nome
                                    })
                    except Exception:
                        pass

    return jsonify({
        'status': 'sucesso',
        'projeto': {
            'id': pasta.id,
            'nome': pasta.nome,
            'descricao': pasta.descricao,
            'cor': pasta.capa_uri or '#0052ff'
        },
        'pasta': {
            'id': pasta.id,
            'nome': pasta.nome,
            'descricao': pasta.descricao,
            'cor': pasta.capa_uri or '#0052ff'
        },
        'total_slides': len(slides_compartilhados),
        'slides': slides_compartilhados,
        'dados_manuais': {
            'midias': midias_coletadas,
            'textos': textos_coletados,
            'links': links_coletados,
            'indicadores': indicadores_coletados
        }
    })


@projetos_bp.route('/api/slides/duplicar', methods=['POST'])
@projetos_bp.route('/pastas/<int:id>/duplicar-slide', methods=['POST'])
@projetos_bp.route('/projetos/<int:id>/duplicar-slide', methods=['POST'])
@login_required
def duplicar_slide_universal(id=None):
    """
    Copia um slide existente de QUALQUER apresentação para uma apresentação destino.
    A limitação de poder compartilhar apenas dentro da mesma pasta foi removida,
    permitindo que slides de qualquer pasta ou apresentação sejam livremente compartilhados!
    """
    data = request.get_json() or {}
    slide_origem_id = data.get('slide_origem_id')
    apresentacao_destino_id = data.get('apresentacao_destino_id')

    if not slide_origem_id or not apresentacao_destino_id:
        return jsonify({'status': 'erro', 'mensagem': 'Parâmetros slide_origem_id e apresentacao_destino_id obrigatórios'}), 400

    slide_origem = db.get_or_404(Slide, slide_origem_id)
    apresentacao_destino = db.get_or_404(Apresentacao, apresentacao_destino_id)

    eh_admin = bool(getattr(current_user, 'admin', False))
    if not eh_admin:
        # Usuário comum só pode copiar slides de kits públicos do CIT ou de suas próprias apresentações
        if slide_origem.projeto_id is None:
            ap_origem = slide_origem.apresentacao_pai
            if not ap_origem or not ap_origem.pasta or ap_origem.pasta.usuario_id != current_user.id:
                return jsonify({'status': 'erro', 'mensagem': 'Permissão negada para copiar slide de outro usuário.'}), 403
        # E só pode inserir em apresentações de sua propriedade
        if apresentacao_destino.pasta and apresentacao_destino.pasta.usuario_id != current_user.id:
            return jsonify({'status': 'erro', 'mensagem': 'Permissão negada na apresentação de destino.'}), 403

    try:
        max_ordem = db.session.query(db.func.max(Slide.ordem)).filter_by(apresentacao_id=apresentacao_destino.id).scalar() or 0
        novo_slide = Slide(
            apresentacao_id=apresentacao_destino.id,
            template_id=slide_origem.template_id,
            ordem=max_ordem + 1
        )
        db.session.add(novo_slide)
        db.session.flush()

        for c in slide_origem.campos:
            novo_campo = CampoPreenchido(
                slide_id=novo_slide.id,
                chave_campo=c.chave_campo,
                valor_manual=c.valor_manual,
                campo_origem_id=c.id
            )
            db.session.add(novo_campo)

        db.session.commit()
        limpar_cache_pastas_usuario(current_user.id)
        return jsonify({
            'status': 'sucesso',
            'slide_id': novo_slide.id,
            'ordem': novo_slide.ordem,
            'mensagem': 'Slide duplicado com sucesso na apresentação destino!'
        })
    except Exception as e:
        db.session.rollback()
        print(f"[ERRO AO DUPLICAR SLIDE]: {e}")
        return jsonify({'status': 'erro', 'mensagem': f'Erro ao duplicar slide: {str(e)}'}), 500
