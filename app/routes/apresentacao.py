import json
from flask import Blueprint, render_template, request, jsonify, abort, redirect, url_for, flash, current_app
from flask_login import login_required, current_user
from sqlalchemy.orm import selectinload, joinedload
from app import db, cache
from datetime import datetime
from app.models import Apresentacao, Slide, CampoPreenchido, Templates, Projeto, Pasta, Apresentador, Indicador
from app.forms import CriarApresentacaoForm
from app.services.http_utils import responder_acao
from app.services.slides_service import (
    persistir_lista_slides,
    excluir_slides_fisicamente,
    serializar_slides_kit_projeto,
    VALID_PREMIOS_GRIDS,
    MAX_PREMIOS_MARCOS,
    MAX_APRES_CONQUISTAS,
)
from app.services.tabular_service import extrair_tabela_arquivo
from app.services.cache_service import (
    DictObject,
    obter_pastas_usuario_cacheadas,
    limpar_cache_pastas_usuario,
    obter_templates_slides_cacheados,
    obter_ods_cacheados,
    obter_pacote_identidade_visual,
)

apresentacao_bp = Blueprint('apresentacao', __name__)

@apresentacao_bp.route('/apresentacao')
@login_required
def apresentacao():
    """
    Rota principal de apresentações.
    Busca os projetos (pastas) e apresentações salvas no banco de dados para o usuário autenticado.
    Utiliza SimpleCache com chave isolada por ID de usuário ('user_pastas_<id>') para abertura instantânea.
    """
    is_admin = getattr(current_user, 'admin', False)
    pastas_usuario = obter_pastas_usuario_cacheadas(current_user.id, is_admin=is_admin, as_objects=True)

    todas_apresentacoes = []
    for p in pastas_usuario:
        for ap in getattr(p, 'apresentacoes', []):
            todas_apresentacoes.append(ap)

    todas_apresentacoes.sort(
        key=lambda x: getattr(x, 'data_criacao', None) or datetime.min,
        reverse=True
    )

    return render_template(
        'apresentacao/apresentacao.html',
        projetos=pastas_usuario,
        pastas=pastas_usuario,
        apresentacoes=todas_apresentacoes
    )


@apresentacao_bp.route('/api/templates', methods=['GET'])
def api_templates():
    """
    Retorna o catálogo oficial de Templates de Slides do Conecta Barueri.
    Utiliza SimpleCache do Flask-Caching para acesso instantâneo em memória.
    """
    tpls = obter_templates_slides_cacheados()
    return jsonify({
        'status': 'sucesso',
        'total': len(tpls),
        'templates': tpls
    })


@apresentacao_bp.route('/apresentacao/criar', methods=['GET', 'POST'])
@login_required
def criar_apresentacao():
    """
    Rota para criação de uma nova apresentação vinculada a uma pasta (Projeto).
    Utiliza CriarApresentacaoForm (Flask-WTF) com proteção CSRF.
    Ao validar os dados, instancia Apresentacao, persiste no banco e redireciona ao editor.
    """
    form = CriarApresentacaoForm()

    # Busca as pastas (projetos) do usuário logado (ou todas se for admin)
    try:
        if getattr(current_user, 'admin', False):
            pastas_usuario = Pasta.query.order_by(Pasta.nome.asc()).all()
        else:
            pastas_usuario = Pasta.query.filter_by(usuario_id=current_user.id).order_by(Pasta.nome.asc()).all()

        # Se o usuário não possuir nenhuma pasta, cria uma pasta padrão institucional
        if not pastas_usuario:
            pasta_padrao = Pasta(
                usuario_id=current_user.id,
                nome="Pasta Geral",
                descricao="Pasta principal de apresentações institucionais"
            )
            db.session.add(pasta_padrao)
            db.session.commit()
            pastas_usuario = [pasta_padrao]
    except Exception:
        db.session.rollback()
        pastas_usuario = []

    # Popula dinamicamente as opções do select com as pastas do usuário (com opção de Pasta Geral automática)
    opcoes_pastas = [(0, 'Sem pasta específica (usar Pasta Geral)')]
    opcoes_pastas.extend((p.id, p.nome) for p in pastas_usuario)
    form.projeto_id.choices = opcoes_pastas

    # Pré-seleciona a pasta e o template inicial caso informados via query param (?projeto_id=X&template=Y)
    if request.method == 'GET':
        if request.args.get('projeto_id'):
            try:
                form.projeto_id.data = int(request.args.get('projeto_id'))
            except (ValueError, TypeError):
                pass
        elif pastas_usuario:
            form.projeto_id.data = pastas_usuario[0].id
        tpl_arg = (request.args.get('template') or '').strip()
        if tpl_arg in ('capa', 'modulos_pilares', 'indicadores', 'grafico', 'imagem_texto', 'mapa', 'video', 'encerramento', 'apresentador', 'premios_marcos'):
            form.template_inicial.data = tpl_arg

    if form.validate_on_submit():
        nome_ap = form.nome.data.strip()
        proj_id = form.projeto_id.data
        pasta_escolhida = db.session.get(Pasta, proj_id) if proj_id and proj_id != 0 else None

        # Segurança: usuário comum não pode criar apresentação em pasta de outro usuário
        if pasta_escolhida and not getattr(current_user, 'admin', False) and pasta_escolhida.usuario_id != current_user.id:
            pasta_escolhida = None

        if not pasta_escolhida:
            pasta_escolhida = Pasta.query.filter_by(usuario_id=current_user.id).order_by(Pasta.id.asc()).first()
            if not pasta_escolhida:
                pasta_escolhida = Pasta(
                    usuario_id=current_user.id,
                    nome="Pasta Geral",
                    descricao="Pasta principal de apresentações institucionais",
                    capa_uri="#0052ff"
                )
                db.session.add(pasta_escolhida)
                db.session.flush()
        proj_id = pasta_escolhida.id
        tpl_escolhido = (form.template_inicial.data or request.args.get('template') or 'capa').strip()
        if tpl_escolhido not in ('capa', 'modulos_pilares', 'indicadores', 'grafico', 'imagem_texto', 'mapa', 'video', 'encerramento', 'apresentador', 'premios_marcos'):
            tpl_escolhido = 'capa'

        # Criação da entidade Apresentacao apontando para a pasta (projeto_id) escolhida
        nova_ap = Apresentacao(
            nome=nome_ap,
            pasta_id=proj_id
        )
        db.session.add(nova_ap)
        db.session.flush()

        # Busca o template selecionado no banco (ou fallback para capa)
        template_obj = Templates.query.filter_by(codigo=tpl_escolhido).first()
        if not template_obj:
            template_obj = Templates.query.filter_by(codigo='capa').first()

        if template_obj:
            slide_inicial = Slide(
                apresentacao_id=nova_ap.id,
                template_id=template_obj.id,
                ordem=1
            )
            db.session.add(slide_inicial)
            db.session.flush()

            # Define subtítulo e campos padrão de acordo com o template inicial escolhido
            subtitulos_padrao = {
                'capa': 'Apresentação Executiva - Indicadores Municipais',
                'modulos_pilares': 'DADOS GERAIS',
                'indicadores': 'Plataforma integrada de dados da cidade.',
                'grafico': 'Evolução no número de atendimentos e métricas setoriais.',
                'imagem_texto': 'Resumo comparativo dos principais dados socioeconômicos.',
                'mapa': 'Mapeamento territorial e indicadores por região.',
                'video': 'Vídeo institucional em tela cheia.',
                'apresentador': 'Secretário Municipal de Inovação e Tecnologia de Barueri, liderando projetos de transformação digital, governo sem papel e modernização do atendimento ao cidadão.',
                'encerramento': 'Juntos construindo uma cidade cada vez mais inteligente, humana e sustentável.'
            }

            campos_iniciais = [
                CampoPreenchido(
                    slide_id=slide_inicial.id,
                    chave_campo='titulo',
                    valor_manual=nome_ap
                ),
                CampoPreenchido(
                    slide_id=slide_inicial.id,
                    chave_campo='subtitulo',
                    valor_manual=subtitulos_padrao.get(tpl_escolhido, 'Apresentação Executiva')
                ),
                CampoPreenchido(
                    slide_id=slide_inicial.id,
                    chave_campo='ods',
                    valor_manual='true'
                ),
                CampoPreenchido(
                    slide_id=slide_inicial.id,
                    chave_campo='odsNums',
                    valor_manual=json.dumps(['11'])
                )
            ]

            # Se o usuário escolheu começar por Indicadores, busca métricas oficiais do banco de dados
            if tpl_escolhido == 'indicadores':
                inds_db = Indicador.query.order_by(Indicador.id.asc()).limit(4).all()
                icones_map = {
                    'Saúde': 'bi-heart-pulse',
                    'Educação': 'bi-book',
                    'Segurança Urbana': 'bi-shield-check',
                    'Segurança': 'bi-shield-check',
                    'Inovação e Tecnologia (CIT)': 'bi-cpu',
                    'Mobilidade': 'bi-car-front',
                    'Finanças e Planejamento': 'bi-graph-up-arrow'
                }
                cores_map = {
                    'Saúde': '#3b82f6',
                    'Educação': '#f59e0b',
                    'Segurança Urbana': '#a855f7',
                    'Segurança': '#a855f7',
                    'Inovação e Tecnologia (CIT)': '#0052ff',
                    'Mobilidade': '#10b981',
                    'Finanças e Planejamento': '#ef4444'
                }
                indicadores_iniciais = []
                for ind in inds_db:
                    indicadores_iniciais.append({
                        'id': ind.id,
                        'id_padrao': ind.id,
                        'nome': ind.nome_metrica,
                        'valor': f"{ind.valor_numerico:g} {ind.unidade_medida}".strip(),
                        'icone': icones_map.get(ind.secretaria, 'bi-graph-up'),
                        'cor': cores_map.get(ind.secretaria, '#0052ff')
                    })
                if not indicadores_iniciais:
                    indicadores_iniciais = [
                        {"id": 1, "id_padrao": 1, "nome": "Processos Digitais", "valor": "98.4 %", "icone": "bi-cpu", "cor": "#0052ff"},
                        {"id": 2, "id_padrao": 2, "nome": "Wi-Fi Gratuito", "valor": "185 pontos", "icone": "bi-wifi", "cor": "#10b981"},
                        {"id": 3, "id_padrao": 3, "nome": "Consultas Básicas", "valor": "2.45 M", "icone": "bi-heart-pulse", "cor": "#3b82f6"},
                        {"id": 4, "id_padrao": 4, "nome": "Cobertura Vacinal", "valor": "96.8 %", "icone": "bi-shield-check", "cor": "#a855f7"}
                    ]
                campos_iniciais.append(
                    CampoPreenchido(
                        slide_id=slide_inicial.id,
                        chave_campo='indicadores',
                        valor_manual=json.dumps(indicadores_iniciais)
                    )
                )
            elif tpl_escolhido == 'grafico':
                campos_iniciais.extend([
                    CampoPreenchido(slide_id=slide_inicial.id, chave_campo='chartType', valor_manual='bar'),
                    CampoPreenchido(slide_id=slide_inicial.id, chave_campo='chartIndicador', valor_manual='1'),
                    CampoPreenchido(slide_id=slide_inicial.id, chave_campo='periodo', valor_manual='Últimos 12 meses')
                ])
            elif tpl_escolhido == 'encerramento':
                campos_iniciais.extend([
                    CampoPreenchido(slide_id=slide_inicial.id, chave_campo='encEmail', valor_manual='contato@barueri.sp.gov.br'),
                    CampoPreenchido(slide_id=slide_inicial.id, chave_campo='encTelefone', valor_manual='(11) 4199-8000'),
                    CampoPreenchido(slide_id=slide_inicial.id, chave_campo='encSite', valor_manual='www.barueri.sp.gov.br')
                ])
            elif tpl_escolhido == 'modulos_pilares':
                campos_iniciais.extend([
                    CampoPreenchido(slide_id=slide_inicial.id, chave_campo='mp_estilo', valor_manual='linha_tempo'),
                    CampoPreenchido(slide_id=slide_inicial.id, chave_campo='mp_qtd_itens', valor_manual='3'),
                    CampoPreenchido(slide_id=slide_inicial.id, chave_campo='mp_fonte', valor_manual='Fonte: Prefeitura Municipal de Barueri'),
                    CampoPreenchido(slide_id=slide_inicial.id, chave_campo='mp_icones', valor_manual=json.dumps(['bi-person-fill', 'bi-globe2', 'bi-currency-dollar', 'bi-heart-fill', 'bi-award-fill'])),
                    CampoPreenchido(slide_id=slide_inicial.id, chave_campo='pilar_1_titulo', valor_manual='Ponto 1'),
                    CampoPreenchido(slide_id=slide_inicial.id, chave_campo='pilar_1_texto', valor_manual='Descrição do ponto 1'),
                    CampoPreenchido(slide_id=slide_inicial.id, chave_campo='pilar_2_titulo', valor_manual='Ponto 2'),
                    CampoPreenchido(slide_id=slide_inicial.id, chave_campo='pilar_2_texto', valor_manual='Descrição do ponto 2'),
                    CampoPreenchido(slide_id=slide_inicial.id, chave_campo='pilar_3_titulo', valor_manual='Ponto 3'),
                    CampoPreenchido(slide_id=slide_inicial.id, chave_campo='pilar_3_texto', valor_manual='Descrição do ponto 3'),
                    CampoPreenchido(slide_id=slide_inicial.id, chave_campo='pilar_4_titulo', valor_manual='Ponto 4'),
                    CampoPreenchido(slide_id=slide_inicial.id, chave_campo='pilar_4_texto', valor_manual='Descrição do ponto 4'),
                    CampoPreenchido(slide_id=slide_inicial.id, chave_campo='pilar_5_titulo', valor_manual='Ponto 5'),
                    CampoPreenchido(slide_id=slide_inicial.id, chave_campo='pilar_5_texto', valor_manual='Descrição do ponto 5')
                ])
            elif tpl_escolhido == 'video':
                campos_iniciais.append(
                    CampoPreenchido(slide_id=slide_inicial.id, chave_campo='videoUrl', valor_manual='https://www.youtube.com/watch?v=ScMzIvxBSi4')
                )

            db.session.add_all(campos_iniciais)

        db.session.commit()
        limpar_cache_pastas_usuario(current_user.id)
        flash(f'Apresentação "{nome_ap}" criada com sucesso!', 'success')
        return redirect(url_for('apresentacao.editar_apresentacao', id=nova_ap.id, template=tpl_escolhido))

    return render_template('apresentacao/nova_apresentacao.html', form=form)


@apresentacao_bp.route('/apresentacao/salvar', methods=['POST'])
@login_required
def salvar_apresentacao():
    """
    Persistência relacional de apresentações, slides e campos preenchidos.
    Valida posse da pasta e da apresentação (isolamento não-admin) e delega
    exclusão física + persistência de slides para slides_service (DRY).
    """
    data = request.get_json(silent=True)
    if not data:
        return jsonify({'status': 'erro', 'mensagem': 'Nenhum dado recebido no payload.'}), 400

    apresentacao_id = data.get('apresentacao_id')
    titulo = (data.get('titulo') or '').strip() or 'Apresentação Sem Título'
    projeto_id = data.get('projeto_id')
    slides_data = data.get('slides') or []
    eh_admin = bool(getattr(current_user, 'admin', False))

    try:
        pasta = db.session.get(Pasta, projeto_id) if projeto_id else None
        # Segurança: usuário comum não pode salvar/mover apresentação para pasta de terceiros
        if pasta and not eh_admin and pasta.usuario_id != current_user.id:
            return jsonify({'status': 'erro', 'mensagem': 'Permissão negada para salvar nesta pasta.'}), 403

        if not pasta:
            pasta = Pasta.query.filter_by(usuario_id=current_user.id).order_by(Pasta.id.asc()).first()
            if not pasta:
                pasta = Pasta(
                    nome='Pasta Geral',
                    descricao='Pasta principal de apresentações institucionais',
                    capa_uri='#0052ff',
                    usuario_id=current_user.id
                )
                db.session.add(pasta)
                db.session.flush()

        apresentacao = db.session.get(Apresentacao, apresentacao_id) if apresentacao_id else None
        if apresentacao:
            if not eh_admin and (not apresentacao.pasta or apresentacao.pasta.usuario_id != current_user.id):
                return jsonify({'status': 'erro', 'mensagem': 'Permissão negada para alterar esta apresentação.'}), 403
            apresentacao.nome = titulo
            if projeto_id and pasta:
                apresentacao.pasta_id = pasta.id
            slide_ids_antigos = [
                sid for (sid,) in db.session.query(Slide.id)
                .filter_by(apresentacao_id=apresentacao.id)
                .all()
            ]
            excluir_slides_fisicamente(slide_ids_antigos)
        else:
            apresentacao = Apresentacao(nome=titulo, pasta_id=pasta.id)
            db.session.add(apresentacao)
            db.session.flush()

        persistir_lista_slides(slides_data, apresentacao_id=apresentacao.id, projeto_id=None)
        db.session.commit()

        limpar_cache_pastas_usuario(current_user.id)
        if apresentacao.pasta:
            limpar_cache_pastas_usuario(apresentacao.pasta.usuario_id)
        cache.delete(f"apresentacao_publica_{apresentacao.id}")

        return jsonify({
            'status': 'sucesso',
            'apresentacao_id': apresentacao.id,
            'mensagem': 'Apresentação salva com sucesso!'
        })

    except Exception as e:
        db.session.rollback()
        current_app.logger.exception("Erro ao salvar apresentação")
        return jsonify({'status': 'erro', 'mensagem': f'Erro interno ao salvar: {str(e)}'}), 500


@apresentacao_bp.route('/apresentacao/deletar/<int:id>', methods=['POST', 'DELETE'])
@login_required
def deletar_apresentacao(id):
    """Exclui fisicamente uma apresentação e todos os seus slides, campos e slots no PostgreSQL."""
    apresentacao = db.get_or_404(Apresentacao, id)
    if not getattr(current_user, 'admin', False) and (not apresentacao.pasta or apresentacao.pasta.usuario_id != current_user.id):
        return responder_acao(False, 'Permissão negada.', 'apresentacao.apresentacao', status_code=403)

    try:
        slide_ids = [
            sid for (sid,) in db.session.query(Slide.id)
            .filter_by(apresentacao_id=apresentacao.id)
            .all()
        ]
        excluir_slides_fisicamente(slide_ids)
        dono_id = apresentacao.pasta.usuario_id if apresentacao.pasta else current_user.id
        db.session.delete(apresentacao)
        db.session.commit()

        limpar_cache_pastas_usuario(dono_id)
        limpar_cache_pastas_usuario(current_user.id)
        cache.delete(f"apresentacao_publica_{id}")

        return responder_acao(
            True,
            'Apresentação excluída fisicamente do banco de dados com sucesso!',
            'apresentacao.apresentacao',
        )
    except Exception as e:
        db.session.rollback()
        current_app.logger.exception("Erro ao deletar apresentação %s", id)
        return responder_acao(
            False,
            f'Erro ao deletar apresentação: {str(e)}',
            'apresentacao.apresentacao',
            status_code=500,
        )

def carregar_slides_apresentacao(apresentacao):
    """
    Recupera e serializa todos os slides e campos preenchidos de uma apresentação
    no formato estruturado compatível com o editor e com o player de apresentação público.
    Utiliza eager loading (selectinload/joinedload) para eliminar consultas N+1.
    """
    slides_query = (
        Slide.query.options(
            selectinload(Slide.campos),
            joinedload(Slide.template_usado)
        )
        .filter_by(apresentacao_id=apresentacao.id)
        .order_by(Slide.ordem.asc())
        .all()
    )
    slides_iniciais = []

    for slide in slides_query:
        tpl_cod = slide.template_usado.codigo if slide.template_usado else 'capa'
        slide_dict = {
            'id': slide.ordem,
            'template': tpl_cod,
            'titulo': '',
            'subtitulo': '',
            'tamanhoTitulo': 4.0,
            'tamanhoSubtitulo': 1.8,
            'corTitulo': '#0f172a',
            'corSubtitulo': '#64748b',
            'corFundo': '#ffffff',
            'alinhamentoTexto': slide.alinhamento_texto or ('center' if tpl_cod == 'grafico' else 'left'),
            'filtroFundo': slide.filtro_fundo or 'nenhum',
            'capaTipo': 'geral',
            'capaBandeiras': False,
            'capaKicker': '',
            'capaDestaque': '',
            'capaDivisorIcone': 'bi-lightbulb',
            'posTitulo': '',
            'posTexto': '',
            'posImagem': '',
            'posLogos': 'bottom-right' if tpl_cod == 'video' else ('bottom-center' if tpl_cod == 'encerramento' else ('top-right' if tpl_cod == 'imagem_texto' else 'top-left')),
            'posOds': 'bottom-right' if tpl_cod == 'imagem_texto' else 'top-right',
            'posQr': 'top-right' if tpl_cod == 'apresentador' else 'bottom-right',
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
            'indFonte': '',
            'mapaTipo': 'barueri',
            'mapaModo': 'imagem',
            'mapaImagem': '',
            'mapaTelaCheia': False,
            'mapaHeaderCor': None,
            'mapaHeaderImg': None,
            'mapaPins': [],
            'mp_estilo': 'linha_tempo',
            'mp_qtd_itens': 3,
            'mp_fonte': 'Fonte: Prefeitura Municipal de Barueri',
            'mp_imagem': '',
            'mpLateralCor': None,
            'mp_icones': ['bi-person-fill', 'bi-globe2', 'bi-currency-dollar', 'bi-heart-fill', 'bi-award-fill'],
            'mpFaixaNitida': False,
            'pilar_1_titulo': 'Ponto 1',
            'pilar_1_texto': 'Descrição do ponto 1',
            'pilar_2_titulo': 'Ponto 2',
            'pilar_2_texto': 'Descrição do ponto 2',
            'pilar_3_titulo': 'Ponto 3',
            'pilar_3_texto': 'Descrição do ponto 3',
            'pilar_4_titulo': 'Ponto 4',
            'pilar_4_texto': 'Descrição do ponto 4',
            'pilar_5_titulo': 'Ponto 5',
            'pilar_5_texto': 'Descrição do ponto 5',
            'encNome': '',
            'encCargo': '',
            'encEmail': 'contato@barueri.sp.gov.br',
            'encTelefone': '(11) 4199-8000',
            'encSite': 'www.barueri.sp.gov.br',
            'encContatoCor': '#0C2E4E',
            'encMostrarIcones': True,
            'indMostrarIcones': True,
            'fonteTitulo': 'Montserrat',
            'fonteSubtitulo': 'Inter',
            'apresCargo': 'Secretário Municipal',
            'apresSecretaria': 'Secretaria de Inovação e Tecnologia (SIT)',
            'apresFoto': None,
            'apresPrefixo': '',
            'apresConquistas': ['+27 anos na política', 'Criador do Barueri sem Papel', '+20 prêmios', '1º Secretário do Metaverso'],
            'premiosMarcos': [],
            'premiosHeaderCor': None,
            'premiosHeaderImg': None,
            'premiosGrid': '3x2',
            'projeto_origem_id': None,
            'projeto_origem_nome': '',
            'projeto_origem_ordem': None,
            'origens_campos': {}
        }

        for campo in slide.campos:
            val = campo.valor_manual
            if campo.campo_origem_id:
                slide_dict['origens_campos'][campo.chave_campo] = campo.campo_origem_id
            if campo.chave_campo in ('ods', 'qr', 'capaBandeiras', 'encMostrarIcones', 'indMostrarIcones', 'chartMostrarValores', 'chartMulticor', 'mapaTelaCheia', 'mpFaixaNitida'):
                if val is None:
                    slide_dict[campo.chave_campo] = campo.chave_campo in ('encMostrarIcones', 'indMostrarIcones', 'chartMostrarValores')
                else:
                    slide_dict[campo.chave_campo] = str(val).strip().lower() in ('true', '1')
            elif campo.chave_campo == 'videoLayout':
                slide_dict['videoLayout'] = val if val in ('fullscreen', 'smartphone', 'rodape_branco') else 'fullscreen'
            elif campo.chave_campo == 'premiosGrid':
                slide_dict['premiosGrid'] = val if val in VALID_PREMIOS_GRIDS else '3x2'
            elif campo.chave_campo in ('projeto_origem_id', 'projeto_origem_ordem'):
                try:
                    slide_dict[campo.chave_campo] = int(val) if val else None
                except (ValueError, TypeError):
                    slide_dict[campo.chave_campo] = None
            elif campo.chave_campo in ('bgCapa', 'bgGeral'):
                slide_dict['bgCapa'] = val
                slide_dict['bgGeral'] = val
            elif campo.chave_campo in ('tamanhoTitulo', 'tamanhoSubtitulo'):
                try:
                    slide_dict[campo.chave_campo] = float(val) if val else (4.0 if campo.chave_campo == 'tamanhoTitulo' else 1.8)
                except (ValueError, TypeError):
                    slide_dict[campo.chave_campo] = 4.0 if campo.chave_campo == 'tamanhoTitulo' else 1.8
            elif campo.chave_campo in ('logos', 'odsNums', 'indicadores', 'mapaPins', 'apresConquistas', 'premiosMarcos', 'mp_icones'):
                try:
                    parsed = json.loads(val) if val else []
                    if isinstance(parsed, list):
                        if campo.chave_campo == 'premiosMarcos':
                            parsed = parsed[:MAX_PREMIOS_MARCOS]
                        elif campo.chave_campo == 'apresConquistas':
                            parsed = parsed[:MAX_APRES_CONQUISTAS]
                        slide_dict[campo.chave_campo] = parsed
                    else:
                        slide_dict[campo.chave_campo] = []
                except Exception:
                    slide_dict[campo.chave_campo] = []
            elif campo.chave_campo == 'mp_qtd_itens':
                try:
                    val_qtd = int(val) if val else 3
                    slide_dict['mp_qtd_itens'] = max(1, min(5, val_qtd))
                except (ValueError, TypeError):
                    slide_dict['mp_qtd_itens'] = 3
            elif campo.chave_campo == 'chartDadosManuais':
                try:
                    slide_dict['chartDadosManuais'] = json.loads(val) if val else None
                except Exception:
                    slide_dict['chartDadosManuais'] = None
            elif campo.chave_campo == 'chartIndicador':
                try:
                    slide_dict[campo.chave_campo] = int(val) if val else 1
                except (ValueError, TypeError):
                    slide_dict[campo.chave_campo] = 1
            else:
                slide_dict[campo.chave_campo] = val

        slides_iniciais.append(slide_dict)

    if not slides_iniciais:
        slides_iniciais = [{
            'id': 1,
            'template': 'capa',
            'titulo': apresentacao.nome,
            'subtitulo': 'Apresentação Institucional de Barueri',
            'tamanhoTitulo': 4.0,
            'tamanhoSubtitulo': 1.8,
            'corTitulo': '#0f172a',
            'corSubtitulo': '#64748b',
            'filtroFundo': 'nenhum',
            'capaTipo': 'geral',
            'capaBandeiras': False,
            'capaKicker': '',
            'capaDestaque': '',
            'capaDivisorIcone': 'bi-lightbulb',
            'logos': ['barueri'],
            'customLogoImg': None,
            'ods': True,
            'odsNums': ['11'],
            'qr': False,
            'qrLink': '',
            'qrTexto': '',
            'bgCapa': None,
            'imgTexto': None,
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
            'mapaPins': []
        }]

    return slides_iniciais


@apresentacao_bp.route('/p/<int:id>')
@apresentacao_bp.route('/apresentacao/visualizar/<int:id>')
@apresentacao_bp.route('/apresentar/<int:id>')
def visualizar_publico(id):
    """
    Rota pública de acesso direto para visualização de uma apresentação SEM NECESSIDADE DE LOGIN.
    Acesso originado a partir do link de compartilhamento.
    Exibe a apresentação exclusivamente no Modo Apresentação em tela cheia (como no Canva),
    com navegação imersiva e sem possibilidade de sair para telas internas ou restritas.
    """
    apresentacao = db.session.get(Apresentacao, id)
    if not apresentacao:
        abort(404)

    cache_key = f"apresentacao_publica_{id}"
    slides_data = cache.get(cache_key)
    if slides_data is None:
        slides_data = carregar_slides_apresentacao(apresentacao)
        cache.set(cache_key, slides_data, timeout=600)

    return render_template(
        'apresentacao/visualizar_publico.html',
        apresentacao=apresentacao,
        slides_iniciais=slides_data,
        identidade_visual=obter_pacote_identidade_visual(),
    )


@apresentacao_bp.route('/apresentacao/editar/<int:id>')
@login_required
def editar_apresentacao(id):
    """
    Restaura uma apresentação previamente salva no banco para edição no editor.
    """
    apresentacao = db.session.get(Apresentacao, id)
    if not apresentacao:
        abort(404)

    # Garante que apenas o dono da pasta ou um Administrador possa abrir a apresentação no editor
    if not getattr(current_user, 'admin', False):
        if not apresentacao.pasta or apresentacao.pasta.usuario_id != current_user.id:
            flash('Você não tem permissão para editar esta apresentação.', 'warning')
            return redirect(url_for('apresentacao.apresentacao'))

    slides_iniciais = carregar_slides_apresentacao(apresentacao)

    tpl_query = (request.args.get('template') or '').strip()
    if tpl_query in ('capa', 'modulos_pilares', 'indicadores', 'grafico', 'imagem_texto', 'mapa', 'video', 'encerramento', 'apresentador', 'premios_marcos') and len(slides_iniciais) == 1:
        slides_iniciais[0]['template'] = tpl_query

    if not slides_iniciais:
        slides_iniciais = [{
            'id': 1,
            'template': 'capa',
            'titulo': apresentacao.nome,
            'subtitulo': 'Apresentação Executiva - Indicadores Municipais',
            'tamanhoTitulo': 4.0,
            'tamanhoSubtitulo': 1.8,
            'corTitulo': '#0f172a',
            'corSubtitulo': '#64748b',
            'filtroFundo': 'nenhum',
            'capaTipo': 'geral',
            'capaBandeiras': False,
            'capaKicker': '',
            'capaDestaque': '',
            'capaDivisorIcone': 'bi-lightbulb',
            'logos': ['barueri'],
            'customLogoImg': None,
            'ods': True,
            'odsNums': ['11'],
            'qr': False,
            'qrLink': '',
            'qrTexto': '',
            'bgCapa': None,
            'imgTexto': None,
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
            'mapaPins': []
        }]

    # Carrega as pastas do usuário diretamente do banco para o seletor de salvar
    if getattr(current_user, 'admin', False):
        pastas = Pasta.query.order_by(Pasta.nome.asc()).all()
    else:
        pastas = Pasta.query.filter_by(usuario_id=current_user.id).order_by(Pasta.nome.asc()).all()

    return render_template(
        'apresentacao/criar-apresentacao.html',
        apresentacao=apresentacao,
        slides_iniciais=slides_iniciais,
        pastas=pastas,
        projetos=pastas,
        identidade_visual=obter_pacote_identidade_visual(),
    )


@apresentacao_bp.route('/apresentacao/api/padroes-visuais')
def api_padroes_visuais_publico():
    """Retorna ODS, logos institucionais ativos, cores oficiais e tipografias cadastradas."""
    return jsonify({'status': 'sucesso', **obter_pacote_identidade_visual()})


@apresentacao_bp.route('/api/ods')
def api_ods_publico():
    """Retorna o catálogo oficial dos 17 ODS da tabela apresentacao.ods (com icone_url atualizada)."""
    return jsonify({'status': 'sucesso', 'ods': obter_ods_cacheados()})


@apresentacao_bp.route('/apresentacao/api/sincronizar-projetos', methods=['POST'])
@login_required
def api_sincronizar_projetos_editor():
    """
    Endpoint do botão 'Sincronizar Projetos' no editor de apresentações (PROJ-URG-03).
    Recebe os IDs de projetos CIT vinculados aos slides ativos e retorna os slides mestres
    mais recentes do banco PostgreSQL para atualização em 1 clique.
    """
    data = request.get_json(silent=True) or {}
    ids_brutos = data.get('projeto_ids') or []
    projeto_ids = []
    for pid in ids_brutos:
        try:
            n = int(pid)
            if n > 0 and n not in projeto_ids:
                projeto_ids.append(n)
        except (ValueError, TypeError):
            continue

    if not projeto_ids:
        return jsonify({
            'status': 'erro',
            'mensagem': 'Nenhum slide desta apresentação está vinculado a um Projeto oficial da SIT.'
        }), 400

    projetos_db = Projeto.query.filter(Projeto.id.in_(projeto_ids)).all()
    if not projetos_db:
        return jsonify({'status': 'erro', 'mensagem': 'Projetos de origem não encontrados no catálogo.'}), 404

    slides_todos = (
        Slide.query.options(
            selectinload(Slide.campos),
            joinedload(Slide.template_usado)
        )
        .filter(Slide.projeto_id.in_([p.id for p in projetos_db]))
        .order_by(Slide.projeto_id.asc(), Slide.ordem.asc())
        .all()
    )
    por_projeto = {}
    for s in slides_todos:
        por_projeto.setdefault(s.projeto_id, []).append(s)

    kits_atualizados = {}
    for proj in projetos_db:
        kits_atualizados[str(proj.id)] = {
            'nome': proj.nome,
            'slides': serializar_slides_kit_projeto(proj, por_projeto.get(proj.id, []))
        }

    return jsonify({
        'status': 'sucesso',
        'total_projetos': len(kits_atualizados),
        'kits': kits_atualizados
    })


@apresentacao_bp.route('/apresentacao/api/importar-tabela', methods=['POST'])
@login_required
def api_importar_tabela_grafico():
    """
    Recebe uma planilha/arquivo tabular (.csv, .xlsx, .tsv, .txt ou .json) e retorna
    as colunas e linhas normalizadas para o usuário escolher Eixo X e Eixo Y no gráfico.
    """
    arquivo = request.files.get('arquivo')
    if not arquivo:
        return jsonify({'status': 'erro', 'mensagem': 'Nenhum arquivo enviado.'}), 400
    try:
        resultado = extrair_tabela_arquivo(arquivo)
        return jsonify({'status': 'sucesso', **resultado})
    except ValueError as err:
        return jsonify({'status': 'erro', 'mensagem': str(err)}), 400
    except Exception as err:
        current_app.logger.exception("Erro ao importar tabela para gráfico")
        return jsonify({'status': 'erro', 'mensagem': f'Erro ao processar arquivo: {str(err)}'}), 500


@apresentacao_bp.route('/apresentacao/api/apresentadores', methods=['GET', 'POST'])
@login_required
def api_apresentadores():
    """
    Catálogo institucional da tabela apresentacao.apresentador:
    - GET: Lista todas as autoridades cadastradas (semeando o perfil institucional padrão se vazia).
    - POST: Salva ou atualiza uma autoridade no catálogo compartilhado do banco de dados.
    """
    if request.method == 'POST':
        if not getattr(current_user, 'admin', False):
            return jsonify({'status': 'erro', 'mensagem': 'Apenas administradores podem alterar o catálogo oficial de autoridades.'}), 403
        data = request.get_json(silent=True) or {}
        nome = (data.get('nome') or '').strip()
        cargo = (data.get('cargo') or '').strip()
        secretaria = (data.get('secretaria') or '').strip()
        biografia = (data.get('biografia') or '').strip()
        foto_url = (data.get('foto_url') or '').strip()
        conquistas = data.get('conquistas') or []

        if not nome:
            return jsonify({'status': 'erro', 'mensagem': 'Informe o nome da autoridade.'}), 400

        try:
            existente = Apresentador.query.filter(db.func.lower(Apresentador.nome) == nome.lower()).first()
            if existente:
                existente.cargo = cargo
                existente.biografia = biografia
                if foto_url:
                    existente.foto_url = foto_url
                existente.topicos = conquistas
                existente.midias_extras = [{'secretaria': secretaria}]
                ap_obj = existente
            else:
                ap_obj = Apresentador(
                    criado_por_id=current_user.id if current_user.is_authenticated else None,
                    nome=nome,
                    cargo=cargo,
                    biografia=biografia,
                    foto_url=foto_url,
                    topicos=conquistas,
                    midias_extras=[{'secretaria': secretaria}]
                )
                db.session.add(ap_obj)

            db.session.commit()
            return jsonify({
                'status': 'sucesso',
                'mensagem': f'Autoridade "{nome}" salva no catálogo oficial com sucesso!',
                'apresentador': {
                    'id': ap_obj.id,
                    'nome': ap_obj.nome,
                    'cargo': ap_obj.cargo or '',
                    'secretaria': secretaria,
                    'biografia': ap_obj.biografia or '',
                    'foto_url': ap_obj.foto_url or '',
                    'conquistas': ap_obj.topicos if isinstance(ap_obj.topicos, list) else []
                }
            })
        except Exception as e:
            db.session.rollback()
            return jsonify({'status': 'erro', 'mensagem': f'Erro ao salvar autoridade: {str(e)}'}), 500

    # GET: busca da tabela apresentacao.apresentador
    try:
        registros = Apresentador.query.order_by(Apresentador.id.asc()).all()
        if not registros:
            padrao = Apresentador(
                criado_por_id=current_user.id if current_user.is_authenticated else None,
                nome='Jonatas Randal',
                cargo='Secretário Municipal',
                biografia='Secretário Municipal de Inovação e Tecnologia de Barueri, liderando projetos de transformação digital, governo sem papel e modernização do atendimento ao cidadão.',
                foto_url='https://images.unsplash.com/photo-1560250097-0b93528c311a?auto=format&fit=crop&w=800&q=80',
                topicos=[
                    '+27 anos na política',
                    'Criador do Barueri sem Papel',
                    '+20 prêmios',
                    '1º Secretário do Metaverso'
                ],
                midias_extras=[{'secretaria': 'Secretaria de Inovação e Tecnologia (SIT)'}]
            )
            db.session.add(padrao)
            db.session.commit()
            registros = [padrao]

        lista = []
        for r in registros:
            sec = 'Secretaria Municipal de Barueri'
            if isinstance(r.midias_extras, list) and r.midias_extras and isinstance(r.midias_extras[0], dict):
                sec = r.midias_extras[0].get('secretaria') or sec
            elif isinstance(r.midias_extras, dict):
                sec = r.midias_extras.get('secretaria') or sec

            conquistas_norm = []
            for item_topico in (r.topicos if isinstance(r.topicos, list) else []):
                if isinstance(item_topico, dict):
                    destaque = str(item_topico.get('destaque') or item_topico.get('titulo') or '').strip()
                    rotulo = str(item_topico.get('rotulo') or item_topico.get('subtitulo') or item_topico.get('texto') or '').strip()
                    if destaque and rotulo:
                        conquistas_norm.append(f'{destaque} | {rotulo}')
                    elif destaque or rotulo:
                        conquistas_norm.append(destaque or rotulo)
                elif item_topico is not None:
                    txt = str(item_topico).strip()
                    if txt:
                        conquistas_norm.append(txt)

            lista.append({
                'id': r.id,
                'nome': r.nome,
                'cargo': r.cargo or 'Secretário Municipal',
                'secretaria': sec,
                'biografia': r.biografia or '',
                'foto_url': r.foto_url or 'https://images.unsplash.com/photo-1560250097-0b93528c311a?auto=format&fit=crop&w=800&q=80',
                'conquistas': conquistas_norm
            })
        return jsonify({'status': 'sucesso', 'apresentadores': lista})
    except Exception:
        db.session.rollback()
        return jsonify({'status': 'sucesso', 'apresentadores': []})
