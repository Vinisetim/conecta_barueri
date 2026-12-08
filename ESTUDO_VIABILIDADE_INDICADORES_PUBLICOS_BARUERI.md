# Estudo de Viabilidade Tecnica: Automacao de Indicadores Publicos de Barueri

**Projeto:** Conecta Barueri (TCC ETEC Barueri)  
**Modulo:** Engenharia de Dados e Integracoes  
**Autor:** Vinicius (Equipe de Dados)  
**Finalidade:** Documento de apoio para tomada de decisao da equipe sobre o escopo de indicadores no MVP  

---

## 1. Contexto e Objetivo

Este documento avalia a viabilidade tecnica de implementar rotinas automatizadas de extracao de dados (via API ou Web Scraping) para alimentar a tabela de indicadores municipais de Barueri no sistema Conecta Barueri.

O objetivo e fornecer a equipe os criterios necessarios para decidir se essa funcionalidade deve ser implementada no MVP atual ou mantida como carga inicial estatica (seed), considerando o prazo de aproximadamente duas semanas para a conclusao do projeto.

---

## 2. Situacao Atual do Projeto

1. **Ingestao de Projetos (Concluida e Validada):**
   O script de carga e atualizacao do catalogo oficial de iniciativas municipais (`08_ingestao_portal_sit.py`) esta funcional, ingerindo 112 projetos reais do CIT com 341 slides vinculados. Essa frente ja esta resolvida tecnicamente.

2. **Indicadores no Banco (Estrutura Pronta via Seed):**
   O banco de dados ja possui a tabela `apresentacao.indicador` e a tabela `apresentacao.campo_preenchido` ja possui suporte para preenchimento dinamico (`tipo_fonte = 'dinamico'` e chave estrangeira `indicador_id`). O script `06_seed_indicadores.py` fornece uma base homologada de indicadores locais.

---

## 3. Mapeamento das Fontes Publicas Oficiais de Barueri

Foram pesquisadas e testadas quatro fontes principais com potencial de fornecimento de dados publicos para o municipio.

### 3.1. API do Tribunal de Contas do Estado de Sao Paulo (TCE-SP)

- **Orgao Responsavel:** Tribunal de Contas do Estado de Sao Paulo.
- **Tipo de Informacao:** Execucao orcamentaria e financeira de Barueri. Inclui arrecadacao mensal de receitas (impostos, repasses, taxas), despesas liquidadas e pagas por orgao e funcao de governo (Saude, Educacao, Seguranca, Tecnologia).
- **Formato de Acesso:** API REST publica no formato JSON, sem necessidade de autenticacao, cadastro ou token.
- **Exemplo de Endpoint Testado:**
  `GET https://transparencia.tce.sp.gov.br/api/json/receitas/barueri/2024/1`
  `GET https://transparencia.tce.sp.gov.br/api/json/despesas/barueri/2024/1`
- **Nivel de Dificuldade Tecnica:** Baixa. A resposta e um JSON estruturado e direto, dispensando qualquer tecnica de parsing complexo.
- **Requisitos de Manutencao:**
  - Frequencia de atualizacao: Mensal (apos o fechamento contabil do municipio).
  - Infraestrutura: Pode rodar em um script agendado (ex: GitHub Actions) uma vez por mes.
  - Risco de quebra: Baixo, pois a API do TCE-SP e institucional e padronizada para todos os 645 municipios paulistas.
- **Aplicacao Pratica no Sistema:**
  - **Template 4 (Graficos Chart.js):** Grafico de barras ou linhas exibindo a evolucao da arrecadacao municipal mes a mes ou comparando gastos em Educacao versus Saude.
  - **Template 3 (Indicadores):** Cards exibindo valores totais do exercicio corrente (ex: "Receita Arrecadada no Trimestre: R$ 1,2 Bilhao").

---

### 3.2. API de Pesquisas e Panorama Municipal do IBGE

- **Orgao Responsavel:** Instituto Brasileiro de Geografia e Estatistica (IBGE).
- **Codigo do Municipio de Barueri:** 3505708.
- **Tipo de Informacao:** Serie historica de populacao estimada (ano a ano de 2011 a 2026), area territorial total (km²), densidade demografica, dados do Censo Demografico e Censo Escolar.
- **Formato de Acesso:** API REST publica no formato JSON, gratuita e aberta.
- **Exemplo de Endpoint Testado:**
  `GET https://servicodados.ibge.gov.br/api/v1/pesquisas/indicadores/29171/resultados/3505708`
- **Nivel de Dificuldade Tecnica:** Baixa.
- **Requisitos de Manutencao:**
  - Frequencia de atualizacao: Anual (o IBGE publica estimativas populacionais uma vez por ano).
  - Infraestrutura: Custo computacional quase nulo. A consulta pode ser executada uma unica vez por semestre ou ano.
  - Risco de quebra: Minimo, pois trata-se da infraestrutura federal de dados abertos do governo brasileiro.
- **Aplicacao Pratica no Sistema:**
  - **Template 3 (Indicadores e Metricas):** Cards institucionais para abertura de apresentacoes.
    Exemplo: "Populacao Atual: 333.737 habitantes", "Crescimento Populacional Decenal: +37%", "Area Territorial: 65,7 km²".
  - **Contexto em Projetos:** Justificar iniciativas como o *Barueri Sem Papel* ou *Chatbot SIT*, demonstrando o aumento de demanda por atendimento digital decorrente do crescimento populacional da cidade.

---

### 3.3. Fundacao Sistema Estadual de Analise de Dados (SEADE)

- **Orgao Responsavel:** Governo do Estado de Sao Paulo.
- **Tipo de Informacao:** Dados socioeconomicos especificos dos municipios paulistas (portal IMP - Informacoes dos Municipios Paulistas). Inclui taxas de emprego formal (CAGED), perfil do polo empresarial e tecnologico de Alphaville/Tambore, indices de longevidade e mortalidade infantil.
- **Formato de Acesso:** Arquivos CSV para download ou tabelas em paginas HTML do portal institucional (`imp.seade.gov.br`). Nao possui API REST JSON documentada de forma aberta como o IBGE.
- **Nivel de Dificuldade Tecnica:** Media.
- **Requisitos de Manutencao:**
  - Exige criacao de rotina para download e tratamento de planilhas CSV ou raspagem de tabelas HTML (Web Scraping).
  - Risco de quebra: Medio, caso a estrutura visual da pagina ou o link de download do CSV sejam alterados pela Fundacao SEADE.
- **Aplicacao Pratica no Sistema:**
  - **Template 9 (Modulos e ODS da ONU):** Relacionar os dados de empregabilidade e inovacao com o ODS 8 (Trabalho Decente e Crescimento Economico) e ODS 9 (Industria, Inovacao e Infraestrutura).

---

### 3.4. Portal da Prefeitura de Barueri (SEMA e Relatorios de Gestao da Saude)

- **Orgao Responsavel:** Prefeitura Municipal de Barueri (Secretaria de Recursos Naturais e Meio Ambiente - SEMA; Secretaria de Saude).
- **Tipo de Informacao:**
  - SEMA: Dados do Programa Municipio VerdeAzul, indice de reciclagem e coleta seletiva, monitoramento de arborizacao urbana.
  - Saude: Metas do Plano Municipal de Saude (PMS), Relatorio Anual de Gestao (RAG) e Programacao Anual de Saude (PAS).
- **Formato de Acesso:**
  - A SEMA publica seus indicadores integrados em paineis do Microsoft Power BI embutidos no site.
  - A Saude publica relatorios anuais em formato PDF no Portal da Transparencia.
- **Nivel de Dificuldade Tecnica:** Alta.
- **Requisitos de Manutencao:**
  - Paineis do Power BI: O scraping de paineis interativos e altamente instavel, pois envolve scripts que embutem tokens de sessao e estruturas mutaveis de canvas/DOM.
  - Relatorios em PDF: A extracao automatizada de tabelas a partir de PDFs requer bibliotecas especializadas (ex: pdfplumber, PyPDF) e frequentemente sofre com alteracoes de formato e quebra de colunas a cada novo ano fiscal.
  - Risco de quebra: Muito alto. A manutencao semanal ou mensal de scrapers para esse formato demandaria retrabalho constante.
- **Aplicacao Pratica no Sistema:**
  - Dados altamente relevantes para apresentacoes setoriais, porem o custo de obtencao via automacao e desproporcional ao tempo disponivel no projeto.

---

## 4. Matriz Comparativa de Viabilidade

| Fonte de Dados | Formato | Dificuldade Tecnica | Frequencia de Atualizacao | Risco de Quebra | Recomendacao para o MVP |
| :--- | :--- | :---: | :---: | :---: | :--- |
| **IBGE Cidades** | API REST (JSON) | Baixa | Anual | Minimo | Viavel se o grupo desejar |
| **TCE-SP** | API REST (JSON) | Baixa | Mensal | Baixo | Viavel se o grupo desejar |
| **Fundacao SEADE** | CSV / Scraping | Media | Anual / Trimestral | Medio | Opcional para versao futura |
| **SEMA / Saude Barueri** | Power BI / PDF | Alta | Anual | Muito Alto | Inviavel para automacao no MVP |

---

## 5. Como os Indicadores se Integram ao Modelo de Dados

Caso a equipe decida integrar os dados do IBGE ou do TCE-SP, o modelo relacional atual ja esta 100% preparado para recebe-los sem qualquer alteracao de schema no PostgreSQL:

1. **Tabela `apresentacao.indicador`:**
   Armazena os metadados e os valores do indicador:
   - `nome`: Exemplo: "Populacao Estimada de Barueri".
   - `secretaria`: Exemplo: "Planejamento e Gestao / IBGE".
   - `valor_atual`: Exemplo: "333.737".
   - `unidade_medida`: Exemplo: "habitantes".
   - `serie_historica`: Coluna JSON com os dados ano a ano ou mes a mes para alimentacao do Chart.js.

2. **Tabela `apresentacao.campo_preenchido`:**
   Quando o servidor cria um slide usando esse indicador:
   - `tipo_fonte = 'dinamico'`.
   - `indicador_id = ID_DO_INDICADOR`.
   - O frontend renderiza o valor diretamente a partir do indicador do banco, mantendo os slides sempre atualizados quando houver nova carga.

---

## 6. Parecer Tecnico e Recomendacao para a Equipe

Considerando que a equipe possui cerca de duas semanas para consolidar o MVP, fechar os 10 templates de slide e preparar o sistema para a banca, os tres cenarios possiveis sao:

### Cenario 1: Manter Base Homologada via Seed (Recomendado)
- **Como funciona:** O script `06_seed_indicadores.py` continua fornecendo uma base oficial com dados reais consolidados de Barueri (populacao IBGE, orcamento basico e metas do CIT).
- **Vantagens:** Risco zero de falha externa durante a apresentacao da banca, sem dependencia de internet externa no momento do teste e foco total da equipe no fechamento dos templates e no fluxo principal do usuario.
- **Documentacao:** Este estudo de viabilidade tecnica e apresentado a banca como planejamento de integracoes futuras.

### Cenario 2: Implementar Apenas IBGE e TCE-SP (Caminho Intermediario)
- **Como funciona:** Cria-se um script pontual (`09_ingestao_indicadores.py`) que consome as APIs do IBGE e do TCE-SP em lote e popula a tabela `apresentacao.indicador`.
- **Vantagens:** Permite demonstrar integracao real via API REST sem complexidade de web scraping.
- **Desvantagens:** Exige testes adicionais de integracao com os graficos Chart.js nos templates de slide.

### Cenario 3: Tentar Automatizar Todas as Fontes (Nao Recomendado)
- **Como funciona:** Tentar construir scrapers para Power BI da prefeitura e extratores de PDF de relatorios de gestao.
- **Motivo de Descarte:** Alto risco de atrasar a entrega geral do TCC devido a complexidade de extracao de documentos nao estruturados.
