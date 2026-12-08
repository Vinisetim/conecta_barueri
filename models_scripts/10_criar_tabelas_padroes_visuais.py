"""
Script idempotente de criação e carga inicial das tabelas de Governança Visual:
- apresentacao.logo_institucional (Brasões, Logos e Selos gerenciáveis por URL)
- apresentacao.cor_padrao (Paleta oficial reduzida de Barueri gerenciável pelo Admin)
- apresentacao.fonte_padrao (Tipografias homologadas com URL Google Fonts / CDN)
- Expansão segura da coluna apresentacao.ods.icone_url para TEXT (URLs longas)
"""
import os
import sys

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), '..')))

from sqlalchemy import text
from app import create_app, db
from app.models import LogoInstitucional, CorPadrao, FontePadrao


LOGOS_SEED = [
    {
        'codigo': 'barueri',
        'nome': 'Prefeitura de Barueri',
        'categoria': 'Brasão Municipal',
        'uso': 'Cabeçalho principal, capas oficiais e rodapé institucional.',
        'imagem_url': '/static/img/logo-barueri.jpeg',
        'icone': 'bi-shield-check',
        'cor': '#0C2E4E',
        'ordem': 1,
    },
    {
        'codigo': 'sit',
        'nome': 'Secretaria de Inovação e Tecnologia (SIT)',
        'categoria': 'Identidade Setorial',
        'uso': 'Iniciativas digitais, projetos do CIT e relatórios executivos.',
        'imagem_url': '',
        'icone': 'bi-cpu',
        'cor': '#0052FF',
        'ordem': 2,
    },
    {
        'codigo': 'inovacao',
        'nome': 'Inovação Barueri',
        'categoria': 'Programa Institucional',
        'uso': 'Aberturas temáticas, transformação digital e kits modulares.',
        'imagem_url': '',
        'icone': 'bi-lightning-charge-fill',
        'cor': '#39AFD3',
        'ordem': 3,
    },
    {
        'codigo': 'tv',
        'nome': 'TV Inovação Barueri',
        'categoria': 'Mídia & Comunicação',
        'uso': 'Vídeos institucionais e transmissões oficiais.',
        'imagem_url': '',
        'icone': 'bi-play-btn-fill',
        'cor': '#0C2E4E',
        'ordem': 4,
    },
    {
        'codigo': 'onu',
        'nome': 'Selo ONU BR',
        'categoria': 'Sustentabilidade',
        'uso': 'Projetos alinhados aos Objetivos de Desenvolvimento Sustentável.',
        'imagem_url': '',
        'icone': 'bi-globe-americas',
        'cor': '#00689D',
        'ordem': 5,
    },
]

# Paleta oficial reduzida de Barueri (foco institucional)
CORES_SEED = [
    {'nome': 'Azul Marinho Barueri', 'hex_valor': '#0C2E4E', 'ordem': 1},
    {'nome': 'Azul Institucional', 'hex_valor': '#0052FF', 'ordem': 2},
    {'nome': 'Ciano Barueri', 'hex_valor': '#39AFD3', 'ordem': 3},
    {'nome': 'Grafite Institucional', 'hex_valor': '#414042', 'ordem': 4},
    {'nome': 'Cinza Claro', 'hex_valor': '#F1F5F9', 'ordem': 5},
    {'nome': 'Branco Puro', 'hex_valor': '#FFFFFF', 'ordem': 6},
]

FONTES_SEED = [
    {
        'nome': 'Inter',
        'familia_css': "'Inter', sans-serif",
        'url_stylesheet': 'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap',
        'ordem': 1,
    },
    {
        'nome': 'Montserrat',
        'familia_css': "'Montserrat', sans-serif",
        'url_stylesheet': 'https://fonts.googleapis.com/css2?family=Montserrat:wght@500;600;700;800;900&display=swap',
        'ordem': 2,
    },
]


def executar():
    app = create_app()
    with app.app_context():
        # Garante que apresentacao.ods.icone_url comporte URLs longas
        try:
            db.session.execute(text("ALTER TABLE apresentacao.ods ALTER COLUMN icone_url TYPE TEXT"))
            db.session.commit()
        except Exception:
            db.session.rollback()

        # Cria somente as 3 novas tabelas se ainda não existirem
        LogoInstitucional.__table__.create(bind=db.engine, checkfirst=True)
        CorPadrao.__table__.create(bind=db.engine, checkfirst=True)
        FontePadrao.__table__.create(bind=db.engine, checkfirst=True)

        # Seed Logos Institucionais
        if LogoInstitucional.query.count() == 0:
            for item in LOGOS_SEED:
                db.session.add(LogoInstitucional(**item))

        # Seed Cores Padrão de Barueri
        if CorPadrao.query.count() == 0:
            for item in CORES_SEED:
                db.session.add(CorPadrao(**item))

        # Seed Fontes Padrão (Inter e Montserrat já listadas)
        if FontePadrao.query.count() == 0:
            for item in FONTES_SEED:
                db.session.add(FontePadrao(**item))

        db.session.commit()
        print(
            f"[OK] Tabelas prontas — Logos: {LogoInstitucional.query.count()}, "
            f"Cores: {CorPadrao.query.count()}, Fontes: {FontePadrao.query.count()}"
        )


if __name__ == '__main__':
    executar()
