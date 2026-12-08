# GAP Analysis e Plano de Próximos Passos — Conecta Barueri
## Do Protótipo Atual à Versão Final Homologada da Banca

> **Documento Estratégico e de Engenharia**  
> **Status:** Ativo / Guia de Execução da Reta Final  
> **Público:** Vinicius (DB/Dados), Marianna (Design), Lucas e Belloni (Full-Stack)  

---

## 1. O GRANDE GAP CONCEITUAL: O QUE É "PROJETO"?

O principal desalinhamento entre o que a equipe codificou até a pré-banca e o que a cliente (Érika - CIT) realmente necessita está na definição da palavra **"PROJETO"**:

### Como está no código hoje:
- No banco e nas rotas atuais, a entidade `Projeto` foi tratada como uma **"Pasta de Apresentações"**.
- O usuário entra na tela `/projetos`, clica em *"Novo Projeto"*, dá um nome (ex: *"Apresentações do 2º Semestre"*) e cria apresentações dentro dessa pasta.
- **O problema:** Isso não resolve a dor do CIT! A Érika não precisa de um organizador de pastas no servidor.

### O que o CIT e o Negócio REALMENTE exigem:
- Para o CIT, um **"Projeto"** é uma **Iniciativa Municipal Oficial** (ex: *Coworking no Metaverso*, *Barueri Sem Papel*, *Internet Social*, *Chatbot de IA*).
- Essas iniciativas são as mesmas em todas as secretarias e eventos.
- A dor da Érika: *"O projeto Metaverso aparece em duas apresentações diferentes e eu tenho que reconstruir os slides dele do zero toda vez"*.
- **A Solução:** Um Projeto é um **Kit Padronizado de Slides (2 a 3 slides)** cadastrado no acervo do Conecta Barueri. Ao criar qualquer apresentação, o usuário simplesmente clica em **"Importar Projeto"**, seleciona *Metaverso*, e os 2 a 3 slides daquele projeto entram formatados na apresentação atual!

### Como transformar sem quebrar o código existente:
1. **Separar Conceitos no Banco:**
   - As apresentações continuam podendo ter uma tag/campo `pasta_categoria` para quem quiser organizar seus arquivos.
   - A tabela `projeto` passa a representar a **Iniciativa Municipal Homologada** (com campos: `nome`, `secretaria_principal`, `resumo`, `foto_url`, `destaques`, `beneficios`, `status`, `data_implantacao`).
2. **Atualizar a Tela `/projetos`:**
   - Em vez de listar pastas genéricas vazias, a tela `/projetos` passa a ser a **Vitrine / Catálogo de Iniciativas de Barueri** (com cards elegantes, fotos reais, secretaria responsável, ODS alinhados e botão *"Visualizar Kit de Slides"*).
3. **No Editor (`criar-apresentacao.js`):**
   - O modal de reúso ganha a funcionalidade **"Importar Kit de Projeto"**: o usuário escolhe a iniciativa e o sistema injeta os slides pré-formatados no deck ativo.

---

## 2. O SLIDE DE BIO/PERFIL DO APRESENTADOR (REÚSO GLOBAL)

Assim como os projetos municipais, as **autoridades e palestrantes da Prefeitura** (ex: *Jonatas Randal - Secretário de Inovação e Tecnologia*, diretores de departamento e gestores) são apresentados em dezenas de eventos diferentes.

### Especificação do Perfil:
- **Entidade no Banco:** Tabela `apresentador` contendo:
  - `nome` (ex: "Jonatas Randal");
  - `cargo` (ex: "Secretário Municipal de Inovação e Tecnologia");
  - `secretaria` (ex: "Centro de Inovação e Tecnologia - CIT");
  - `foto_url` (foto oficial com fundo transparente ou institucional);
  - `biografia` (minibiografia oficial padronizada);
  - `conquistas` (array JSON com até 4 tópicos históricos: ex: *"+27 anos de experiência pública"*, *"Criador do Barueri Sem Papel"*, *"+20 prêmios nacionais"*).
- **Como Funciona no Editor:**
  - O template `apresentador` possui um select no topo: **"Carregar Perfil Salvo"**.
  - Ao selecionar *"Jonatas Randal"*, o slide preenche automaticamente a foto, nome, biografia e conquistas.
  - Se for um novo palestrante, o usuário pode digitar os dados e marcar a opção *"Salvar este perfil no acervo institucional"*.

---

## 3. MATRIZ DETALHADA DE GAPS (ATUAL vs. ALVO)

| Camada / Arquivo | Como Está Hoje | Como Tem Que Ficar (Banca Final) | Status / Responsável |
| :--- | :--- | :--- | :--- |
| **Banco de Dados**<br>`models.py` | Entidades `Pasta`, `Projeto`, `Apresentador` e `Slide` (mestre e usuário). | Schema 100% aderente ao SQLAlchemy puro, isolando Pastas pessoais de Iniciativas do CIT. | ✅ **CONCLUÍDO (Vinicius)** |
| **Ingestão de Dados**<br>`08_ingestao_portal_sit.py` | Script funcional ingerindo 112 projetos reais do CIT com 341 slides de kits. | Base municipal populada de forma autônoma e em conformidade com a LGPD. | ✅ **CONCLUÍDO (Vinicius)** |
| **Seed de Autoridades**<br>`05_seed_apresentadores.py` | Script funcional com Secretário Jonatas Randal e diretorias municipais. | Catálogo compartilhado para auto-preenchimento no template de apresentador. | ✅ **CONCLUÍDO (Vinicius)** |
| **Limpeza de Rotas Órfãs**<br>`dados_abertos.py`, `iniciar_apresentacao.py` | Rotas e templates legados poluindo o sistema (mockup antigo do semestre anterior). | Excluir `dados_abertos` e refatorar `iniciar_apresentacao` para player limpo de tela cheia. | ⏳ **PENDENTE (Lucas / Belloni)** |
| **Ajuste de Formulários**<br>`forms.py` | `projeto_id` (pasta) obrigatório via `DataRequired`; label exibe "Chart.js". | Pasta opcional/padrão "Geral"; label limpo "Gráfico Institucional". | ⏳ **PENDENTE (Lucas / Belloni)** |
| **Navegação Global**<br>`base.html`, `home.html` | Sidebar exibe "Pastas" apontando para `/projetos`; Home com card de Dados Abertos. | Sidebar: `Início`, `Apresentações`, `Projetos`. Home sem Dados Abertos e com links corretos. | ⏳ **PENDENTE (Lucas / Belloni)** |
| **Templates no Editor**<br>`criar-apresentacao.html`<br>`criar-apresentacao.js` | Inputs de `modulos_pilares` sem event listeners (estático); canvas travado em 660px com borda arredondada no slide. | Corrigir listeners JS; canvas expansível; slide 16:9 retangular sem border-radius; 10 templates homologados. | ⏳ **PENDENTE (Lucas / Belloni)** |
| **Importação em Lote**<br>`criar-apresentacao.js` | Reúso copia apenas 1 slide avulso. | Modal de reúso com aba **"Importar Kit de Projeto"** injetando os 2 a 3 slides de uma vez. | ⏳ **PENDENTE (Lucas / Belloni)** |
| **Link Público**<br>`routes/apresentacao.py` | Rotas de visualização exigem `@login_required`. | Rota pública `GET /p/<int:id>` sem login, renderizando tela cheia real sem cards flutuantes. | ⏳ **PENDENTE (Lucas / Belloni)** |
| **Catálogo de Projetos**<br>`routes/projetos.py`<br>`templates/projetos/` | Lista pastas pessoais do usuário. | Vitrine institucional de iniciativas de Barueri com cards, filtros de secretaria e ODS, e botão "Sincronizar com Portal". | ⏳ **PENDENTE (Marianna / Lucas)** |
| **Sincronização de Projetos**<br>`criar-apresentacao.js`<br>`routes/projetos.py` | Apresentações ficam desatualizadas se o projeto mudar. | Botão "Sincronizar Projetos" no editor puxando as últimas atualizações do kit. | ⏳ **PENDENTE (Lucas / Belloni)** |
| **Organização de Pastas**<br>`apresentacao.css`<br>`admin_projetos.html` | List-view quebrado (height: 130px corta textos); pastas ocupam indevidamente `/projetos`. | Corrigir CSS do modo lista e mover pastas para aba interna de `/apresentacao`. | ⏳ **PENDENTE (Lucas / Belloni)** |
| **Admin: Visão Geral**<br>`administracao.html`<br>`admin.py` | Contagem total de slides pode explodir; card Gestão redundante; card Monitoramento com métricas irrelevantes. | Slides no mês; card Gestão focado em Equipes; Monitoramento focado na automação SIT; tabela de projetos do SIT. | ⏳ **PENDENTE (Lucas / Belloni)** |
| **Admin: Usuários e Equipes**<br>`admin_funcionarios.html`<br>`admin_equipes.html` | Usa "Funcionários"; Equipes mockadas em `localStorage` com time "Uber". | Renomear para Usuários; adicionar coluna Equipes; Admin cria equipes e usuário vê "Minhas Equipes". | ⏳ **PENDENTE (Lucas / Belloni)** |
| **Admin: Fontes de Dados**<br>`admin_fontes.html`<br>`fontes.js` | Tabela mockada em `localStorage` de APIs descartadas (SAFEM/Censo). | Reformular em 3 abas institucionais: Catálogo ODS, Logos/Selos e Histórico da Automação do SIT. | ⏳ **PENDENTE (Lucas / Belloni)** |
| **Performance e Cache**<br>`app/__init__.py` | Consultas repetidas de templates e ODS ao banco gerando lentidão. | Cache em memória de dados imutáveis na aplicação Flask. | ⏳ **PENDENTE (Lucas / Belloni)** |

---

## 4. PLANO DE AÇÃO PASSO A PASSO (ORDEM DE EXECUÇÃO)

### Passo 1: Dados e Acervo (Vinicius) — [100% CONCLUÍDO]
1. [x] Implementar separação entre `Pasta` e `Projeto` no `app/models.py`.
2. [x] Criar script `models_scripts/08_ingestao_portal_sit.py` para extrair os 112 projetos do portal SIT e salvar na tabela `projeto`.
3. [x] Criar script `models_scripts/05_seed_apresentadores.py` com o perfil oficial do Secretário Jonatas Randal e diretores.
4. [x] Validar integridade referencial e constraints no PostgreSQL.

### Passo 2: Limpeza, Backend e Rotas (Lucas e Belloni)
1. **Limpeza de Débito:** Excluir `app/routes/dados_abertos.py` e pasta `templates/dados_abertos/`. Remover links mortos na Home e ajustar sidebar em `base.html`.
2. **Formulários:** Em `forms.py`, remover obrigatoriedade de pasta ao criar apresentação e renomear label de Chart.js.
3. **Link Público:** Implementar rota `GET /p/<int:id>` em `routes/apresentacao.py` retornando visualização em tela cheia sem login e sem navbar fixa.
4. **Endpoint de Projetos:** Criar `GET /api/projetos/<int:id>/slides` retornando o JSON dos 2 a 3 slides do kit do projeto.
5. **Endpoint de Perfis:** Criar `GET /api/apresentadores` para abastecer o select do template de autoridade.
6. **Cache em Memória:** Armazenar `templates` e `ods` no `app.config` para eliminar queries repetitivas no banco.

### Passo 3: Frontend do Editor e Correção de Bugs (Lucas, Belloni e Marianna)
1. **Correção de Reatividade:** Vincular event listeners de `input` nos campos de `modulos_pilares` em `criar-apresentacao.js`.
2. **Ergonomia do Canvas:** Remover `max-width: 660px` de `.slide-surface`, zerar `border-radius` da superfície do slide e implementar modo expansível.
3. **Tela Cheia Real:** Eliminar card flutuante com sombra sobre tela preta, ocupando 100vw x 100vh com controles por teclado (← / →).
4. **Matriz de Quadrantes:** Implementar ancoragem independente para logos e ODS nos cantos da tela.
5. **Completar os Templates:** Ajustar Gráfico Full-Bleed (sem ODS), Vídeo Vertical (smartphone) e Perfil de Autoridade.
6. **Importação em Lote:** No modal de reúso, implementar aba "Projetos do CIT" para injetar o kit de slides completo.
7. **Sincronização de Projetos no Editor:** Adicionar botão "Sincronizar Projetos" para atualizar slides importados com o estado mais recente do kit mestre.

### Passo 4: Vitrine do Portfólio `/projetos` e Pastas (Marianna, Lucas e Belloni)
1. **Catálogo de Projetos:** Renderizar na rota `/projetos` a vitrine de iniciativas municipais com foto oficial, título, resumo, secretaria e selos ODS.
2. **Modal do Kit:** Permitir visualizar e editar os 3 slides mestres vinculados ao projeto.
3. **Botão Sincronizar com o Portal:** Botão no topo de `/projetos` para acionar ingestão avulsa fora do horário do cron.
4. **Correção de Pastas:** Em `apresentacao.css`, remover `height: 130px;` que quebra o list-view, e mover pastas para dentro da aba de apresentações.

### Passo 5: Painel Administrativo Reformulado (Lucas e Belloni)
1. **Visão Geral:** Limitar slides ao mês atual; substituir card Gestão Organizacional para focar em Equipes e botão "Gerenciar Equipes"; atualizar card Monitoramento para Data da Ingestão SIT e Logos/Selos; substituir tabela de apresentações por Últimos Projetos Ingeridos.
2. **Usuários:** Renomear todos os textos de "Funcionários" para "Usuários"; adicionar coluna de Equipes.
3. **Equipes:** Restringir criação de equipes para Administradores e criar visualização "Minhas Equipes" para usuários comuns.
4. **Fontes de Dados:** Reestruturar em 3 abas institucionais: Catálogo dos 17 ODS, Logos/Selos e Histórico da Automação do SIT.

---

## 5. RISCOS E O QUE NÃO FAZER (BLINDAGEM DO PRAZO)

Para garantir a entrega com nota máxima em 2 semanas:
1. ⚠️ **NÃO tentar fazer web scraping em tempo de execução de request web:** A raspagem do portal SIT deve ser executada antecipadamente via script de dados (`08_ingestao_portal_sit.py`) e armazenada no banco. O usuário final consome os dados já prontos no banco local.
2. ⚠️ **NÃO abrir liberdade drag-and-drop:** Se o usuário puder arrastar textos livremente, o design vai quebrar e o sistema perderá seu maior diferencial (governança visual corporativa).
3. ⚠️ **NÃO criar papéis complexos de permissão:** Apenas `admin` e `usuario` comum. Qualquer complexidade adicional consumirá tempo sem agregar valor para a banca.
