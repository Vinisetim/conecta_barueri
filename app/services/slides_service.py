"""
Serviço compartilhado de serialização e persistência de Slides e Campos Preenchidos.
Centraliza a lógica utilizada tanto por Apresentações de usuários quanto pelos Kits
Oficiais de Projetos do CIT, garantindo paridade 100% no editor e no player público.
"""
import json
from app import db
from app.models import Slide, CampoPreenchido, SlotFlexivel, Templates


def excluir_slides_fisicamente(slide_ids):
    """
    Executa a exclusão física segura de uma lista de slides no PostgreSQL,
    respeitando todas as chaves estrangeiras com ON DELETE NO ACTION:
    1. Desvincula auto-referências (campo_origem_id) de outros slides que reutilizaram mídias destes slides.
    2. Exclui fisicamente todos os SlotFlexivel vinculados aos slides.
    3. Exclui fisicamente todos os CampoPreenchido vinculados aos slides.
    4. Exclui fisicamente os registros em apresentacao.slide.
    Não executa commit (permite composição dentro da transação do chamador).
    """
    ids = [int(sid) for sid in (slide_ids or []) if sid is not None]
    if not ids:
        return 0

    campo_ids = [
        cid for (cid,) in db.session.query(CampoPreenchido.id)
        .filter(CampoPreenchido.slide_id.in_(ids))
        .all()
    ]
    if campo_ids:
        (
            CampoPreenchido.query
            .filter(CampoPreenchido.campo_origem_id.in_(campo_ids))
            .update({CampoPreenchido.campo_origem_id: None}, synchronize_session=False)
        )

    SlotFlexivel.query.filter(SlotFlexivel.slide_id.in_(ids)).delete(synchronize_session=False)
    CampoPreenchido.query.filter(CampoPreenchido.slide_id.in_(ids)).delete(synchronize_session=False)
    removidos = Slide.query.filter(Slide.id.in_(ids)).delete(synchronize_session=False)
    db.session.flush()
    return removidos

VALID_GRID_9 = {
    'top-left', 'top-center', 'top-right',
    'middle-left', 'middle-center', 'middle-right',
    'bottom-left', 'bottom-center', 'bottom-right'
}
VALID_SLOTS_6 = {
    'top-left', 'top-center', 'top-right',
    'bottom-left', 'bottom-center', 'bottom-right'
}

VALID_PREMIOS_GRIDS = ('2x2', '3x2', '4x2', '5x3', '5x4')
MAX_PREMIOS_MARCOS = 20
MAX_APRES_CONQUISTAS = 6

NOMES_TEMPLATES_PADRAO = {
    'capa': 'Capa / Abertura',
    'imagem_texto': 'Imagem + Texto',
    'indicadores': 'Indicadores Socioeconômicos',
    'grafico': 'Gráfico de Dados',
    'mapa': 'Mapa de Barueri',
    'video': 'Vídeo Institucional',
    'apresentador': 'Apresentador / Bio',
    'encerramento': 'Encerramento',
    'modulos_pilares': 'Módulos e Pilares',
    'premios_marcos': 'Prêmios e Reconhecimentos',
}


def persistir_lista_slides(slides_data, apresentacao_id=None, projeto_id=None):
    """
    Persiste uma lista ordenada de slides (payload JSON do editor) na tabela
    apresentacao.slide e seus respectivos campos na tabela apresentacao.campo_preenchido.
    Deve receber exatamente um entre apresentacao_id ou projeto_id.
    """
    if (apresentacao_id is None and projeto_id is None) or (apresentacao_id is not None and projeto_id is not None):
        raise ValueError("Informe exatamente um vínculo: apresentacao_id OU projeto_id.")

    templates_por_codigo = {t.codigo: t for t in Templates.query.all()}

    for idx, item in enumerate(slides_data or [], start=1):
        codigo_template = item.get('template') or 'capa'
        template = templates_por_codigo.get(codigo_template)
        if not template and codigo_template in NOMES_TEMPLATES_PADRAO:
            template = Templates(
                nome=NOMES_TEMPLATES_PADRAO[codigo_template],
                codigo=codigo_template,
                descricao='Template institucional'
            )
            db.session.add(template)
            db.session.flush()
            templates_por_codigo[codigo_template] = template
        if not template:
            template = templates_por_codigo.get('capa') or Templates.query.first()

        default_align = 'center' if (codigo_template == 'grafico' and not (item.get('subtitulo') or '').strip()) else 'left'
        alinhamento = item.get('alinhamentoTexto') or item.get('alinhamento_texto') or default_align
        if alinhamento not in ('left', 'center', 'right', 'justify'):
            alinhamento = default_align

        filtro_fundo = item.get('filtroFundo') or item.get('filtro_fundo') or 'nenhum'
        if filtro_fundo not in ('nenhum', 'escurecer_25', 'escurecer_50', 'escurecer_75', 'clarear_50', 'clarear_75', 'borrar', 'escurecer_borrar', 'escurecer'):
            filtro_fundo = 'nenhum'

        estilo_fundo = 'full_scrim' if (item.get('bgCapa') or item.get('bgGeral')) else 'contained'
        cabecalho_ativo = bool(item.get('logos'))

        slide = Slide(
            apresentacao_id=apresentacao_id,
            projeto_id=projeto_id,
            template_id=template.id,
            ordem=idx,
            alinhamento_texto=alinhamento,
            filtro_fundo=filtro_fundo,
            estilo_fundo=estilo_fundo,
            cabecalho_ativo=cabecalho_ativo,
        )
        db.session.add(slide)
        db.session.flush()

        pos_titulo = item.get('posTitulo') or ''
        pos_texto = item.get('posTexto') or ''
        pos_imagem = item.get('posImagem') or ''
        if codigo_template == 'video':
            default_logos_pos = 'bottom-right'
        elif codigo_template == 'encerramento':
            default_logos_pos = 'bottom-center'
        elif codigo_template == 'imagem_texto' and (item.get('itLayout') or 'topo') == 'topo':
            default_logos_pos = 'top-right'
        else:
            default_logos_pos = 'top-left'
        default_ods_pos = 'bottom-right' if (codigo_template == 'imagem_texto' and (item.get('itLayout') or 'topo') == 'topo') else 'top-right'
        default_qr_pos = 'top-right' if codigo_template == 'apresentador' else 'bottom-right'
        pos_logos = item.get('posLogos') or default_logos_pos
        pos_ods = item.get('posOds') or default_ods_pos
        pos_qr = item.get('posQr') or default_qr_pos

        pos_titulo = pos_titulo if pos_titulo in VALID_GRID_9 else ''
        pos_texto = pos_texto if pos_texto in VALID_GRID_9 else ''
        pos_imagem = pos_imagem if pos_imagem in VALID_GRID_9 else ''
        pos_logos = pos_logos if pos_logos in VALID_SLOTS_6 else default_logos_pos
        pos_ods = pos_ods if pos_ods in VALID_SLOTS_6 else default_ods_pos
        pos_qr = pos_qr if pos_qr in VALID_SLOTS_6 else default_qr_pos

        # Persiste elementos sobrepostos na tabela relacional apresentacao.slot_flexivel
        if item.get('ods') and item.get('odsNums'):
            db.session.add(SlotFlexivel(
                slide_id=slide.id,
                tipo_elemento='ods',
                posicao_matriz=pos_ods,
                config_json={'arranjo': 'linha', 'selos': item.get('odsNums') or []}
            ))
        if item.get('qr') and (item.get('qrLink') or item.get('qrTexto')):
            db.session.add(SlotFlexivel(
                slide_id=slide.id,
                tipo_elemento='qrcode',
                posicao_matriz=pos_qr,
                config_json={
                    'url': item.get('qrLink', ''),
                    'texto': item.get('qrTexto', ''),
                }
            ))
        if item.get('logos'):
            db.session.add(SlotFlexivel(
                slide_id=slide.id,
                tipo_elemento='logo',
                posicao_matriz=pos_logos,
                config_json={'logos': item.get('logos') or ['barueri']}
            ))

        video_layout = item.get('videoLayout') or item.get('videoModo') or 'fullscreen'
        if video_layout not in ('fullscreen', 'smartphone', 'rodape_branco'):
            video_layout = 'fullscreen'

        def _parse_bool_flag(raw_val, default=False):
            if raw_val is None:
                return default
            if isinstance(raw_val, bool):
                return raw_val
            return str(raw_val).strip().lower() in ('true', '1', 'yes', 'sim')

        chart_mostrar_valores = _parse_bool_flag(item.get('chartMostrarValores'), default=True)
        chart_multicor = _parse_bool_flag(item.get('chartMulticor'), default=False)
        mapa_tela_cheia = _parse_bool_flag(item.get('mapaTelaCheia'), default=False)
        mp_faixa_nitida = _parse_bool_flag(item.get('mpFaixaNitida'), default=False)

        premios_grid = str(item.get('premiosGrid') or '3x2').strip()
        if premios_grid not in VALID_PREMIOS_GRIDS:
            premios_grid = '3x2'
        raw_apres_conq = item.get('apresConquistas')
        raw_premios = item.get('premiosMarcos')

        campos_para_salvar = {
            'titulo': item.get('titulo', ''),
            'subtitulo': item.get('subtitulo', ''),
            'tamanhoTitulo': item.get('tamanhoTitulo'),
            'tamanhoSubtitulo': item.get('tamanhoSubtitulo'),
            'corTitulo': item.get('corTitulo'),
            'corSubtitulo': item.get('corSubtitulo'),
            'corFundo': item.get('corFundo', '#ffffff'),
            'alinhamentoTexto': alinhamento,
            'filtroFundo': filtro_fundo,
            'capaTipo': item.get('capaTipo', 'geral'),
            'capaBandeiras': 'true' if item.get('capaBandeiras') else 'false',
            'capaKicker': item.get('capaKicker', ''),
            'capaDestaque': item.get('capaDestaque', ''),
            'capaDivisorIcone': item.get('capaDivisorIcone', 'bi-lightbulb'),
            'posTitulo': pos_titulo,
            'posTexto': pos_texto,
            'posImagem': pos_imagem,
            'posLogos': pos_logos,
            'posOds': pos_ods,
            'posQr': pos_qr,
            'ods': 'true' if item.get('ods') else 'false',
            'odsNums': json.dumps(item.get('odsNums') or []) if item.get('odsNums') is not None else None,
            'qr': 'true' if item.get('qr') else 'false',
            'qrLink': item.get('qrLink', ''),
            'qrTexto': item.get('qrTexto', ''),
            'logos': json.dumps(item.get('logos') or ['barueri']) if item.get('logos') is not None else None,
            'customLogoImg': item.get('customLogoImg'),
            'bgCapa': item.get('bgCapa') or item.get('bgGeral'),
            'imgTexto': item.get('imgTexto'),
            'itLayout': item.get('itLayout', 'topo'),
            'itFaixaCor': item.get('itFaixaCor'),
            'itFaixaImg': item.get('itFaixaImg'),
            'itImgRadius': item.get('itImgRadius', '12px'),
            'itMidiaTipo': item.get('itMidiaTipo', 'imagem'),
            'itVideoUrl': item.get('itVideoUrl', ''),
            'videoUrl': item.get('videoUrl', ''),
            'videoLayout': video_layout,
            'chartType': item.get('chartType', 'line'),
            'chartIndicador': item.get('chartIndicador'),
            'chartFonte': item.get('chartFonte', 'manual'),
            'chartCor': item.get('chartCor'),
            'chartNota': item.get('chartNota', ''),
            'chartUnidade': item.get('chartUnidade', ''),
            'chartMostrarValores': 'true' if chart_mostrar_valores else 'false',
            'chartMulticor': 'true' if chart_multicor else 'false',
            'chartDadosManuais': json.dumps(item.get('chartDadosManuais')) if item.get('chartDadosManuais') is not None else None,
            'periodo': item.get('periodo', 'Últimos 12 meses'),
            'indicadores': json.dumps(item.get('indicadores') or []) if item.get('indicadores') is not None else None,
            'indFonte': item.get('indFonte', ''),
            'mapaTipo': item.get('mapaTipo', 'barueri'),
            'mapaModo': 'imagem',
            'mapaImagem': item.get('mapaImagem', ''),
            'mapaTelaCheia': 'true' if mapa_tela_cheia else 'false',
            'mapaHeaderCor': item.get('mapaHeaderCor'),
            'mapaHeaderImg': item.get('mapaHeaderImg'),
            'mapaPins': json.dumps(item.get('mapaPins') or []) if item.get('mapaPins') is not None else None,
            'mp_estilo': item.get('mp_estilo', 'linha_tempo'),
            'mp_qtd_itens': item.get('mp_qtd_itens', 3),
            'mp_fonte': item.get('mp_fonte'),
            'mp_imagem': item.get('mp_imagem'),
            'mpLateralCor': item.get('mpLateralCor'),
            'mp_icones': json.dumps(item.get('mp_icones') or []) if item.get('mp_icones') is not None else None,
            'mpFaixaNitida': 'true' if mp_faixa_nitida else 'false',
            'pilar_1_titulo': item.get('pilar_1_titulo'),
            'pilar_1_texto': item.get('pilar_1_texto'),
            'pilar_2_titulo': item.get('pilar_2_titulo'),
            'pilar_2_texto': item.get('pilar_2_texto'),
            'pilar_3_titulo': item.get('pilar_3_titulo'),
            'pilar_3_texto': item.get('pilar_3_texto'),
            'pilar_4_titulo': item.get('pilar_4_titulo'),
            'pilar_4_texto': item.get('pilar_4_texto'),
            'pilar_5_titulo': item.get('pilar_5_titulo'),
            'pilar_5_texto': item.get('pilar_5_texto'),
            'encNome': item.get('encNome', ''),
            'encCargo': item.get('encCargo', ''),
            'encEmail': item.get('encEmail'),
            'encTelefone': item.get('encTelefone'),
            'encSite': item.get('encSite'),
            'encContatoCor': item.get('encContatoCor', '#0C2E4E'),
            'encMostrarIcones': 'true' if item.get('encMostrarIcones', True) else 'false',
            'indMostrarIcones': 'true' if item.get('indMostrarIcones', True) else 'false',
            'fonteTitulo': item.get('fonteTitulo', 'Montserrat'),
            'fonteSubtitulo': item.get('fonteSubtitulo', 'Inter'),
            'apresCargo': item.get('apresCargo'),
            'apresSecretaria': item.get('apresSecretaria'),
            'apresFoto': item.get('apresFoto'),
            'apresPrefixo': item.get('apresPrefixo', ''),
            'apresConquistas': json.dumps((raw_apres_conq if isinstance(raw_apres_conq, list) else [])[:MAX_APRES_CONQUISTAS]) if raw_apres_conq is not None else None,
            'premiosMarcos': json.dumps((raw_premios if isinstance(raw_premios, list) else [])[:MAX_PREMIOS_MARCOS]) if raw_premios is not None else None,
            'premiosHeaderCor': item.get('premiosHeaderCor'),
            'premiosHeaderImg': item.get('premiosHeaderImg'),
            'premiosGrid': premios_grid,
            'projeto_origem_id': item.get('projeto_origem_id'),
            'projeto_origem_nome': item.get('projeto_origem_nome'),
            'projeto_origem_ordem': item.get('projeto_origem_ordem'),
        }

        origens_campos = item.get('origens_campos') or {}
        for chave, valor in campos_para_salvar.items():
            if valor is not None:
                origem_id = origens_campos.get(chave)
                cor_campo = item.get('corTitulo') if chave == 'titulo' else (item.get('corSubtitulo') if chave == 'subtitulo' else None)
                tam_campo = str(item.get('tamanhoTitulo')) if chave == 'titulo' and item.get('tamanhoTitulo') else (str(item.get('tamanhoSubtitulo')) if chave == 'subtitulo' and item.get('tamanhoSubtitulo') else None)
                fonte_campo = (item.get('fonteTitulo') or 'Montserrat') if chave == 'titulo' else ((item.get('fonteSubtitulo') or 'Inter') if chave == 'subtitulo' else None)
                db.session.add(CampoPreenchido(
                    slide_id=slide.id,
                    chave_campo=chave,
                    valor_manual=str(valor),
                    campo_origem_id=origem_id if isinstance(origem_id, int) else None,
                    cor_texto=cor_campo,
                    tamanho_texto=tam_campo,
                    fonte=fonte_campo,
                ))


def serializar_slides_kit_projeto(projeto, slides_mestres):
    """
    Serializa os slides mestres de um Projeto do CIT para o formato exato esperado
    pelo Editor de Slides, pelo Player Público e pela API de importação de Kits.
    Compatível tanto com slides ingeridos pelo script 08_ingestao_portal_sit.py quanto
    com slides já personalizados e salvos pelo editor.
    """
    slides_formatados = []

    for idx, s in enumerate(slides_mestres, start=1):
        tpl_cod = s.template_usado.codigo if s.template_usado else 'capa'
        slide_obj = {
            'id': s.ordem or idx,
            'slide_id': s.id,
            'template': tpl_cod,
            'template_nome': s.template_usado.nome if s.template_usado else 'Slide Oficial',
            'titulo': '',
            'subtitulo': '',
            'tamanhoTitulo': 4.0,
            'tamanhoSubtitulo': 1.8,
            'corTitulo': '#0f172a',
            'corSubtitulo': '#64748b',
            'corFundo': '#ffffff',
            'alinhamentoTexto': s.alinhamento_texto or ('center' if tpl_cod == 'grafico' else 'left'),
            'filtroFundo': s.filtro_fundo or ('escurecer_50' if tpl_cod == 'capa' and projeto.foto_url else 'nenhum'),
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
            'ods': bool(projeto.ods_vinculados),
            'odsNums': [str(x) for x in (projeto.ods_vinculados or [])],
            'qr': False,
            'qrLink': '',
            'qrTexto': '',
            'bgCapa': projeto.foto_url or None,
            'bgGeral': projeto.foto_url or None,
            'imgTexto': projeto.foto_url or None,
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
            'indFonte': f'Fonte: {projeto.secretaria_principal or "Base SIT Barueri"}',
            'mapaTipo': 'barueri',
            'mapaModo': 'imagem',
            'mapaImagem': '',
            'mapaTelaCheia': False,
            'mapaHeaderCor': None,
            'mapaHeaderImg': None,
            'mapaPins': [],
            'mp_estilo': 'linha_tempo',
            'mp_qtd_itens': 3,
            'mp_fonte': f'Fonte: {projeto.secretaria_principal or "Prefeitura Municipal de Barueri"}',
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
            'apresSecretaria': projeto.secretaria_principal or 'Secretaria de Inovação e Tecnologia (SIT)',
            'apresFoto': None,
            'apresPrefixo': '',
            'apresConquistas': [],
            'premiosMarcos': [],
            'premiosHeaderCor': None,
            'premiosHeaderImg': None,
            'premiosGrid': '3x2',
            'origens_campos': {},
            'projeto_origem_id': projeto.id,
            'projeto_origem_nome': projeto.nome,
            'projeto_origem_ordem': s.ordem or idx,
        }

        campos_map = {c.chave_campo: c.valor_manual for c in s.campos}

        # Carrega campos estruturados do editor caso já tenham sido editados
        for campo in s.campos:
            k = campo.chave_campo
            val = campo.valor_manual
            if k in ('ods', 'qr', 'capaBandeiras', 'encMostrarIcones', 'indMostrarIcones', 'chartMostrarValores', 'chartMulticor', 'mapaTelaCheia', 'mpFaixaNitida'):
                if val is None:
                    slide_obj[k] = k in ('encMostrarIcones', 'indMostrarIcones', 'chartMostrarValores')
                else:
                    slide_obj[k] = str(val).strip().lower() in ('true', '1')
            elif k == 'videoLayout':
                slide_obj['videoLayout'] = val if val in ('fullscreen', 'smartphone', 'rodape_branco') else 'fullscreen'
            elif k == 'premiosGrid':
                slide_obj['premiosGrid'] = val if val in VALID_PREMIOS_GRIDS else '3x2'
            elif k in ('bgCapa', 'bgGeral', 'imagem_fundo'):
                if val:
                    slide_obj['bgCapa'] = val
                    slide_obj['bgGeral'] = val
                    if k == 'imagem_fundo' and not campos_map.get('imgTexto'):
                        slide_obj['imgTexto'] = val
            elif k in ('tamanhoTitulo', 'tamanhoSubtitulo'):
                try:
                    slide_obj[k] = float(val) if val else (4.0 if k == 'tamanhoTitulo' else 1.8)
                except (ValueError, TypeError):
                    pass
            elif k in ('logos', 'odsNums', 'indicadores', 'mapaPins', 'apresConquistas', 'premiosMarcos', 'mp_icones'):
                try:
                    parsed = json.loads(val) if val else []
                    if isinstance(parsed, list):
                        if k == 'premiosMarcos':
                            parsed = parsed[:MAX_PREMIOS_MARCOS]
                        elif k == 'apresConquistas':
                            parsed = parsed[:MAX_APRES_CONQUISTAS]
                        slide_obj[k] = parsed
                except Exception:
                    pass
            elif k == 'mp_qtd_itens':
                try:
                    slide_obj['mp_qtd_itens'] = max(1, min(5, int(val)))
                except (ValueError, TypeError):
                    pass
            elif k == 'chartDadosManuais':
                try:
                    slide_obj['chartDadosManuais'] = json.loads(val) if val else None
                except Exception:
                    pass
            elif k == 'chartIndicador':
                try:
                    slide_obj['chartIndicador'] = int(val) if val else 1
                except (ValueError, TypeError):
                    pass
            elif not k.startswith('card_rotulo_') and not k.startswith('card_metrica_'):
                slide_obj[k] = val

        # Defaults institucionais para slides ingeridos
        if not slide_obj['titulo']:
            slide_obj['titulo'] = projeto.nome
        if not slide_obj['subtitulo'] and tpl_cod == 'capa' and slide_obj.get('capaTipo', 'geral') != 'divisor':
            slide_obj['subtitulo'] = projeto.resumo or f'Iniciativa da {projeto.secretaria_principal}'

        # Mapeia card_rotulo_i / card_metrica_i (formato da ingestão SIT) para indicadores[]
        if tpl_cod == 'indicadores' and not slide_obj['indicadores']:
            indicadores_lista = []
            icones_padrao = ['bi-graph-up', 'bi-check2-circle', 'bi-people', 'bi-shield-check', 'bi-star', 'bi-lightning']
            cores_padrao = ['#0052ff', '#10b981', '#6366f1', '#f59e0b', '#06b6d4', '#ec4899']

            for i in range(1, 7):
                rotulo = campos_map.get(f'card_rotulo_{i}')
                metrica = campos_map.get(f'card_metrica_{i}')
                if rotulo or metrica:
                    indicadores_lista.append({
                        'nome': rotulo or f'Métrica {i}',
                        'valor': metrica or '',
                        'icone': icones_padrao[(i - 1) % len(icones_padrao)],
                        'cor': cores_padrao[(i - 1) % len(cores_padrao)]
                    })

            if not indicadores_lista and projeto.destaques:
                for idx_d, dest in enumerate(projeto.destaques[:4], start=1):
                    indicadores_lista.append({
                        'nome': dest,
                        'valor': 'Oficial',
                        'icone': icones_padrao[(idx_d - 1) % len(icones_padrao)],
                        'cor': cores_padrao[(idx_d - 1) % len(cores_padrao)]
                    })

            slide_obj['indicadores'] = indicadores_lista

        slides_formatados.append(slide_obj)

    # Garante fallback de 3 slides editáveis caso algum projeto cadastrado manualmente não tenha slides ainda
    if not slides_formatados:
        slides_formatados = [
            {
                'id': 1,
                'template': 'capa',
                'template_nome': 'Capa / Abertura',
                'titulo': projeto.nome,
                'subtitulo': projeto.resumo or f'Iniciativa da {projeto.secretaria_principal or "Prefeitura de Barueri"}',
                'tamanhoTitulo': 4.0,
                'tamanhoSubtitulo': 1.8,
                'corTitulo': '#ffffff',
                'corSubtitulo': '#e2e8f0',
                'corFundo': '#0c2e4e',
                'filtroFundo': 'nenhum',
                'posLogos': 'top-left',
                'posOds': 'top-right',
                'posQr': 'bottom-right',
                'logos': ['barueri', 'sit'],
                'ods': bool(projeto.ods_vinculados),
                'odsNums': [str(x) for x in (projeto.ods_vinculados or [])],
                'qr': False,
                'qrLink': '',
                'qrTexto': '',
                'bgCapa': projeto.foto_url or None,
                'bgGeral': projeto.foto_url or None,
                'videoLayout': 'fullscreen',
                'chartNota': '',
                'chartUnidade': '',
                'chartMostrarValores': True,
                'chartMulticor': False,
                'mapaTelaCheia': False,
                'projeto_origem_id': projeto.id,
                'projeto_origem_nome': projeto.nome,
            }
        ]

    return slides_formatados
