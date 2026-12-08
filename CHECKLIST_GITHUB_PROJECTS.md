# Checklist de Tarefas — Sprint Final Banca Definitiva (GitHub Projects)

Este documento contém a divisão e priorização **imediata** de tarefas para o quadro do **GitHub Projects** e issues da reta final para a Banca do TCC.

---

## 🔄 Fluxo de Trabalho Obrigatório
1. **Demanda / Especificação:** Vinicius define o escopo funcional e alinha com Marianna as telas novas ou revisões necessárias.
2. **Design e Protótipo:** Marianna desenha/revisa as telas e componentes visuais.
3. **Consenso:** Vinicius e Marianna aprovam a especificação visual e comportamental da tela.
4. **Implementação:** Lucas e Belloni recebem a especificação aprovada e implementam no código (Frontend + Backend).
5. **Revisão Dupla Pós-Implementação:**
   - **Vinicius:** Valida a funcionalidade, integridade do banco de dados, regras de negócio e rotas.
   - **Marianna:** Valida a fidelidade visual, espaçamentos, tipografia, cores e UX.

---

## 🚨 SPRINT FINAL: TAREFAS PRIORITÁRIAS (FOCO TOTAL NA BANCA)

### 👤 Vinicius (Banco de Dados, Engenharia de Dados e Validação Funcional)

- [x] **DB-URG-01 (Estrutura de Projetos Modulares e Apresentadores):** Ajustar no `models.py` os campos da entidade `Projeto` para refletir as iniciativas municipais (com fotos, destaques e benefícios) e criar a entidade `Apresentador` para perfis biográficos oficiais reutilizáveis.
- [x] **DB-URG-02 (Pipeline de Ingestão do Portal SIT):** Criar o script `models_scripts/08_ingestao_portal_sit.py` que consome as páginas oficiais de projetos do Portal SIT (`Portifolio.aspx`), extrai os campos e persiste no banco de dados os Kits Modulares de Slides (112 projetos ingeridos com sucesso).
- [x] **DB-URG-03 (Seed de Perfis de Autoridade):** Criar script de carga para a tabela `apresentador` contendo o perfil oficial do Secretário Jonatas Randal e autoridades do CIT com foto, mini-bio e 4 conquistas históricas (`05_seed_apresentadores.py`).
- [ ] **REV-URG-01 (Validação Funcional do Link Público):** Testar acesso anônimo/sem login na rota `/p/<id>` garantindo que a visualização seja fluida, em tela cheia e sem elementos de edição expostos.
- [ ] **REV-URG-02 (Validação do Reúso em Lote):** Homologar a importação em lote de kits de projetos (ex: Metaverso, Barueri Sem Papel) para dentro de uma apresentação ativa.

---

### 💻 Lucas e Belloni (Frontend e Backend)

- [ ] **CLEAN-URG-01 (Limpeza de Dados Abertos e Mockups Legados):** Excluir `app/routes/dados_abertos.py`, templates de `dados_abertos/`, remover o card da Home e descontinuar o mockup arcaico de `iniciar_apresentacao.html`.
- [ ] **NAV-URG-01 (Ajuste da Sidebar e Navbar):** Atualizar `base.html` para exibir `Início`, `Apresentações` e `Projetos`. Remover "Pastas" do menu principal e inseri-las como modo de visualização dentro de `/apresentacao`.
- [ ] **FORM-URG-01 (Formulário de Nova Apresentação):** Em `app/forms.py`, remover `DataRequired` do campo `projeto_id` (pasta opcional) e renomear a opção de template "Gráficos com Chart.js" para "Gráfico Institucional".
- [ ] **PAST-URG-01 (Correção do List-View e Migração de Pastas):** Em `apresentacao.css`, corrigir o modo lista removendo `height: 130px;` que quebra o layout. Mover a navegação de pastas para ser uma aba/filtro interno de `/apresentacao`.
- [ ] **PROJ-URG-01 (Vitrine de Projetos do CIT na Rota /projetos):** Transformar a tela `/projetos` no catálogo oficial das 112 iniciativas municipais ingeridas do Portal SIT, com busca, filtros por secretaria/ODS e modal de pré-visualização/edição dos 3 slides do Kit.
- [ ] **PROJ-URG-02 (Botão Sincronizar com o Portal):** Adicionar botão no cabeçalho de `/projetos` que aciona `POST /api/projetos/sincronizar-portal` para rodar a rotina de atualização de dados da SIT fora do horário do cron.
- [ ] **PROJ-URG-03 (Botão Sincronizar Projetos no Editor):** No editor de apresentações, adicionar botão "Sincronizar Projetos" que busca atualizações nos slides mestres das iniciativas importadas e sincroniza os campos da apresentação ativa.
- [ ] **DEV-URG-01 (Link Público e Player Tela Cheia /p/<id>):** Criar a rota pública `GET /p/<int:id>` sem `@login_required` com palco 100vw x 100vh, sem borda arredondada, sem card flutuante em fundo preto e com controles por teclado (← / →).
- [ ] **DEV-URG-02 (API de Projetos e Apresentadores):** Criar as rotas de backend:
  - `GET /api/projetos/<int:id>/slides`: Retorna os 2 a 3 slides estruturados do kit do projeto.
  - `GET /api/apresentadores`: Retorna a lista de perfis de autoridades cadastrados.
- [ ] **ED-URG-01 (Correção de Bug em Módulos e Pilares):** Vincular event listeners de `input` nos campos de `inputPilar1Titulo`, `inputPilar1Texto`, etc., em `criar-apresentacao.js` para destravar a reatividade do canvas.
- [ ] **ED-URG-02 (Ergonomia do Canvas):** Remover `max-width: 660px` e `border-radius` de `.slide-surface` em `criar-apresentacao.css`, adicionando botão para recolher o navegador de slides e expandir a área de trabalho.
- [ ] **DEV-URG-03 (Completar os Templates no Editor):** Implementar no canvas e na sidebar de `criar-apresentacao.html` e `criar-apresentacao.js`:
  - `grafico` (Full-Bleed, sem ODS, eixos customizáveis);
  - `video` (Full-Bleed 16:9 e moldura de Smartphone Vertical para depoimentos);
  - `apresentador` (foto oficial recortada, bio e grid de marcas históricas com botão de preenchimento automático do Secretário Jonatas Randal);
  - `premios_marcos` (grade limpa de troféus sem cards flutuantes pesados);
  - `encerramento` (slide sóbrio com "OBRIGADO" monumental e contatos).
- [ ] **DEV-URG-04 (Reúso em Lote no Editor):** No modal de reúso do editor, implementar a aba **"Projetos do CIT"**: ao selecionar um projeto, injeta de uma vez todos os slides daquele kit na apresentação.
- [ ] **DEV-URG-06 (Performance e Cache de Backend):** Configurar cache em memória no Flask (`app.config`) para templates e ODS, eliminando requisições lentas e repetidas ao Supabase.
- [ ] **ADM-URG-01 (Refatoração da Visão Geral do Admin):** Em `administracao.html` e `admin.py`: limitar slides ao mês vigente; substituir slides/apresentações no card "Gestão Organizacional" por contagem de equipes com botão "Gerenciar Equipes"; atualizar card "Monitoramento" com data da última sincronização do SIT e logos/selos; substituir tabela de apresentações por "Últimos Projetos Ingeridos do Portal SIT".
- [ ] **ADM-URG-02 (Renomeação para Usuários e Coluna Equipes):** Em `admin_funcionarios.html`, substituir "Funcionários" por "Usuários" em todos os textos e modais; adicionar a coluna "Equipes" na listagem.
- [ ] **ADM-URG-03 (Reformulação de Fontes de Dados em 3 Abas):** Reestruturar `admin_fontes.html` e `fontes.js` eliminando mockups de SAFEM/Censo e implementando: Aba 1 (17 ODS da ONU com ícones), Aba 2 (Logos e Selos Municipais) e Aba 3 (Histórico e Status da Automação do SIT).
- [ ] **ADM-URG-04 (Módulo de Equipes com Permissão e Minhas Equipes):** Restringir criação de equipes para Administradores e criar visualização "Minhas Equipes" para usuários comuns.

---

### 🎨 Marianna (Design, UI/UX e Revisão Visual)

- [ ] **UI-URG-01 (Design da Vitrine de Projetos):** Desenhar o layout dos cards das iniciativas municipais para a tela `/projetos` (foto oficial, título, secretaria responsável, badges de ODS e botão "Ver Kit").
- [ ] **UI-URG-02 (Design dos Templates Refinados):** Desenhar o mockup de smartphone para vídeos verticais e a diagramação da linha conectada de 5 pontos (`modulos_pilares`) e grade de troféus (`premios_marcos`).
- [ ] **UI-URG-03 (Fidelidade Visual aos Slides Reais do Canva):** Revisar as fontes (Montserrat e Inter), margens de respiro de 60px e cores institucionais (`#0C2E4E`, `#0052FF`, `#414042`) no canvas do editor.
- [ ] **UI-URG-04 (Design do Modal de Reúso Expandido):** Desenhar a interface do modal de reúso com a separação clara entre *"Slide Individual"* e *"Kit de Projeto Completo"*.
- [ ] **UI-URG-05 (Design da Página Fontes de Dados em 3 Abas):** Criar layout com abas para Catálogo ODS, Logos Institucionais e Status da Automação do SIT.
- [ ] **UI-URG-06 (Design do Card de Equipes e Minhas Equipes):** Criar componente visual para identificação das equipes com avatars e badges setoriais.

---

## 📦 TAREFAS JÁ CONCLUÍDAS (HISTÓRICO)
- [x] **DB-01 / DB-02:** Schema de usuários (`status`, `admin`), isolamento de senhas e atributos visuais do slide.
- [x] **DB-03 / DB-04:** Modelo de slots flexíveis na matriz 3x3 e scripts automatizados de seed em `models_scripts/`.
- [x] **DB-URG-01:** Modelagem de separação entre `Pasta` (organizador pessoal) e `Projeto` (iniciativa municipal do CIT) em `app/models.py`.
- [x] **DB-URG-02:** Ingestão completa do Portal CIT (`08_ingestao_portal_sit.py`) populando 112 projetos e kits de slides.
- [x] **DB-URG-03:** Seed do catálogo de apresentadores e autoridades municipais (`05_seed_apresentadores.py`).
- [x] **DEV-01 / DEV-02:** CRUD completo de funcionários no `/admin/usuario` com hash Bcrypt e bloqueio de usuários comuns.
- [x] **DEV-MAP:** Template de mapa com Leaflet.js e catálogo de pins de Barueri.
- [x] **DEV-REUSO:** Mecanismo base de reutilização de slides implementado em `criar-apresentacao.js`.
