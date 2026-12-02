import sys, os
sys.path.insert(0, os.path.abspath(os.path.dirname(__file__) + '/..'))

from app import create_app, db
from app.models import Usuario, Pasta, Projeto, Apresentacao, Slide

app = create_app()
app.config['WTF_CSRF_ENABLED'] = False
app.config['TESTING'] = True

with app.app_context():
    client = app.test_client()

    user = Usuario.query.first()
    if not user:
        print("ERROR: No user found in database")
        sys.exit(1)

    print(f"Testing with user: {user.email} (id: {user.id})")

    # Set request_loader for authenticating requests in test client
    app.login_manager.request_loader(lambda req: user)

    # 1. Test /pastas route
    res = client.get('/pastas')
    print(f"GET /pastas -> Status: {res.status_code}")
    assert res.status_code == 200, f"Expected 200, got {res.status_code}"
    html = res.data.decode('utf-8', errors='ignore')
    assert "Pastas" in html, "Expected 'Pastas' in response"

    # 2. Test /projetos alias route
    res_proj = client.get('/projetos')
    print(f"GET /projetos -> Status: {res_proj.status_code}")
    assert res_proj.status_code == 200

    # 3. Test /api/projetos-cit
    res_cit = client.get('/api/projetos-cit')
    print(f"GET /api/projetos-cit -> Status: {res_cit.status_code}")
    assert res_cit.status_code == 200
    data_cit = res_cit.get_json()
    assert data_cit['status'] == 'sucesso'
    print(f"Total CIT Projects returned: {data_cit['total']}")
    assert data_cit['total'] >= 100, f"Expected >= 100 projects, got {data_cit['total']}"
    
    first_proj = data_cit['projetos'][0]
    print(f"Sample CIT Project: id={first_proj['id']}, nome='{first_proj['nome']}', secretaria='{first_proj['secretaria']}'")

    # 4. Test /api/projetos-cit/<id>/slides
    p_id = first_proj['id']
    res_kit = client.get(f'/api/projetos-cit/{p_id}/slides')
    print(f"GET /api/projetos-cit/{p_id}/slides -> Status: {res_kit.status_code}")
    assert res_kit.status_code == 200
    data_kit = res_kit.get_json()
    assert data_kit['status'] == 'sucesso'
    print(f"Kit Slides count for project {p_id}: {data_kit['total_slides']}")
    for i, s in enumerate(data_kit['slides'], 1):
        print(f"  Slide {i}: template={s['template']}, titulo='{s['titulo'][:40]}'")

    # 5. Test /api/acervo/global
    res_acervo = client.get('/api/acervo/global')
    print(f"GET /api/acervo/global -> Status: {res_acervo.status_code}")
    assert res_acervo.status_code == 200
    data_acervo = res_acervo.get_json()
    assert data_acervo['status'] == 'sucesso'
    print(f"Acervo Global total_slides: {data_acervo['total_slides']}")
    print(f"Acervo Pastas available: {len(data_acervo['pastas'])}")
    print(f"Acervo Medias count: {len(data_acervo['dados_manuais']['midias'])}")
    print(f"Acervo Textos count: {len(data_acervo['dados_manuais']['textos'])}")
    print(f"Acervo Indicadores count: {len(data_acervo['dados_manuais']['indicadores'])}")

    # 6. Test duplicating slide across presentations
    if data_acervo['slides']:
        s_origem_id = data_acervo['slides'][0]['slide_id']
        # Find or create a test presentation
        ap_dest = Apresentacao.query.first()
        if ap_dest:
            res_dup = client.post('/api/slides/duplicar', json={
                'slide_origem_id': s_origem_id,
                'apresentacao_destino_id': ap_dest.id
            })
            print(f"POST /api/slides/duplicar -> Status: {res_dup.status_code}")
            assert res_dup.status_code == 200
            dup_json = res_dup.get_json()
            assert dup_json['status'] == 'sucesso'
            print(f"Duplicated slide id: {dup_json['slide_id']}, message: {dup_json['mensagem']}")

    print("\nALL BACKEND & API TESTS PASSED WITH 100% SUCCESS!")
