from flask import Blueprint, redirect, url_for, jsonify
from flask_login import login_required
from app.services.cache_service import (
    obter_indicadores_municipais_cacheados,
    limpar_cache_indicadores
)

indicadores_bp = Blueprint('indicadores', __name__)


@indicadores_bp.route('/indicadores')
@login_required
def indicadores():
    """Redireciona a rota legada de indicadores para a tela principal de apresentações."""
    return redirect(url_for('apresentacao.apresentacao'))


@indicadores_bp.route('/api/indicadores', methods=['GET'])
def api_indicadores():
    """
    Retorna o catálogo de Indicadores Municipais tratados de Barueri.
    Utiliza SimpleCache do Flask-Caching para alta performance e zero latência no editor de slides.
    Alimenta os gráficos, cards de métricas e pins com gráfico de linha no mapa.
    """
    indicadores_list = obter_indicadores_municipais_cacheados()
    return jsonify({
        'status': 'sucesso',
        'total': len(indicadores_list),
        'indicadores': indicadores_list
    })
