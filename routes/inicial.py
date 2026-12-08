from flask import Blueprint, render_template, request, redirect, url_for, flash, jsonify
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


def _eh_funcao_lider(funcao):
    f = (funcao or '').strip().lower()
    return ('líder' in f) or ('lider' in f)


def _serializar_equipe_usuario(eq, funcao_usuario, usuario_atual_id, is_admin=False):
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
            'eh_voce': (m.usuario.id == usuario_atual_id),
        })

    return {
        'id': eq.id,
        'nome': eq.nome,
        'secretaria': eq.secretaria or 'Prefeitura Municipal de Barueri',
        'descricao': eq.descricao or 'Equipe institucional do Conecta Barueri.',
        'cor': eq.cor or '#0052ff',
        'capa_url': eq.capa_url or '',
        'minha_funcao': funcao_usuario or 'Editor',
        'sou_lider': bool(is_admin or _eh_funcao_lider(funcao_usuario)),
        'criado_em': eq.criado_em.strftime('%d/%m/%Y') if eq.criado_em else '—',
        'total_membros': len(membros_formatados),
        'membros': membros_formatados,
    }


def _verificar_lider_equipe(equipe_id):
    """Retorna (equipe, vinculo_lider) se o usuário logado for Líder desta equipe ou Admin."""
    eq = db.session.get(Equipe, equipe_id)
    if not eq:
        return None, None
    vinculo = EquipeMembro.query.filter_by(equipe_id=eq.id, usuario_id=current_user.id).first()
    if getattr(current_user, 'admin', False):
        return eq, vinculo
    if vinculo and _eh_funcao_lider(vinculo.funcao):
        return eq, vinculo
    return eq, False


@app_bp.route('/minhas-equipes')
@login_required
def minhas_equipes():
    """
    Visualização de 'Minhas Equipes' para qualquer usuário autenticado (Editor ou Admin).
    Exibe apenas as equipes institucionais do PostgreSQL às quais o servidor pertence.
    Quando o servidor possui função de Líder da Equipe, pode adicionar e remover membros diretamente.
    """
    vinculos_usuario = (
        EquipeMembro.query
        .filter_by(usuario_id=current_user.id)
        .all()
    )
    equipe_ids = [v.equipe_id for v in vinculos_usuario]
    funcoes_por_equipe = {v.equipe_id: v.funcao for v in vinculos_usuario}
    is_admin = bool(getattr(current_user, 'admin', False))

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
            equipes_lista.append(
                _serializar_equipe_usuario(
                    eq,
                    funcoes_por_equipe.get(eq.id, 'Editor'),
                    current_user.id,
                    is_admin=is_admin,
                )
            )

    return render_template(
        'equipes/minhas_equipes.html',
        equipes=equipes_lista,
        equipes_json=equipes_lista,
        is_admin=is_admin,
    )


@app_bp.route('/minhas-equipes/<int:equipe_id>/usuarios-disponiveis', methods=['GET'])
@login_required
def minhas_equipes_usuarios_disponiveis(equipe_id):
    """Lista usuários ativos cadastrados que ainda não integram a equipe (restrito ao Líder/Admin)."""
    eq, permissao = _verificar_lider_equipe(equipe_id)
    if not eq:
        return jsonify({'status': 'erro', 'mensagem': 'Equipe não encontrada.'}), 404
    if permissao is False:
        return jsonify({'status': 'erro', 'mensagem': 'Apenas líderes desta equipe podem gerenciar membros.'}), 403

    membros_ids = {m.usuario_id for m in EquipeMembro.query.filter_by(equipe_id=eq.id).all()}
    usuarios = (
        Usuario.query
        .filter(Usuario.status.is_(True))
        .order_by(Usuario.nome.asc())
        .all()
    )
    disponiveis = [
        {'id': u.id, 'nome': u.nome or 'Sem nome', 'email': u.email or ''}
        for u in usuarios
        if u.id not in membros_ids
    ]
    return jsonify({'status': 'sucesso', 'usuarios': disponiveis})


@app_bp.route('/minhas-equipes/<int:equipe_id>/membros', methods=['POST'])
@login_required
def minhas_equipes_adicionar_membro(equipe_id):
    """Permite ao Líder da Equipe (ou Admin) adicionar novos membros pelo menu Minhas Equipes."""
    eq, permissao = _verificar_lider_equipe(equipe_id)
    if not eq:
        return jsonify({'status': 'erro', 'mensagem': 'Equipe não encontrada.'}), 404
    if permissao is False:
        return jsonify({'status': 'erro', 'mensagem': 'Apenas líderes desta equipe podem adicionar membros.'}), 403

    data = request.get_json(silent=True) or {}
    usuario_id = data.get('usuario_id')
    funcao = (data.get('funcao') or 'Editor').strip()
    if funcao not in ('Editor', 'Líder da Equipe'):
        funcao = 'Editor'

    try:
        u_obj = db.session.get(Usuario, int(usuario_id))
    except (ValueError, TypeError):
        u_obj = None

    if not u_obj:
        return jsonify({'status': 'erro', 'mensagem': 'Selecione um usuário válido.'}), 400

    try:
        vinculo = EquipeMembro.query.filter_by(equipe_id=eq.id, usuario_id=u_obj.id).first()
        if vinculo:
            vinculo.funcao = funcao
            msg = f'Função de "{u_obj.nome}" atualizada para {funcao}.'
        else:
            db.session.add(EquipeMembro(equipe_id=eq.id, usuario_id=u_obj.id, funcao=funcao))
            msg = f'"{u_obj.nome}" adicionado à equipe "{eq.nome}"!'
        db.session.commit()

        eq_rec = (
            Equipe.query.options(selectinload(Equipe.membros).joinedload(EquipeMembro.usuario))
            .filter_by(id=eq.id)
            .first()
        )
        meu_vinc = EquipeMembro.query.filter_by(equipe_id=eq.id, usuario_id=current_user.id).first()
        return jsonify({
            'status': 'sucesso',
            'mensagem': msg,
            'equipe': _serializar_equipe_usuario(
                eq_rec,
                meu_vinc.funcao if meu_vinc else 'Líder da Equipe',
                current_user.id,
                is_admin=bool(getattr(current_user, 'admin', False)),
            ),
        })
    except Exception as e:
        db.session.rollback()
        return jsonify({'status': 'erro', 'mensagem': f'Erro ao adicionar membro: {str(e)}'}), 500


@app_bp.route('/minhas-equipes/<int:equipe_id>/membros/<int:usuario_id>/remover', methods=['POST', 'DELETE'])
@login_required
def minhas_equipes_remover_membro(equipe_id, usuario_id):
    """Permite ao Líder da Equipe (ou Admin) remover um membro da equipe."""
    eq, permissao = _verificar_lider_equipe(equipe_id)
    if not eq:
        return jsonify({'status': 'erro', 'mensagem': 'Equipe não encontrada.'}), 404
    if permissao is False:
        return jsonify({'status': 'erro', 'mensagem': 'Apenas líderes desta equipe podem remover membros.'}), 403
    if usuario_id == current_user.id:
        return jsonify({'status': 'erro', 'mensagem': 'Você não pode remover a si mesmo da equipe por esta tela.'}), 400

    vinculo = EquipeMembro.query.filter_by(equipe_id=eq.id, usuario_id=usuario_id).first()
    if not vinculo:
        return jsonify({'status': 'erro', 'mensagem': 'Membro não encontrado nesta equipe.'}), 404

    try:
        db.session.delete(vinculo)
        db.session.commit()

        eq_rec = (
            Equipe.query.options(selectinload(Equipe.membros).joinedload(EquipeMembro.usuario))
            .filter_by(id=eq.id)
            .first()
        )
        meu_vinc = EquipeMembro.query.filter_by(equipe_id=eq.id, usuario_id=current_user.id).first()
        return jsonify({
            'status': 'sucesso',
            'mensagem': 'Membro removido da equipe com sucesso!',
            'equipe': _serializar_equipe_usuario(
                eq_rec,
                meu_vinc.funcao if meu_vinc else 'Líder da Equipe',
                current_user.id,
                is_admin=bool(getattr(current_user, 'admin', False)),
            ),
        })
    except Exception as e:
        db.session.rollback()
        return jsonify({'status': 'erro', 'mensagem': f'Erro ao remover membro: {str(e)}'}), 500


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
