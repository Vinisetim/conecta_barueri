import sys

source_path = r"C:\Users\Pichau\Downloads\TCC-20260902T233148Z-1-001\TCC\conecta_barueri\app\routes\inicial.py"
with open(source_path, "r", encoding="utf-8") as f:
    content = f.read()

old_import = """from app import db, bcrypt
from app.models import Pasta, Projeto, Apresentacao, Slide, Senha"""

new_import = """from app import db, bcrypt
from app.models import Pasta, Projeto, Apresentacao, Slide, Senha
from app.services.cache_service import obter_pastas_usuario_cacheadas"""

assert old_import in content, "old_import not found"
content = content.replace(old_import, new_import, 1)

old_perfil = """    pastas_usuario = Pasta.query.filter_by(usuario_id=current_user.id).order_by(Pasta.id.desc()).all()
    pasta_ids = [p.id for p in pastas_usuario]

    if pasta_ids:
        apresentacoes_usuario = Apresentacao.query.filter(
            Apresentacao.pasta_id.in_(pasta_ids)
        ).order_by(Apresentacao.data_criacao.desc()).all()
        apresentacao_ids = [ap.id for ap in apresentacoes_usuario]
        total_slides = Slide.query.filter(Slide.apresentacao_id.in_(apresentacao_ids)).count() if apresentacao_ids else 0
    else:
        apresentacoes_usuario = []
        total_slides = 0"""

new_perfil = """    pastas_usuario = obter_pastas_usuario_cacheadas(current_user.id, as_objects=True)
    apresentacoes_usuario = [ap for p in pastas_usuario for ap in getattr(p, 'apresentacoes', [])]
    total_slides = sum(len(getattr(ap, 'slides', [])) for ap in apresentacoes_usuario)"""

assert old_perfil in content, "old_perfil not found"
content = content.replace(old_perfil, new_perfil, 1)

with open(source_path, "w", encoding="utf-8") as f:
    f.write(content)

print("inicial.py patched successfully!")
