# -*- coding: utf-8 -*-
import sys
import os

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), '..')))

from app import create_app, db
from app.models import Usuario, Pasta, Apresentacao, Indicador, Ods

app = create_app()
app.config['WTF_CSRF_ENABLED'] = False
app.config['TESTING'] = True

with app.app_context():
    print("Testing DB connection and endpoints...")
    client = app.test_client()

    # Find a test user or admin
    user = Usuario.query.first()
    if not user:
        print("No user found in DB!")
        sys.exit(1)

    print(f"Testing with user: {user.email} (ID: {user.id})")

    # Set request_loader for authenticating requests in test client
    app.login_manager.request_loader(lambda req: user)

    # 1. Test /api/indicadores
    resp = client.get('/api/indicadores')
    assert resp.status_code == 200, f"/api/indicadores failed: {resp.status_code}"
    data = resp.get_json()
    assert data['status'] == 'sucesso', "status != sucesso"
    assert len(data['indicadores']) >= 8, f"Expected at least 8 indicators, got {len(data['indicadores'])}"
    print(f"SUCCESS: /api/indicadores returned {len(data['indicadores'])} official metrics.")
    ind1 = data['indicadores'][0]
    print(f"  First metric: {ind1['nome']} ({ind1['valor']}), historico points: {len(ind1['historico'])}")

    # 2. Test /api/indicadores/1
    resp = client.get('/api/indicadores/1')
    assert resp.status_code == 200, f"/api/indicadores/1 failed: {resp.status_code}"
    data_ind1 = resp.get_json()
    assert data_ind1['indicador']['id'] == 1
    print(f"SUCCESS: /api/indicadores/1 returned: {data_ind1['indicador']['nome_metrica']}")

    # 3. Test /api/ods
    resp = client.get('/api/ods')
    assert resp.status_code == 200, f"/api/ods failed: {resp.status_code}"
    data_ods = resp.get_json()
    assert data_ods['status'] == 'sucesso', "ods status != sucesso"
    assert len(data_ods['ods']) == 17, f"Expected 17 ODS, got {len(data_ods['ods'])}"
    print(f"SUCCESS: /api/ods returned all 17 official ODS from DB.")

    # 4. Test /api/acervo/global
    resp = client.get('/api/acervo/global')
    assert resp.status_code == 200, f"/api/acervo/global failed: {resp.status_code}"
    data_acervo = resp.get_json()
    assert data_acervo['status'] == 'sucesso', "acervo status != sucesso"
    print(f"SUCCESS: /api/acervo/global returned {data_acervo['total_slides']} slides and {len(data_acervo['pastas'])} pastas.")

    # 5. Test /api/projetos-cit
    resp = client.get('/api/projetos-cit')
    assert resp.status_code == 200, f"/api/projetos-cit failed: {resp.status_code}"
    data_cit = resp.get_json()
    assert data_cit['status'] == 'sucesso', "cit status != sucesso"
    print(f"SUCCESS: /api/projetos-cit returned {data_cit['total']} CIT project kits.")

    # 6. Test save and load with database indicators and map
    pasta = Pasta.query.filter_by(usuario_id=user.id).first()
    if not pasta:
        pasta = Pasta(nome="Pasta Teste DB", descricao="Teste", usuario_id=user.id)
        db.session.add(pasta)
        db.session.commit()

    payload_salvar = {
        'titulo': 'Apresentação Teste Banco e Mapa',
        'projeto_id': pasta.id,
        'slides': [
            {
                'template': 'capa',
                'titulo': 'Visão Geral Barueri Conecta',
                'subtitulo': 'Relatório Integrado de Indicadores e Território',
                'ods': True,
                'odsNums': ['9', '11'],
                'corFundo': '#ffffff'
            },
            {
                'template': 'indicadores',
                'titulo': 'Métricas Oficiais CIT e Saúde',
                'subtitulo': 'Dados extraídos do banco de dados municipal',
                'indicadores': [
                    {
                        'id': 1,
                        'id_padrao': 1,
                        'nome': ind1['nome'],
                        'valor': ind1['valor'],
                        'icone': ind1['icone'],
                        'cor': ind1['cor']
                    }
                ]
            },
            {
                'template': 'grafico',
                'titulo': 'Evolução da Conectividade',
                'subtitulo': 'Série histórica oficial',
                'chartType': 'line',
                'chartIndicador': 2,
                'periodo': 'Últimos 12 meses'
            },
            {
                'template': 'mapa',
                'titulo': 'Mapeamento Georreferenciado',
                'subtitulo': 'Pontos de interesse municipal',
                'mapaTipo': 'barueri',
                'mapaPins': [
                    {
                        'id': 'pin_teste_1',
                        'localKey': 'alphaville',
                        'localNome': 'Alphaville',
                        'lat': -23.4927,
                        'lng': -46.8508,
                        'tipoPopup': 'grafico',
                        'chartType': 'bar',
                        'chartIndicador': 1,
                        'popupTitulo': 'Indicadores em Alphaville'
                    }
                ]
            },
            {
                'template': 'encerramento',
                'titulo': 'Obrigado!',
                'subtitulo': 'Juntos construindo uma cidade cada vez mais inteligente.',
                'encEmail': 'ouvidoria@barueri.sp.gov.br',
                'encTelefone': '(11) 4199-8000',
                'encSite': 'www.barueri.sp.gov.br'
            }
        ]
    }

    resp = client.post('/apresentacao/salvar', json=payload_salvar)
    assert resp.status_code == 200, f"/apresentacao/salvar failed: {resp.status_code}"
    salvar_data = resp.get_json()
    assert salvar_data['status'] == 'sucesso', "salvar status != sucesso"
    ap_id = salvar_data['apresentacao_id']
    print(f"SUCCESS: Apresentacao {ap_id} saved to DB successfully with all templates!")

    # 7. Test edit load
    resp = client.get(f'/apresentacao/editar/{ap_id}')
    assert resp.status_code == 200, f"/apresentacao/editar/{ap_id} failed: {resp.status_code}"
    html = resp.get_data(as_text=True)
    assert 'Apresentação Teste Banco e Mapa' in html, "Saved presentation title not in HTML"
    assert 'dadosIniciaisApresentacao' in html, "dadosIniciaisApresentacao not in HTML"
    print(f"SUCCESS: /apresentacao/editar/{ap_id} loaded and rendered correctly with DB data!")

    print("\nALL BACKEND AND FRONTEND DATABASE INTEGRATION TESTS PASSED 100%!")
