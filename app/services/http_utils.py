"""
Utilitários Flask idiomáticos e DRY para respostas HTTP (JSON / HTML),
normalização de cores institucionais e verificação de requisições de API.
"""
from flask import request, jsonify, flash, redirect, url_for


def eh_requisicao_api():
    """Retorna True se a requisição atual espera resposta JSON (fetch/API)."""
    return (
        request.is_json
        or '/api/' in request.path
        or request.path.endswith('/salvar-slides')
        or request.headers.get('X-Requested-With') == 'XMLHttpRequest'
        or request.method in ('PUT', 'PATCH', 'DELETE')
        or request.accept_mimetypes.best == 'application/json'
    )


def responder_acao(sucesso, mensagem, redirect_endpoint, status_code=None, dados=None, categoria_flash=None, **url_kwargs):
    """
    Helper DRY para rotas Flask que atendem tanto chamadas JSON (fetch) quanto formulários HTML.
    Elimina dezenas de blocos duplicados de 'if request.is_json: ... else: flash(); redirect()'.
    """
    if status_code is None:
        status_code = 200 if sucesso else 400

    if eh_requisicao_api():
        payload = {
            'status': 'sucesso' if sucesso else 'erro',
            'mensagem': mensagem,
        }
        if dados:
            payload.update(dados)
        return jsonify(payload), status_code

    categoria = categoria_flash or ('success' if sucesso else 'danger')
    flash(mensagem, categoria)
    return redirect(url_for(redirect_endpoint, **url_kwargs))


def normalizar_cor_hex(cor, padrao='#0052ff'):
    """
    Garante uma cor hexadecimal válida e com contraste institucional adequado.
    Evita fundos/avatares ilegíveis quando a pasta está vazia ou salva como '#ffffff'.
    """
    valor = (cor or '').strip()
    if valor.startswith('#') and valor.lower() not in ('#fff', '#ffffff') and len(valor) in (4, 7):
        return valor
    return padrao
