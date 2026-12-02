# -*- coding: utf-8 -*-
import os

# 1. Update app/forms.py
forms_path = os.path.join("app", "forms.py")
with open(forms_path, "r", encoding="utf-8") as f:
    forms_code = f.read()

old_choices = """    template_inicial = SelectField('Template do Primeiro Slide', choices=[
        ('capa', 'Slide de Capa Oficial'),
        ('indicadores', 'Indicadores & Métricas'),
        ('grafico', 'Gráficos com Chart.js'),
        ('imagem_texto', 'Imagem + Texto'),
        ('mapa', 'Mapa Interativo'), ('encerramento', 'Slide de Encerramento')
    ], default='capa')"""

new_choices = """    template_inicial = SelectField('Template do Primeiro Slide', choices=[
        ('capa', 'Slide de Capa Oficial'),
        ('indicadores', 'Indicadores & Métricas'),
        ('grafico', 'Gráficos com Chart.js'),
        ('imagem_texto', 'Imagem + Texto'),
        ('mapa', 'Mapa Interativo'),
        ('video', 'Vídeo em Tela Cheia'),
        ('encerramento', 'Slide de Encerramento')
    ], default='capa')"""

if old_choices in forms_code:
    forms_code = forms_code.replace(old_choices, new_choices, 1)
    with open(forms_path, "w", encoding="utf-8") as f:
        f.write(forms_code)
    print("forms.py updated successfully!")
else:
    print("WARNING: exact old_choices not found in forms.py")
