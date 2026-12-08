# Auditoria Técnica Centralizada: Pastas, Catálogo de Projetos e Painel Administrativo
## Conecta Barueri — Diagnóstico de Código, Divergências de Homologação e Especificação Alvo

> **Documento Oficial de Engenharia e Arquitetura**  
> **Referência Primária:** `anotacao-projetos-admin`, Código-fonte `conecta_barueri/`, Banco de Dados PostgreSQL e Diretrizes CIT  
> **Status:** Ativo / Guia Mandatório de Refatoração  
> **Público:** Vinicius (DB/Dados), Marianna (UI/UX), Lucas e Belloni (Full-Stack/Backend/Frontend)  

---

## 1. Sumário Executivo e Diagnóstico de Navegação Local

Em continuidade aos testes de homologação no ambiente local (`http://127.0.0.1:5000`) autenticado com a credencial `dev@barueri.sp.gov.br`, foram auditadas as telas de **Pastas / Projetos** e o módulo retrátil do **Administrador** (`Visão Geral`, `Usuários`, `Equipes` e `Fontes de Dados`).

O diagnóstico confirma que a plataforma possui uma base de backend robusta no PostgreSQL (com as 112 iniciativas municipais já ingeridas do Portal SIT e 341 slides de kits gerados), porém apresenta **desconexões visuais críticas, conceitos sobrepostos e interfaces legadas rodando em `localStorage`** que devem ser saneadas antes da apresentação final para a banca avaliadora.

### 1.1 Matriz Geral de Diagnóstico (Estado Atual vs. Estado Homologado)

| Módulo / Rota | Estado Atual no Código | Diagnóstico e Divergências Encontradas | Estado Alvo Homologado |
| :--- | :--- | :--- | :--- |
| **Pastas**<br>`/pastas` e `/projetos` | Renderiza `admin/admin_projetos.html` (rotas redundantes). Contém alternância entre "Pastas" e "Todas as Apresentações". | 1. Ocupa indevidamente a URL `/projetos`.<br>2. Modo lista (`list-view`) **completamente quebrado visualmente** (altura fixa de 130px corta textos e sobrepõe elementos).<br>3. Pastas são pastas pessoais do servidor, não projetos municipais. | **Migração:** A gestão de pastas pessoais deve se tornar uma aba/filtro interno da tela `/apresentacao`. A rota `/projetos` torna-se exclusiva da Vitrine de Iniciativas do CIT. Correção do CSS do modo lista. |
| **Projetos do CIT**<br>`/projetos`<br>`/api/projetos-cit` | O backend já fornece os 112 projetos reais via `/api/projetos-cit`, mas a rota `/projetos` ainda exibe pastas pessoais. | Falta a interface visual de catálogo/vitrine para os servidores consultarem as iniciativas municipais, verem as fotos oficiais do SIT, secretarias e editarem os 3 slides do Kit. | **Vitrine de Projetos:** Criação da página institucional de catálogo de projetos com cards elegantes, foto oficial da SIT, modal de visualização e edição dos 3 slides do kit, além de botão de importação. |
| **Admin: Visão Geral**<br>`/admin/visao-geral` | Métricas reais do banco funcionando, mas com redundâncias e números com risco de escala. | 1. Contagem total de slides pode explodir visualmente.<br>2. Card "Gestão Organizacional" repete os mesmos números dos cards superiores.<br>3. Card "Monitoramento de Dados" exibe "Indicadores municipais conectados" (descontinuado) e "Campos preenchidos" (métrica sem relevância institucional).<br>4. Tabela de últimas apresentações é redundante com a aba de apresentações. | 1. Métricas de slides limitadas ao mês vigente.<br>2. "Gestão Organizacional" foca em **Equipes Cadastradas** com botão "Gerenciar Equipes".<br>3. "Monitoramento de Dados" exibe **Data da Última Sincronização com o Portal SIT**, Templates/ODS (10 e 17) e **Logos/Selos Cadastrados**.<br>4. Substituir últimas apresentações por **Últimos Projetos Ingeridos do Portal SIT**. |
| **Admin: Usuários**<br>`/admin/usuario` | CRUD completo funcional no PostgreSQL (`admin_funcionarios.html`). | 1. Termo legado "Funcionários" utilizado no H1, título da página e modais.<br>2. Ausência da identificação de quais equipes o usuário integra. | 1. Renomeação padronizada para **Usuários**.<br>2. Adição de coluna **Equipes** na tabela com badges das equipes correspondentes. |
| **Admin: Equipes**<br>`/admin/equipes` | Interface mockada em `localStorage` (`conecta_barueri_equipes_v2`) com time fictício "Uber". | 1. Desconectado do banco PostgreSQL.<br>2. Usuários comuns não possuem visão de quais equipes integram. | 1. Migração para modelo relacional mínimo ou estruturação padronizada.<br>2. Criação restrita a Administradores.<br>3. Nova seção/visão **"Minhas Equipes"** acessível ao servidor comum. |
| **Admin: Fontes de Dados**<br>`/admin/fonte-de-dados` | Tabela fictícia em `localStorage` simulando APIs "SAFEM", "Portal Transparência" e "Censo Escolar". | 1. Escopo de APIs de indicadores foi descartado para o MVP.<br>2. A tela não reflete nenhum ativo real da governança de dados municipais. | **Reestruturação em 3 Abas Operacionais:**<br>1. **Catálogo ODS:** Os 17 Objetivos da ONU com ícones oficiais.<br>2. **Logos e Selos:** Brasões e identidades institucionais de Barueri.<br>3. **Automação SIT / Projetos:** Histórico de execuções do crawler/GitHub Actions, status e data da última carga. |

---

## 2. Diagnóstico Aprofundado: Pastas vs. Catálogo de Projetos

### 2.1 O Conflito Estrutural de Pastas
Atualmente, no arquivo `app/routes/projetos.py` (linhas 13-40), tanto `/pastas` quanto `/projetos` apontam para a mesma função `projetos()`, renderizando `admin/admin_projetos.html`.
- A tela exibe o título *"Minhas Pastas"*, onde o servidor cria pastas coloridas (armazenadas na tabela `pasta`) e visualiza suas próprias apresentações salvas.
- **A inconsistência de negócio:** O termo "Projeto" no ecossistema de Barueri refere-se a políticas públicas municipais e programas tecnológicos (ex: *Coworking no Metaverso*, *Barueri Sem Papel*, *Internet Social*, *Chatbot de IA*).
- **Ação Mandatória:**
  1. Transferir a visualização de pastas pessoais para dentro do módulo de **Apresentações** (`/apresentacao`), como um modo de exibição por agrupamento.
  2. Liberar a rota `/projetos` exclusivamente para o **Catálogo de Projetos do CIT**.

### 2.2 O Bug do Modo Lista (`list-view`) no CSS
Na auditoria prática, ao clicar no botão "Visualização em Lista" (`#listBtn`) na tela de pastas, a interface entra em colapso visual:
- **Causa Raiz Identificada:** Em `app/static/css/apresentacao/apresentacao.css`:
  ```css
  .apresentacoes-grid.list-view .ap-card-item {
      flex-direction: row;
      height: 130px; /* ERRO CRÍTICO: Altura fixa insuficiente */
  }
  .apresentacoes-grid.list-view .card-body-ap {
      flex-direction: row;
      align-items: center;
      justify-content: space-between;
      gap: 20px;
  }
  ```
- **Consequência:** Como o card de pasta contém internamente a lista de apresentações filhas (`.pasta-apresentacoes-box`), descrição e botões de ação, a altura fixa de `130px` força os elementos para fora da borda (*overflow*), gerando sobreposição de textos, botões desalinhados e quebra do layout responsivo.
- **Correção Exigida:** Remover `height: 130px;`, definir `min-height: auto;`, permitir quebra em coluna flexível (`flex-wrap: wrap`) e tratar espaçamentos e truncamento de texto via `text-overflow: ellipsis`.

### 2.3 Especificação da Vitrine `/projetos` (Iniciativas Municipais do CIT)
A rota `/projetos` passará a carregar os dados reais populados pelo pipeline da SIT (`models_scripts/08_ingestao_portal_sit.py`):
1. **Cards de Iniciativas:**
   - Imagem oficial da iniciativa (extraída via URL pública da SIT).
   - Título oficial do projeto (ex: *"Coworking no Metaverso"*).
   - Secretaria principal responsável (ex: *"Secretaria de Inovação e Tecnologia"*).
   - Resumo descritivo oficial de 2 a 3 linhas.
   - Badges dos selos ODS vinculados (ex: ODS 9, ODS 11).
   - Status operacional (ex: *"Em Operação"*).
2. **Interação com o Kit Modular:**
   - Cada projeto possui **3 slides mestre pré-gerados** vinculados ao seu `projeto_id`:
     - **Slide 1:** Capa Institucional do Projeto (Título, Resumo, Foto de Fundo e Logos).
     - **Slide 2:** Módulos e Pilares (Pilares de atuação e benefícios).
     - **Slide 3:** Indicadores e Resultados Consolidados (Métricas e destaques oficiais).
   - Clicar no projeto permite ao editor visualizar esses 3 slides, editá-los diretamente ou adicionar novos slides ao kit mestre do projeto.
3. **Mecanismo de "Sincronizar Projetos" no Editor de Apresentação:**
   - Quando um servidor cria uma apresentação (ex: *"Apresentação Executiva do Prefeito"*) e importa o kit do projeto *Metaverso*, a apresentação recebe os slides associados.
   - Se a equipe gestora do projeto *Metaverso* atualizar os dados ou slides oficiais do projeto no catálogo, a apresentação que herdou esse projeto precisa ser atualizada.
   - **Solução de UX:** No editor da apresentação, disponibilizar o botão **"Sincronizar Projetos"**:
     - O sistema percorre os slides da apresentação que possuem `projeto_origem_id` preenchido.
     - Consulta o banco de dados e atualiza os valores dos campos (`campo_preenchido`) com os dados mais recentes do slide mestre daquele projeto.
     - Notifica o usuário com toast de sucesso: *"2 slides do projeto 'Coworking no Metaverso' foram sincronizados com as informações oficiais mais recentes!"*.
4. **Botão "Sincronizar com o Portal" na Tela de Projetos:**
   - No cabeçalho da tela `/projetos`, adicionar o botão de ação rápida:
     `[ Sincronizar com o Portal SIT ]` (ícone `bi-arrow-repeat`).
   - O botão dispara uma requisição segura `POST /api/projetos/sincronizar-portal`:
     - Dispara o crawler de ingestão de dados ou aciona o webhook do GitHub Actions para rodar a rotina fora do horário agendado.
     - Exibe indicador de carregamento (*spinner*) e atualiza a contagem de projetos e a data da última execução.

---

## 3. Diagnóstico e Reestruturação do Módulo Administrador

O módulo administrador é acessível via menu retrátil lateral. A rota `/admin/visao-geral` reúne as principais métricas do sistema e deve espelhar a governança e integridade do banco PostgreSQL.

### 3.1 Tela: Visão Geral (`/admin/visao-geral`)

#### Diagnóstico dos Cards Superiores
- **Card Usuários:** Exibe `{{ total_usuarios }}` com subtítulo de ativos e admins. **Manter (Funcional e claro).**
- **Card Apresentações:** Exibe `{{ total_apresentacoes }}` e `{{ total_slides }}`.
  - *Problema:* Em operação contínua, a quantidade cumulativa de slides no banco cresce exponencialmente e perde relevância imediata para a gestão.
  - *Ajuste:* Exibir: **"X apresentações ativas • Y slides criados neste mês"**.
- **Card Projetos:** Exibe `{{ total_projetos }}`.
  - *Ajuste:* Conectar com a tabela `projeto` (as 112 iniciativas municipais do CIT), e não mais com pastas pessoais de usuários.
- **Card Fontes de Dados:**
  - *Problema:* Exibe total de indicadores de uma tabela legada.
  - *Ajuste:* Exibir o status da automação de dados: **"112 Iniciativas Ingeridas • 17 ODS Vinculados"**.

#### Diagnóstico dos Cards Centrais
1. **Card "Gestão Organizacional":**
   - *Problema:* Repete de forma redundante as métricas de usuários, pastas e apresentações que já constam nos cards superiores, além de conter o botão repetido *"Gerenciar projetos"*.
   - *Refatoração:*
     - Título: **Gestão Organizacional e Equipes**
     - Linhas informativas:
       - Linha 1: Usuários cadastrados (Total e Ativos).
       - Linha 2: **Equipes de Trabalho Cadastradas** (Quantidade total de equipes setoriais).
       - Linha 3: Total de Iniciativas Municipais Catalogadas.
     - Botão de Ação: Substituir *"Gerenciar projetos"* por **"Gerenciar Equipes"** apontando para `url_for('admin.equipes')`.
2. **Card "Monitoramento de Dados":**
   - *Problema:*
     - Linha 1 exibe *"Indicadores municipais conectados"*, conceito descontinuado no MVP.
     - Linha 2 exibe *"Templates de slide / Catálogo ODS"* (10 templates e 17 ODS). Válido.
     - Linha 3 exibe *"Campos preenchidos no banco: 1045 registros"*, métrica interna de depuração de banco de dados que não possui valor de negócio para o administrador municipal.
   - *Refatoração:*
     - Linha 1: **Data da Última Sincronização do Portal SIT** (ex: *"29/11/2026 às 08:30 via GitHub Actions"*).
     - Linha 2: **Catálogo Institucional** (10 Templates Homologados • 17 ODS da ONU).
     - Linha 3: **Identidade Visual Municipal** (Logos Oficiais e Selos Governamentais Ativos).
     - Botão de Ação: *"Ver Detalhes do Acervo"* apontando para `url_for('admin.fonte_dados')`.

#### Diagnóstico das Tabelas Inferiores
1. **Tabela 1: Usuários Cadastrados:**
   - Estrutura clara e funcional. Exibe avatar com iniciais, e-mail, perfil (Admin/Editor), quantidade de pastas e status. **Manter, apenas ajustando para exibir a equipe do usuário.**
2. **Tabela 2: Apresentações e Projetos Recentes:**
   - *Problema:* Exibe as 5 últimas apresentações criadas por servidores, funcionalidade que já pertence à tela `/apresentacao`.
   - *Refatoração:* Substituir por **"Últimos Projetos Cadastrados / Atualizados pela Automação"**:
     - Colunas: **Iniciativa (Projeto)**, **Secretaria Responsável**, **ODS Vinculados**, **Slides no Kit**, **Data de Ingestão**.
     - Permite ao administrador auditar se o pipeline de dados do SIT está operando com sucesso.

---

### 3.2 Tela: Usuários (`/admin/usuario`)

- **Diagnóstico:** A tela já implementa um CRUD funcional integrado ao PostgreSQL com geração de senhas criptografadas em Bcrypt e proteção contra autoexclusão.
- **Ajustes de Homologação Necessários:**
  1. **Padronização de Nomenclatura:** Substituir todas as ocorrências do termo arcaico *"Funcionários"* por **"Usuários"** (no H1, nos seletores de filtro, no botão de adicionar e nos modais de criação e edição).
  2. **Coluna de Equipes:** Inserir na tabela de listagem a coluna **"Equipes"**, exibindo os selos/badges das equipes às quais o usuário pertence (ex: `Secretaria de Inovação`, `Gabinete do Prefeito`, `Comunicação`).

---

### 3.3 Tela: Equipes (`/admin/equipes`)

- **Diagnóstico:** O código atual em `app/static/js/admin_equipes.js` opera puramente através de `localStorage` sob a chave `conecta_barueri_equipes_v2`, contendo equipes mockadas ("Uber") e sem persistência transacional.
- **Diretriz de Arquitetura e Roadmap:**
  1. **Papel da Entidade Equipe:** As equipes servem como agregadores institucionais de servidores por departamento ou secretaria (ex: *Equipe CIT*, *Equipe Secretaria de Saúde*, *Assessoria de Imprensa*).
  2. **Controle de Acesso:**
     - A **criação e edição** de novas equipes deve ser restrita aos Administradores do sistema (`current_user.admin == True`).
  3. **Visão "Minhas Equipes":**
     - Para servidores comuns (Editores), a tela deve disponibilizar a visão amigável **"Minhas Equipes"**, onde o usuário visualiza apenas os grupos aos quais ele foi associado, os respectivos membros e contatos de trabalho.
  4. **Persistência para Homologação:** Criar suporte relacional para equipes ou estruturação de dados que vincule os usuários reais do banco de dados às suas respectivas secretarias/equipes.

---

### 3.4 Tela: Fontes de Dados (`/admin/fonte-de-dados`)

- **Diagnóstico:** A tela atual (`admin_fontes.html` e `fontes.js`) é uma réplica legada da antiga ideia de "Dados Abertos", manipulando registros fictícios de "SAFEM", "Portal Transparência" e "Censo Escolar" via `localStorage`. Como as APIs externas não farão parte do MVP, essa tela precisa ser **completamente ressignificada** para refletir a verdadeira governança de dados institucionais do Conecta Barueri.
- **Estrutura Homologada em 3 Abas Operacionais:**

```
+-----------------------------------------------------------------------------------+
|                            FONTES DE DADOS E GOVERNANÇA                           |
|  [ Aba 1: Catálogo ODS ]  |  [ Aba 2: Logos e Selos ]  |  [ Aba 3: Automação SIT ] |
+-----------------------------------------------------------------------------------+
```

#### Aba 1: Catálogo dos 17 Objetivos de Desenvolvimento Sustentável (ODS)
- Exibe o grid institucional dos **17 ODS da ONU**.
- Cada item exibe:
  - Número do ODS (1 a 17) com a cor oficial da ONU correspondente.
  - Título oficial (ex: *ODS 9: Indústria, Inovação e Infraestrutura*).
  - Ícone/Selo oficial em alta resolução.
  - Total de projetos municipais de Barueri vinculados a este ODS no banco de dados.

#### Aba 2: Logos, Brasões e Selos Institucionais
- Acervo visual padronizado para as apresentações oficiais do município.
- Itens cadastrados:
  - Brasão Oficial da Prefeitura de Barueri.
  - Logotipo da Secretaria de Inovação e Tecnologia (CIT).
  - Selo "Inovação em Ação" e TV Inovação.
  - Brasão do Governo do Estado de São Paulo e Bandeira do Brasil.
  - Selos de premiações municipais.
- Permite ao administrador auditar as imagens que alimentam a régua de logos do editor de slides.

#### Aba 3: Automação e Ingestão de Projetos (Portal SIT)
- Painel de monitoramento do pipeline de dados automatizado (`08_ingestao_portal_sit.py` e GitHub Actions):
  - **Status Atual:** Em Operação / Saudável (Badge Verde).
  - **Frequência de Execução:** Diária / Agendada via GitHub Actions (Cron).
  - **Data e Hora da Última Execução:** Timestamp exato da última sincronização.
  - **Total de Iniciativas Ingeridas:** 112 projetos ativos no banco de dados.
  - **Histórico das Últimas 5 Execuções:** Data, status (Sucesso/Falha), quantidade de projetos processados e tempo de execução.
  - **Botão de Ação Manual:** `[ Forçar Execução da Automação Agora ]`.

---

## 4. Matriz de Tarefas de Engenharia para a Equipe

```mermaid
graph TD
    A["Auditoria de Pastas e Admin"] --> B["Ajuste de Pastas e Projetos"]
    A --> C["Reestruturação da Visão Geral"]
    A --> D["Usuários e Equipes"]
    A --> E["Fontes de Dados em 3 Abas"]

    B --> B1["Pastas migram para /apresentacao"]
    B --> B2["/projetos vira Vitrine de Iniciativas do CIT"]
    B --> B3["Correção do CSS list-view (remover height: 130px)"]
    B --> B4["Botão Sincronizar Projetos no Editor"]
    B --> B5["Botão Sincronizar com Portal na Vitrine"]

    C --> C1["Slides limitados ao mês atual"]
    C --> C2["Card Gestão Organizacional foca em Equipes"]
    C --> C3["Card Monitoramento foca na Automação e ODS"]
    C --> C4["Tabela inferior exibe Projetos do SIT"]

    D --> D1["Renomear Funcionários para Usuários"]
    D --> D2["Adicionar coluna Equipes na listagem"]
    D --> D3["Admin cria equipes / Usuário vê 'Minhas Equipes'"]

    E --> E1["Aba 1: Catálogo dos 17 ODS"]
    E --> E2["Aba 2: Logos e Selos Institucionais"]
    E --> E3["Aba 3: Histórico da Automação do SIT"]
```

---

## 5. Próximos Passos Imediatos de Execução

1. **Atualização do GitHub Projects (`PDDs/CHECKLIST_GITHUB_PROJECTS.md`):**
   - Registrar as novas issues para Lucas, Belloni e Marianna com os códigos `PROJ-URG-01` a `PROJ-URG-03`, `PAST-URG-01` e `ADM-URG-01` a `ADM-URG-04`.
2. **Atualização do GAP Analysis (`PDDs/GAP_ANALYSIS_E_PROXIMOS_PASSOS.md`):**
   - Incorporar as etapas de entrega da Vitrine de Projetos e do Painel Administrativo reformulado.
3. **Consolidação na Documentação ABNT (`PDDs/DOCUMENTACAO_FINAL_TCC_ABNT_CONECTA_BARUERI.md`):**
   - Formalizar a descrição acadêmica dos módulos de governança de dados (Catálogo ODS, Logos e Automação SIT).
