import sys
import os

# UTF-8 encoding
sys.stdout.reconfigure(encoding='utf-8')
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), '..')))

from app import create_app, db, cache
from app.models import Usuario, Pasta, Apresentacao, Slide, CampoPreenchido, Templates

app = create_app()
app.config['TESTING'] = True

with app.app_context():
    print("=================================================================")
    print("TESTE: ROTA PÚBLICA DE APRESENTAÇÃO (ACESSO SEM LOGIN / CANVA)")
    print("=================================================================")

    # 1. Garante uma apresentação existente no banco para teste
    ap = Apresentacao.query.first()
    if not ap:
        u = Usuario.query.first()
        pasta = Pasta.query.filter_by(usuario_id=u.id).first()
        if not pasta:
            pasta = Pasta(usuario_id=u.id, nome="Pasta Teste", descricao="Teste")
            db.session.add(pasta)
            db.session.commit()
        ap = Apresentacao(pasta_id=pasta.id, nome="Apresentação Pública Teste")
        db.session.add(ap)
        db.session.commit()
        
        tpl_capa = Templates.query.filter_by(codigo='capa').first()
        slide = Slide(apresentacao_id=ap.id, template_id=tpl_capa.id if tpl_capa else 1, ordem=1)
        db.session.add(slide)
        db.session.commit()

        c1 = CampoPreenchido(slide_id=slide.id, chave_campo='titulo', valor_manual='Slide Público Teste')
        c2 = CampoPreenchido(slide_id=slide.id, chave_campo='subtitulo', valor_manual='Subtítulo Público')
        db.session.add_all([c1, c2])
        db.session.commit()

    print(f"  -> Apresentação ID: {ap.id} | Nome: {ap.nome}")

    with app.test_client() as client:
        # ATENÇÃO: Nenhum login é realizado na sessão do cliente!
        # Simulando visitante anônimo abrindo o link compartilhado.

        # 2. Teste da rota /apresentacao/visualizar/<id>
        print(f"\n[TESTE 1] GET /apresentacao/visualizar/{ap.id} (ANÔNIMO / SEM LOGIN)")
        res1 = client.get(f"/apresentacao/visualizar/{ap.id}")
        assert res1.status_code == 200, f"Deveria retornar 200 sem login, obteve: {res1.status_code}"
        html1 = res1.data.decode('utf-8')
        assert "dadosApresentacaoPublica" in html1, "Payload JSON de slides deve estar presente"
        assert "activeSlideSurface" in html1, "Canvas do slide deve estar presente"
        assert "btnCopiarLink" in html1, "Botão de copiar link de compartilhamento deve estar presente"
        assert "visualizar_publico.js" in html1, "Script do player oficial deve ser carregado"
        print("  -> PASS: Rota /apresentacao/visualizar/<id> acessível diretamente sem login (200 OK)!")

        # 3. Teste da rota de atalho /apresentar/<id>
        print(f"\n[TESTE 2] GET /apresentar/{ap.id} (ANÔNIMO / SEM LOGIN)")
        res2 = client.get(f"/apresentar/{ap.id}")
        assert res2.status_code == 200, f"Deveria retornar 200 sem login, obteve: {res2.status_code}"
        print("  -> PASS: Rota alternativa /apresentar/<id> acessível sem login (200 OK)!")

        # 4. Teste de isolamento da experiência (como no Canva: sem links de navegação para fora)
        print("\n[TESTE 3] Verificação da Experiência Exclusiva de Apresentação (Canva-like)")
        # Não deve conter links de navegação para home, admin, perfil ou logout
        assert 'href="/home"' not in html1, "Não deve haver link para home"
        assert 'href="/admin"' not in html1, "Não deve haver link para admin"
        assert 'href="/perfil"' not in html1, "Não deve haver link para perfil"
        assert 'href="/logout"' not in html1, "Não deve haver link para logout"
        print("  -> PASS: A apresentação é 100% isolada, o visitante não pode sair para o painel!")

        # 5. Teste de apresentação inexistente (404)
        print("\n[TESTE 4] GET /apresentacao/visualizar/9999999 (ID Inexistente)")
        res_404 = client.get("/apresentacao/visualizar/9999999")
        assert res_404.status_code == 404, f"Esperado 404, obtido {res_404.status_code}"
        print("  -> PASS: ID inexistente retorna 404 Not Found corretamente!")

    print("\n=================================================================")
    print("TODOS OS TESTES DA ROTA PÚBLICA PASSARAM COM 100% DE SUCESSO!")
    print("=================================================================")
