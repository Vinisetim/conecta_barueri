import sys

source_path = r"C:\Users\Pichau\Downloads\TCC-20260902T233148Z-1-001\TCC\conecta_barueri\app\routes\apresentacao.py"
with open(source_path, "r", encoding="utf-8") as f:
    content = f.read()

# Replace header imports
old_import = """from app.models import Apresentacao, Slide, CampoPreenchido, Templates, Projeto, Pasta, Apresentador
from app.forms import CriarApresentacaoForm"""

new_import = """from datetime import datetime
from app.models import Apresentacao, Slide, CampoPreenchido, Templates, Projeto, Pasta, Apresentador, Indicador
from app.forms import CriarApresentacaoForm
from app.services.cache_service import (
    DictObject,
    obter_pastas_usuario_cacheadas,
    limpar_cache_pastas_usuario,
    obter_templates_slides_cacheados
)"""

assert old_import in content, "old_import not found"
content = content.replace(old_import, new_import, 1)

# Replace apresentacao() route
old_apresentacao = """@apresentacao_bp.route('/apresentacao')
@login_required
def apresentacao():
    \"\"\"
    Rota principal de apresentações.
    Busca os projetos (pastas) e apresentações salvas no banco de dados para o usuário autenticado.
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
        'apresentacao/apresentacao.html',
        projetos=pastas_usuario,
        pastas=pastas_usuario,
        apresentacoes=apresentacoes
    )"""

new_apresentacao = """@apresentacao_bp.route('/apresentacao')
@login_required
def apresentacao():
    \"\"\"
    Rota principal de apresentações.
    Busca os projetos (pastas) e apresentações salvas no banco de dados para o usuário autenticado.
    Utiliza SimpleCache com chave isolada por ID de usuário ('user_pastas_<id>') para abertura instantânea.
    \"\"\"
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
    \"\"\"
    Retorna o catálogo oficial de Templates de Slides do Conecta Barueri.
    Utiliza SimpleCache do Flask-Caching para acesso instantâneo em memória.
    \"\"\"
    tpls = obter_templates_slides_cacheados()
    return jsonify({
        'status': 'sucesso',
        'total': len(tpls),
        'templates': tpls
    })"""

assert old_apresentacao in content, "old_apresentacao not found"
content = content.replace(old_apresentacao, new_apresentacao, 1)

# Invalidate cache when creating new presentation in criar_apresentacao
old_criar_commit = """        db.session.commit()
        flash(f'Apresentação "{nome_ap}" criada com sucesso!', 'success')"""

new_criar_commit = """        db.session.commit()
        limpar_cache_pastas_usuario(current_user.id)
        flash(f'Apresentação "{nome_ap}" criada com sucesso!', 'success')"""

assert old_criar_commit in content, "old_criar_commit not found"
content = content.replace(old_criar_commit, new_criar_commit, 1)

# Invalidate cache when saving presentation in salvar_apresentacao
old_salvar_commit = """        # Confirmação da transação
        db.session.commit()

        return jsonify({
            'status': 'sucesso',
            'apresentacao_id': apresentacao.id,"""

new_salvar_commit = """        # Confirmação da transação
        db.session.commit()

        # Invalida o cache de pastas para atualizar a contagem de apresentações e slides
        limpar_cache_pastas_usuario(current_user.id)
        if apresentacao.pasta:
            limpar_cache_pastas_usuario(apresentacao.pasta.usuario_id)

        return jsonify({
            'status': 'sucesso',
            'apresentacao_id': apresentacao.id,"""

assert old_salvar_commit in content, "old_salvar_commit not found"
content = content.replace(old_salvar_commit, new_salvar_commit, 1)

# Invalidate cache when deleting presentation in deletar_apresentacao
old_deletar_commit = """        db.session.delete(apresentacao)
        db.session.commit()

        if request.is_json:"""

new_deletar_commit = """        dono_id = apresentacao.pasta.usuario_id if apresentacao.pasta else current_user.id
        db.session.delete(apresentacao)
        db.session.commit()

        limpar_cache_pastas_usuario(dono_id)
        limpar_cache_pastas_usuario(current_user.id)

        if request.is_json:"""

assert old_deletar_commit in content, "old_deletar_commit not found"
content = content.replace(old_deletar_commit, new_deletar_commit, 1)

with open(source_path, "w", encoding="utf-8") as f:
    f.write(content)

print("apresentacao.py patched successfully!")
