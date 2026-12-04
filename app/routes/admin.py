import os
import time
from datetime import datetime
from flask import Blueprint, render_template, request, jsonify, redirect, url_for, flash
from flask_login import login_required, current_user
from sqlalchemy.orm import selectinload, joinedload
from app import db, bcrypt
from app.services.auth_utils import admin_required
from app.services.cache_service import (
    limpar_cache_usuario_sessao,
    limpar_cache_pastas_usuario,
    limpar_cache_projetos_cit,
    obter_ods_cacheados,
)
from app.models import (
    Usuario,
    Senha,
    Pasta,
    Projeto,
    Apresentacao,
    Slide,
    Templates,
    Ods,
    CampoPreenchido,
    Indicador,
    Equipe,
    EquipeMembro,
    LogIngestaoSit,
)

admin_bp = Blueprint('admin', __name__, url_prefix='/admin')

# Catálogo oficial de logos, brasões e selos institucionais utilizados no editor de slides
LOGOS_INSTITUCIONAIS = [
    {
        'codigo': 'barueri',
        'nome': 'Brasão Oficial — Prefeitura de Barueri',
        'categoria': 'Brasão Municipal',
        'uso': 'Cabeçalho principal, capas oficiais e rodapé institucional de todos os templates.',
        'arquivo': 'img/logo-barueri.jpeg',
        'icone': 'bi-shield-check',
        'cor': '#0C2E4E',
        'ativo': True,
    },
    {
        'codigo': 'sit',
        'nome': 'Secretaria de Inovação e Tecnologia (SIT / CIT)',
        'categoria': 'Identidade Setorial',
        'uso': 'Slides de iniciativas digitais, projetos do CIT e relatórios executivos.',
        'arquivo': None,
        'icone': 'bi-cpu',
        'cor': '#0052FF',
        'ativo': True,
    },
    {
        'codigo': 'inovacao',
        'nome': 'Selo Inovação Barueri',
        'categoria': 'Programa Institucional',
        'uso': 'Aberturas temáticas, projetos de transformação digital e kits modulares.',
        'arquivo': None,
        'icone': 'bi-lightning-charge-fill',
        'cor': '#39AFD3',
        'ativo': True,
    },
    {
        'codigo': 'tv',
        'nome': 'TV Inovação Barueri',
        'categoria': 'Mídia & Comunicação',
        'uso': 'Template de Vídeos Institucionais, podcasts e transmissões oficiais.',
        'arquivo': None,
        'icone': 'bi-play-btn-fill',
        'cor': '#8C52FF',
        'ativo': True,
    },
    {
        'codigo': 'onu',
        'nome': 'Selo ONU BR — Alinhamento Agenda 2030',
        'categoria': 'Certificação Global',
        'uso': 'Rodapé institucional acompanhando a régua dos 17 ODS da ONU.',
        'arquivo': None,
        'icone': 'bi-globe-americas',
        'cor': '#039967',
        'ativo': True,
    },
    {
        'codigo': 'premios',
        'nome': 'Selos de Premiações Municipais (Smart Cities / GFHS / InovaCidade)',
        'categoria': 'Reconhecimentos',
        'uso': 'Template de Prêmios e Reconhecimentos oficiais da Prefeitura de Barueri.',
        'arquivo': None,
        'icone': 'bi-trophy-fill',
        'cor': '#F79646',
        'ativo': True,
    },
]


def _serializar_usuario(u):
    """Converte um registro Usuario do banco para dicionário JSON incluindo suas equipes reais."""
    equipes_lista = []
    for v in getattr(u, 'vinculos_equipe', []) or []:
        if v.equipe:
            equipes_lista.append({
                'id': v.equipe.id,
                'nome': v.equipe.nome,
                'cor': v.equipe.cor or '#0052ff',
                'funcao': v.funcao or 'Editor',
            })
    equipes_lista.sort(key=lambda e: e['nome'].lower())
    nomes_equipes = [e['nome'] for e in equipes_lista]
    resumo_equipe = ', '.join(nomes_equipes) if nomes_equipes else 'Sem equipe'

    nomes_pastas = [p.nome for p in (u.pastas or [])]
    return {
        'id': u.id,
        'nome': u.nome or 'Sem nome',
        'email': u.email or '',
        'iniciais': u.iniciais,
        'admin': bool(u.admin),
        'perfil': 'Administrador' if u.admin else 'Editor',
        'status_bool': bool(u.status),
        'status': 'Ativo' if u.status else 'Inativo',
        'equipes': equipes_lista,
        'equipe_ids': [e['id'] for e in equipes_lista],
        'equipe': resumo_equipe,
        'pastas_count': len(nomes_pastas),
        'projetos_count': len(nomes_pastas),
    }


def _serializar_equipe(eq):
    """Converte uma Equipe (com seus membros pré-carregados) para dicionário JSON."""
    membros_lista = []
    for m in sorted(eq.membros or [], key=lambda x: (x.usuario.nome if x.usuario and x.usuario.nome else '').lower()):
        if not m.usuario:
            continue
        membros_lista.append({
            'id': m.usuario.id,
            'vinculo_id': m.id,
            'nome': m.usuario.nome or 'Sem nome',
            'email': m.usuario.email or '',
            'iniciais': m.usuario.iniciais,
            'funcao': m.funcao or 'Editor',
            'perfil': 'Administrador' if m.usuario.admin else 'Editor',
            'status': 'Ativo' if m.usuario.status else 'Inativo',
        })

    return {
        'id': eq.id,
        'nome': eq.nome,
        'secretaria': eq.secretaria or 'Secretaria de Inovação e Tecnologia (CIT)',
        'descricao': eq.descricao or '',
        'cor': eq.cor or '#0052ff',
        'capa_url': eq.capa_url or '',
        'criado_em': eq.criado_em.strftime('%d/%m/%Y') if eq.criado_em else '—',
        'total_membros': len(membros_lista),
        'membros': membros_lista,
    }


# ==============================================================================
# 1. VISÃO GERAL DO ADMINISTRADOR (CONFORME AUDITORIA_PROJETOS_E_ADMIN.md)
# ==============================================================================

@admin_bp.route('/visao-geral')
@login_required
@admin_required
def visao_geral():
    """
    Painel consolidado de governança administrativa com dados reais do PostgreSQL:
    - Slides limitados ao mês vigente (evita explosão cumulativa).
    - Gestão Organizacional focada em Equipes e Usuários.
    - Monitoramento focado na automação SIT, Catálogo Institucional (Templates/ODS) e Logos.
    - Tabela inferior exibindo os Últimos Projetos Ingeridos do Portal SIT.
    """
    agora = datetime.utcnow()
    inicio_mes = agora.replace(day=1, hour=0, minute=0, second=0, microsecond=0)

    usuarios = (
        Usuario.query.options(
            selectinload(Usuario.pastas),
            selectinload(Usuario.vinculos_equipe).joinedload(EquipeMembro.equipe),
        )
        .order_by(Usuario.id.asc())
        .all()
    )

    total_usuarios = len(usuarios)
    usuarios_ativos = sum(1 for u in usuarios if u.status)
    usuarios_admins = sum(1 for u in usuarios if u.admin)

    total_apresentacoes = Apresentacao.query.count()
    # Slides criados no mês vigente (via Apresentacao.data_criacao no mês atual)
    slides_mes_atual = (
        db.session.query(db.func.count(Slide.id))
        .join(Apresentacao, Slide.apresentacao_id == Apresentacao.id)
        .filter(Apresentacao.data_criacao >= inicio_mes)
        .scalar()
        or 0
    )

    total_projetos_cit = Projeto.query.count()
    total_slides_kit = Slide.query.filter(Slide.projeto_id.isnot(None)).count()
    total_equipes = Equipe.query.count()
    total_membros_equipes = EquipeMembro.query.count()
    total_templates = Templates.query.count()
    total_ods = Ods.query.count()
    total_logos = len(LOGOS_INSTITUCIONAIS)

    ultimo_log_sit = LogIngestaoSit.query.order_by(LogIngestaoSit.executado_em.desc()).first()

    # Últimos 5 Projetos Ingeridos/Atualizados do Portal SIT com contagem agregada de slides
    ultimos_projetos_rows = (
        db.session.query(Projeto, db.func.count(Slide.id).label('qtd_slides'))
        .outerjoin(Slide, Slide.projeto_id == Projeto.id)
        .group_by(Projeto.id)
        .order_by(Projeto.criado_em.desc(), Projeto.id.desc())
        .limit(5)
        .all()
    )

    ultimos_projetos_sit = []
    for p, qtd_slides in ultimos_projetos_rows:
        ultimos_projetos_sit.append({
            'id': p.id,
            'nome': p.nome,
            'secretaria': p.secretaria_principal or 'Secretaria de Inovação e Tecnologia (CIT)',
            'ods_vinculados': p.ods_vinculados or [],
            'qtd_slides': int(qtd_slides or 0),
            'criado_em': p.criado_em.strftime('%d/%m/%Y, %H:%M') if p.criado_em else '—',
            'status_operacional': p.status_operacional or 'Em Operação',
        })

    return render_template(
        'admin/administracao.html',
        usuarios=usuarios,
        total_usuarios=total_usuarios,
        usuarios_ativos=usuarios_ativos,
        usuarios_admins=usuarios_admins,
        total_apresentacoes=total_apresentacoes,
        slides_mes_atual=slides_mes_atual,
        total_projetos_cit=total_projetos_cit,
        total_slides_kit=total_slides_kit,
        total_equipes=total_equipes,
        total_membros_equipes=total_membros_equipes,
        total_templates=total_templates,
        total_ods=total_ods,
        total_logos=total_logos,
        ultimo_log_sit=ultimo_log_sit,
        ultimos_projetos_sit=ultimos_projetos_sit,
    )


# ==============================================================================
# 2. GESTÃO DE USUÁRIOS (NOMENCLATURA PADRONIZADA + COLUNA EQUIPES)
# ==============================================================================

@admin_bp.route('/usuario')
@login_required
@admin_required
def usuario():
    usuarios = (
        Usuario.query.options(
            selectinload(Usuario.pastas),
            selectinload(Usuario.vinculos_equipe).joinedload(EquipeMembro.equipe),
        )
        .order_by(Usuario.id.asc())
        .all()
    )
    equipes_disponiveis = Equipe.query.order_by(Equipe.nome.asc()).all()
    usuarios_json = [_serializar_usuario(u) for u in usuarios]
    equipes_json = [{'id': e.id, 'nome': e.nome, 'cor': e.cor or '#0052ff'} for e in equipes_disponiveis]
    return render_template(
        'admin/admin_funcionarios.html',
        usuarios=usuarios,
        usuarios_json=usuarios_json,
        equipes_disponiveis=equipes_json,
    )


@admin_bp.route('/api/usuarios', methods=['GET'])
@login_required
@admin_required
def listar_usuarios_api():
    usuarios = (
        Usuario.query.options(
            selectinload(Usuario.pastas),
            selectinload(Usuario.vinculos_equipe).joinedload(EquipeMembro.equipe),
        )
        .order_by(Usuario.id.asc())
        .all()
    )
    return jsonify({
        'status': 'sucesso',
        'usuarios': [_serializar_usuario(u) for u in usuarios]
    })


@admin_bp.route('/usuario/criar', methods=['POST'])
@login_required
@admin_required
def criar_usuario():
    """Cria um novo usuário, sua credencial Bcrypt e vínculos iniciais de equipes no PostgreSQL."""
    data = request.get_json(silent=True) or request.form

    nome = (data.get('nome') or '').strip()
    email = (data.get('email') or '').strip().lower()
    senha = (data.get('senha') or '').strip() or 'barueri123'
    perfil = (data.get('perfil') or 'Editor').strip()
    status_str = (data.get('status') or 'Ativo').strip()
    equipe_ids = data.get('equipe_ids') if isinstance(data, dict) else []

    if not nome or not email:
        if request.is_json:
            return jsonify({'status': 'erro', 'mensagem': 'Nome e e-mail são obrigatórios.'}), 400
        flash('Nome e e-mail são obrigatórios.', 'danger')
        return redirect(url_for('admin.usuario'))

    existente = Usuario.query.filter(db.func.lower(Usuario.email) == email).first()
    if existente:
        if request.is_json:
            return jsonify({'status': 'erro', 'mensagem': 'Já existe um usuário cadastrado com este e-mail.'}), 400
        flash('Já existe um usuário cadastrado com este e-mail.', 'danger')
        return redirect(url_for('admin.usuario'))

    is_admin = (perfil.lower() == 'administrador')
    is_ativo = (status_str.lower() != 'inativo')

    try:
        novo_usuario = Usuario(
            nome=nome,
            email=email,
            admin=is_admin,
            status=is_ativo
        )
        db.session.add(novo_usuario)
        db.session.flush()

        senha_hash = bcrypt.generate_password_hash(senha).decode('utf-8')
        nova_senha = Senha(
            usuario_id=novo_usuario.id,
            senha=senha_hash
        )
        db.session.add(nova_senha)

        if isinstance(equipe_ids, list):
            for eq_id in set(equipe_ids):
                try:
                    eq_obj = db.session.get(Equipe, int(eq_id))
                    if eq_obj:
                        db.session.add(EquipeMembro(
                            equipe_id=eq_obj.id,
                            usuario_id=novo_usuario.id,
                            funcao='Líder da Equipe' if is_admin else 'Editor'
                        ))
                except (ValueError, TypeError):
                    continue

        db.session.commit()

        usuario_recarregado = (
            Usuario.query.options(
                selectinload(Usuario.pastas),
                selectinload(Usuario.vinculos_equipe).joinedload(EquipeMembro.equipe),
            )
            .filter_by(id=novo_usuario.id)
            .first()
        )

        if request.is_json:
            return jsonify({
                'status': 'sucesso',
                'mensagem': f'Usuário "{nome}" cadastrado com sucesso no banco de dados!',
                'usuario': _serializar_usuario(usuario_recarregado)
            })

        flash(f'Usuário "{nome}" cadastrado com sucesso!', 'success')
        return redirect(url_for('admin.usuario'))

    except Exception as e:
        db.session.rollback()
        if request.is_json:
            return jsonify({'status': 'erro', 'mensagem': f'Erro ao salvar no banco: {str(e)}'}), 500
        flash(f'Erro ao salvar no banco: {str(e)}', 'danger')
        return redirect(url_for('admin.usuario'))


@admin_bp.route('/usuario/editar/<int:id>', methods=['POST'])
@login_required
@admin_required
def editar_usuario(id):
    """Atualiza os dados e vínculos de equipes de um usuário existente no PostgreSQL."""
    u = Usuario.query.get_or_404(id)
    data = request.get_json(silent=True) or request.form

    nome = (data.get('nome') or '').strip()
    email = (data.get('email') or '').strip().lower()
    nova_senha = (data.get('senha') or '').strip()
    perfil = (data.get('perfil') or '').strip()
    status_str = (data.get('status') or '').strip()
    equipe_ids = data.get('equipe_ids') if isinstance(data, dict) and 'equipe_ids' in data else None

    if not nome or not email:
        if request.is_json:
            return jsonify({'status': 'erro', 'mensagem': 'Nome e e-mail são obrigatórios.'}), 400
        flash('Nome e e-mail são obrigatórios.', 'danger')
        return redirect(url_for('admin.usuario'))

    outro = Usuario.query.filter(db.func.lower(Usuario.email) == email, Usuario.id != u.id).first()
    if outro:
        if request.is_json:
            return jsonify({'status': 'erro', 'mensagem': 'Este e-mail já está em uso por outro usuário.'}), 400
        flash('Este e-mail já está em uso por outro usuário.', 'danger')
        return redirect(url_for('admin.usuario'))

    try:
        u.nome = nome
        u.email = email
        if perfil:
            u.admin = (perfil.lower() == 'administrador')
        if status_str:
            u.status = (status_str.lower() == 'ativo')

        if nova_senha:
            senha_hash = bcrypt.generate_password_hash(nova_senha).decode('utf-8')
            if u.senha_obj:
                u.senha_obj.senha = senha_hash
            else:
                db.session.add(Senha(usuario_id=u.id, senha=senha_hash))

        if isinstance(equipe_ids, list):
            desejados = set()
            for eq_id in equipe_ids:
                try:
                    desejados.add(int(eq_id))
                except (ValueError, TypeError):
                    continue
            atuais = {v.equipe_id: v for v in EquipeMembro.query.filter_by(usuario_id=u.id).all()}
            for eq_id_atual, vinculo in atuais.items():
                if eq_id_atual not in desejados:
                    db.session.delete(vinculo)
            for eq_id_novo in desejados:
                if eq_id_novo not in atuais and db.session.get(Equipe, eq_id_novo):
                    db.session.add(EquipeMembro(
                        equipe_id=eq_id_novo,
                        usuario_id=u.id,
                        funcao='Líder da Equipe' if u.admin else 'Editor'
                    ))

        db.session.commit()
        limpar_cache_usuario_sessao(u.id)

        usuario_recarregado = (
            Usuario.query.options(
                selectinload(Usuario.pastas),
                selectinload(Usuario.vinculos_equipe).joinedload(EquipeMembro.equipe),
            )
            .filter_by(id=u.id)
            .first()
        )

        if request.is_json:
            return jsonify({
                'status': 'sucesso',
                'mensagem': f'Dados de "{u.nome}" atualizados no banco de dados!',
                'usuario': _serializar_usuario(usuario_recarregado)
            })

        flash('Usuário atualizado com sucesso!', 'success')
        return redirect(url_for('admin.usuario'))

    except Exception as e:
        db.session.rollback()
        if request.is_json:
            return jsonify({'status': 'erro', 'mensagem': f'Erro ao atualizar usuário: {str(e)}'}), 500
        flash(f'Erro ao atualizar usuário: {str(e)}', 'danger')
        return redirect(url_for('admin.usuario'))


@admin_bp.route('/usuario/excluir/<int:id>', methods=['POST', 'DELETE'])
@login_required
@admin_required
def excluir_usuario(id):
    """Remove um usuário do banco de dados PostgreSQL."""
    u = Usuario.query.get_or_404(id)

    if current_user.is_authenticated and u.id == current_user.id:
        if request.is_json:
            return jsonify({'status': 'erro', 'mensagem': 'Você não pode excluir a sua própria conta em uso.'}), 400
        flash('Você não pode excluir a sua própria conta em uso.', 'warning')
        return redirect(url_for('admin.usuario'))

    try:
        EquipeMembro.query.filter_by(usuario_id=u.id).delete(synchronize_session=False)

        for proj in list(u.pastas):
            for ap in list(proj.apresentacoes):
                for s in list(ap.slides):
                    CampoPreenchido.query.filter_by(slide_id=s.id).delete(synchronize_session=False)
                    db.session.delete(s)
                db.session.delete(ap)
            db.session.delete(proj)

        if u.senha_obj:
            db.session.delete(u.senha_obj)

        u_id = u.id
        db.session.delete(u)
        db.session.commit()
        limpar_cache_usuario_sessao(u_id)
        limpar_cache_pastas_usuario(u_id)

        if request.is_json:
            return jsonify({'status': 'sucesso', 'mensagem': 'Usuário removido do banco de dados!'})

        flash('Usuário removido com sucesso!', 'success')
        return redirect(url_for('admin.usuario'))

    except Exception as e:
        db.session.rollback()
        if request.is_json:
            return jsonify({'status': 'erro', 'mensagem': f'Erro ao excluir usuário: {str(e)}'}), 500
        flash(f'Erro ao excluir usuário: {str(e)}', 'danger')
        return redirect(url_for('admin.usuario'))


# ==============================================================================
# 3. GESTÃO DE EQUIPES (ADMIN — 100% POSTGRESQL, ZERO LOCALSTORAGE)
# ==============================================================================

@admin_bp.route('/equipes')
@login_required
@admin_required
def equipes():
    """Tela administrativa para criação, edição, exclusão e gestão de membros das equipes."""
    usuarios = (
        Usuario.query.options(
            selectinload(Usuario.pastas),
            selectinload(Usuario.vinculos_equipe).joinedload(EquipeMembro.equipe),
        )
        .order_by(Usuario.nome.asc())
        .all()
    )
    equipes_db = (
        Equipe.query.options(
            selectinload(Equipe.membros).joinedload(EquipeMembro.usuario)
        )
        .order_by(Equipe.nome.asc())
        .all()
    )
    return render_template(
        'admin/admin_equipes.html',
        usuarios=usuarios,
        usuarios_json=[_serializar_usuario(u) for u in usuarios],
        equipes_json=[_serializar_equipe(eq) for eq in equipes_db],
    )


@admin_bp.route('/api/equipes', methods=['GET', 'POST'])
@login_required
@admin_required
def api_equipes():
    """
    GET: Retorna todas as equipes e membros persistidos no PostgreSQL.
    POST: Cria uma nova equipe institucional com membros iniciais (restrito a Admin).
    """
    if request.method == 'GET':
        equipes_db = (
            Equipe.query.options(
                selectinload(Equipe.membros).joinedload(EquipeMembro.usuario)
            )
            .order_by(Equipe.nome.asc())
            .all()
        )
        return jsonify({
            'status': 'sucesso',
            'total': len(equipes_db),
            'equipes': [_serializar_equipe(eq) for eq in equipes_db],
        })

    data = request.get_json(silent=True) or {}
    nome = (data.get('nome') or '').strip()
    secretaria = (data.get('secretaria') or 'Secretaria de Inovação e Tecnologia (CIT)').strip()
    descricao = (data.get('descricao') or '').strip()
    cor = (data.get('cor') or '#0052ff').strip()
    capa_url = (data.get('capa_url') or '').strip() or None
    membros_ids = data.get('membros_ids') or []

    if not nome:
        return jsonify({'status': 'erro', 'mensagem': 'Informe o nome da equipe.'}), 400

    existente = Equipe.query.filter(db.func.lower(Equipe.nome) == nome.lower()).first()
    if existente:
        return jsonify({'status': 'erro', 'mensagem': f'Já existe uma equipe chamada "{nome}".'}), 400

    try:
        nova_eq = Equipe(
            nome=nome,
            secretaria=secretaria,
            descricao=descricao,
            cor=cor,
            capa_url=capa_url,
            criado_por_id=current_user.id,
        )
        db.session.add(nova_eq)
        db.session.flush()

        for uid in set(membros_ids):
            try:
                u_obj = db.session.get(Usuario, int(uid))
                if u_obj:
                    db.session.add(EquipeMembro(
                        equipe_id=nova_eq.id,
                        usuario_id=u_obj.id,
                        funcao='Líder da Equipe' if u_obj.admin else 'Editor',
                    ))
            except (ValueError, TypeError):
                continue

        db.session.commit()

        eq_recarregada = (
            Equipe.query.options(selectinload(Equipe.membros).joinedload(EquipeMembro.usuario))
            .filter_by(id=nova_eq.id)
            .first()
        )
        return jsonify({
            'status': 'sucesso',
            'mensagem': f'Equipe "{nome}" criada com sucesso no banco de dados!',
            'equipe': _serializar_equipe(eq_recarregada),
        }), 201
    except Exception as e:
        db.session.rollback()
        return jsonify({'status': 'erro', 'mensagem': f'Erro ao criar equipe: {str(e)}'}), 500


@admin_bp.route('/api/equipes/<int:equipe_id>/editar', methods=['POST'])
@login_required
@admin_required
def api_editar_equipe(equipe_id):
    """Atualiza metadados de uma equipe institucional existente."""
    eq = Equipe.query.get_or_404(equipe_id)
    data = request.get_json(silent=True) or {}

    nome = (data.get('nome') or '').strip()
    if not nome:
        return jsonify({'status': 'erro', 'mensagem': 'O nome da equipe é obrigatório.'}), 400

    duplicada = Equipe.query.filter(db.func.lower(Equipe.nome) == nome.lower(), Equipe.id != eq.id).first()
    if duplicada:
        return jsonify({'status': 'erro', 'mensagem': 'Já existe outra equipe com este nome.'}), 400

    try:
        eq.nome = nome
        if 'secretaria' in data:
            eq.secretaria = (data.get('secretaria') or '').strip() or eq.secretaria
        if 'descricao' in data:
            eq.descricao = (data.get('descricao') or '').strip()
        if 'cor' in data and data.get('cor'):
            eq.cor = data.get('cor').strip()
        if 'capa_url' in data:
            eq.capa_url = (data.get('capa_url') or '').strip() or None

        db.session.commit()
        eq_recarregada = (
            Equipe.query.options(selectinload(Equipe.membros).joinedload(EquipeMembro.usuario))
            .filter_by(id=eq.id)
            .first()
        )
        return jsonify({
            'status': 'sucesso',
            'mensagem': f'Equipe "{eq.nome}" atualizada com sucesso!',
            'equipe': _serializar_equipe(eq_recarregada),
        })
    except Exception as e:
        db.session.rollback()
        return jsonify({'status': 'erro', 'mensagem': f'Erro ao atualizar equipe: {str(e)}'}), 500


@admin_bp.route('/api/equipes/<int:equipe_id>/excluir', methods=['POST', 'DELETE'])
@login_required
@admin_required
def api_excluir_equipe(equipe_id):
    """Remove uma equipe e seus vínculos do banco de dados."""
    eq = Equipe.query.get_or_404(equipe_id)
    try:
        nome_eq = eq.nome
        db.session.delete(eq)
        db.session.commit()
        return jsonify({
            'status': 'sucesso',
            'mensagem': f'Equipe "{nome_eq}" excluída com sucesso!'
        })
    except Exception as e:
        db.session.rollback()
        return jsonify({'status': 'erro', 'mensagem': f'Erro ao excluir equipe: {str(e)}'}), 500


@admin_bp.route('/api/equipes/<int:equipe_id>/membros', methods=['POST'])
@login_required
@admin_required
def api_adicionar_membro_equipe(equipe_id):
    """Vincula um usuário real do banco de dados a uma equipe."""
    eq = Equipe.query.get_or_404(equipe_id)
    data = request.get_json(silent=True) or {}
    usuario_id = data.get('usuario_id')
    funcao = (data.get('funcao') or 'Editor').strip()

    if not usuario_id:
        return jsonify({'status': 'erro', 'mensagem': 'Selecione um usuário cadastrado para adicionar à equipe.'}), 400

    try:
        u_obj = db.session.get(Usuario, int(usuario_id))
    except (ValueError, TypeError):
        u_obj = None

    if not u_obj:
        return jsonify({'status': 'erro', 'mensagem': 'Usuário não encontrado no banco de dados.'}), 404

    vinculo = EquipeMembro.query.filter_by(equipe_id=eq.id, usuario_id=u_obj.id).first()
    try:
        if vinculo:
            vinculo.funcao = funcao
            msg = f'Função de "{u_obj.nome}" atualizada para {funcao}.'
        else:
            db.session.add(EquipeMembro(equipe_id=eq.id, usuario_id=u_obj.id, funcao=funcao))
            msg = f'Usuário "{u_obj.nome}" adicionado à equipe "{eq.nome}"!'
        db.session.commit()

        eq_recarregada = (
            Equipe.query.options(selectinload(Equipe.membros).joinedload(EquipeMembro.usuario))
            .filter_by(id=eq.id)
            .first()
        )
        return jsonify({
            'status': 'sucesso',
            'mensagem': msg,
            'equipe': _serializar_equipe(eq_recarregada),
        })
    except Exception as e:
        db.session.rollback()
        return jsonify({'status': 'erro', 'mensagem': f'Erro ao vincular membro: {str(e)}'}), 500


@admin_bp.route('/api/equipes/<int:equipe_id>/membros/<int:usuario_id>/remover', methods=['POST', 'DELETE'])
@login_required
@admin_required
def api_remover_membro_equipe(equipe_id, usuario_id):
    """Remove o vínculo de um usuário em uma equipe."""
    eq = Equipe.query.get_or_404(equipe_id)
    vinculo = EquipeMembro.query.filter_by(equipe_id=eq.id, usuario_id=usuario_id).first()
    if not vinculo:
        return jsonify({'status': 'erro', 'mensagem': 'Vínculo não encontrado nesta equipe.'}), 404

    try:
        db.session.delete(vinculo)
        db.session.commit()

        eq_recarregada = (
            Equipe.query.options(selectinload(Equipe.membros).joinedload(EquipeMembro.usuario))
            .filter_by(id=eq.id)
            .first()
        )
        return jsonify({
            'status': 'sucesso',
            'mensagem': 'Membro removido da equipe com sucesso!',
            'equipe': _serializar_equipe(eq_recarregada),
        })
    except Exception as e:
        db.session.rollback()
        return jsonify({'status': 'erro', 'mensagem': f'Erro ao remover membro: {str(e)}'}), 500


# ==============================================================================
# 4. FONTES DE DADOS E GOVERNANÇA EM 3 ABAS (ODS, LOGOS E AUTOMAÇÃO SIT)
# ==============================================================================

@admin_bp.route('/fonte-de-dados')
@login_required
@admin_required
def fonte_dados():
    """
    Painel de Fontes de Dados e Governança Institucional em 3 Abas Operacionais:
    1. Catálogo dos 17 ODS da ONU com contagem real de projetos vinculados.
    2. Logos, Brasões e Selos Institucionais de Barueri.
    3. Automação e Ingestão de Projetos do Portal SIT (GitHub Actions + histórico real).
    """
    ods_lista = obter_ods_cacheados()

    # Contagem real de projetos municipais vinculados a cada número de ODS
    contagem_ods = {o['numero']: 0 for o in ods_lista}
    projetos_ods_rows = db.session.query(Projeto.ods_vinculados).all()
    for (ods_arr,) in projetos_ods_rows:
        if isinstance(ods_arr, list):
            for num in ods_arr:
                try:
                    n_int = int(num)
                    if n_int in contagem_ods:
                        contagem_ods[n_int] += 1
                except (ValueError, TypeError):
                    continue

    ods_enriquecidos = []
    for o in ods_lista:
        item = dict(o)
        item['total_projetos'] = contagem_ods.get(o['numero'], 0)
        ods_enriquecidos.append(item)

    total_projetos_cit = Projeto.query.count()
    total_slides_kit = Slide.query.filter(Slide.projeto_id.isnot(None)).count()
    historico_sit = (
        LogIngestaoSit.query
        .order_by(LogIngestaoSit.executado_em.desc())
        .limit(10)
        .all()
    )
    ultimo_log = historico_sit[0] if historico_sit else None

    return render_template(
        'admin/admin_fontes.html',
        ods_lista=ods_enriquecidos,
        logos_institucionais=LOGOS_INSTITUCIONAIS,
        total_projetos_cit=total_projetos_cit,
        total_slides_kit=total_slides_kit,
        historico_sit=historico_sit,
        ultimo_log=ultimo_log,
    )


@admin_bp.route('/api/sit/sincronizar', methods=['POST'])
@login_required
@admin_required
def api_sincronizar_sit():
    """
    Aciona verificação/sincronização do acervo do Portal SIT e registra log real em apresentacao.log_ingestao_sit.
    Conforme diretriz de blindagem do PDD (não bloquear request HTTP com web scraping de 114 páginas):
    - Se GITHUB_TOKEN e GITHUB_REPO estiverem configurados, dispara workflow_dispatch no GitHub Actions.
    - Sempre executa auditoria rápida de integridade do acervo no PostgreSQL e renova o cache em memória.
    """
    t0 = time.perf_counter()
    origem = 'manual_admin'
    status_exec = 'sucesso'
    mensagem = ''

    try:
        # Invalida o cache do catálogo de projetos para forçar leitura fresca do PostgreSQL
        limpar_cache_projetos_cit()
        total_proj = Projeto.query.count()
        total_slides_kit = Slide.query.filter(Slide.projeto_id.isnot(None)).count()

        gh_token = os.environ.get('GITHUB_TOKEN')
        gh_repo = os.environ.get('GITHUB_REPO')
        if gh_token and gh_repo:
            import requests
            resp = requests.post(
                f'https://api.github.com/repos/{gh_repo}/actions/workflows/ingestao_cit_cron.yml/dispatches',
                headers={
                    'Authorization': f'Bearer {gh_token}',
                    'Accept': 'application/vnd.github+json',
                },
                json={'ref': 'main'},
                timeout=10,
            )
            if resp.status_code in (200, 201, 204):
                mensagem = f'Workflow GitHub Actions disparado com sucesso! Base atual verificada: {total_proj} iniciativas e {total_slides_kit} slides de kit.'
            else:
                status_exec = 'parcial'
                mensagem = f'Cache renovado ({total_proj} projetos). Retorno GitHub API: HTTP {resp.status_code}.'
        else:
            mensagem = (
                f'Sincronização de cache e auditoria concluída com sucesso: '
                f'{total_proj} iniciativas oficiais e {total_slides_kit} slides de kit validados. '
                f'(Ingestão completa em lote executada via GitHub Actions / 08_ingestao_portal_sit.py).'
            )

        duracao = round(time.perf_counter() - t0, 2)
        novo_log = LogIngestaoSit(
            origem=origem,
            status=status_exec,
            projetos_processados=total_proj,
            slides_gerados=total_slides_kit,
            duracao_segundos=duracao,
            mensagem=mensagem,
            executado_por_id=current_user.id,
        )
        db.session.add(novo_log)
        db.session.commit()

        return jsonify({
            'status': 'sucesso',
            'mensagem': mensagem,
            'log': {
                'id': novo_log.id,
                'origem': novo_log.origem,
                'status': novo_log.status,
                'projetos_processados': novo_log.projetos_processados,
                'slides_gerados': novo_log.slides_gerados,
                'duracao_segundos': novo_log.duracao_segundos,
                'mensagem': novo_log.mensagem,
                'executado_em': novo_log.executado_em.strftime('%d/%m/%Y às %H:%M') if novo_log.executado_em else 'Agora',
            }
        })
    except Exception as e:
        db.session.rollback()
        return jsonify({'status': 'erro', 'mensagem': f'Falha ao sincronizar automação SIT: {str(e)}'}), 500
