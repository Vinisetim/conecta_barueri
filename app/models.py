from app import db, bcrypt, login_manager
from flask_login import UserMixin

@login_manager.user_loader
def load_user(user_id):
    """
    Callback obrigatório do Flask-Login para restaurar o usuário da sessão.
    Utiliza SimpleCache (chave isolada 'user_session_<id>', TTL 120s) retornando
    um objeto leve CachedUser(UserMixin) para eliminar a query de autenticação
    a cada requisição HTTP, mantendo 100% de compatibilidade com Flask-Login.
    """
    from app.services.cache_service import obter_usuario_sessao_cacheado
    return obter_usuario_sessao_cacheado(user_id, ttl=120)

class Usuario(UserMixin, db.Model):
    # Configurações da tabela e isolamento no schema 'login'
    __tablename__ = 'usuario'
    __table_args__ = {'schema': 'login'}

    # Colunas de identificação e perfil
    id = db.Column(db.Integer, primary_key=True)
    nome = db.Column(db.String(255))
    email = db.Column(db.Text)
    admin = db.Column(db.Boolean, default=False)
    status = db.Column(db.Boolean, default=True)

    # Relacionamento 1:1 com a tabela de credenciais (isolamento de segurança)
    senha_obj = db.relationship('Senha', backref='usuario', uselist=False, cascade='all, delete-orphan')
    pastas = db.relationship('Pasta', backref='dono', lazy=True)
    vinculos_equipe = db.relationship(
        'EquipeMembro',
        backref='usuario',
        lazy=True,
        cascade='all, delete-orphan'
    )

    @property
    def projetos(self):
        """Compatibilidade com código legado: retorna as pastas do usuário."""
        return self.pastas

    @property
    def iniciais(self):
        """
        Retorna as iniciais do nome do usuário (ex: 'Equipe de DEV' -> 'ED') para o avatar.
        Ignora trechos entre parênteses (ex: '(SIT)') e tokens não alfabéticos.
        """
        if not self.nome or not self.nome.strip():
            return "US"
        import re
        sem_parenteses = re.sub(r'\([^)]*\)', ' ', self.nome)
        palavras = re.findall(r'[^\W\d_]+', sem_parenteses, flags=re.UNICODE)
        if not palavras:
            palavras = re.findall(r'[^\W\d_]+', self.nome, flags=re.UNICODE)
        if not palavras:
            return "US"
        partes = [p for p in palavras if p.lower() not in ('de', 'da', 'do', 'dos', 'das', 'e')]
        if not partes:
            partes = palavras
        if len(partes) >= 2:
            return (partes[0][0] + partes[-1][0]).upper()
        return partes[0][:2].upper()

    @property
    def is_active(self):
        """
        Determina se a conta do usuário está ativa no sistema.
        Contas desativadas (status=False) são impedidas de autenticar pelo Flask-Login.
        """
        return bool(self.status)

    @property
    def senha(self):
        """
        Propriedade de compatibilidade: permite acessar o registro de senha
        tanto via usuario.senha quanto usuario.senha_obj.
        """
        return self.senha_obj

    def verificar_senha(self, senha_digitada):
        """
        Verifica com segurança se a senha informada corresponde ao hash Bcrypt gravado.
        Retorna False se o usuário não possuir registro de credencial associado.
        """
        if not self.senha_obj or not self.senha_obj.senha:
            return False
        return bcrypt.check_password_hash(self.senha_obj.senha, senha_digitada)

class Senha(db.Model):
    __tablename__ = 'senhas'
    __table_args__ = {'schema': 'login'}

    #colunas

    # o usuario id aqui vai funcionar como chave estrengeira que liga as duas e como chave primaria desta tabela
    usuario_id = db.Column(db.Integer, db.ForeignKey('login.usuario.id'), primary_key=True)

    #senha criptografada
    senha = db.Column(db.String(255), nullable=False)

class Pasta(db.Model):
    """
    Mapeia a tabela apresentacao.pasta
    Diretório pessoal do usuário para organizar apresentações de slides.
    """
    __tablename__ = 'pasta'
    __table_args__ = {'schema': 'apresentacao'}

    id = db.Column(db.Integer, primary_key=True)
    usuario_id = db.Column(db.Integer, db.ForeignKey('login.usuario.id'), nullable=False)
    nome = db.Column(db.String(255), nullable=False)
    descricao = db.Column(db.Text)
    capa_uri = db.Column(db.String(255))

    apresentacoes = db.relationship('Apresentacao', backref='pasta_pai', lazy=True, cascade='all, delete-orphan')


class Projeto(db.Model):
    """
    Mapeia a tabela apresentacao.projeto
    Iniciativa Municipal Oficial do CIT de Barueri.
    Guarda metadados institucionais e provê os slides mestres do Kit modular.
    """
    __tablename__ = 'projeto'
    __table_args__ = {'schema': 'apresentacao'}

    id = db.Column(db.Integer, primary_key=True)
    slug = db.Column(db.String(200), unique=True, nullable=False)
    nome = db.Column(db.String(255), nullable=False)
    secretaria_principal = db.Column(db.String(150))
    resumo = db.Column(db.Text)
    descricao_completa = db.Column(db.Text)
    foto_url = db.Column(db.String(500))
    destaques = db.Column(db.JSON)       # 3 marcos de destaque
    beneficios = db.Column(db.JSON)      # 3 cards de pilares de benefícios
    data_implantacao = db.Column(db.String(50))
    status_operacional = db.Column(db.String(100))
    ods_vinculados = db.Column(db.JSON)  # IDs numéricos dos ODS
    criado_em = db.Column(db.DateTime, default=db.func.current_timestamp())

    slides_kit = db.relationship('Slide', backref='projeto_pai', lazy=True, cascade='all, delete-orphan')


class Apresentacao(db.Model):
    """
    Mapeia a tabela apresentacao.apresentacao.
    Arquivo renderizável de slides do usuário.
    """
    __tablename__ = 'apresentacao'
    __table_args__ = {'schema': 'apresentacao'}

    id = db.Column(db.Integer, primary_key=True)
    pasta_id = db.Column(db.Integer, db.ForeignKey('apresentacao.pasta.id'), nullable=False)
    nome = db.Column(db.String(200), nullable=False)
    data_criacao = db.Column(db.DateTime, default=db.func.current_timestamp())

    slides = db.relationship('Slide', backref='apresentacao_pai', lazy=True, cascade='all, delete-orphan')

    # Propriedades de compatibilidade com o código legado:
    @property
    def projeto_id(self):
        return self.pasta_id

    @projeto_id.setter
    def projeto_id(self, val):
        self.pasta_id = val

    @property
    def projeto(self):
        return self.pasta_pai

    @property
    def pasta(self):
        return self.pasta_pai


class Templates(db.Model):
    """
    Mapeia a tabela apresentacao.templates
    Representa o template (o 'molde') do slide
    """
    __tablename__ = 'templates'
    __table_args__ = {'schema': 'apresentacao'}

    id = db.Column(db.Integer, primary_key=True)
    nome = db.Column(db.String(100), nullable=False)
    codigo = db.Column(db.String(50), nullable=False, unique=True)
    descricao = db.Column(db.String(255))

    slides_que_usam = db.relationship('Slide', backref='template_usado', lazy=True)


class Slide(db.Model):
    """
    Mapeia a tabela apresentacao.slide
    Pode pertencer a uma Apresentação de usuário OU a um Projeto do CIT (kit mestre).
    """
    __tablename__ = 'slide'
    __table_args__ = {'schema': 'apresentacao'}

    id = db.Column(db.Integer, primary_key=True)
    apresentacao_id = db.Column(db.Integer, db.ForeignKey('apresentacao.apresentacao.id'), nullable=True)
    projeto_id = db.Column(db.Integer, db.ForeignKey('apresentacao.projeto.id'), nullable=True)
    template_id = db.Column(db.Integer, db.ForeignKey('apresentacao.templates.id'), nullable=False)
    ordem = db.Column(db.Integer, nullable=False)

    alinhamento_texto = db.Column(db.String(20), default='left')
    filtro_fundo = db.Column(db.String(20), default='nenhum')
    estilo_fundo = db.Column(db.String(30), default='contained')
    cabecalho_ativo = db.Column(db.Boolean, default=False)

    campos = db.relationship('CampoPreenchido', backref='slide_pai', lazy=True, cascade='all, delete-orphan')
    slots_flexiveis = db.relationship('SlotFlexivel', backref='slide_pai', lazy=True, cascade='all, delete-orphan')


class CampoPreenchido(db.Model):
    """
    Mapeia a tabela apresentacao.campo_preenchido
    Guarda os dados flexíveis de cada template, permitindo reuso de mídias
    e estilização tipográfica individual por campo de texto.
    """

    __tablename__ = 'campo_preenchido'
    __table_args__ = {'schema':'apresentacao'}

    id = db.Column(db.Integer, primary_key=True)

    # De qual slide esse campo foi preenchido:
    slide_id = db.Column(db.Integer, db.ForeignKey('apresentacao.slide.id'), nullable=False)

    # O "slot" que esse campo ocupa. Ex: "titulo_principal", "imagem_fundo", "video_url"
    chave_campo = db.Column(db.String(100), nullable=False)

    # As três fontes de dados possíveis:
    # Fonte 1: Manual (o editor adicionou um texto ou imagem nova)
    valor_manual = db.Column(db.Text)

    # Fonte 2: Reúso Mídia (auto-relacionamento)
    campo_origem_id = db.Column(db.Integer, db.ForeignKey('apresentacao.campo_preenchido.id'))

    # Fonte 3: Indicador oficial tratado de Barueri
    indicador_id = db.Column(db.Integer, db.ForeignKey('apresentacao.indicador.id'), nullable=True)

    # Estilização tipográfica individual por campo de texto (quando aplicável)
    tamanho_texto = db.Column(db.String(20))   # Ex: '32px', '1.5rem' ou '24'
    cor_texto = db.Column(db.String(20))       # Ex: '#0052FF', '#FFFFFF', '#212529'
    fonte = db.Column(db.String(50))           # Ex: 'Montserrat', 'Inter', 'Roboto'

    data_criacao = db.Column(db.DateTime, default=db.func.current_timestamp())

class SlotFlexivel(db.Model):
    """
    Mapeia apresentacao.slot_flexivel
    Elemento sobrepostos e ancorados na matriz 3x3
    """

    __tablename__ = 'slot_flexivel'
    __table_args__ = {'schema':'apresentacao'}

    id = db.Column(db.Integer, primary_key=True)
    slide_id = db.Column(db.Integer, db.ForeignKey('apresentacao.slide.id'), nullable=False)

    tipo_elemento = db.Column(db.String(50), nullable=False)
    posicao_matriz = db.Column(db.String(30), nullable=False)
    config_json = db.Column(db.JSON, nullable=False)


class Ods(db.Model):
    """
    Mapeia a tabela apresentacao.ods
    Catálogo dos 17 Objetivos de Desenvolvimento Sustentável da ONU (com URL de imagem editável).
    """
    __tablename__ = 'ods'
    __table_args__ = {'schema': 'apresentacao'}

    id = db.Column(db.Integer, primary_key=True)
    numero = db.Column(db.Integer, unique=True, nullable=False)
    titulo = db.Column(db.String(150), nullable=False)
    descricao = db.Column(db.Text)
    icone_url = db.Column(db.Text)
    cor_hex = db.Column(db.String(10))


class LogoInstitucional(db.Model):
    """
    Mapeia apresentacao.logo_institucional.
    Catálogo dinâmico de brasões, logotipos e selos institucionais gerenciáveis pelo Admin.
    """
    __tablename__ = 'logo_institucional'
    __table_args__ = {'schema': 'apresentacao'}

    id = db.Column(db.Integer, primary_key=True)
    codigo = db.Column(db.String(60), unique=True, nullable=False)
    nome = db.Column(db.String(150), nullable=False)
    categoria = db.Column(db.String(80), default='Identidade Institucional')
    uso = db.Column(db.Text, default='')
    imagem_url = db.Column(db.Text, nullable=True)
    icone = db.Column(db.String(60), default='bi-shield-check')
    cor = db.Column(db.String(20), default='#0C2E4E')
    ativo = db.Column(db.Boolean, default=True, nullable=False)
    ordem = db.Column(db.Integer, default=0, nullable=False)


class CorPadrao(db.Model):
    """
    Mapeia apresentacao.cor_padrao.
    Paleta oficial de cores de Barueri gerenciável pelo Admin e consumida por todos os slides.
    """
    __tablename__ = 'cor_padrao'
    __table_args__ = {'schema': 'apresentacao'}

    id = db.Column(db.Integer, primary_key=True)
    nome = db.Column(db.String(80), nullable=False)
    hex_valor = db.Column(db.String(12), unique=True, nullable=False)
    ordem = db.Column(db.Integer, default=0, nullable=False)


class FontePadrao(db.Model):
    """
    Mapeia apresentacao.fonte_padrao.
    Tipografias homologadas do sistema (com URL de stylesheet CSS) gerenciáveis pelo Admin.
    """
    __tablename__ = 'fonte_padrao'
    __table_args__ = {'schema': 'apresentacao'}

    id = db.Column(db.Integer, primary_key=True)
    nome = db.Column(db.String(80), unique=True, nullable=False)
    familia_css = db.Column(db.String(150), nullable=False)
    url_stylesheet = db.Column(db.Text, nullable=True)
    ordem = db.Column(db.Integer, default=0, nullable=False)


class IconePadrao(db.Model):
    """
    Mapeia apresentacao.icone_padrao.
    Biblioteca institucional de ícones e selos/troféus (por URL de imagem ou classe Bootstrap Icons)
    gerenciada em Admin > Fontes de Dados e consumida pelo Editor e Player Público.
    """
    __tablename__ = 'icone_padrao'
    __table_args__ = {'schema': 'apresentacao'}

    id = db.Column(db.Integer, primary_key=True)
    nome = db.Column(db.String(100), nullable=False)
    categoria = db.Column(db.String(60), default='Prêmios e Selos', nullable=False)
    classe_css = db.Column(db.String(80), nullable=True)
    imagem_url = db.Column(db.Text, nullable=True)
    cor = db.Column(db.String(20), default='#0C2E4E')
    ativo = db.Column(db.Boolean, default=True, nullable=False)
    ordem = db.Column(db.Integer, default=0, nullable=False)

class Apresentador(db.Model):
    """
    Mapeia apresentacao.apresentador.
    Catálogo INSTITUCIONAL e COMPARTILHADO de autoridades, secretários e palestrantes.
    Visível globalmente para todos os usuários do sistema.
    """
    __tablename__ = 'apresentador'
    __table_args__ = {'schema':'apresentacao'}

    id = db.Column(db.Integer, primary_key=True)

    criado_por_id = db.Column(db.Integer, db.ForeignKey('login.usuario.id'), nullable=True)

    nome = db.Column(db.String(150), nullable=False)
    cargo = db.Column(db.String(255))

    biografia = db.Column(db.Text)
    foto_url = db.Column(db.String(255))

    # Estruturas dinâmicas em JSON
    topicos = db.Column(db.JSON, default=list)
    midias_extras = db.Column('midias_extras', db.JSON, default=list)


class Indicador(db.Model):
    """
    Mapeia apresentacao.indicador
    Tabela de dados tratados municipais de Barueri para preenchimento dinâmico.
    Alimenta cards de métricas e gráficos nos templates de slides.
    """
    __tablename__ = 'indicador'
    __table_args__ = {'schema': 'apresentacao'}

    id = db.Column(db.Integer, primary_key=True)
    secretaria = db.Column(db.String(100), nullable=False)
    nome_metrica = db.Column(db.String(150), nullable=False)
    valor_numerico = db.Column(db.Float, nullable=False)
    unidade_medida = db.Column(db.String(30), default='')
    data_atualizacao = db.Column(db.DateTime, default=db.func.current_timestamp())
    historico_json = db.Column(db.JSON, default=list)


class Equipe(db.Model):
    """
    Mapeia login.equipe.
    Agrupamento institucional de servidores por secretaria, diretoria ou frente de trabalho.
    Criação e gestão restritas a Administradores; membros visualizam em 'Minhas Equipes'.
    """
    __tablename__ = 'equipe'
    __table_args__ = {'schema': 'login'}

    id = db.Column(db.Integer, primary_key=True)
    nome = db.Column(db.String(150), unique=True, nullable=False)
    secretaria = db.Column(db.String(150), default='Secretaria de Inovação e Tecnologia (CIT)')
    descricao = db.Column(db.Text, default='')
    cor = db.Column(db.String(20), default='#0052ff')
    capa_url = db.Column(db.Text, nullable=True)
    criado_por_id = db.Column(db.Integer, db.ForeignKey('login.usuario.id'), nullable=True)
    criado_em = db.Column(db.DateTime, default=db.func.current_timestamp())

    membros = db.relationship(
        'EquipeMembro',
        backref='equipe',
        lazy=True,
        cascade='all, delete-orphan'
    )


class EquipeMembro(db.Model):
    """
    Mapeia login.equipe_membro.
    Tabela associativa N:N entre Equipe e Usuario com função institucional na equipe.
    """
    __tablename__ = 'equipe_membro'
    __table_args__ = (
        db.UniqueConstraint('equipe_id', 'usuario_id', name='uq_equipe_usuario'),
        {'schema': 'login'}
    )

    id = db.Column(db.Integer, primary_key=True)
    equipe_id = db.Column(db.Integer, db.ForeignKey('login.equipe.id', ondelete='CASCADE'), nullable=False)
    usuario_id = db.Column(db.Integer, db.ForeignKey('login.usuario.id', ondelete='CASCADE'), nullable=False)
    funcao = db.Column(db.String(60), default='Editor', nullable=False)
    adicionado_em = db.Column(db.DateTime, default=db.func.current_timestamp())


class LogIngestaoSit(db.Model):
    """
    Mapeia apresentacao.log_ingestao_sit.
    Registra o histórico real de execuções da automação de ingestão de iniciativas do Portal SIT
    (via GitHub Actions cron semanal ou acionamento manual pelo Administrador).
    """
    __tablename__ = 'log_ingestao_sit'
    __table_args__ = {'schema': 'apresentacao'}

    id = db.Column(db.Integer, primary_key=True)
    origem = db.Column(db.String(50), nullable=False, default='github_actions')
    status = db.Column(db.String(30), nullable=False, default='sucesso')
    projetos_processados = db.Column(db.Integer, default=0)
    slides_gerados = db.Column(db.Integer, default=0)
    duracao_segundos = db.Column(db.Float, default=0.0)
    mensagem = db.Column(db.Text, default='')
    executado_por_id = db.Column(db.Integer, db.ForeignKey('login.usuario.id'), nullable=True)
    executado_em = db.Column(db.DateTime, default=db.func.current_timestamp())



