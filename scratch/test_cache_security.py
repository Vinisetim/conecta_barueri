import sys
import os

# Configura saída UTF-8 para o console Windows
sys.stdout.reconfigure(encoding='utf-8')

# Adiciona o diretório raiz da aplicação ao sys.path
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), '..')))

from app import create_app, db, cache, login_manager
from app.models import Usuario, Pasta, Apresentacao, Slide, Templates, Indicador
from app.services.cache_service import (
    DictObject,
    get_user_pastas_cache_key,
    obter_pastas_usuario_cacheadas,
    limpar_cache_pastas_usuario,
    obter_templates_slides_cacheados,
    limpar_cache_templates,
    obter_indicadores_municipais_cacheados,
    limpar_cache_indicadores
)

app = create_app()
app.config['TESTING'] = True
login_manager.session_protection = None

with app.app_context():
    print("=================================================================")
    print("INICIANDO SUITE DE TESTES: CACHE & SEGURANÇA MULTI-TENANT")
    print("=================================================================")

    # 1. VERIFICAÇÃO DO TIPO DE CACHE
    cache_type = app.config.get('CACHE_TYPE')
    backend_class = type(cache.cache).__name__
    print(f"[TESTE 1] CACHE_TYPE: {cache_type} | Backend Class: {backend_class}")
    assert cache_type == 'SimpleCache', f"Esperado SimpleCache, obtido {cache_type}"
    assert backend_class == 'SimpleCache', f"Esperado backend SimpleCache, obtido {backend_class}"
    print("  -> PASS: SimpleCache do Flask-Caching ativo com sucesso!")

    # 2. TESTE DE CACHE DOS TEMPLATES DE SLIDES
    print("\n[TESTE 2] Caching dos Templates de Slides")
    limpar_cache_templates()
    assert cache.get("templates_slides_catalogo") is None, "Cache de templates deveria estar vazio"

    # Primeira busca (vai no banco e popula cache)
    templates_1 = obter_templates_slides_cacheados()
    assert len(templates_1) > 0, "Deveria retornar templates do banco"
    cached_raw_tpls = cache.get("templates_slides_catalogo")
    assert cached_raw_tpls is not None, "Templates devem estar no SimpleCache"
    assert len(cached_raw_tpls) == len(templates_1), "Quantidade em cache deve ser identica"
    print(f"  -> Templates em cache: {len(templates_1)} itens ({[t['codigo'] for t in templates_1[:4]]}...)")

    # Segunda busca (deve vir 100% da memória do SimpleCache)
    templates_2 = obter_templates_slides_cacheados()
    assert templates_1 == templates_2, "Templates cacheados devem ser idênticos"
    print("  -> PASS: Templates de slides cacheados e validados!")

    # 3. TESTE DE CACHE DOS INDICADORES MUNICIPAIS
    print("\n[TESTE 3] Caching dos Indicadores Municipais")
    limpar_cache_indicadores()
    assert cache.get("indicadores_municipais_catalogo") is None, "Cache de indicadores deveria estar vazio"

    # Primeira busca (popula cache)
    indicadores_1 = obter_indicadores_municipais_cacheados()
    assert len(indicadores_1) > 0, "Deveria retornar indicadores do banco"
    cached_raw_inds = cache.get("indicadores_municipais_catalogo")
    assert cached_raw_inds is not None, "Indicadores devem estar no SimpleCache"
    assert len(cached_raw_inds) == len(indicadores_1), "Quantidade em cache deve coincidir"
    print(f"  -> Indicadores em cache: {len(indicadores_1)} itens ({[i['nome_metrica'] for i in indicadores_1[:2]]}...)")

    # Segunda busca (da memória)
    indicadores_2 = obter_indicadores_municipais_cacheados()
    assert indicadores_1 == indicadores_2, "Indicadores cacheados devem ser idênticos"
    print("  -> PASS: Indicadores municipais cacheados e validados!")

    # 4. TESTE DE SEGURANÇA E ISOLAMENTO MULTI-TENANT (USER A vs USER B)
    print("\n[TESTE 4] Segurança e Isolamento Estrito por ID de Usuário")
    # Busca 2 usuários distintos no banco ou cria caso não existam
    usuarios = Usuario.query.all()
    if len(usuarios) < 2:
        u_temp = Usuario(nome="Usuario Teste B", email="teste_b@barueri.sp.gov.br", admin=False, status=True)
        db.session.add(u_temp)
        db.session.commit()
        usuarios = Usuario.query.all()

    u_a = usuarios[0]
    u_b = usuarios[1]
    print(f"  -> Usuario A (ID {u_a.id}): {u_a.nome}")
    print(f"  -> Usuario B (ID {u_b.id}): {u_b.nome}")

    key_a = get_user_pastas_cache_key(u_a.id)
    key_b = get_user_pastas_cache_key(u_b.id)

    assert key_a == f"user_pastas_{u_a.id}", "Chave deve conter ID do usuário A"
    assert key_b == f"user_pastas_{u_b.id}", "Chave deve conter ID do usuário B"
    assert key_a != key_b, "Chaves de cache devem ser estritamente diferentes!"

    # Limpa caches prévios
    limpar_cache_pastas_usuario(u_a.id)
    limpar_cache_pastas_usuario(u_b.id)

    # Garante que usuário A e usuário B possuem pastas distintas
    pasta_a = Pasta.query.filter_by(usuario_id=u_a.id).first()
    if not pasta_a:
        pasta_a = Pasta(usuario_id=u_a.id, nome="Pasta Privada A", descricao="Desc A")
        db.session.add(pasta_a)
        db.session.commit()

    pasta_b = Pasta.query.filter_by(usuario_id=u_b.id).first()
    if not pasta_b:
        pasta_b = Pasta(usuario_id=u_b.id, nome="Pasta Privada B", descricao="Desc B")
        db.session.add(pasta_b)
        db.session.commit()

    pastas_cacheadas_a = obter_pastas_usuario_cacheadas(u_a.id, as_objects=True)
    pastas_cacheadas_b = obter_pastas_usuario_cacheadas(u_b.id, as_objects=True)

    ids_a = {p.id for p in pastas_cacheadas_a}
    ids_b = {p.id for p in pastas_cacheadas_b}

    # Verifica que usuário A não vê pastas do usuário B e vice-versa
    assert pasta_b.id not in ids_a, "ERRO DE SEGURANÇA: Usuario A pode ver pasta do Usuario B!"
    assert pasta_a.id not in ids_b, "ERRO DE SEGURANÇA: Usuario B pode ver pasta do Usuario A!"
    print("  -> PASS: Isolamento estrito comprovado! Nenhum dado vazado entre usuários.")

    # 5. TESTE DE INVALIDAÇÃO DO CACHE AO CRIAR PASTA
    print("\n[TESTE 5] Invalidação do Cache na Criação de Pasta")
    total_antes = len(obter_pastas_usuario_cacheadas(u_a.id))
    
    # Simula rota /pastas/criar
    nova_pasta = Pasta(usuario_id=u_a.id, nome="Nova Pasta Teste Cache", descricao="Criada para teste")
    db.session.add(nova_pasta)
    db.session.commit()
    # Invalidação imediata do cache do usuário
    limpar_cache_pastas_usuario(u_a.id)

    # Novo fetch deve trazer a pasta nova
    pastas_depois = obter_pastas_usuario_cacheadas(u_a.id)
    assert len(pastas_depois) == total_antes + 1, "Cache deveria ter sido invalidado e incluir nova pasta"
    assert any(p.id == nova_pasta.id for p in pastas_depois), "Nova pasta deve estar presente"
    print("  -> PASS: Cache invalidado e renovado com sucesso na criação!")

    # 6. TESTE DE INVALIDAÇÃO DO CACHE AO EXCLUIR PASTA
    print("\n[TESTE 6] Invalidação do Cache na Exclusão de Pasta")
    # Deleta a pasta criada
    pasta_del = db.session.get(Pasta, nova_pasta.id)
    db.session.delete(pasta_del)
    db.session.commit()
    # Invalidação imediata
    limpar_cache_pastas_usuario(u_a.id)

    pastas_apos_exclusao = obter_pastas_usuario_cacheadas(u_a.id)
    assert not any(p.id == nova_pasta.id for p in pastas_apos_exclusao), "Pasta deletada não pode aparecer no cache"
    assert len(pastas_apos_exclusao) == total_antes, "Contagem deve retornar ao estado inicial"
    print("  -> PASS: Cache invalidado com sucesso na exclusão! Dados sempre atualizados.")

    # 7. TESTE DE ENDPOINTS HTTP (API)
    print("\n[TESTE 7] Teste dos Endpoints da API com Flask Test Client")
    with app.test_client() as client:
        # Autentica como usuário A
        with client.session_transaction() as sess:
            sess['_user_id'] = str(u_a.id)
            sess['_fresh'] = True

        # GET /api/templates
        res_tpl = client.get('/api/templates')
        assert res_tpl.status_code == 200, f"Status code: {res_tpl.status_code}"
        data_tpl = res_tpl.get_json()
        assert data_tpl['status'] == 'sucesso', "API templates deve retornar sucesso"
        assert len(data_tpl['templates']) > 0, "API templates deve retornar lista"
        print("  -> GET /api/templates: OK (200)")

        # GET /api/indicadores
        res_ind = client.get('/api/indicadores')
        assert res_ind.status_code == 200, f"Status code: {res_ind.status_code}"
        data_ind = res_ind.get_json()
        assert data_ind['status'] == 'sucesso', "API indicadores deve retornar sucesso"
        assert len(data_ind['indicadores']) > 0, "API indicadores deve retornar lista"
        print("  -> GET /api/indicadores: OK (200)")

        # GET /api/pastas
        res_pastas = client.get('/api/pastas')
        assert res_pastas.status_code == 200, f"Status code: {res_pastas.status_code}"
        data_pastas = res_pastas.get_json()
        assert data_pastas['status'] == 'sucesso', "API pastas deve retornar sucesso"
        assert data_pastas['usuario_id'] == u_a.id, "API pastas deve pertencer ao usuário autenticado"
        print("  -> GET /api/pastas: OK (200)")

        # GET /pastas (Página HTML com DictObject no Jinja)
        res_html = client.get('/pastas')
        assert res_html.status_code == 200, f"Status code: {res_html.status_code}"
        assert b"Minhas Pastas" in res_html.data, "HTML da página /pastas deve ser renderizado corretamente"
        print("  -> GET /pastas (HTML Jinja): OK (200)")

        # GET /apresentacao (Página HTML com DictObject no Jinja)
        res_ap_html = client.get('/apresentacao')
        assert res_ap_html.status_code == 200, f"Status code: {res_ap_html.status_code}"
        assert b"Apresenta" in res_ap_html.data, "HTML da página /apresentacao deve ser renderizado"
        print("  -> GET /apresentacao (HTML Jinja): OK (200)")

    print("\n=================================================================")
    print("TODOS OS 7 TESTES PASSARAM COM SUCESSO ABSOLUTO (100% APROVADO)!")
    print("=================================================================")
