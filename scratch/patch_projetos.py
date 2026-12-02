import sys

source_path = r"C:\Users\Pichau\Downloads\TCC-20260902T233148Z-1-001\TCC\conecta_barueri\app\routes\projetos.py"
with open(source_path, "r", encoding="utf-8") as f:
    content = f.read()

# Replace header imports
old_import = """import json
from flask import Blueprint, render_template, request, redirect, url_for, flash, jsonify
from flask_login import login_required, current_user
from app import db
from app.models import Pasta, Projeto, Apresentacao, Slide, CampoPreenchido, Templates"""

new_import = """import json
from datetime import datetime
from flask import Blueprint, render_template, request, redirect, url_for, flash, jsonify
from flask_login import login_required, current_user
from app import db
from app.models import Pasta, Projeto, Apresentacao, Slide, CampoPreenchido, Templates
from app.services.cache_service import (
    DictObject,
    obter_pastas_usuario_cacheadas,
    limpar_cache_pastas_usuario
)"""

assert old_import in content, "old_import not found"
content = content.replace(old_import, new_import, 1)

# Replace def projetos()
old_projetos = """@projetos_bp.route('/pastas')
@projetos_bp.route('/projetos')
@login_required
def projetos():
    \"\"\"
    Rota principal de Pastas (antiga 'Projetos') e listagem de apresentações salvas.
    Usuários gerenciam suas pastas de trabalho e suas apresentações.
    \"\"\"
    if getattr(current_user, 'admin', False):
        pastas_usuario = Pasta.query.order_by(Pasta.nome.asc()).all()
    else:
        pastas_usuario = Pasta.query.filter_by(usuario_id=current_user.id).order_by(Pasta.nome.asc()).all()

    pasta_ids = [p.id for p in pastas_usuario]
    if pasta_ids:
        apresentacoes = Apresentacao.query.filter(
            Apresentacao.pasta_id.in_(pasta_ids)
        ).order_by(Apresentacao.data_criacao.desc()).all()
    else:
        apresentacoes = []

    return render_template(
        'admin/admin_projetos.html',
        apresentacoes=apresentacoes,
        pastas=pastas_usuario,
        projetos=pastas_usuario  # Compatibilidade com templates existentes
    )"""

new_projetos = """@projetos_bp.route('/pastas')
@projetos_bp.route('/projetos')
@login_required
def projetos():
    \"\"\"
    Rota principal de Pastas (antiga 'Projetos') e listagem de apresentações salvas.
    Usuários gerenciam suas pastas de trabalho e suas apresentações.
    Utiliza SimpleCache do Flask-Caching com chave segura isolada por usuário ('user_pastas_<id>')
    para máxima velocidade de abertura e segurança estrita sem vazamento de dados.
    \"\"\"
    is_admin = getattr(current_user, 'admin', False)
    pastas_usuario = obter_pastas_usuario_cacheadas(current_user.id, is_admin=is_admin, as_objects=True)

    # Coleta todas as apresentações salvas associadas às pastas do usuário
    todas_apresentacoes = []
    for p in pastas_usuario:
        for ap in getattr(p, 'apresentacoes', []):
            todas_apresentacoes.append(ap)

    # Ordena por data de criação mais recente
    todas_apresentacoes.sort(
        key=lambda x: getattr(x, 'data_criacao', None) or datetime.min,
        reverse=True
    )

    return render_template(
        'admin/admin_projetos.html',
        apresentacoes=todas_apresentacoes,
        pastas=pastas_usuario,
        projetos=pastas_usuario  # Compatibilidade com templates existentes
    )


@projetos_bp.route('/api/pastas', methods=['GET'])
@projetos_bp.route('/api/projetos-usuario', methods=['GET'])
@login_required
def api_pastas_usuario():
    \"\"\"
    Retorna a listagem de pastas e apresentações do usuário autenticado em formato JSON.
    Recupera os dados via SimpleCache com isolamento estrito de segurança por ID de usuário.
    \"\"\"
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
    })"""

assert old_projetos in content, "old_projetos not found"
content = content.replace(old_projetos, new_projetos, 1)

# Replace in criar_projeto:
old_criar_commit = """    db.session.add(nova_pasta)
    db.session.commit()

    if request.is_json:"""

new_criar_commit = """    db.session.add(nova_pasta)
    db.session.commit()

    # Invalida o cache de pastas do usuário para exibir a nova pasta imediatamente
    limpar_cache_pastas_usuario(current_user.id)

    if request.is_json:"""

assert old_criar_commit in content, "old_criar_commit not found"
content = content.replace(old_criar_commit, new_criar_commit, 1)

# Replace in editar_projeto:
old_editar_commit = """    pasta.nome = nome
    pasta.descricao = descricao
    pasta.capa_uri = cor
    db.session.commit()

    if request.is_json:"""

new_editar_commit = """    pasta.nome = nome
    pasta.descricao = descricao
    pasta.capa_uri = cor
    db.session.commit()

    # Invalida o cache de pastas do usuário para atualizar os dados em cache
    limpar_cache_pastas_usuario(pasta.usuario_id)
    limpar_cache_pastas_usuario(current_user.id)

    if request.is_json:"""

assert old_editar_commit in content, "old_editar_commit not found"
content = content.replace(old_editar_commit, new_editar_commit, 1)

# Replace in deletar_projeto:
old_deletar_try = """    try:
        apresentacoes = Apresentacao.query.filter_by(pasta_id=id).all()
        for ap in apresentacoes:
            slides = Slide.query.filter_by(apresentacao_id=ap.id).all()
            for s in slides:
                CampoPreenchido.query.filter_by(slide_id=s.id).delete(synchronize_session=False)
                db.session.delete(s)
            db.session.delete(ap)
        db.session.delete(pasta)
        db.session.commit()

        if request.is_json:"""

new_deletar_try = """    try:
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

        if request.is_json:"""

assert old_deletar_try in content, "old_deletar_try not found"
content = content.replace(old_deletar_try, new_deletar_try, 1)

# Replace in duplicar_slide_universal:
old_duplicar = """        db.session.commit()
        return jsonify({"""

new_duplicar = """        db.session.commit()
        limpar_cache_pastas_usuario(current_user.id)
        return jsonify({"""

assert old_duplicar in content, "old_duplicar not found"
content = content.replace(old_duplicar, new_duplicar, 1)

with open(source_path, "w", encoding="utf-8") as f:
    f.write(content)

print("projetos.py patched successfully!")
