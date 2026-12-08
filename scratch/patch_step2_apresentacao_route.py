# -*- coding: utf-8 -*-
import os

path = os.path.join("app", "routes", "apresentacao.py")
with open(path, "r", encoding="utf-8") as f:
    code = f.read()

# 1. Update tpl checks in criar_apresentacao
code = code.replace(
    "if tpl_arg in ('capa', 'indicadores', 'grafico', 'imagem_texto', 'mapa', 'encerramento'):",
    "if tpl_arg in ('capa', 'indicadores', 'grafico', 'imagem_texto', 'mapa', 'encerramento', 'video'):"
)
code = code.replace(
    "if tpl_escolhido not in ('capa', 'indicadores', 'grafico', 'imagem_texto', 'mapa', 'encerramento'):",
    "if tpl_escolhido not in ('capa', 'indicadores', 'grafico', 'imagem_texto', 'mapa', 'encerramento', 'video'):"
)

# 2. Update subtitulos_padrao
old_sub = "'mapa': 'Mapeamento territorial e indicadores por região.', 'encerramento': 'Juntos construindo uma cidade cada vez mais inteligente, humana e sustentável.'"
new_sub = "'mapa': 'Mapeamento territorial e indicadores por região.', 'encerramento': 'Juntos construindo uma cidade cada vez mais inteligente, humana e sustentável.', 'video': 'Exibição de vídeo institucional em tela cheia.'"
code = code.replace(old_sub, new_sub)

# 3. Add video initial fields
old_enc_init = """            elif tpl_escolhido == 'encerramento':
                campos_iniciais.extend([
                    CampoPreenchido(slide_id=slide_inicial.id, chave_campo='encEmail', valor_manual='contato@barueri.sp.gov.br'),
                    CampoPreenchido(slide_id=slide_inicial.id, chave_campo='encTelefone', valor_manual='(11) 4199-8000'),
                    CampoPreenchido(slide_id=slide_inicial.id, chave_campo='encSite', valor_manual='www.barueri.sp.gov.br')
                ])"""

new_enc_init = """            elif tpl_escolhido == 'encerramento':
                campos_iniciais.extend([
                    CampoPreenchido(slide_id=slide_inicial.id, chave_campo='encEmail', valor_manual='contato@barueri.sp.gov.br'),
                    CampoPreenchido(slide_id=slide_inicial.id, chave_campo='encTelefone', valor_manual='(11) 4199-8000'),
                    CampoPreenchido(slide_id=slide_inicial.id, chave_campo='encSite', valor_manual='www.barueri.sp.gov.br')
                ])
            elif tpl_escolhido == 'video':
                campos_iniciais.append(
                    CampoPreenchido(slide_id=slide_inicial.id, chave_campo='videoUrl', valor_manual='https://www.youtube.com/watch?v=ScMzIvxBSi4')
                )"""
code = code.replace(old_enc_init, new_enc_init)

# 4. In salvar_apresentacao: auto-create template if not exists
old_tpl_lookup = """            if not template and codigo_template in ('encerramento', 'mapa'):
                template = Templates(nome='Encerramento' if codigo_template == 'encerramento' else 'Mapa Interativo', codigo=codigo_template, descricao='Template institucional')
                db.session.add(template)
                db.session.flush()"""

new_tpl_lookup = """            if not template and codigo_template in ('encerramento', 'mapa', 'video'):
                nome_tpl = 'Vídeo Institucional' if codigo_template == 'video' else ('Encerramento' if codigo_template == 'encerramento' else 'Mapa Interativo')
                template = Templates(nome=nome_tpl, codigo=codigo_template, descricao='Template institucional')
                db.session.add(template)
                db.session.flush()"""
code = code.replace(old_tpl_lookup, new_tpl_lookup)

# 5. In campos_para_salvar: add videoUrl
old_save_dict = """                'encSite': item.get('encSite')
            }"""

new_save_dict = """                'encSite': item.get('encSite'),
                'videoUrl': item.get('videoUrl')
            }"""
code = code.replace(old_save_dict, new_save_dict)

# 6. In editar_apresentacao: default slide_dict
old_slide_dict = """            'encSite': 'www.barueri.sp.gov.br',
            'origens_campos': {}"""

new_slide_dict = """            'encSite': 'www.barueri.sp.gov.br',
            'videoUrl': '',
            'origens_campos': {}"""
code = code.replace(old_slide_dict, new_slide_dict)

# 7. In editar_apresentacao: tpl_query
code = code.replace(
    "if tpl_query in ('capa', 'indicadores', 'grafico', 'imagem_texto', 'mapa', 'encerramento') and len(slides_iniciais) == 1:",
    "if tpl_query in ('capa', 'indicadores', 'grafico', 'imagem_texto', 'mapa', 'encerramento', 'video') and len(slides_iniciais) == 1:"
)

with open(path, "w", encoding="utf-8") as f:
    f.write(code)

print("app/routes/apresentacao.py updated successfully!")
