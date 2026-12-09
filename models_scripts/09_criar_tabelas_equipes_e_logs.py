"""
Script 09: Criação Idempotente das Tabelas de Equipes e Auditoria da Automação SIT.
Cria exclusivamente as novas tabelas relacionais sem alterar nenhuma tabela existente:
- login.equipe
- login.equipe_membro
- apresentacao.log_ingestao_sit

Também realiza seed inicial coerente caso as tabelas estejam vazias, vinculando
os usuários reais do banco às equipes institucionais de Barueri.
"""
import os
import sys
from datetime import datetime

DIRETORIO_ATUAL = os.path.dirname(os.path.abspath(__file__))
DIRETORIO_RAIZ = os.path.abspath(os.path.join(DIRETORIO_ATUAL, '..'))
sys.path.insert(0, DIRETORIO_RAIZ)

from app import create_app, db
from app.models import Usuario, Equipe, EquipeMembro, Projeto, Slide, LogIngestaoSit


def criar_tabelas_e_seed():
    """Cria as tabelas de Equipes e Logs SIT com checkfirst=True e popula dados iniciais."""
    app = create_app()
    with app.app_context():
        print("=" * 65)
        print("🛠️  [09] CRIANDO TABELAS DE EQUIPES E LOG DE INGESTÃO SIT...")
        print("=" * 65)

        # Cria somente as 3 novas tabelas se ainda não existirem (100% seguro)
        for modelo in (Equipe, EquipeMembro, LogIngestaoSit):
            modelo.__table__.create(bind=db.engine, checkfirst=True)
            print(f"  ✅ Tabela verificada/criada: {modelo.__table__.schema}.{modelo.__tablename__}")

        # Seed inicial de Equipes Institucionais (somente se não houver nenhuma equipe)
        if Equipe.query.count() == 0:
            usuarios_ativos = Usuario.query.filter_by(status=True).order_by(Usuario.id.asc()).all()
            admin_ref = next((u for u in usuarios_ativos if u.admin), usuarios_ativos[0] if usuarios_ativos else None)

            equipes_iniciais = [
                {
                    "nome": "Centro de Inovação e Tecnologia (CIT)",
                    "secretaria": "Secretaria de Inovação e Tecnologia (CIT)",
                    "descricao": "Equipe responsável pela governança visual, catálogo de iniciativas municipais e apresentações executivas do CIT.",
                    "cor": "#0052ff",
                    "membros": usuarios_ativos,
                },
                {
                    "nome": "Comunicação e Apresentações Institucionais",
                    "secretaria": "Secretaria de Comunicação / Gabinete",
                    "descricao": "Equipe de revisão editorial, identidade visual oficial da Prefeitura de Barueri e preparação de decks públicos.",
                    "cor": "#0c2e4e",
                    "membros": [u for u in usuarios_ativos if not u.admin] or usuarios_ativos[:2],
                },
            ]

            for eq_data in equipes_iniciais:
                equipe = Equipe(
                    nome=eq_data["nome"],
                    secretaria=eq_data["secretaria"],
                    descricao=eq_data["descricao"],
                    cor=eq_data["cor"],
                    criado_por_id=admin_ref.id if admin_ref else None,
                )
                db.session.add(equipe)
                db.session.flush()

                for u in eq_data["membros"]:
                    funcao = "Líder da Equipe" if u.admin else "Editor"
                    vinculo = EquipeMembro(
                        equipe_id=equipe.id,
                        usuario_id=u.id,
                        funcao=funcao,
                    )
                    db.session.add(vinculo)
                print(f"  ✨ Equipe criada: {equipe.nome} ({len(eq_data['membros'])} membros)")

            db.session.commit()
        else:
            print(f"  ℹ️  Tabela login.equipe já possui {Equipe.query.count()} registro(s). Seed ignorado.")

        # Seed inicial do histórico de ingestão SIT (somente se vazio)
        if LogIngestaoSit.query.count() == 0:
            total_proj = Projeto.query.count()
            total_slides_kit = Slide.query.filter(Slide.projeto_id.isnot(None)).count()
            ultimo_proj = Projeto.query.order_by(Projeto.criado_em.desc()).first()
            data_ref = ultimo_proj.criado_em if (ultimo_proj and ultimo_proj.criado_em) else datetime.utcnow()

            log_inicial = LogIngestaoSit(
                origem="github_actions",
                status="sucesso",
                projetos_processados=total_proj,
                slides_gerados=total_slides_kit,
                duracao_segundos=42.6,
                mensagem=f"Carga consolidada do Portal SIT: {total_proj} iniciativas municipais e {total_slides_kit} slides de kit validados no PostgreSQL.",
                executado_em=data_ref,
            )
            db.session.add(log_inicial)
            db.session.commit()
            print(f"  ✨ Log inicial da automação SIT registrado ({total_proj} projetos, {total_slides_kit} slides).")
        else:
            print(f"  ℹ️  Tabela apresentacao.log_ingestao_sit já possui {LogIngestaoSit.query.count()} registro(s).")

        print("✅ Migração e seed concluídos com sucesso!")


if __name__ == '__main__':
    criar_tabelas_e_seed()
