import os
from flask import Flask
from flask_bcrypt import Bcrypt
from flask_login import LoginManager
from flask_sqlalchemy import SQLAlchemy
from flask_caching import Cache
from flask_compress import Compress

# Instancia as extensões fora de create_app() para poder ser importadas em outros arquivos
bcrypt = Bcrypt()
login_manager = LoginManager()
db = SQLAlchemy()
cache = Cache()
compress = Compress()


def create_app():
    """
    Fábrica da aplicação Flask, Inicializa extensões de segurança e registra as Blueprints
    """
    app = Flask(__name__)

    # SECRET_KEY string para assinar cookies de sessão, protege dados do usuário
    app.config['SECRET_KEY'] = os.environ.get('SECRET_KEY', 'chave_temporaria_dev')
    # URI do banco de dados (permite injeção via variável de ambiente para CI/CD ou mantém default)
    default_uri = 'postgresql://postgres:conecta123!@db.gzfefwbmhafiuybiislx.supabase.co:5432/postgres'
    raw_uri = os.environ.get('DATABASE_URL') or default_uri
    if raw_uri and raw_uri.startswith('postgres://'):
        raw_uri = raw_uri.replace('postgres://', 'postgresql://', 1)
    app.config['SQLALCHEMY_DATABASE_URI'] = raw_uri

    # Pool de conexões persistentes para PostgreSQL/Supabase (evita handshakes SSL repetidos)
    app.config['SQLALCHEMY_ENGINE_OPTIONS'] = {
        'pool_size': 10,
        'max_overflow': 20,
        'pool_recycle': 280,
        'pool_pre_ping': True
    }

    # Cache HTTP de arquivos estáticos no navegador (24 horas)
    app.config['SEND_FILE_MAX_AGE_DEFAULT'] = 86400

    # Configuração de Cache com SimpleCache (em memória para Sessão, Templates, Indicadores e Pastas)
    app.config['CACHE_TYPE'] = os.environ.get('CACHE_TYPE', 'SimpleCache')
    app.config['CACHE_DEFAULT_TIMEOUT'] = int(os.environ.get('CACHE_DEFAULT_TIMEOUT', 300))

    # Conecta extensões ao app (incluindo compressão HTTP Gzip/Brotli)
    bcrypt.init_app(app)
    login_manager.init_app(app)
    db.init_app(app)
    cache.init_app(app)
    compress.init_app(app)

    # Configurações do Flask-Login para controle de sessão e segurança
    # Define a rota de login padrão para redirecionamento de usuários não autenticados
    login_manager.login_view = 'auth.login'
    # Mensagem exibida via flash() ao ser barrado por @login_required
    login_manager.login_message = 'Por favor, realize o login para acessar esta página.'
    login_manager.login_message_category = 'warning'
    # Proteção de sessão forte: invalida cookies em caso de alterações anômalas no IP ou User-Agent (mitigação de Session Hijacking)
    login_manager.session_protection = 'strong'

    # Registro do Blueprint da Landing Page
    from app.routes.main import main_bp
    app.register_blueprint(main_bp)

    # Registro de rota Login:
    from app.routes.auth import auth_bp
    app.register_blueprint(auth_bp)

    # Registro da area logada
    from app.routes.inicial import app_bp
    app.register_blueprint(app_bp)

    # Registro das rotas de admin
    from app.routes.admin import admin_bp
    app.register_blueprint(admin_bp)

    from app.routes.apresentacao import apresentacao_bp
    app.register_blueprint(apresentacao_bp)

    from app.routes.indicadores import indicadores_bp
    app.register_blueprint(indicadores_bp)

    from app.routes.projetos import projetos_bp
    app.register_blueprint(projetos_bp)

    # Filtro Jinja2 DRY para normalização de cor institucional de pastas/cards
    from app.services.http_utils import normalizar_cor_hex, eh_requisicao_api
    app.jinja_env.filters['cor_pasta'] = normalizar_cor_hex

    # Error handlers Flask idiomáticos (JSON para APIs, HTML/redirect limpo para páginas)
    from flask import jsonify, redirect, url_for, flash

    @app.errorhandler(403)
    def erro_403(_error):
        if eh_requisicao_api():
            return jsonify({'status': 'erro', 'mensagem': 'Permissão negada para este recurso.'}), 403
        flash('Você não tem permissão para acessar este recurso.', 'warning')
        return redirect(url_for('app.home'))

    @app.errorhandler(404)
    def erro_404(_error):
        if eh_requisicao_api():
            return jsonify({'status': 'erro', 'mensagem': 'Recurso não encontrado.'}), 404
        return ('Página não encontrada.', 404)

    return app
