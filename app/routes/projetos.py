import json
import os
import time
from datetime import datetime
from flask import Blueprint, render_template, request, redirect, url_for, flash, jsonify, abort
from flask_login import login_required, current_user
from sqlalchemy.orm import selectinload, joinedload
from app import db, cache
from app.models import Pasta, Projeto, Apresentacao, Slide, CampoPreenchido, Templates, LogIngestaoSit
from app.services.auth_utils import admin_required
from app.services.slides_service import persistir_lista_slides, serializar_slides_kit_projeto
from app.services.cache_service import (
    DictObject,
    obter_pastas_usuario_cacheadas,
    limpar_cache_pastas_usuario,
    obter_projetos_cit_cacheados,
    limpar_cache_projetos_cit,
    obter_ods_cacheados,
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
def editar_kit_projeto(projeto_id):
    """
    Abre os 3 slides mestres editáveis de um Projeto do CIT diretamente no Editor de Slides.
    As alterações são salvas nos slides mestres (apresentacao.slide com projeto_id preenchido).
    """
    projeto = db.session.get(Projeto, projeto_id)
    if not projeto:
        abort(404)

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
        projetos=[]
    )


@projetos_bp.route('/projetos/<int:projeto_id>/salvar-slides', methods=['POST'])
@login_required
def salvar_kit_projeto(projeto_id):
    """
    Persiste as alterações dos slides mestres de um Projeto do CIT no PostgreSQL.
    Substitui os slides vinculados a projeto_id (mantendo apresentacao_id=None)
    e invalida os caches do catálogo de projetos e da visualização do kit.
    """
    projeto = db.session.get(Projeto, projeto_id)
    if not projeto:
        return jsonify({'status': 'erro', 'mensagem': 'Projeto do CIT não encontrado.'}), 404

    data = request.get_json(silent=True) or {}
    slides_data = data.get('slides')
    if not isinstance(slides_data, list) or len(slides_data) == 0:
        return jsonify({'status': 'erro', 'mensagem': 'O kit do projeto deve conter ao menos 1 slide.'}), 400

    novo_titulo = (data.get('titulo') or '').strip()

    try:
        if novo_titulo:
            projeto.nome = novo_titulo[:255]

        # Remove slides mestres antigos deste projeto antes de persistir a versão editada
        slides_antigos = Slide.query.filter_by(projeto_id=projeto.id).all()
        for s in slides_antigos:
            CampoPreenchido.query.filter_by(slide_id=s.id).delete(synchronize_session=False)
            db.session.delete(s)
        db.session.flush()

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
        print(f"[ERRO AO SALVAR KIT PROJETO]: {e}")
        return jsonify({'status': 'erro', 'mensagem': f'Erro ao salvar slides do projeto: {str(e)}'}), 500


@projetos_bp.route('/projetos/<int:projeto_id>/visualizar')
@login_required
def visualizar_kit_projeto(projeto_id):
    """
    Exibe o Kit de Slides de um Projeto do CIT em Modo Apresentação tela cheia.
    """
    projeto = db.session.get(Projeto, projeto_id)
    if not projeto:
        abort(404)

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
        apresentacao=DictObject({'id': projeto.id, 'nome': f'{projeto.nome} — Kit Oficial CIT'}),
        slides_iniciais=slides_data
    )


@projetos_bp.route('/api/projetos/sincronizar-portal', methods=['POST'])
@login_required
@admin_required
def api_sincronizar_portal():
    """
    Endpoint acionado pelo botão 'Sincronizar com o Portal SIT' na vitrine /projetos.
    Renova o cache, audita as iniciativas no PostgreSQL, dispara GitHub Actions (se configurado)
    e grava o histórico real em apresentacao.log_ingestao_sit.
    """
    t0 = time.perf_counter()
    status_exec = 'sucesso'
    try:
        limpar_cache_projetos_cit()
        total_proj = Projeto.query.count()
        total_slides_kit = Slide.query.filter(Slide.projeto_id.isnot(None)).count()

        gh_token = os.environ.get('GITHUB_TOKEN')
        gh_repo = os.environ.get('GITHUB_REPO')
        if gh_token and gh_repo:
            import requests
            resp = requests.post(
                f'https://api.github.com/repos/{gh_repo}/actions/workflows/ingestao_cit_cron.yml/dispatches',
                headers={
                    'Authorization': f'Bearer {gh_token}',
                    'Accept': 'application/vnd.github+json',
                },
                json={'ref': 'main'},
                timeout=10,
            )
            if resp.status_code in (200, 201, 204):
                mensagem = f'Workflow do Portal SIT disparado! Base validada: {total_proj} projetos e {total_slides_kit} slides.'
            else:
                status_exec = 'parcial'
                mensagem = f'Cache atualizado ({total_proj} projetos). Retorno GitHub API: HTTP {resp.status_code}.'
        else:
            mensagem = f'Catálogo sincronizado com o PostgreSQL: {total_proj} projetos oficiais e {total_slides_kit} slides de kits prontos.'

        duracao = round(time.perf_counter() - t0, 2)
        novo_log = LogIngestaoSit(
            origem='manual_admin',
            status=status_exec,
            projetos_processados=total_proj,
            slides_gerados=total_slides_kit,
            duracao_segundos=duracao,
            mensagem=mensagem,
            executado_por_id=current_user.id,
        )
        db.session.add(novo_log)
        db.session.commit()

        return jsonify({
            'status': 'sucesso',
            'mensagem': mensagem,
            'total_projetos': total_proj,
            'total_slides_kits': total_slides_kit,
            'executado_em': novo_log.executado_em.strftime('%d/%m/%Y às %H:%M') if novo_log.executado_em else 'Agora'
        })
    except Exception as e:
        db.session.rollback()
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
@projetos_bp.route('/projetos/criar', methods=['POST'])
@login_required
def criar_projeto():
    """Cria uma nova Pasta para o usuário autenticado."""
    data = request.get_json(silent=True)
    if not data:
        data = request.form

    nome = (data.get('nome') or '').strip()
    descricao = (data.get('descricao') or '').strip()
    cor = (data.get('cor') or '#0052ff').strip()

    if not nome:
        if request.is_json:
            return jsonify({'status': 'erro', 'mensagem': 'O nome da pasta é obrigatório.'}), 400
        flash('O nome da pasta é obrigatório.', 'danger')
        return redirect(url_for('apresentacao.apresentacao', view='pastas'))

    nova_pasta = Pasta(
        usuario_id=current_user.id,
        nome=nome,
        descricao=descricao or 'Pasta de apresentações',
        capa_uri=cor if cor.lower() not in ('#ffffff', '#fff', '') else '#0052ff'
    )
    db.session.add(nova_pasta)
    db.session.commit()

    # Invalida o cache de pastas do usuário para exibir a nova pasta imediatamente
    limpar_cache_pastas_usuario(current_user.id)

    if request.is_json:
        return jsonify({
            'status': 'sucesso',
            'pasta_id': nova_pasta.id,
            'projeto_id': nova_pasta.id,  # Retrocompatibilidade
            'nome': nova_pasta.nome,
            'mensagem': f'Pasta "{nome}" criada com sucesso!'
        })

    flash(f'Pasta "{nome}" criada com sucesso!', 'success')
    return redirect(url_for('apresentacao.apresentacao', view='pastas'))


@projetos_bp.route('/pastas/editar/<int:id>', methods=['POST'])
@projetos_bp.route('/projetos/editar/<int:id>', methods=['POST'])
@login_required
def editar_projeto(id):
    """Atualiza dados de uma Pasta."""
    pasta = Pasta.query.get_or_404(id)
    if not getattr(current_user, 'admin', False) and pasta.usuario_id != current_user.id:
        if request.is_json:
            return jsonify({'status': 'erro', 'mensagem': 'Permissão negada'}), 403
        flash('Permissão negada.', 'danger')
        return redirect(url_for('apresentacao.apresentacao', view='pastas'))

    data = request.get_json(silent=True) or request.form
    nome = (data.get('nome') or '').strip()
    descricao = (data.get('descricao') or '').strip()
    cor = (data.get('cor') or '#0052ff').strip()

    if not nome:
        if request.is_json:
            return jsonify({'status': 'erro', 'mensagem': 'O nome da pasta é obrigatório'}), 400
        flash('O nome da pasta é obrigatório.', 'danger')
        return redirect(url_for('apresentacao.apresentacao', view='pastas'))

    pasta.nome = nome
    pasta.descricao = descricao
    pasta.capa_uri = cor if cor.lower() not in ('#ffffff', '#fff', '') else '#0052ff'
    db.session.commit()

    # Invalida o cache de pastas do usuário para atualizar os dados em cache
    limpar_cache_pastas_usuario(pasta.usuario_id)
    limpar_cache_pastas_usuario(current_user.id)

    if request.is_json:
        return jsonify({'status': 'sucesso', 'mensagem': 'Pasta atualizada com sucesso!'})
    flash('Pasta atualizada com sucesso!', 'success')
    return redirect(url_for('apresentacao.apresentacao', view='pastas'))


@projetos_bp.route('/pastas/deletar/<int:id>', methods=['POST', 'DELETE'])
@projetos_bp.route('/projetos/deletar/<int:id>', methods=['POST', 'DELETE'])
@login_required
def deletar_projeto(id):
    """Exclui uma Pasta e suas apresentações vinculadas."""
    pasta = Pasta.query.get_or_404(id)
    if not getattr(current_user, 'admin', False) and pasta.usuario_id != current_user.id:
        if request.is_json:
            return jsonify({'status': 'erro', 'mensagem': 'Permissão negada'}), 403
        flash('Permissão negada.', 'danger')
        return redirect(url_for('apresentacao.apresentacao', view='pastas'))

    try:
        dono_id = pasta.usuario_id
        apresentacoes = Apresentacao.query.filter_by(pasta_id=id).all()
        for ap in apresentacoes:
            slides = Slide.query.filter_by(apresentacao_id=ap.id).all()
            for s in slides:
                CampoPreenchido.query.filter_by(slide_id=s.id).delete(synchronize_session=False)
                db.session.delete(s)
            db.session.delete(ap)
        db.session.delete(pasta)
        db.session.commit()

        # Invalida o cache do dono da pasta e do usuário atual
        limpar_cache_pastas_usuario(dono_id)
        limpar_cache_pastas_usuario(current_user.id)

        if request.is_json:
            return jsonify({'status': 'sucesso', 'mensagem': 'Pasta deletada com sucesso!'})
        flash('Pasta deletada com sucesso!', 'success')
        return redirect(url_for('apresentacao.apresentacao', view='pastas'))
    except Exception as e:
        db.session.rollback()
        print(f"[ERRO AO DELETAR PASTA]: {e}")
        if request.is_json:
            return jsonify({'status': 'erro', 'mensagem': f'Erro ao deletar pasta: {str(e)}'}), 500
        flash('Erro ao deletar pasta.', 'danger')
        return redirect(url_for('apresentacao.apresentacao', view='pastas'))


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

    slide_dict = {
        'slide_id': s.id,
        'apresentacao_id': ap.id if ap else None,
        'apresentacao_nome': ap.nome if ap else 'Kit CIT',
        'pasta_id': pasta_id,
        'pasta_nome': pasta_nome,
        'ordem': s.ordem,
        'template': s.template_usado.codigo if s.template_usado else 'capa',
        'template_nome': s.template_usado.nome if s.template_usado else 'Slide',
        'titulo': '',
        'subtitulo': '',
        'tamanhoTitulo': 4.0,
        'tamanhoSubtitulo': 1.8,
        'corTitulo': '#0f172a',
        'corSubtitulo': '#64748b',
        'corFundo': '#ffffff',
        'logos': ['barueri'],
        'customLogoImg': None,
        'ods': False,
        'odsNums': [],
        'qr': False,
        'qrLink': '',
        'bgCapa': None,
        'bgGeral': None,
        'imgTexto': None,
        'chartType': 'line',
        'chartIndicador': 1,
        'periodo': 'Últimos 12 meses',
        'indicadores': [],
        'mapaTipo': 'barueri',
        'mapaPins': [],
        'pilar_1_titulo': '',
        'pilar_1_texto': '',
        'pilar_2_titulo': '',
        'pilar_2_texto': '',
        'pilar_3_titulo': '',
        'pilar_3_texto': ''
    }

    for campo in s.campos:
        val = campo.valor_manual
        k = campo.chave_campo
        if k in ('ods', 'qr'):
            slide_dict[k] = (val == 'true')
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
        elif k in ('logos', 'odsNums', 'indicadores', 'mapaPins'):
            try:
                slide_dict[k] = json.loads(val) if val else []
            except Exception:
                slide_dict[k] = []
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

    # Query de apresentações com Eager Loading completo (elimina dezenas de queries N+1)
    ap_query = Apresentacao.query.options(
        joinedload(Apresentacao.pasta_pai),
        selectinload(Apresentacao.slides).selectinload(Slide.campos),
        selectinload(Apresentacao.slides).joinedload(Slide.template_usado)
    )
    if pasta_id_filtro:
        ap_query = ap_query.filter(Apresentacao.pasta_id == pasta_id_filtro)
    elif not getattr(current_user, 'admin', False):
        ap_query = ap_query.filter(Apresentacao.pasta_id.in_(pasta_ids)) if pasta_ids else ap_query.filter(db.literal(False))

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
                if k in ('bgCapa', 'bgGeral', 'imgTexto', 'customLogoImg', 'imagem_fundo') and val and val.strip():
                    if val not in urls_vistas:
                        urls_vistas.add(val)
                        tipo_chave = 'bgCapa' if k in ('bgCapa', 'bgGeral', 'imagem_fundo') else k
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
                if k in ('bgCapa', 'bgGeral', 'imgTexto', 'customLogoImg', 'imagem_fundo') and val and val.strip():
                    if val not in urls_vistas:
                        urls_vistas.add(val)
                        tipo_chave = 'bgCapa' if k in ('bgCapa', 'bgGeral', 'imagem_fundo') else k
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

    slide_origem = Slide.query.get_or_404(slide_origem_id)
    apresentacao_destino = Apresentacao.query.get_or_404(apresentacao_destino_id)

    # Verifica permissão apenas na apresentação destino (o usuário deve ter posse da pasta destino ou ser admin)
    if not getattr(current_user, 'admin', False):
        if apresentacao_destino.pasta and apresentacao_destino.pasta.usuario_id != current_user.id:
            return jsonify({'status': 'erro', 'mensagem': 'Permissão negada na apresentação de destino'}), 403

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
