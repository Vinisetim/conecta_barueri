"""
Utilitários de controle de acesso e autorização (RBAC simplificado do MVP).
Regras do PDD: estritamente dois níveis (admin=True e admin=False).
"""
from functools import wraps
from flask import jsonify, redirect, url_for, flash
from flask_login import current_user
from app.services.http_utils import eh_requisicao_api


def admin_required(view_func):
    """
    Decorador de proteção para rotas exclusivas de Administradores.
    Deve ser utilizado em conjunto com @login_required.
    """
    @wraps(view_func)
    def wrapped(*args, **kwargs):
        if not current_user.is_authenticated or not getattr(current_user, 'admin', False):
            if eh_requisicao_api():
                return jsonify({
                    'status': 'erro',
                    'mensagem': 'Acesso restrito a administradores do sistema.'
                }), 403
            flash('Acesso restrito: esta área é exclusiva para administradores.', 'warning')
            return redirect(url_for('app.home'))
        return view_func(*args, **kwargs)
    return wrapped
