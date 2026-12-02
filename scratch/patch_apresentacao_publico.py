import sys

source_path = r"C:\Users\Pichau\Downloads\TCC-20260902T233148Z-1-001\TCC\conecta_barueri\app\routes\apresentacao.py"
with open(source_path, "r", encoding="utf-8") as f:
    content = f.read()

# Add carregar_slides_apresentacao and visualizar_publico
helper_code = '''def carregar_slides_apresentacao(apresentacao):
    """
    Recupera e serializa todos os slides e campos preenchidos de uma apresentação
    no formato estruturado compatível com o editor e com o player de apresentação público.
    """
    slides_query = Slide.query.filter_by(apresentacao_id=apresentacao.id).order_by(Slide.ordem.asc()).all()
    slides_iniciais = []

    for slide in slides_query:
        slide_dict = {
            'id': slide.ordem,
            'template': slide.template_usado.codigo if slide.template_usado else 'capa',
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
            'videoUrl': '',
            'chartType': 'line',
            'chartIndicador': 1,
            'periodo': 'Últimos 12 meses',
            'indicadores': [],
            'mapaTipo': 'barueri',
            'mapaPins': [],
            'mp_estilo': 'linha_tempo',
            'mp_qtd_itens': 5,
            'mp_fonte': '¹Fonte: IBGE População estimada em 2020. ²Fonte: SEADE - PIB Per Capita (2015). ³Fonte: Atlas do Desenvolvimento Humano no Brasil. IDHM: Índice de Desenvolvimento Humano Municipal',
            'mp_imagem': '',
            'mp_icones': ['bi-person-fill', 'bi-globe2', 'bi-currency-dollar', 'bi-heart-fill', 'bi-award-fill'],
            'pilar_1_titulo': 'População¹',
            'pilar_1_texto': '297 Mil pessoas',
            'pilar_2_titulo': 'Área¹',
            'pilar_2_texto': '65,701 km²',
            'pilar_3_titulo': '15º PIB do País ²',
            'pilar_3_texto': 'R$ 58 Bilhões',
            'pilar_4_titulo': 'IDHM³',
            'pilar_4_texto': '0,786 Alto',
            'pilar_5_titulo': 'FIRJAN',
            'pilar_5_texto': '0,8529 42º do Estado',
            'encEmail': 'contato@barueri.sp.gov.br',
            'encTelefone': '(11) 4199-8000',
            'encSite': 'www.barueri.sp.gov.br',
            'apresCargo': 'Secretário Municipal',
            'apresSecretaria': 'Secretaria de Inovação e Tecnologia (SIT)',
            'apresFoto': None,
            'apresConquistas': ['+27 anos na política', 'Criador do Barueri sem Papel', '+20 prêmios', '1º Secretário do Metaverso'],
            'premiosMarcos': [],
            'origens_campos': {}
        }

        for campo in slide.campos:
            val = campo.valor_manual
            if campo.campo_origem_id:
                slide_dict['origens_campos'][campo.chave_campo] = campo.campo_origem_id
            if campo.chave_campo in ('ods', 'qr'):
                slide_dict[campo.chave_campo] = (val == 'true')
            elif campo.chave_campo in ('bgCapa', 'bgGeral'):
                slide_dict['bgCapa'] = val
                slide_dict['bgGeral'] = val
            elif campo.chave_campo in ('tamanhoTitulo', 'tamanhoSubtitulo'):
                try:
                    slide_dict[campo.chave_campo] = float(val) if val else (4.0 if campo.chave_campo == 'tamanhoTitulo' else 1.8)
                except (ValueError, TypeError):
                    slide_dict[campo.chave_campo] = 4.0 if campo.chave_campo == 'tamanhoTitulo' else 1.8
            elif campo.chave_campo in ('logos', 'odsNums', 'indicadores', 'mapaPins', 'apresConquistas', 'premiosMarcos'):
                try:
                    slide_dict[campo.chave_campo] = json.loads(val) if val else []
                except Exception:
                    slide_dict[campo.chave_campo] = []
            elif campo.chave_campo == 'mp_qtd_itens':
                try:
                    slide_dict['mp_qtd_itens'] = int(val) if val else 5
                except (ValueError, TypeError):
                    slide_dict['mp_qtd_itens'] = 5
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
            'logos': ['barueri'],
            'customLogoImg': None,
            'ods': True,
            'odsNums': ['11'],
            'qr': False,
            'qrLink': '',
            'bgCapa': None,
            'imgTexto': None,
            'chartType': 'line',
            'chartIndicador': 1,
            'periodo': 'Últimos 12 meses',
            'indicadores': [],
            'mapaTipo': 'barueri',
            'mapaPins': []
        }]

    return slides_iniciais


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
        slides_iniciais=slides_data
    )
'''

# We need to import cache as well
old_import = "from app import db"
new_import = "from app import db, cache"

assert old_import in content, "old_import not found"
content = content.replace(old_import, new_import, 1)

# Invalidate cache_key in salvar_apresentacao
old_salvar = """        limpar_cache_pastas_usuario(current_user.id)
        if apresentacao.pasta:
            limpar_cache_pastas_usuario(apresentacao.pasta.usuario_id)

        return jsonify({"""

new_salvar = """        limpar_cache_pastas_usuario(current_user.id)
        if apresentacao.pasta:
            limpar_cache_pastas_usuario(apresentacao.pasta.usuario_id)
        cache.delete(f"apresentacao_publica_{apresentacao.id}")

        return jsonify({"""

assert old_salvar in content, "old_salvar not found"
content = content.replace(old_salvar, new_salvar, 1)

# Invalidate in deletar_apresentacao
old_deletar = """        limpar_cache_pastas_usuario(dono_id)
        limpar_cache_pastas_usuario(current_user.id)

        if request.is_json:"""

new_deletar = """        limpar_cache_pastas_usuario(dono_id)
        limpar_cache_pastas_usuario(current_user.id)
        cache.delete(f"apresentacao_publica_{id}")

        if request.is_json:"""

assert old_deletar in content, "old_deletar not found"
content = content.replace(old_deletar, new_deletar, 1)

# Replace the inner body of editar_apresentacao to use carregar_slides_apresentacao
target_str = """@apresentacao_bp.route('/apresentacao/editar/<int:id>')
@login_required
def editar_apresentacao(id):
    \"\"\"
    Restaura uma apresentação previamente salva no banco para edição no editor.
    \"\"\"
    apresentacao = db.session.get(Apresentacao, id)
    if not apresentacao:
        abort(404)

    # Recupera os slides na ordem correta
    slides_query = Slide.query.filter_by(apresentacao_id=apresentacao.id).order_by(Slide.ordem.asc()).all()
    slides_iniciais = []"""

replacement_str = helper_code + "\n\n" + """@apresentacao_bp.route('/apresentacao/editar/<int:id>')
@login_required
def editar_apresentacao(id):
    \"\"\"
    Restaura uma apresentação previamente salva no banco para edição no editor.
    \"\"\"
    apresentacao = db.session.get(Apresentacao, id)
    if not apresentacao:
        abort(404)

    slides_iniciais = carregar_slides_apresentacao(apresentacao)"""

assert target_str in content, "target_str not found"
start_idx = content.find(target_str)
end_marker = "tpl_query = (request.args.get('template') or '').strip()"
end_idx = content.find(end_marker, start_idx)

assert start_idx != -1 and end_idx != -1, "slice bounds not found"

content = content[:start_idx] + replacement_str + "\n\n    " + content[end_idx:]

with open(source_path, "w", encoding="utf-8") as f:
    f.write(content)

print("apresentacao.py patched with public viewer route and helper successfully!")
