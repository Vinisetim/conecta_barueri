"""
Migração idempotente: cria a tabela apresentacao.icone_padrao e semeia
os ícones institucionais padrão para uso na Biblioteca de Ícones (Prêmios, Indicadores e Slides).
"""
import os
import sys

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), '..')))

from app import create_app, db
from app.models import IconePadrao

ICONES_INICIAIS = [
    ('Troféu Oficial', 'Prêmios e Selos', 'bi-trophy-fill', '', '#d97706', 1),
    ('Medalha / Selo', 'Prêmios e Selos', 'bi-award-fill', '', '#0052FF', 2),
    ('Selo Verificado', 'Prêmios e Selos', 'bi-patch-check-fill', '', '#0C2E4E', 3),
    ('Estrela Destaque', 'Prêmios e Selos', 'bi-star-fill', '', '#39AFD3', 4),
    ('Cidade Inteligente', 'Inovação', 'bi-buildings-fill', '', '#0C2E4E', 5),
    ('Inovação / Ideia', 'Inovação', 'bi-lightbulb-fill', '', '#0052FF', 6),
    ('Tecnologia / Digital', 'Inovação', 'bi-cpu-fill', '', '#39AFD3', 7),
    ('Sustentabilidade', 'Cidadania', 'bi-globe-americas', '', '#059669', 8),
    ('Saúde e Bem-Estar', 'Cidadania', 'bi-heart-pulse-fill', '', '#dc2626', 9),
    ('Educação', 'Cidadania', 'bi-mortarboard-fill', '', '#0C2E4E', 10),
    ('Conectividade', 'Inovação', 'bi-wifi', '', '#0052FF', 11),
    ('Crescimento / Dados', 'Indicadores', 'bi-graph-up-arrow', '', '#39AFD3', 12),
]

app = create_app()
with app.app_context():
    IconePadrao.__table__.create(bind=db.engine, checkfirst=True)
    if IconePadrao.query.count() == 0:
        for nome, cat, cls, url, cor, ordem in ICONES_INICIAIS:
            db.session.add(IconePadrao(
                nome=nome,
                categoria=cat,
                classe_css=cls,
                imagem_url=url,
                cor=cor,
                ativo=True,
                ordem=ordem,
            ))
        db.session.commit()
        print(f"Tabela apresentacao.icone_padrao criada e semeada com {len(ICONES_INICIAIS)} ícones.")
    else:
        print(f"Tabela apresentacao.icone_padrao já possui {IconePadrao.query.count()} ícones.")
