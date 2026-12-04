from flask import Blueprint, render_template, request, redirect, url_for, flash
from flask_login import login_required, current_user
from sqlalchemy.orm import selectinload, joinedload
from app import db, bcrypt, cache
from app.models import (
    Pasta,
    Projeto,
    Apresentacao,
    Slide,
    Senha,
    Usuario,
    Equipe,
    EquipeMembro,
)
from app.services.cache_service import (
    obter_pastas_usuario_cacheadas,
    limpar_cache_usuario_sessao
)

app_bp = Blueprint('app', __name__)


@app_bp.route('/home')
@login_required
def home():
    """Rota principal pós-login (área autenticada)."""
    return render_template('home/home.html')


@app_bp.route('/minhas-equipes')
@login_required
def minhas_equipes():
    """
    Visualização de 'Minhas Equipes' para qualquer usuário autenticado (Editor ou Admin).
    Exibe apenas as equipes institucionais do PostgreSQL às quais o servidor pertence,
    seus colegas de trabalho, secretaria e função na equipe.
    A criação/gestão global de equipes permanece restrita ao painel /admin/equipes.
    """
    vinculos_usuario = (
        EquipeMembro.query
        .filter_by(usuario_id=current_user.id)
        .all()
    )
    equipe_ids = [v.equipe_id for v in vinculos_usuario]
    funcoes_por_equipe = {v.equipe_id: v.funcao for v in vinculos_usuario}

    equipes_lista = []
    if equipe_ids:
        equipes_db = (
            Equipe.query.options(
                selectinload(Equipe.membros).joinedload(EquipeMembro.usuario)
            )
            .filter(Equipe.id.in_(equipe_ids))
            .order_by(Equipe.nome.asc())
            .all()
        )

        for eq in equipes_db:
            membros_formatados = []
            for m in sorted(eq.membros, key=lambda x: (x.usuario.nome if x.usuario and x.usuario.nome else '')):
                if not m.usuario:
                    continue
                membros_formatados.append({
                    'id': m.usuario.id,
                    'nome': m.usuario.nome or 'Sem nome',
                    'email': m.usuario.email or '',
                    'iniciais': m.usuario.iniciais,
                    'funcao': m.funcao or 'Editor',
                    'status': 'Ativo' if m.usuario.status else 'Inativo',
                    'eh_voce': (m.usuario.id == current_user.id),
                })

            equipes_lista.append({
                'id': eq.id,
                'nome': eq.nome,
                'secretaria': eq.secretaria or 'Prefeitura Municipal de Barueri',
                'descricao': eq.descricao or 'Equipe institucional do Conecta Barueri.',
                'cor': eq.cor or '#0052ff',
                'capa_url': eq.capa_url or '',
                'minha_funcao': funcoes_por_equipe.get(eq.id, 'Editor'),
                'criado_em': eq.criado_em.strftime('%d/%m/%Y') if eq.criado_em else '—',
                'total_membros': len(membros_formatados),
                'membros': membros_formatados,
            })

    return render_template(
        'equipes/minhas_equipes.html',
        equipes=equipes_lista,
        equipes_json=equipes_lista,
        is_admin=bool(getattr(current_user, 'admin', False))
    )


@app_bp.route('/perfil')
@login_required
def perfil():
    """
    Rota da página de Perfil do Usuário autenticado.
    Carrega os dados pessoais do usuário logado no banco de dados,
    suas estatísticas de uso (pastas, apresentações e slides) e equipes vinculadas.
    """
    pastas_usuario = obter_pastas_usuario_cacheadas(current_user.id, as_objects=True)
    apresentacoes_usuario = [ap for p in pastas_usuario for ap in getattr(p, 'apresentacoes', [])]
    total_slides = sum(len(getattr(ap, 'slides', [])) for ap in apresentacoes_usuario)

    return render_template(
        'auth/perfil.html',
        usuario=current_user,
        pastas=pastas_usuario,
        projetos=pastas_usuario,  # Compatibilidade com templates
        apresentacoes=apresentacoes_usuario,
        total_projetos=len(pastas_usuario),
        total_pastas=len(pastas_usuario),
        total_apresentacoes=len(apresentacoes_usuario),
        total_slides=total_slides
    )


@app_bp.route('/perfil/atualizar', methods=['POST'])
@login_required
def atualizar_perfil():
    """
    Permite ao usuário autenticado atualizar seu nome, e-mail e opcionalmente sua senha no banco de dados.
    """
    nome = (request.form.get('nome') or '').strip()
    email = (request.form.get('email') or '').strip().lower()
    nova_senha = (request.form.get('nova_senha') or '').strip()

    if not nome or not email:
        flash('Nome e e-mail são obrigatórios.', 'danger')
        return redirect(url_for('app.perfil'))

    try:
        # Busca a entidade real no banco via SQLAlchemy ORM (current_user é CachedUser leve em cache)
        usuario_db = db.session.get(Usuario, current_user.id)
        if not usuario_db:
            flash('Usuário não encontrado no banco de dados.', 'danger')
            return redirect(url_for('app.perfil'))

        usuario_db.nome = nome
        usuario_db.email = email

        if nova_senha:
            if len(nova_senha) < 4:
                flash('A nova senha deve ter pelo menos 4 caracteres.', 'warning')
                return redirect(url_for('app.perfil'))
            senha_hash = bcrypt.generate_password_hash(nova_senha).decode('utf-8')
            if usuario_db.senha_obj:
                usuario_db.senha_obj.senha = senha_hash
            else:
                nova_credencial = Senha(usuario_id=usuario_db.id, senha=senha_hash)
                db.session.add(nova_credencial)

        db.session.commit()
        # Invalida imediatamente o cache de sessão para refletir nome/e-mail atualizados
        limpar_cache_usuario_sessao(usuario_db.id)
        flash('Suas informações de perfil foram atualizadas com sucesso!', 'success')
    except Exception as e:
        db.session.rollback()
        print(f"[ERRO AO ATUALIZAR PERFIL]: {e}")
        flash('Ocorreu um erro ao atualizar o perfil no banco de dados.', 'danger')

    return redirect(url_for('app.perfil'))
