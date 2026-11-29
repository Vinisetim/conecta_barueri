# Auditoria Centralizada de Telas, Diagnóstico do Editor e Especificação de Templates
## Conecta Barueri — Do Protótipo Pré-Banca à Versão Homologada

> **Documento Oficial de Engenharia e Design System**  
> **Referência:** `anotacao-home-apresentacao.txt`, Acervo Visual `Exemplo_templates/` (15 slides oficiais) e Slides Canva CIT/UNIP/Metaverso  
> **Status:** Ativo / Guia Mandatório de Refatoração  
> **Público:** Vinicius (DB/Dados), Marianna (UI/UX), Lucas e Belloni (Full-Stack/Editor)  

---

## 1. Sumário Executivo e Diagnóstico de Navegação Local

Em auditoria realizada no ambiente local (`http://127.0.0.1:5000`) com a credencial de homologação `dev@barueri.sp.gov.br`, foram identificadas desconexões estruturais entre a arquitetura documentada nos PDDs mais recentes (`DOCUMENTACAO_MODELAGEM_BANCO_PASTA_E_PROJETO.md`) e a interface gráfica implementada.

A premissa fundamental do projeto é: **o Conecta Barueri é uma ferramenta institucional de governança visual para apresentações da Prefeitura de Barueri (CIT)**, baseada em templates pré-formatados com fidelidade estrita ao padrão visual oficial do município.

### 1.1 Matriz de Diagnóstico de Navegação Global

| Elemento / Rota | Estado Atual no Código | Problema Identificado | Estado Alvo Homologado |
| :--- | :--- | :--- | :--- |
| **Sidebar Menu** (`base.html`) | Links: `Home`, `Apresentação`, `Pastas` | A aba "Pastas" aponta para `/projetos`. Cria confusão conceitual grave entre organização pessoal de arquivos e as Iniciativas Municipais do CIT. | Links: `Início`, `Apresentações`, `Projetos`. A organização em pastas deve ser um filtro/visualização interna da tela `/apresentacao`. |
| **Tela Home** (`home.html`) | Contém card e atalho para `Dados Abertos` (`/dados-abertos`). | "Dados Abertos" foi formalmente descartado do escopo do MVP. A rota e o template poluem o sistema. | **Exclusão completa** do card, da rota `dados_abertos_bp`, do template e dos assets CSS/JS associados. |
| **Botões de Ação na Home** | "Explorar Projetos" e "Iniciar apresentação" | Apontam para rotas órfãs ou telas legadas (`iniciar_apresentacao.py` que renderiza um mockup estático do semestre anterior). | "Explorar Projetos" deve levar a `/projetos` (Catálogo do CIT). "Iniciar Apresentação" deve redirecionar para `/apresentacao` ou abrir modal de seleção de deck recente. |
| **Listagem de Apresentações** (`/apresentacao`) | Seletor com filtro "Publicada / Rascunho" e filtro "Projetos (Pastas)". | O status "Publicado/Rascunho" nunca foi documentado. O botão "Iniciar" dos cards leva à rota estática `/iniciar-apresentacao` sem passar o ID do deck. No rodapé há uma "Biblioteca de Modelos" inútil. | 1. Eliminar status "Publicada/Rascunho".<br>2. Renomear filtro de "Projetos" para "Pastas".<br>3. Botão "Iniciar" deve abrir a apresentação ativa em modo tela cheia limpo (`/p/<id>` ou visualizador dinâmico).<br>4. Remover a seção "Biblioteca de Modelos". |
| **Criação de Apresentação** (`/apresentacao/criar`) | Campo `projeto_id` (Pasta) obrigatório via `DataRequired` em `forms.py`. Select inicial chama "Gráficos com Chart.js". | Obrigar o usuário a criar uma pasta antes de criar uma apresentação gera atrito desnecessário. Expor o nome da biblioteca técnica "Chart.js" quebra a postura institucional. | 1. Tornar pasta opcional ou atribuir automaticamente à pasta "Geral / Sem Pasta".<br>2. Renomear label para "Gráfico Institucional". |

---

## 2. Diagnóstico Estrutural do Editor (`criar-apresentacao.html` e `.js`)

O editor de apresentações concentra o maior volume de inconsistências visuais e funcionais reportadas na navegação.

### 2.1 Viewport, Canvas e Ergonomia Visual
1. **Área Útil do Canvas Reduzida:**
   - No CSS atual (`criar-apresentacao.css`), `.slide-surface` possui `max-width: 660px`. Em telas full HD (1080p), o slide ocupa menos de 35% da tela, dificultando a leitura de textos e alinhamento de métricas.
   - **Solução:** Implementar botão de alternância/expansão de layout que move o "Navegador de Slides" (lateral esquerda) para a barra inferior em formato de tira horizontal de miniaturas, liberando até 85% da largura da janela para o Canvas.
2. **Borda Arredondada Indevida no Slide:**
   - O container `.slide-surface` possui `border-radius: var(--radius-lg)` (12px) aplicado diretamente no slide.
   - **Solução:** O slide propriamente dito deve ter `border-radius: 0;` (cantos retos perfeitos de 16:9). Apenas a moldura do editor pode ter contorno sutil; a superfície da apresentação é estritamente retangular.
3. **Modo Apresentação (Tela Cheia):**
   - Atualmente, a visualização em tela cheia renderiza um card flutuante com sombra sobre um fundo preto opaco (`.presentation-stage` com `background: #000000`, card com `box-shadow` e `border-radius: 12px`), encimado por uma barra fixa de controles.
   - **Solução:** Modo Apresentação real deve ocupar 100% da viewport (`width: 100vw; height: 100vh;`), sem cards flutuantes, sem sombras, sem cantos arredondados e sem barra fixa visível. Os controles (setas de avanço/recuo e botão de sair) devem ser acionados via teclado (setas ← / → e ESC) ou exibidos exclusivamente por *hover* na borda inferior da tela.

### 2.2 Ancoragem de Elementos Institucionais (Matriz de Quadrantes)
- **Problema Crítico de Empilhamento:** Atualmente, logos institucionais e selos ODS compartilham a mesma regra genérica (`margin-top: auto` ou `bottom: 1.5cqw; right: 1.5cqw`), fazendo com que badges ODS, logos e QR Codes fiquem sobrepostos uns aos outros.
- **Arquitetura de Ancoragem Homologada:** O editor deve disponibilizar um controle de ancoragem em matriz 2x2 ou 3x3 para elementos complementares:
  - **Brasão / Logos:** Opções de ancoragem em `Superior Esquerdo`, `Superior Direito`, `Inferior Esquerdo` ou `Inferior Direito`.
  - **ODS (Selo / Faixa):** Ancoragem independente (padrão: `Inferior Direito` em linha horizontal ou bloco).
  - **QR Code / Links:** Ancoragem independente com seletor de canto e controle de raio de borda (cantos retos ou suavemente arredondados).

### 2.3 Controles de Fundo e Tipografia
1. **Filtros de Imagem de Fundo:**
   - Atualmente, o editor permite apenas selecionar cor sólida ou imagem bruta.
   - **Necessidade:** O usuário precisa de controles deslizantes (*sliders*) ou presets de:
     - **Escurecimento (Overlay Darken):** 0%, 25%, 50%, 75% (essencial para garantir contraste de textos brancos sobre fotografias urbanas).
     - **Desfoque (Blur):** 0px, 4px, 8px (para fundos fotográficos que não disputem atenção com gráficos ou números).
2. **Alinhamento e Formatação de Texto:**
   - Adicionar botões de alinhamento (`Esquerda`, `Centro`, `Direita`, `Justificado`) para títulos, subtítulos e blocos descritivos.
   - Travar a tipografia na fonte oficial **Montserrat** (títulos) e **Inter** (corpo de texto), impedindo fontes genéricas ou desalinhadas.

---

## 3. Matriz Comparativa Template a Template: Atual vs. Referências Oficiais

Comparamos os 10 templates contra as **15 imagens oficiais** extraídas das apresentações institucionais da Prefeitura (`Exemplo_templates/`) e dos slides do Canva (`SIT 2025`, `UNIP`, `Metaverso`):

```
Exemplo_templates/
├── titulo_inicio.jpeg          (Referência: Capa Oficial SIT)
├── titulo_inicio2.jpeg         (Referência: Capa Temática Barueri sem Papel)
├── indicadores_texto.jpeg      (Referência: Dados Gerais / 5 Pontos Conectados)
├── grafico_indicador.jpeg      (Referência: Gráfico Full-Bleed 10 Anos)
├── imagem_texto.jpeg           (Referência: Foto + Descritivo Justificado)
├── imagem_video_qr_code.jpeg   (Referência: Moldura Smartwatch + QR Code)
├── video_apresentado.jpeg      (Referência: Vídeo Full Bleed 16:9)
├── video_apresentado2.jpeg     (Referência: Vídeo com Logos e ODS)
├── video_vertical.jpeg         (Referência: Depoimento em Moldura Smartphone)
├── apresentador.jpeg           (Referência: Perfil Jonatas Randal)
├── bagunça.jpeg                (Referência: Mural de Prêmios e Reconhecimentos)
├── finalizado.jpeg             (Referência: Encerramento com Contatos e ODS)
├── mapa_municipio.jpeg         (Referência: Alcance Municipal / 20 Callouts)
├── mapa_nacional.jpeg          (Referência: Alcance Nacional / Callouts)
└── mapa_mundo.jpeg             (Referência: Alcance Global)
```

---

### Template 1: Capa / Abertura (`capa`)
- **Imagens de Referência:** `titulo_inicio.jpeg` e `titulo_inicio2.jpeg`.
- **Análise da Imagem Real:**
  - `titulo_inicio.jpeg` apresenta fotografia panorâmica de Barueri com overlay azul-marinho tecnológico.
  - Canto superior direito: Bandeiras do Brasil e do Estado de São Paulo.
  - Centro-superior: Título monumental em caixa alta: **"PREFEITURA DE BARUERI"**.
  - Subtítulo explicativo: *"Inovação em Ação: Conheça a SIT e a Transformação Digital em Barueri"*.
  - Rodapé Institucional Fixo:
    - Esquerda: Linha de logos oficiais (Prefeitura de Barueri | Secretaria de Inovação e Tecnologia | Inovação | TV Inovação).
    - Direita: *"PROJETOS ALINHADOS COM ONUBR"* + Régua completa com os 17 selos ODS coloridos.
- **Diagnóstico do Template Atual:**
  - O template atual no editor possui apenas um card centralizado com logo pequeno e dois campos soltos. Está descolado do visual da prefeitura.
- **Diretriz de Refatoração:**
  - Configurar como layout pré-montado institucional. Campos editáveis: Título do Evento/Tema, Subtítulo, Data/Secretaria e Imagem de fundo com overlay dark automático. Os logos e a régua de ODS no rodapé devem vir ativos por padrão.

---

### Template 2: Módulos e Pilares / Linha Conectada (`modulos_pilares`)
- **Imagem de Referência:** `indicadores_texto.jpeg`.
- **Análise da Imagem Real:**
  - Título à esquerda: **"DADOS GERAIS"** em caixa alta bold branco.
  - Logos institucionais no topo direito.
  - Texto introdutório de 4 a 5 linhas logo abaixo do título.
  - **Elemento Central Único:** Uma linha horizontal com 5 círculos brancos suspensos, contendo ícones pretos e rótulos abaixo:
    1. *População¹* / 297 Mil pessoas (Ícone: Pessoa)
    2. *Área¹* / 65,701 km² (Ícone: Globo)
    3. *15º PIB do País²* / R$ 58 Bilhões (Ícone: Cifrão $)
    4. *IDHM³* / 0,786 Alto (Ícone: Coração)
    5. *FIRJAN* / 0,8529 42º do Estado (Ícone: Selo)
  - Rodapé: Linha de notas de fonte em itálico (*¹Fonte: IBGE... ²) e régua com os selos ODS alinhados à direita.
- **Diagnóstico do Template Atual no Código:**
  - ⚠️ **Bug Crítico Identificado no JS:** O HTML possui a estrutura `mpConfigLinhaTempo`, mas os inputs (`inputPilar1Titulo`, `inputPilar1Texto`, etc.) não possuem *event listeners* de `input` vinculados no JavaScript! O usuário digita e o canvas não atualiza.
  - Ao selecionar o template, uma foto genérica é fixada e o usuário não consegue customizar a introdução e fontes.
- **Diretriz de Refatoração:**
  - Corrigir a reatividade no JavaScript: vincular listeners `input` para os 5 pontos.
  - Permitir customizar título, texto de introdução, notas de fonte (rodapé), seleção de ícones dos círculos e quantidade de pontos (3 a 5).
  - Persistir os dados na tabela `campo_preenchido` em formato JSON (`{"pontos": [...], "fonte": "...", "intro": "..."}`).

---

### Template 3: Imagem + Texto (`imagem_texto`)
- **Imagem de Referência:** `imagem_texto.jpeg`.
- **Análise da Imagem Real:**
  - Slide dividido em duas colunas assimétricas perfeitas.
  - Topo esquerdo: Título da iniciativa (ex: *"BARUERI SEM PAPEL"*).
  - Topo direito: Logos oficiais da SIT.
  - Coluna esquerda: Foto real do projeto ocupando cerca de 45% da largura, com cantos ligeiramente arredondados (4px a 8px), sem moldura pesada.
  - Coluna direita: Texto corrido justificado com excelente espaçamento entre linhas e tipografia clara.
  - Canto inferior direito: Selos ODS pertinentes ao projeto.
- **Diagnóstico do Template Atual:**
  - O template possui campos funcionais, mas o CSS aplica margens desproporcionais e a foto fica miniaturizada ou sem ajuste de proporção (`object-fit: cover`).
- **Diretriz de Refatoração:**
  - Ajustar o CSS para proporção de 45% (imagem) / 55% (área de texto).
  - Adicionar controle de alinhamento de texto (esquerda ou justificado) e controle de cantos arredondados na imagem (0px, 8px, 16px).

---

### Template 4: Indicadores & Métricas (`indicadores`)
- **Análise de Redundância com Módulos e Pilares:**
  - Na anotação de Vinicius: *"Parece um template repetido de MODULOS E PILARES, porém usando cards no lugar... os cards são pouco editáveis e não batem com os prints"*.
  - Nos slides do Canva, métricas são exibidas ou na **Linha Conectada** (`indicadores_texto.jpeg`) ou integradas ao topo de gráficos (`grafico_indicador.jpeg`).
- **Diretriz de Normalização:**
  - **Decisão:** Unificar o conceito. `modulos_pilares` passa a ser a base institucional para métricas e indicadores. Caso o usuário queira cards destacados, disponibilizar dentro do mesmo template uma alternância de estilo (*"Linha de 5 Pontos"* vs *"Cards em Grade 2x2 ou 1x3"*), evitando duplicidade de templates no sistema.

---

### Template 5: Gráficos Institucionais (`grafico`)
- **Imagem de Referência:** `grafico_indicador.jpeg`.
- **Análise da Imagem Real:**
  - Topo esquerdo: Logo do projeto (ex: *"BARUERI SEM PAPEL"*).
  - Topo centro: Título do slide (*"Análise Preditiva para os Próximos 10 Anos"*).
  - Topo direito: Nota metodológica (*"Dados extraídos a partir da taxa de crescimento de 30% ao ano"*).
  - **Corpo Central:** O gráfico ocupa **toda a largura e altura útil do slide** (estilo *Full-Bleed*). Não é um cardzinho cinza flutuando no meio!
  - As barras/linhas são suaves, coloridas de acordo com as cores do projeto, e cada série possui o valor numérico em destaque sobre o topo (*"70,54 Ton"*, *"+5.5 Mil"*, *"148.5 Milhões"*).
  - Rodapé do gráfico: Faixa de ícones com as categorias representadas.
- **Diagnóstico do Template Atual:**
  - No editor atual, o gráfico é renderizado dentro de um pequeno card com fundo cinza, cortando legendas e impedindo a personalização dos eixos X e Y.
- **Diretriz de Refatoração:**
  - Redesenhar o container para que o Chart.js ocupe 85% da área vertical do slide.
  - Adicionar no painel lateral de configuração:
    - Seletor de Tipo: Linha Suave, Barras Arredondadas ou Rosca/Donut.
    - Campos de entrada de dados simples: Lista de Rótulos (Eixo X) e Lista de Valores (Eixo Y) com preenchimento manual ou colagem de valores (CSV/texto).
    - Campo de Nota de Rodapé / Metodologia.
    - Remoção de ODS deste slide para evitar poluição visual sobre o gráfico.

---

### Template 6: Mapas Territoriais (`mapa`)
- **Imagens de Referência:** `mapa_municipio.jpeg`, `mapa_nacional.jpeg` e `mapa_mundo.jpeg`.
- **Análise das Imagens Reais:**
  - Em `mapa_municipio.jpeg`, o mapa é uma ilustração cartográfica altamente técnica com mais de 20 *callouts* (linhas apontando para bairros com descrições detalhadas de sistemas) e tabelas flutuantes nos quatro cantos.
  - Em `mapa_nacional.jpeg`, o mapa do Brasil possui mais de 15 selos e premiações conectadas por linhas vetoriais.
- **Diagnóstico e Inviabilidade Técnica de Exportação:**
  - O Leaflet interativo no navegador é funcional para visualização web, mas **impossível de ser exportado para PDF** de forma fiel em impressões corporativas sem quebrar camadas vetoriais.
  - Recriar um editor livre de dezenas de callouts e linhas vetoriais violaria o prazo de 2 semanas e o escopo do MVP.
- **Diretriz Estratégica Homologada:**
  - **Modo Primário Recomendado:** Orientar o uso do template como **"Mapa Gráfico / Infográfico"** onde o apresentador insere a imagem oficial de alta resolução do mapa (já diagramada com seus callouts) e preenche o Título do Slide (*"Alcance Municipal"* ou *"Alcance Nacional"*) e a legenda institucional.
  - **Modo Interativo Bônus (Leaflet):** Manter o Leaflet simplificado apenas como demonstração web opcional (focado em exibir 1 a 3 pins em Barueri com card de resumo), com aviso ao usuário de que para exportação de alta fidelidade em PDF recomenda-se a inserção da imagem do mapa.

---

### Template 7: Prêmios e Reconhecimentos (`premios_marcos`)
- **Imagens de Referência:** `bagunça.jpeg`.
- **Análise da Imagem Real:**
  - Slide dividido horizontalmente:
    - Metade superior: Título monumental **"PRÊMIOS"** em branco com imagem de fundo estilizada e conexões neurais/digitais.
    - Metade inferior: Painel com fundo sólido branco/cinza claro, onde estão organizados dezenas de troféus, medalhas e selos institucionais com seus respectivos nomes e categorias.
- **Diagnóstico do Template Atual:**
  - O editor cria cards flutuantes individuais pesados para cada prêmio, com subtextos longos que poluem o slide e quebram o layout.
- **Diretriz de Refatoração:**
  - Substituir cards flutuantes pesados por uma grade limpa de selos/troféus (ícone de troféu ou imagem de selo + Título do Prêmio + Ano/Categoria).
  - Suporte a 4, 6 ou 8 prêmios em grade simétrica sobre fundo claro ou translúcido.

---

### Template 8: Perfil de Autoridade / Apresentador (`apresentador`)
- **Imagem de Referência:** `apresentador.jpeg`.
- **Análise da Imagem Real:**
  - Foto em alta resolução do Secretário Jonatas Randal recortada (sem fundo) à esquerda, ocupando quase toda a altura do slide.
  - Topo: *"Conheça Randal, Jonatas"* e *"Secretaria de Inovação e Tecnologia - Prefeitura Municipal de Barueri"*.
  - Canto superior direito: QR Code para site institucional do apresentador.
  - Texto biográfico resumido de 4 a 5 linhas.
  - Grade de conquistas com tipografia marcante:
    - *+27 anos* | Na política
    - *+20 prêmios* | Participação ativa nos prêmios
    - *Inovação Barueri* | Criador do projeto
    - *1º Secretário* | do Metaverso
    - *Internet Social* | Criador do projeto
- **Diagnóstico do Template Atual:**
  - O editor exibe um card cinza genérico com borda e lista desordenada.
- **Diretriz de Refatoração:**
  - Integrar com a tabela `apresentador` do banco de dados (especificada no PDD de Modelagem).
  - Incluir seletor no editor: **"Carregar Autoridade Salva"** (ex: *Jonatas Randal*). Ao selecionar, preenche automaticamente foto recortada, nome, cargo, biografia, conquistas e QR Code.
  - Diagramação limpa sem caixas cinzas pesadas.

---

### Template 9: Vídeos Institucionais (`video`)
- **Imagens de Referência:** `video_apresentado.jpeg`, `video_apresentado2.jpeg` e `video_vertical.jpeg`.
- **Análise das Imagens Reais:**
  - **Variação A (Full Bleed 16:9):** O vídeo preenche 100% da superfície do slide. No canto superior direito, apenas a marca "BARUERI" ou logos sutis. Sem títulos sobrepostos.
  - **Variação B (Depoimento Vertical em Smartphone):** `video_vertical.jpeg` exibe uma moldura estilizada de tablet/smartphone vertical no centro. O vídeo roda dentro da tela do aparelho. Ao redor, título *"DEPOIMENTO"* à esquerda, logos no topo e rodapé institucional.
  - **Variação C (Smartwatch):** `imagem_video_qr_code.jpeg` exibe o frame de um Apple Watch com a IA conversacional e QR Code de acesso ao lado.
- **Diretriz de Refatoração:**
  - Oferecer duas opções de layout no template de vídeo:
    1. **Vídeo Panorâmico (Full-Bleed 16:9):** Player em tela inteira sem bordas, com campo para URL de vídeo (MP4 ou YouTube/Vimeo embed) e opção de logo sutil no topo.
    2. **Vídeo em Moldura Vertical (Smartphone):** Mockup de smartphone centralizado sobre fundo fotográfico/escuro, ideal para depoimentos de munícipes e autoridades gravados em formato vertical (Reels/Stories/TikTok).

---

### Template 10: Encerramento / Agradecimento (`encerramento`)
- **Imagem de Referência:** `finalizado.jpeg`.
- **Análise da Imagem Real:**
  - Topo esquerdo: QR Code com brasão municipal.
  - Topo direito: Régua dos 17 ODS alinhada com *"PROJETO ALINHADO COM ONUBR"*.
  - Centro: Palavra **"OBRIGADO"** monumental em destaque.
  - Canto inferior esquerdo: Dados de contato do palestrante (Nome, Cargo, Telefone, E-mail institucional, Portal).
  - Canto inferior direito: Logos oficiais da Prefeitura e CIT.
- **Diretriz de Refatoração:**
  - Manter como template opcional padronizado e simplificado. Os dados de contato podem ser preenchidos automaticamente com base no usuário logado ou na autoridade selecionada no slide de Bio.

---

## 4. Limpeza de Débito Técnico: Arquivos e Rotas a Excluir / Refatorar

Para blindar o sistema contra erros e limpar o código antes da apresentação para a banca examinadora:

### 4.1 Arquivos e Rotas a Excluir
1. `app/routes/dados_abertos.py` — **Excluir.** A funcionalidade foi removida do escopo do MVP.
2. `app/templates/dados_abertos/` (e `dados_abertos.html`) — **Excluir.**
3. `app/routes/iniciar_apresentacao.py` — **Refatorar/Excluir:** A rota `/iniciar-apresentacao` renderiza um mockup arcaico (`iniciar_apresentacao.html`) de indicadores municipais do semestre passado. Deve ser substituída pela rota dinâmica de visualização `GET /apresentacao/<id>/iniciar` ou link público `GET /p/<id>`.
4. `app/templates/apresentacao/iniciar_apresentacao.html` e `iniciar_apresentacao.css` — **Substituir** pelo player dinâmico de slides em tela cheia limpo.
5. `app/templates/apresentacao/apresentacao.html` (linhas 183 a 260) — **Remover** o bloco `<section class="templates-rapidos-section">` (Biblioteca de Modelos obsoleta).

### 4.2 Ajustes Imediatos de Rotas e Formulários
1. `base.html`:
   - Corrigir link da sidebar de "Pastas" para "Projetos" e apontar para o catálogo de iniciativas municipais do CIT.
2. `home.html`:
   - Remover o card de "Dados Abertos".
   - Atualizar os links de ação rápida do hero banner.
3. `forms.py` (`CriarApresentacaoForm`):
   - Alterar validação de `projeto_id`: remover `DataRequired`, permitindo que o usuário crie uma apresentação sem estar vinculado obrigatoriamente a uma pasta específica.
   - Atualizar a lista de opções de templates iniciais.

---

## 5. Divisão de Responsabilidades e Ordem de Execução na Equipe

```mermaid
flowchart TD
    subgraph S1["1. Banco de Dados e Acervo (Vinicius)"]
        D1["Modelagem: Separar Pasta vs Projeto"] --> D2["Script Ingestão Portal SIT (08_ingestao_portal_sit.py)"]
        D2 --> D3["Seed Tabela Apresentador (Jonatas Randal)"]
    end

    subgraph S2["2. Backend e Rotas (Lucas e Belloni)"]
        B1["Remover Dados Abertos e limpar blueprints"] --> B2["Ajustar forms.py (pasta opcional)"]
        B2 --> B3["Rota Pública /p/<id> e Viewport Limpa"]
        B3 --> B4["Endpoints /api/projetos/<id>/slides e /api/apresentadores"]
    end

    subgraph S3["3. Frontend do Editor (Lucas, Belloni e Marianna)"]
        E1["Canvas Expansível (eliminar max-width 660px)"] --> E2["Slide 16:9 sem border-radius"]
        E2 --> E3["Matriz de Ancoragem de Logos e ODS"]
        E3 --> E4["Correção dos Listeners JS de Módulos e Pilares"]
        E4 --> E5["Templates: Gráfico Full-Bleed, Vídeo Smartphone e Apresentador"]
    end

    S1 --> S2
    S2 --> S3
```

### Detalhamento por Membro da Equipe:

- **Vinicius (DB e Dados):**
  - Manter a integridade do schema PostgreSQL via SQLAlchemy puro.
  - Executar a ingestão das iniciativas públicas do Portal CIT (`Portifolio.aspx`) na tabela `projeto`.
  - Criar o seed oficial com a biografia e conquistas do Secretário Jonatas Randal na tabela `apresentador`.

- **Marianna (Design e Identidade Visual):**
  - Validar os contrastes de overlay (escurecimento) para garantir legibilidade dos textos sobre as fotos panorâmicas de Barueri.
  - Ajustar as proporções dos ícones e selos ODS conforme o Canva oficial da prefeitura.
  - Desenhar o mockup de smartphone para o template de vídeo vertical de depoimento.

- **Lucas e Belloni (Full-Stack e Editor):**
  - Excluir o blueprint e assets de Dados Abertos.
  - Corrigir o bug dos inputs de `modulos_pilares` em `criar-apresentacao.js`.
  - Redesenhar a tela cheia para apresentação real (sem card flutuante em fundo preto e com controles por hover/teclado).
  - Conectar os seletores de autoridade e kits de projetos ao editor.
