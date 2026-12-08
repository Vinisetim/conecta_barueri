"""
Serviço de leitura e normalização de fontes tabulares (CSV, TSV, TXT, XLSX e JSON).
Retorna um contrato tabular universal ({colunas, linhas, sugestao_x, sugestao_y})
preparado tanto para upload de planilhas quanto para futuras consultas diretas em tabelas do banco.
"""
import csv
import io
import json
import re
import zipfile
import xml.etree.ElementTree as ET

MAX_LINHAS_PREVIEW = 500
EXTENSOES_PERMITIDAS = ('.csv', '.tsv', '.txt', '.xlsx', '.json')


def parse_numero_br(valor):
    """
    Converte strings numéricas no padrão brasileiro ou internacional para float.
    Exemplos: '1.250,50' -> 1250.5 | 'R$ 18.500,00' -> 18500.0 | '94,5%' -> 94.5.
    Retorna None caso o valor não represente um número válido.
    """
    if valor is None:
        return None
    if isinstance(valor, bool):
        return None
    if isinstance(valor, (int, float)):
        return float(valor)

    s = str(valor).strip()
    if not s:
        return None

    # Remove símbolos monetários, porcentagem e espaços
    s = re.sub(r'[R$\s%]', '', s)
    if not s:
        return None

    # Se possui vírgula e ponto: decide qual é o separador decimal pelo último caractere
    if ',' in s and '.' in s:
        if s.rfind(',') > s.rfind('.'):
            # Padrão BR: 1.250,50
            s = s.replace('.', '').replace(',', '.')
        else:
            # Padrão US: 1,250.50
            s = s.replace(',', '')
    elif ',' in s:
        # Apenas vírgula: se exatamente 3 dígitos após a única vírgula e parte inteira pequena pode ser milhar,
        # mas no Brasil quase sempre é decimal (ex: 98,4 ou 0,786)
        if s.count(',') == 1:
            s = s.replace(',', '.')
        else:
            s = s.replace(',', '')
    elif s.count('.') > 1:
        # Múltiplos pontos: separador de milhar (ex: 1.200.000)
        s = s.replace('.', '')

    try:
        return float(s)
    except ValueError:
        return None


def _col_letter_to_index(col_ref):
    """Converte referência de coluna Excel ('A', 'B', ..., 'AA') em índice 0-based."""
    idx = 0
    for ch in col_ref:
        if 'A' <= ch <= 'Z':
            idx = idx * 26 + (ord(ch) - ord('A') + 1)
    return max(0, idx - 1)


def _ler_csv_bytes(raw_bytes):
    """Lê CSV/TSV/TXT com detecção automática de encoding (UTF-8 / Latin-1) e delimitador."""
    texto = None
    for enc in ('utf-8-sig', 'utf-8', 'cp1252', 'latin-1'):
        try:
            texto = raw_bytes.decode(enc)
            break
        except UnicodeDecodeError:
            continue
    if texto is None:
        raise ValueError('Não foi possível decodificar o arquivo de texto/CSV.')

    amostra = texto[:4096]
    delimitador = ','
    try:
        dialect = csv.Sniffer().sniff(amostra, delimiters=';,\t|')
        delimitador = dialect.delimiter
    except csv.Error:
        # Fallback simples contando ocorrências na primeira linha
        primeira = texto.splitlines()[0] if texto.splitlines() else ''
        contagens = {d: primeira.count(d) for d in (';', ',', '\t', '|')}
        melhor = max(contagens, key=contagens.get)
        if contagens[melhor] > 0:
            delimitador = melhor

    leitor = csv.reader(io.StringIO(texto), delimiter=delimitador)
    linhas_brutas = [row for row in leitor if any(str(c or '').strip() for c in row)]
    if len(linhas_brutas) < 2:
        raise ValueError('A planilha precisa ter pelo menos 1 linha de cabeçalho e 1 linha de dados.')

    cabecalho = _normalizar_cabecalho(linhas_brutas[0])
    registros = []
    for row in linhas_brutas[1:MAX_LINHAS_PREVIEW + 1]:
        item = {}
        for i, col in enumerate(cabecalho):
            item[col] = str(row[i]).strip() if i < len(row) and row[i] is not None else ''
        registros.append(item)

    return cabecalho, registros, max(0, len(linhas_brutas) - 1)


def _ler_xlsx_bytes(raw_bytes):
    """Lê a primeira aba de uma planilha Excel (.xlsx) usando apenas stdlib (zipfile + ElementTree)."""
    try:
        zf = zipfile.ZipFile(io.BytesIO(raw_bytes))
    except zipfile.BadZipFile:
        raise ValueError('Arquivo .xlsx inválido ou corrompido.')

    with zf:
        nomes = set(zf.namelist())
        shared_strings = []
        if 'xl/sharedStrings.xml' in nomes:
            root_ss = ET.fromstring(zf.read('xl/sharedStrings.xml'))
            for si in root_ss.iter():
                if si.tag.endswith('}si') or si.tag == 'si':
                    partes = [t.text or '' for t in si.iter() if t.tag.endswith('}t') or t.tag == 't']
                    shared_strings.append(''.join(partes))

        # Localiza a primeira worksheet disponível
        sheet_path = 'xl/worksheets/sheet1.xml'
        if sheet_path not in nomes:
            sheets = sorted(n for n in nomes if n.startswith('xl/worksheets/sheet') and n.endswith('.xml'))
            if not sheets:
                raise ValueError('Nenhuma aba encontrada na planilha .xlsx.')
            sheet_path = sheets[0]

        root_sheet = ET.fromstring(zf.read(sheet_path))
        linhas_brutas = []
        for row_el in root_sheet.iter():
            if not (row_el.tag.endswith('}row') or row_el.tag == 'row'):
                continue
            celulas = {}
            max_col = -1
            for c_el in row_el:
                if not (c_el.tag.endswith('}c') or c_el.tag == 'c'):
                    continue
                ref = c_el.attrib.get('r', '')
                m = re.match(r'^([A-Z]+)', ref)
                col_idx = _col_letter_to_index(m.group(1)) if m else (max_col + 1)
                max_col = max(max_col, col_idx)

                tipo = c_el.attrib.get('t', '')
                valor = ''
                if tipo == 'inlineStr':
                    valor = ''.join(t.text or '' for t in c_el.iter() if t.tag.endswith('}t') or t.tag == 't')
                else:
                    v_el = next((ch for ch in c_el if ch.tag.endswith('}v') or ch.tag == 'v'), None)
                    if v_el is not None and v_el.text is not None:
                        if tipo == 's':
                            try:
                                valor = shared_strings[int(v_el.text)]
                            except (ValueError, IndexError):
                                valor = v_el.text
                        else:
                            valor = v_el.text
                celulas[col_idx] = str(valor).strip()

            if max_col >= 0:
                row_list = [celulas.get(i, '') for i in range(max_col + 1)]
                if any(row_list):
                    linhas_brutas.append(row_list)

    if len(linhas_brutas) < 2:
        raise ValueError('A planilha Excel precisa ter pelo menos 1 linha de cabeçalho e 1 linha de dados.')

    largura = max(len(r) for r in linhas_brutas[:20])
    cabecalho_raw = linhas_brutas[0] + [''] * max(0, largura - len(linhas_brutas[0]))
    cabecalho = _normalizar_cabecalho(cabecalho_raw)

    registros = []
    for row in linhas_brutas[1:MAX_LINHAS_PREVIEW + 1]:
        item = {}
        for i, col in enumerate(cabecalho):
            item[col] = row[i] if i < len(row) else ''
        registros.append(item)

    return cabecalho, registros, max(0, len(linhas_brutas) - 1)


def _ler_json_bytes(raw_bytes):
    """Lê arquivos JSON tabulares (lista de objetos ou objeto contendo lista de linhas)."""
    try:
        dados = json.loads(raw_bytes.decode('utf-8-sig'))
    except Exception:
        raise ValueError('Arquivo JSON inválido.')

    if isinstance(dados, dict):
        for chave in ('linhas', 'rows', 'data', 'dados', 'itens', 'items', 'registros'):
            if isinstance(dados.get(chave), list):
                dados = dados[chave]
                break

    if not isinstance(dados, list) or not dados or not isinstance(dados[0], dict):
        raise ValueError('O JSON deve conter uma lista de objetos (ex: [{"mes": "Jan", "total": 120}]).')

    colunas = []
    vistas = set()
    for row in dados[:50]:
        if isinstance(row, dict):
            for k in row.keys():
                ks = str(k).strip()
                if ks and ks not in vistas:
                    vistas.add(ks)
                    colunas.append(ks)

    registros = []
    for row in dados[:MAX_LINHAS_PREVIEW]:
        if isinstance(row, dict):
            registros.append({c: '' if row.get(c) is None else str(row.get(c)).strip() for c in colunas})

    return colunas, registros, len(dados)


def _normalizar_cabecalho(raw_cols):
    """Garante nomes de coluna não vazios e únicos."""
    resultado = []
    contagem = {}
    for idx, col in enumerate(raw_cols):
        base = str(col or '').strip() or f'Coluna {idx + 1}'
        if base in contagem:
            contagem[base] += 1
            nome = f'{base} ({contagem[base]})'
        else:
            contagem[base] = 1
            nome = base
        resultado.append(nome)
    return resultado


def sugerir_eixos_xy(colunas, linhas):
    """
    Sugere automaticamente a melhor coluna para Eixo X (categórica/rótulo)
    e Eixo Y (primeira coluna predominantemente numérica).
    """
    if not colunas:
        return '', ''

    amostra = linhas[:30]
    colunas_numericas = []
    colunas_textuais = []

    for col in colunas:
        nao_vazios = [r.get(col, '') for r in amostra if str(r.get(col, '')).strip() != '']
        if not nao_vazios:
            colunas_textuais.append(col)
            continue
        qtd_num = sum(1 for v in nao_vazios if parse_numero_br(v) is not None)
        if qtd_num / len(nao_vazios) >= 0.7:
            colunas_numericas.append(col)
        else:
            colunas_textuais.append(col)

    sugestao_x = colunas_textuais[0] if colunas_textuais else colunas[0]
    candidatos_y = [c for c in colunas_numericas if c != sugestao_x]
    if candidatos_y:
        sugestao_y = candidatos_y[0]
    else:
        sugestao_y = next((c for c in colunas if c != sugestao_x), colunas[0])

    return sugestao_x, sugestao_y


def extrair_tabela_arquivo(file_storage):
    """
    Ponto de entrada único para extração tabular de arquivos enviados via upload.
    Suporta .csv, .tsv, .txt, .xlsx e .json.
    """
    nome = (getattr(file_storage, 'filename', '') or '').strip()
    nome_lower = nome.lower()
    if not nome or not nome_lower.endswith(EXTENSOES_PERMITIDAS):
        raise ValueError('Formato não suportado. Envie uma planilha .csv, .xlsx, .tsv, .txt ou .json.')

    raw_bytes = file_storage.read()
    if not raw_bytes:
        raise ValueError('O arquivo enviado está vazio.')
    if len(raw_bytes) > 5 * 1024 * 1024:
        raise ValueError('Arquivo muito grande. O limite máximo é de 5 MB.')

    if nome_lower.endswith('.xlsx'):
        colunas, linhas, total_linhas = _ler_xlsx_bytes(raw_bytes)
    elif nome_lower.endswith('.json'):
        colunas, linhas, total_linhas = _ler_json_bytes(raw_bytes)
    else:
        colunas, linhas, total_linhas = _ler_csv_bytes(raw_bytes)

    sugestao_x, sugestao_y = sugerir_eixos_xy(colunas, linhas)
    return {
        'nome_arquivo': nome,
        'colunas': colunas,
        'linhas': linhas,
        'total_linhas': total_linhas,
        'sugestao_x': sugestao_x,
        'sugestao_y': sugestao_y,
    }
