#!/usr/bin/env python3
"""
Opaque-box, requirement-driven E2E test suite for Conecta Barueri (Editor de Slides & Player Público).

Covers Features #1-#20 across all 10 slide templates (Tiers 1-4):
  - Tier 1: Feature coverage (Etapas 1-5: P0, Transversal, Capa/Img+Texto/Encerramento,
            Gráfico/Mapa/Vídeo, Prêmios/Apresentador/Módulos e Pilares)
  - Tier 2: Boundary & Corner Cases + RBAC Isolation
  - Tier 3: Cross-Feature Combinations, DOM ID Integrity, Editor <-> Player Parity & 3-Way Persistence
  - Tier 4: Real-World Multi-Slide Scenarios, `node --check` on all JS files, and `--final` (Etapa 6)

Usage:
  Default mode (Tiers 1-4 functional/parity/security checks; skips Etapa 6 ?v=10.12 check):
    /home/VINISETE/Documentos/TCC/conecta_barueri/.venv/bin/python scratch/test_e2e_templates.py -v

  Final / Etapa 6 mode (enforces ?v=10.12 cache-busting & REGISTRO_QA_E_DIVERGENCIAS.md QA-21+):
    /home/VINISETE/Documentos/TCC/conecta_barueri/.venv/bin/python scratch/test_e2e_templates.py --final -v
"""

import argparse
import io
import json
import os
import re
import subprocess
import sys
import unittest
import uuid
from collections import Counter
from pathlib import Path

from bs4 import BeautifulSoup

# Resolve paths relative to repository root
SCRATCH_DIR = Path(__file__).resolve().parent
REPO_ROOT = SCRATCH_DIR.parent
WORKSPACE_ROOT = REPO_ROOT.parent

if str(REPO_ROOT) not in sys.path:
    sys.path.insert(0, str(REPO_ROOT))


def _parse_cli_flags():
    parser = argparse.ArgumentParser(add_help=False)
    parser.add_argument(
        "--final",
        action="store_true",
        default=(os.environ.get("E2E_FINAL", "").strip() == "1"),
        help="Run Etapa 6 strict assertions (?v=10.12 cache-bust and QA registry QA-21+).",
    )
    args, remaining = parser.parse_known_args(sys.argv[1:])
    return args.final, [sys.argv[0]] + remaining


FINAL_MODE, UNITTEST_ARGV = _parse_cli_flags()

from app import cache, create_app, db  # noqa: E402
from app.models import (  # noqa: E402
    Apresentacao,
    CampoPreenchido,
    Pasta,
    Projeto,
    Slide,
    SlotFlexivel,
    Templates,
    Usuario,
)
from app.routes.apresentacao import carregar_slides_apresentacao  # noqa: E402
from app.services.cache_service import (  # noqa: E402
    CachedUser,
    limpar_cache_pastas_usuario,
    limpar_cache_usuario_sessao,
)
from app.services.slides_service import (  # noqa: E402
    excluir_slides_fisicamente,
    persistir_lista_slides,
    serializar_slides_kit_projeto,
)

# Shared Flask app configured for deterministic testing without mutating existing data
TEST_APP = create_app()
TEST_APP.config["TESTING"] = True
TEST_APP.config["WTF_CSRF_ENABLED"] = False
TEST_APP.login_manager.session_protection = None

ALL_10_TEMPLATES = (
    "capa",
    "modulos_pilares",
    "imagem_texto",
    "indicadores",
    "grafico",
    "mapa",
    "video",
    "premios_marcos",
    "apresentador",
    "encerramento",
)

EDITOR_JS_PATH = REPO_ROOT / "app" / "static" / "js" / "criar-apresentacao.js"
PLAYER_JS_PATH = REPO_ROOT / "app" / "static" / "js" / "visualizar_publico.js"
EDITOR_CSS_PATH = REPO_ROOT / "app" / "static" / "css" / "apresentacao" / "criar-apresentacao.css"
BASE_HTML_PATH = REPO_ROOT / "app" / "templates" / "base.html"
EDITOR_HTML_PATH = REPO_ROOT / "app" / "templates" / "apresentacao" / "criar-apresentacao.html"
PLAYER_HTML_PATH = REPO_ROOT / "app" / "templates" / "apresentacao" / "visualizar_publico.html"
QA_LOG_PATH = WORKSPACE_ROOT / "PDDs" / "REGISTRO_QA_E_DIVERGENCIAS.md"


def read_text(path: Path) -> str:
    return path.read_text(encoding="utf-8")


_JS_TOKEN_RE = re.compile(
    r"""
    ("(?:\\[\s\S]|[^"\\])*")         |
    ('(?:\\[\s\S]|[^'\\])*')         |
    (`(?:\\[\s\S]|[^`\\])*`)         |
    (/\*[\s\S]*?\*/)                 |
    (//[^\n]*)
    """,
    re.VERBOSE,
)


def strip_js_comments(source: str) -> str:
    """Remove // line comments and /* */ block comments while preserving string/template literals (including https:// URLs)."""
    return _JS_TOKEN_RE.sub(
        lambda m: m.group(1) or m.group(2) or m.group(3) or " ",
        source,
    )


def extract_js_brace_block(source: str, anchor_pattern: str):
    """Extract the balanced `{ ... }` block for a JS function or object literal anchored by `anchor_pattern`."""
    m = re.search(anchor_pattern, source)
    if not m:
        return None
    brace_start = source.find("{", m.start())
    if brace_start == -1:
        return None

    n = len(source)
    i = brace_start
    depth = 0
    in_line_comment = False
    in_block_comment = False
    quote = None
    tpl_brace_stack = []

    while i < n:
        ch = source[i]
        nxt = source[i + 1] if i + 1 < n else ""

        if in_line_comment:
            if ch == "\n":
                in_line_comment = False
            i += 1
            continue

        if in_block_comment:
            if ch == "*" and nxt == "/":
                in_block_comment = False
                i += 2
                continue
            i += 1
            continue

        if quote is not None:
            if ch == "\\":
                i += 2
                continue
            if quote == "`":
                if ch == "$" and nxt == "{":
                    tpl_brace_stack.append(depth)
                    depth += 1
                    quote = None
                    i += 2
                    continue
                if ch == "`":
                    quote = None
            elif ch == quote:
                quote = None
            i += 1
            continue

        if ch == "/" and nxt == "/":
            in_line_comment = True
            i += 2
            continue
        if ch == "/" and nxt == "*":
            in_block_comment = True
            i += 2
            continue
        if ch in ("'", '"', "`"):
            quote = ch
            i += 1
            continue
        if ch == "{":
            depth += 1
        elif ch == "}":
            depth -= 1
            if tpl_brace_stack and depth == tpl_brace_stack[-1]:
                tpl_brace_stack.pop()
                quote = "`"
            elif depth == 0:
                return source[m.start(): i + 1]
        i += 1

    return None


def make_client(user_id=None):
    """Return an isolated Flask test client optionally authenticated via session cookie."""
    client = TEST_APP.test_client()
    if user_id is not None:
        with client.session_transaction() as sess:
            sess["_user_id"] = str(user_id)
            sess["_fresh"] = True
    return client


def cleanup_temp_records(ap_ids=None, pasta_ids=None, user_ids=None):
    """Unconditionally remove temporary [E2E_TEST_TMP] DB rows and purge caches."""
    ap_ids = [int(x) for x in (ap_ids or []) if x is not None]
    pasta_ids = [int(x) for x in (pasta_ids or []) if x is not None]
    user_ids = [int(x) for x in (user_ids or []) if x is not None]

    try:
        db.session.rollback()
    except Exception:
        pass

    for ap_id in ap_ids:
        ap = db.session.get(Apresentacao, ap_id)
        if ap:
            slide_ids = [
                sid
                for (sid,) in db.session.query(Slide.id)
                .filter_by(apresentacao_id=ap.id)
                .all()
            ]
            excluir_slides_fisicamente(slide_ids)
            db.session.delete(ap)
        cache.delete(f"apresentacao_publica_{ap_id}")

    for pasta_id in pasta_ids:
        pasta = db.session.get(Pasta, pasta_id)
        if pasta:
            extra_aps = Apresentacao.query.filter_by(pasta_id=pasta.id).all()
            for ap in extra_aps:
                slide_ids = [
                    sid
                    for (sid,) in db.session.query(Slide.id)
                    .filter_by(apresentacao_id=ap.id)
                    .all()
                ]
                excluir_slides_fisicamente(slide_ids)
                db.session.delete(ap)
                cache.delete(f"apresentacao_publica_{ap.id}")
            db.session.delete(pasta)

    db.session.commit()

    for uid in user_ids:
        limpar_cache_pastas_usuario(uid)
        limpar_cache_usuario_sessao(uid)


def build_comprehensive_10_slides_payload():
    """Build a realistic 10-slide payload exercising every template and Etapa 2-5 feature."""
    premios_20 = [
        {
            "id": i,
            "nome": f"Prêmio Destaque SIT #{i}",
            "ano": "2025",
            "entidade": "GOV.BR",
            "categoria": "Transformação Digital",
            "icone": "bi-trophy-fill",
            "cor": "#d97706",
            "imagem": "",
        }
        for i in range(1, 21)
    ]
    return [
        {
            "id": 1,
            "template": "capa",
            "capaTipo": "geral",
            "capaKicker": "PREFEITURA DE",
            "titulo": "BARUERI",
            "subtitulo": "Inovação em Ação: Conheça a SIT",
            "capaDestaque": "Investimento contínuo em projetos e soluções digitais.",
            "capaBandeiras": True,
            "corFundo": "#0c2e4e",
            "corTitulo": "#ffffff",
            "corSubtitulo": "#e2e8f0",
            "filtroFundo": "escurecer_50",
            "logos": ["barueri", "sit"],
            "ods": True,
            "odsNums": [str(n) for n in range(1, 18)],
            "qr": True,
            "qrLink": "https://servicos.barueri.sp.gov.br",
            "qrTexto": "Acesse o QR CODE",
        },
        {
            "id": 2,
            "template": "capa",
            "capaTipo": "divisor",
            "capaDivisorIcone": "bi-lightbulb-fill",
            "titulo": "Barueri sem Papel",
            "subtitulo": "",
            "corFundo": "#1e1b4b",
            "corTitulo": "#ffffff",
            "logos": ["barueri", "sit", "inovacao"],
        },
        {
            "id": 3,
            "template": "imagem_texto",
            "itLayout": "topo",
            "itFaixaCor": "#0d4a58",
            "itFaixaImg": "/static/img/logo-barueri.jpeg",
            "corFundo": "#0b0c2a",
            "corTitulo": "#ffffff",
            "corSubtitulo": "#e2e8f0",
            "titulo": "BARUERI SEM PAPEL",
            "subtitulo": "Tramitação 100% eletrônica de processos administrativos.",
            "imgTexto": "/static/img/logo-barueri.jpeg",
            "itMidiaTipo": "imagem",
            "itImgRadius": "4px",
            "logos": ["barueri", "sit"],
            "ods": True,
            "odsNums": ["9", "11", "12", "16", "17"],
        },
        {
            "id": 4,
            "template": "indicadores",
            "titulo": "Indicadores de Desempenho",
            "subtitulo": "",
            "indMostrarIcones": True,
            "indFonte": "Fonte: SIT Barueri 2025",
            "indicadores": [
                {
                    "id": 1,
                    "id_padrao": 1,
                    "nome": "Processos Digitais",
                    "valor": "98.4%",
                    "icone": "bi-cpu-fill",
                    "cor": "#0052ff",
                    "imagem": "/static/img/logo-barueri.jpeg",
                },
                {
                    "id": 2,
                    "id_padrao": 2,
                    "nome": "Economia Anual",
                    "valor": "R$ 23.3 M",
                    "icone": "bi-currency-dollar",
                    "cor": "#10b981",
                },
            ],
        },
        {
            "id": 5,
            "template": "grafico",
            "titulo": "Análise Preditiva para os Próximos 10 Anos",
            "subtitulo": "",
            "chartFonte": "manual",
            "chartType": "bar",
            "chartMostrarValores": True,
            "chartMulticor": True,
            "chartNota": "Dados extraídos a partir da taxa de crescimento de 30% ao ano.",
            "chartDadosManuais": {
                "serie": "Impacto Acumulado",
                "itens": [
                    {"label": "Papel Economizado", "valor": 70.54},
                    {"label": "Árvores Salvas", "valor": 5500},
                ],
            },
        },
        {
            "id": 6,
            "template": "mapa",
            "titulo": "Alcance Municipal",
            "subtitulo": "",
            "mapaTelaCheia": True,
            "mapaModo": "imagem",
            "mapaImagem": "/static/img/logo-barueri.jpeg",
            "qr": True,
            "qrLink": "https://barueri.sp.gov.br/mapa",
            "qrTexto": "Acesse o portal da CIT",
        },
        {
            "id": 7,
            "template": "video",
            "titulo": "METAVERSO - SIT & INOVAÇÃO BARUERI",
            "subtitulo": "",
            "videoLayout": "rodape_branco",
            "videoUrl": "https://www.youtube.com/watch?v=ScMzIvxBSi4",
            "logos": ["barueri", "sit"],
            "ods": True,
            "odsNums": ["3", "4", "8", "9", "11"],
        },
        {
            "id": 8,
            "template": "premios_marcos",
            "titulo": "PRÊMIOS",
            "subtitulo": "",
            "premiosGrid": "5x4",
            "premiosMarcos": premios_20,
        },
        {
            "id": 9,
            "template": "apresentador",
            "apresPrefixo": "Conheça ",
            "titulo": "Randal, Jonatas",
            "subtitulo": "Secretaria de Inovação e Tecnologia - Prefeitura Municipal de Barueri",
            "apresCargo": "Secretário Municipal",
            "apresSecretaria": "Secretaria de Inovação e Tecnologia (SIT)",
            "apresConquistas": [
                "+27 anos | Na política",
                "Inovação Barueri | Criador do projeto",
                "Internet Social | Participação ativa",
                "Barueri sem Papel | Transformação digital",
                "+20 prêmios | Reconhecimentos",
                "1º Secretário | do Metaverso",
            ],
            "qr": True,
            "qrLink": "https://www.randaloficial.com",
            "qrTexto": "www.randaloficial.com",
        },
        {
            "id": 10,
            "template": "modulos_pilares",
            "titulo": "DADOS GERAIS",
            "subtitulo": "Principais marcos de infraestrutura digital de Barueri.",
            "mp_estilo": "linha_tempo",
            "mp_qtd_itens": 5,
            "mpFaixaNitida": True,
            "mpLateralCor": "#0c2e4e",
            "mp_imagem": "/static/img/logo-barueri.jpeg",
            "mp_fonte": "Fonte: IBGE, SEADE e Atlas Brasil.",
            "mp_icones": [
                "bi-people-fill",
                "bi-geo-alt-fill",
                "bi-currency-dollar",
                "bi-award-fill",
                "bi-graph-up-arrow",
            ],
            "pilar_1_titulo": "População",
            "pilar_1_texto": "316.473 habitantes",
            "pilar_2_titulo": "Área",
            "pilar_2_texto": "65,7 km²",
            "pilar_3_titulo": "PIB",
            "pilar_3_texto": "15º PIB do País",
            "pilar_4_titulo": "IDHM",
            "pilar_4_texto": "0,786 Alto",
            "pilar_5_titulo": "FIRJAN",
            "pilar_5_texto": "Destaque Gestão Fiscal",
        },
        {
            "id": 11,
            "template": "encerramento",
            "titulo": "OBRIGADO",
            "subtitulo": "",
            "filtroFundo": "clarear_75",
            "bgGeral": "/static/img/logo-barueri.jpeg",
            "encNome": "JONATAS RANDAL",
            "encCargo": "SECRETÁRIO",
            "encTelefone": "(11) 4199-8000",
            "encEmail": "contato@barueri.sp.gov.br",
            "encSite": "www.barueri.sp.gov.br",
            "encContatoCor": "#0C2E4E",
            "encMostrarIcones": True,
            "logos": ["barueri", "sit"],
            "ods": True,
            "odsNums": [str(n) for n in range(1, 18)],
            "qr": True,
            "qrLink": "https://barueri.sp.gov.br",
            "qrTexto": "Acesse o portal",
        },
    ]


class BaseE2ETestCase(unittest.TestCase):
    def setUp(self):
        self.app_ctx = TEST_APP.app_context()
        self.app_ctx.push()
        self._tmp_aps = []
        self._tmp_pastas = []
        self._tmp_users_cache = set()

    def tearDown(self):
        try:
            cleanup_temp_records(
                ap_ids=self._tmp_aps,
                pasta_ids=self._tmp_pastas,
                user_ids=self._tmp_users_cache,
            )
        finally:
            self.app_ctx.pop()

    def register_tmp_ap(self, ap_id, user_id=None):
        if ap_id is not None:
            self._tmp_aps.append(int(ap_id))
        if user_id is not None:
            self._tmp_users_cache.add(int(user_id))

    def register_tmp_pasta(self, pasta_id, user_id=None):
        if pasta_id is not None:
            self._tmp_pastas.append(int(pasta_id))
        if user_id is not None:
            self._tmp_users_cache.add(int(user_id))


# =============================================================================
# TIER 1 — FEATURE COVERAGE (ETAPAS 1-5, FEATURES #1-#19)
# =============================================================================


class TestTier1Etapa1P0(BaseE2ETestCase):
    """Features #1-#5: Runtime P0 hotfix, empty title/subtitle, Bootstrap JS, avatar initials, select arrow."""

    def test_f01_criar_apresentacao_js_removes_dadosIniciaisObj_uses_initData(self):
        js = read_text(EDITOR_JS_PATH)
        self.assertFalse(
            "dadosIniciaisObj" in js,
            "[F1][Etapa 1] criar-apresentacao.js still references undefined dadosIniciaisObj.",
        )
        self.assertIsNotNone(
            re.search(r"initData\s*(?:\?\.\s*importarTabelaUrl|&&\s*initData\.importarTabelaUrl)", js),
            "[F1][Etapa 1] criar-apresentacao.js must read importarTabelaUrl from initData.",
        )

    def test_f02_empty_titulo_subtitulo_not_forced_literal_editor_and_player(self):
        editor_js = read_text(EDITOR_JS_PATH)
        player_js = read_text(PLAYER_JS_PATH)

        self.assertIsNone(
            re.search(r'slide\.titulo\s*\|\|\s*["\']Título["\']', editor_js),
            '[F2][Etapa 1] Editor JS must not force literal "Título" when slide.titulo is empty.',
        )
        self.assertIsNone(
            re.search(r'slide\.subtitulo\s*\|\|\s*["\']Subtítulo["\']', editor_js),
            '[F2][Etapa 1] Editor JS must not force literal "Subtítulo" when slide.subtitulo is empty.',
        )
        self.assertIsNone(
            re.search(r'slide\.titulo\s*\|\|\s*["\']Título["\']', player_js),
            '[F2][Etapa 1] Player JS must not force literal "Título" when slide.titulo is empty.',
        )
        self.assertIsNone(
            re.search(r'slide\.subtitulo\s*\|\|\s*["\']Subtítulo["\']', player_js),
            '[F2][Etapa 1] Player JS must not force literal "Subtítulo" when slide.subtitulo is empty.',
        )
        self.assertTrue(
            '.querySelectorAll(".preview-subtitulo")' in editor_js,
            "[F2][Etapa 1] Editor JS must manage .preview-subtitulo visibility.",
        )
        self.assertIsNotNone(
            re.search(
                r'querySelectorAll\(["\']\.preview-subtitulo["\']\)[\s\S]{0,300}display\s*=\s*["\']none["\']',
                editor_js,
            ),
            "[F2][Etapa 1] Editor JS must hide .preview-subtitulo when subtitle is empty.",
        )
        self.assertIsNotNone(
            re.search(
                r'\.preview-subtitulo[\s\S]{0,300}display\s*=\s*["\']none["\']',
                player_js,
            ),
            "[F2][Etapa 1] Player JS must hide .preview-subtitulo when subtitle is empty.",
        )

    def test_f03_base_html_loads_bootstrap_bundle_before_base_js(self):
        html = read_text(BASE_HTML_PATH)
        soup = BeautifulSoup(html, "html.parser")
        scripts = [s.get("src", "") for s in soup.find_all("script", src=True)]
        bs_idx = next(
            (i for i, src in enumerate(scripts) if "bootstrap.bundle.min.js" in src),
            None,
        )
        base_idx = next(
            (i for i, src in enumerate(scripts) if "js/base.js" in src),
            None,
        )
        self.assertIsNotNone(
            bs_idx,
            "[F3][Etapa 1] base.html must include bootstrap.bundle.min.js (5.3.0).",
        )
        self.assertIsNotNone(base_idx, "[F3][Etapa 1] base.html must include js/base.js.")
        self.assertLess(
            bs_idx,
            base_idx,
            "[F3][Etapa 1] bootstrap.bundle.min.js must load BEFORE js/base.js.",
        )

    def test_f04_avatar_initials_sanitize_non_alpha_and_db_admin_is_sit(self):
        cases = [
            ("Administrador Geral (SIT)", ("AG", "AS")),
            ("Administrador Geral (CIT)", ("AG", "AC")),
            ("Equipe de DEV", ("ED",)),
            ("Maria (TI) 123", ("MA", "MT")),
            ("   ", ("US",)),
        ]
        for nome, allowed in cases:
            u = Usuario(nome=nome)
            cu = CachedUser(id=9999, nome=nome, email="tmp@barueri.sp.gov.br", admin=True, status=True)
            self.assertIn(
                u.iniciais,
                allowed,
                f"[F4][Etapa 1] Usuario.iniciais failed for {nome!r}: got {u.iniciais!r} (expected one of {allowed})",
            )
            self.assertEqual(
                u.iniciais,
                cu.iniciais,
                f"[F4][Etapa 1] CachedUser.iniciais ({cu.iniciais!r}) must match Usuario.iniciais ({u.iniciais!r}).",
            )
            self.assertTrue(u.iniciais.isalpha() and u.iniciais.isupper() and len(u.iniciais) == 2)
            self.assertNotIn("(", u.iniciais)

        admin_8 = db.session.get(Usuario, 8)
        self.assertIsNotNone(admin_8, "[F4][Etapa 1] DB user id=8 must exist.")
        self.assertEqual(
            admin_8.nome,
            "Administrador Geral (SIT)",
            f"[F4][Etapa 1] DB user id=8 nome must be 'Administrador Geral (SIT)', got {admin_8.nome!r}",
        )
        self.assertIn(admin_8.iniciais, ("AG", "AS"))

        # Verify rendered topbar avatar over HTTP for user id=8
        limpar_cache_usuario_sessao(8)
        client = make_client(user_id=8)
        resp = client.get("/apresentacao")
        self.assertEqual(resp.status_code, 200)
        soup = BeautifulSoup(resp.get_data(as_text=True), "html.parser")
        avatar = soup.select_one(".admin-avatar")
        self.assertIsNotNone(avatar, "[F4][Etapa 1] .admin-avatar missing in rendered page.")
        self.assertEqual(avatar.get_text(strip=True), admin_8.iniciais)

    def test_f05_select_template_removes_native_double_arrow(self):
        css = read_text(EDITOR_CSS_PATH)
        blocks = re.findall(r"\.select-wrapper\s+select\s*\{([^}]*)\}", css, re.DOTALL)
        self.assertTrue(blocks, "[F5][Etapa 1] .select-wrapper select CSS block not found.")
        combined_block = "\n".join(blocks)
        for prop_pat, prop_name in (
            (r"(?<![-a-z])appearance\s*:\s*none", "appearance: none"),
            (r"-webkit-appearance\s*:\s*none", "-webkit-appearance: none"),
            (r"-moz-appearance\s*:\s*none", "-moz-appearance: none"),
            (r"background-image\s*:\s*none", "background-image: none"),
        ):
            self.assertIsNotNone(
                re.search(prop_pat, combined_block, re.IGNORECASE),
                f"[F5][Etapa 1] .select-wrapper select missing '{prop_name}'.",
            )


class TestTier1Etapa2Transversal(BaseE2ETestCase):
    """Features #6-#9: clarear_50/75, qrTexto, 17 ODS 2-row grid, Indicadores icon library."""

    def test_f06_clarear_50_75_in_html_css_js_and_persistence(self):
        editor_html = read_text(EDITOR_HTML_PATH)
        soup = BeautifulSoup(editor_html, "html.parser")
        select_filtro = soup.select_one("#selectFiltroFundo")
        self.assertIsNotNone(select_filtro, "[F6][Etapa 2] #selectFiltroFundo missing.")
        opts = {opt.get("value") for opt in select_filtro.find_all("option")}
        self.assertIn("clarear_50", opts, "[F6][Etapa 2] #selectFiltroFundo missing clarear_50.")
        self.assertIn("clarear_75", opts, "[F6][Etapa 2] #selectFiltroFundo missing clarear_75.")

        css = read_text(EDITOR_CSS_PATH)
        self.assertTrue('[data-filtro-fundo="clarear_50"]' in css, "[F6][Etapa 2] CSS missing clarear_50 rule.")
        self.assertTrue('[data-filtro-fundo="clarear_75"]' in css, "[F6][Etapa 2] CSS missing clarear_75 rule.")

        for label, js_text in (("Editor JS", read_text(EDITOR_JS_PATH)), ("Player JS", read_text(PLAYER_JS_PATH))):
            self.assertTrue(
                "clarear_50" in js_text,
                f"[F6][Etapa 2] {label} must explicitly handle clarear_50 in contrast/isDarkBg checks.",
            )
            self.assertTrue(
                "clarear_75" in js_text,
                f"[F6][Etapa 2] {label} must explicitly handle clarear_75 in contrast/isDarkBg checks.",
            )
            light_helper = extract_js_brace_block(js_text, r"function\s+isLightFilter\s*\([^)]*\)\s*\{")
            light_helper_valid = (
                light_helper is not None
                and "clarear_50" in light_helper
                and "clarear_75" in light_helper
            )

            # Every dark-bg detection using `filtro !== "nenhum" && filtro !== "borrar"` MUST exclude clarear_50 & clarear_75
            nenhum_borrar_matches = list(
                re.finditer(
                    r"filtro(?:Fundo)?\s*!==\s*[\"']nenhum[\"']\s*&&\s*filtro(?:Fundo)?\s*!==\s*[\"']borrar[\"']",
                    js_text,
                )
            )
            self.assertTrue(
                nenhum_borrar_matches,
                f"[F6][Etapa 2] {label} missing dark-background filter check.",
            )
            for m in nenhum_borrar_matches:
                window = js_text[max(0, m.start() - 250): m.end() + 250]
                excludes_via_helper = light_helper_valid and ("isLightFilter" in window)
                excludes_inline = ("clarear_50" in window) and ("clarear_75" in window)
                self.assertTrue(
                    excludes_via_helper or excludes_inline,
                    f"[F6][Etapa 2] {label} dark-bg check near char {m.start()} does not exclude clarear_50/clarear_75.",
                )

            # Also verify no dark-bg assignment (isDarkBg/isDarkSurface/isBodyDark/hasBg) evaluates filtro without light-filter guard
            for assign_m in re.finditer(
                r"\b(?:isDarkBg|isDarkSurface|isBodyDark|hasBg)\s*=\s*([^\n;]+)",
                js_text,
            ):
                rhs = assign_m.group(1)
                if "filtro" not in rhs and "bgGeral" not in rhs and "bgCapa" not in rhs:
                    continue
                if "isDarkBgSurface(" in rhs and light_helper_valid:
                    continue
                ctx_before = js_text[max(0, assign_m.start() - 250): assign_m.end()]
                guarded_by_helper = light_helper_valid and ("isLightFilter" in ctx_before)
                guarded_inline = ("clarear_50" in rhs and "clarear_75" in rhs) or (
                    "clarear_50" in ctx_before and "clarear_75" in ctx_before
                )
                self.assertTrue(
                    guarded_by_helper or guarded_inline,
                    f"[F6][Etapa 2] {label} assignment `{assign_m.group(0).strip()}` lacks clarear_50/clarear_75 exclusion.",
                )

        # Persistence round-trip via HTTP /apresentacao/salvar -> carregar_slides_apresentacao
        client = make_client(user_id=5)
        pasta = Pasta(usuario_id=5, nome=f"[E2E_TEST_TMP] Pasta F06 {uuid.uuid4().hex[:6]}")
        db.session.add(pasta)
        db.session.commit()
        self.register_tmp_pasta(pasta.id, user_id=5)

        resp = client.post(
            "/apresentacao/salvar",
            json={
                "titulo": "[E2E_TEST_TMP] Filtros Claros",
                "projeto_id": pasta.id,
                "slides": [
                    {"template": "capa", "titulo": "A", "filtroFundo": "clarear_50"},
                    {"template": "encerramento", "titulo": "B", "filtroFundo": "clarear_75"},
                ],
            },
        )
        self.assertEqual(resp.status_code, 200)
        ap_id = resp.get_json()["apresentacao_id"]
        self.register_tmp_ap(ap_id, user_id=5)

        ap = db.session.get(Apresentacao, ap_id)
        reloaded = carregar_slides_apresentacao(ap)
        self.assertEqual(
            reloaded[0]["filtroFundo"],
            "clarear_50",
            "[F6][Etapa 2] clarear_50 was not preserved by persistir_lista_slides/carregar_slides_apresentacao.",
        )
        self.assertEqual(
            reloaded[1]["filtroFundo"],
            "clarear_75",
            "[F6][Etapa 2] clarear_75 was not preserved by persistir_lista_slides/carregar_slides_apresentacao.",
        )

    def test_f07_qr_texto_cta_editor_player_css_and_persistence(self):
        soup = BeautifulSoup(read_text(EDITOR_HTML_PATH), "html.parser")
        self.assertIsNotNone(
            soup.select_one("#inputQrTexto"),
            "[F7][Etapa 2] #inputQrTexto input missing in criar-apresentacao.html.",
        )

        css = read_text(EDITOR_CSS_PATH)
        self.assertTrue(".qr-caption-text" in css, "[F7][Etapa 2] .qr-caption-text CSS missing.")

        editor_js = read_text(EDITOR_JS_PATH)
        player_js = read_text(PLAYER_JS_PATH)
        for label, txt in (("Editor JS", editor_js), ("Player JS", player_js)):
            self.assertTrue("qrTexto" in txt, f"[F7][Etapa 2] {label} missing qrTexto handling.")
            self.assertTrue("qr-caption-text" in txt, f"[F7][Etapa 2] {label} missing .qr-caption-text rendering.")

        client = make_client(user_id=5)
        pasta = Pasta(usuario_id=5, nome=f"[E2E_TEST_TMP] Pasta F07 {uuid.uuid4().hex[:6]}")
        db.session.add(pasta)
        db.session.commit()
        self.register_tmp_pasta(pasta.id, user_id=5)

        resp = client.post(
            "/apresentacao/salvar",
            json={
                "titulo": "[E2E_TEST_TMP] QR Texto",
                "projeto_id": pasta.id,
                "slides": [
                    {
                        "template": "imagem_texto",
                        "titulo": "QR CTA",
                        "qr": True,
                        "qrLink": "https://barueri.sp.gov.br",
                        "qrTexto": "Acesse o QR CODE",
                    }
                ],
            },
        )
        self.assertEqual(resp.status_code, 200)
        ap_id = resp.get_json()["apresentacao_id"]
        self.register_tmp_ap(ap_id, user_id=5)
        reloaded = carregar_slides_apresentacao(db.session.get(Apresentacao, ap_id))
        self.assertEqual(
            reloaded[0].get("qrTexto"),
            "Acesse o QR CODE",
            "[F7][Etapa 2] qrTexto did not round-trip via carregar_slides_apresentacao.",
        )

    def test_f08_ods_17_quick_button_and_compact_2_row_grid(self):
        soup = BeautifulSoup(read_text(EDITOR_HTML_PATH), "html.parser")
        fg_ods = soup.select_one("#fgODSSelect")
        self.assertIsNotNone(fg_ods, "[F8][Etapa 2] #fgODSSelect missing.")
        quick_btn = next(
            (
                b
                for b in fg_ods.find_all(["button", "a"])
                if "17" in b.get_text(" ", strip=True) and "ODS" in b.get_text(" ", strip=True).upper()
            ),
            None,
        )
        self.assertIsNotNone(
            quick_btn,
            "[F8][Etapa 2] #fgODSSelect missing '+ Todos os 17 ODS' quick button.",
        )

        css = read_text(EDITOR_CSS_PATH)
        editor_js = read_text(EDITOR_JS_PATH)
        player_js = read_text(PLAYER_JS_PATH)
        self.assertIsNotNone(
            re.search(r"ods[\s\S]{0,160}(?:2[-_\s]?rows?|duas[-_\s]?linhas|compact|repeat\(\s*9)", css, re.IGNORECASE | re.DOTALL),
            "[F8][Etapa 2] criar-apresentacao.css missing 2-row compact ODS grid rule.",
        )
        for label, txt in (("Editor JS", editor_js), ("Player JS", player_js)):
            self.assertIsNotNone(
                re.search(r"\.length\s*(?:>=\s*8|>\s*7)", txt),
                f"[F8][Etapa 2] {label} missing '>= 8' threshold for 2-row compact ODS grid.",
            )

    def test_f09_indicadores_uses_obterIconesSistema_in_editor_and_player(self):
        editor_js = read_text(EDITOR_JS_PATH)
        player_js = read_text(PLAYER_JS_PATH)

        ind_block = extract_js_brace_block(editor_js, r"function\s+renderIndicadores\s*\([^)]*\)\s*\{")
        self.assertIsNotNone(ind_block, "[F9][Etapa 2] renderIndicadores() not found in Editor JS.")
        self.assertIsNotNone(
            re.search(r"obterIconesSistema|buildIconLibraryOptionsHtml", ind_block),
            "[F9][Etapa 2] renderIndicadores() must integrate system icon library picker (obterIconesSistema/buildIconLibraryOptionsHtml).",
        )
        self.assertIsNotNone(
            re.search(r"ind\.imagem|imagem_url", ind_block),
            "[F9][Etapa 2] Editor JS renderIndicadores() must support system icon images (ind.imagem/imagem_url).",
        )
        self.assertIn(
            "<img",
            ind_block,
            "[F9][Etapa 2] Editor JS renderIndicadores() must render <img> for system icon image.",
        )

        player_ind_block = extract_js_brace_block(player_js, r"function\s+renderSlideIndicadores\s*\([^)]*\)\s*\{")
        self.assertIsNotNone(player_ind_block, "[F9][Etapa 2] renderSlideIndicadores() not found in Player JS.")
        self.assertIsNotNone(
            re.search(r"ind\.imagem|imagem_url", player_ind_block),
            "[F9][Etapa 2] Player JS renderSlideIndicadores() must support system icon images (ind.imagem/imagem_url).",
        )
        self.assertIn(
            "<img",
            player_ind_block,
            "[F9][Etapa 2] Player JS renderSlideIndicadores() must render <img> for system icon image.",
        )


class TestTier1Etapa3CapaImgTextoEncerramento(BaseE2ETestCase):
    """Features #10-#13: Capa Geral & Divisor, Imagem+Texto Top Title & Split Bg, Encerramento footer."""

    def test_f10_capa_geral_kicker_and_destaque_editor_player_persistence(self):
        editor_html = read_text(EDITOR_HTML_PATH)
        player_html = read_text(PLAYER_HTML_PATH)
        editor_js = read_text(EDITOR_JS_PATH)
        player_js = read_text(PLAYER_JS_PATH)

        self.assertIsNotNone(
            re.search(r"(?:id|name)\s*=\s*[\"'][^\"']*capa[-_]?kicker", editor_html, re.IGNORECASE),
            "[F10][Etapa 3] Editor HTML missing capaKicker form control.",
        )
        self.assertIsNotNone(
            re.search(r"(?:id|name)\s*=\s*[\"'][^\"']*capa[-_]?destaque", editor_html, re.IGNORECASE),
            "[F10][Etapa 3] Editor HTML missing capaDestaque form control.",
        )

        for label, html_txt in (("Editor HTML", editor_html), ("Player HTML", player_html)):
            soup = BeautifulSoup(html_txt, "html.parser")
            layout_capa = soup.select_one("#layoutCapa")
            self.assertIsNotNone(layout_capa, f"[F10][Etapa 3] {label} missing #layoutCapa.")
            layout_capa_html = str(layout_capa)
            self.assertIsNotNone(
                re.search(r"(?:id|class)\s*=\s*[\"'][^\"']*capa[-_]?kicker", layout_capa_html, re.IGNORECASE),
                f"[F10][Etapa 3] {label} #layoutCapa missing stage DOM element for capaKicker.",
            )
            self.assertIsNotNone(
                re.search(r"(?:id|class)\s*=\s*[\"'][^\"']*capa[-_]?destaque", layout_capa_html, re.IGNORECASE),
                f"[F10][Etapa 3] {label} #layoutCapa missing stage DOM element for capaDestaque.",
            )

        for label, txt in (("Editor JS", editor_js), ("Player JS", player_js)):
            self.assertTrue("capaKicker" in txt, f"[F10][Etapa 3] {label} missing capaKicker.")
            self.assertTrue("capaDestaque" in txt, f"[F10][Etapa 3] {label} missing capaDestaque.")

    def test_f11_capa_divisor_six_segments_icon_connector_and_split_logos(self):
        editor_html = read_text(EDITOR_HTML_PATH)
        player_html = read_text(PLAYER_HTML_PATH)

        for label, html_txt in (("Editor HTML", editor_html), ("Player HTML", player_html)):
            soup = BeautifulSoup(html_txt, "html.parser")
            layout_capa = soup.select_one("#layoutCapa")
            self.assertIsNotNone(layout_capa, f"[F11][Etapa 3] {label} missing #layoutCapa.")
            bar = layout_capa.select_one("#capaDivisorBar, .capa-divisor-bar")
            self.assertIsNotNone(bar, f"[F11][Etapa 3] {label} missing .capa-divisor-bar.")
            segments = bar.find_all(["span", "div"], recursive=False)
            self.assertGreaterEqual(
                len(segments),
                6,
                f"[F11][Etapa 3] {label} .capa-divisor-bar must have 6 color segments (found {len(segments)}).",
            )
            self.assertIsNotNone(
                re.search(r"(?:id|class)\s*=\s*[\"'][^\"']*capa[-_]?divisor[-_]?icon", str(layout_capa), re.IGNORECASE),
                f"[F11][Etapa 3] {label} #layoutCapa missing stage DOM element for capaDivisorIcone.",
            )

        editor_js = read_text(EDITOR_JS_PATH)
        player_js = read_text(PLAYER_JS_PATH)
        css = read_text(EDITOR_CSS_PATH)

        self.assertIsNotNone(
            re.search(r"(?:id|name)\s*=\s*[\"'][^\"']*capa[-_]?divisor[-_]?icone", editor_html, re.IGNORECASE),
            "[F11][Etapa 3] Editor HTML missing capaDivisorIcone form control.",
        )
        self.assertTrue("capaDivisorIcone" in editor_js, "[F11][Etapa 3] Editor JS missing capaDivisorIcone.")
        self.assertTrue("capaDivisorIcone" in player_js, "[F11][Etapa 3] Player JS missing capaDivisorIcone.")
        self.assertIsNotNone(
            re.search(r"capa-divisor.*(conector|connector|line)|capa-divisor-icon", css),
            "[F11][Etapa 3] CSS missing capa-divisor icon block / connector styling.",
        )

        split_logo_pat = (
            r"capa[-_]?divisor[-_]?logos|capa[-_]?logos[-_]?(?:split|dividid|dir|right)"
            r"|capaLogos(?:Split|Dividid)|capa-modo-divisor[\s\S]{0,400}logo"
            r"|divisor[\s\S]{0,400}logos?\.slice"
        )
        has_split_js = bool(
            re.search(split_logo_pat, editor_js, re.IGNORECASE)
            and re.search(split_logo_pat, player_js, re.IGNORECASE)
        )
        has_split_css_html = bool(
            re.search(split_logo_pat, css, re.IGNORECASE)
            and re.search(split_logo_pat, editor_html, re.IGNORECASE)
            and re.search(split_logo_pat, player_html, re.IGNORECASE)
        )
        self.assertTrue(
            has_split_js or has_split_css_html,
            "[F11][Etapa 3] Missing split top logos support in Capa Divisor mode (Editor + Player).",
        )

    def test_f12_imagem_texto_top_title_mode_and_split_bg(self):
        editor_html = read_text(EDITOR_HTML_PATH)
        editor_js = read_text(EDITOR_JS_PATH)
        player_js = read_text(PLAYER_JS_PATH)

        self.assertTrue(
            "Título no Topo" in editor_html,
            "[F12][Etapa 3] Editor HTML missing 'Título no Topo (Padrão SIT)' option for imagem_texto.",
        )
        self.assertTrue("itLayout" in editor_js, "[F12][Etapa 3] Editor JS missing itLayout.")
        self.assertTrue("itLayout" in player_js, "[F12][Etapa 3] Player JS missing itLayout.")

        split_obj_block = extract_js_brace_block(editor_js, r"SPLIT_BG_TEMPLATES\s*=\s*\{")
        if split_obj_block is not None:
            self.assertIsNotNone(
                re.search(r"\bimagem_texto\s*:", split_obj_block),
                "[F12][Etapa 3] SPLIT_BG_TEMPLATES object must include 'imagem_texto' for 2-zone background.",
            )
        else:
            split_set_match = re.search(r"SPLIT_BG_TEMPLATES\s*=\s*new\s+Set\(\[([^\]]+)\]\)", editor_js)
            self.assertIsNotNone(split_set_match, "[F12][Etapa 3] SPLIT_BG_TEMPLATES not found in Editor JS.")
            self.assertTrue(
                "imagem_texto" in split_set_match.group(1),
                "[F12][Etapa 3] SPLIT_BG_TEMPLATES must include 'imagem_texto' for 2-zone background.",
            )

    def test_f13_encerramento_footer_clean_logos_contacts_copyright(self):
        for label, path in (("Editor HTML", EDITOR_HTML_PATH), ("Player HTML", PLAYER_HTML_PATH)):
            soup = BeautifulSoup(read_text(path), "html.parser")
            footer = soup.select_one(".layout-encerramento .enc-footer-clean")
            self.assertIsNotNone(footer, f"[F13][Etapa 3] {label} missing .enc-footer-clean.")
            self.assertIsNotNone(
                footer.select_one("#previewEncContactLines"),
                f"[F13][Etapa 3] {label} missing #previewEncContactLines inside .enc-footer-clean.",
            )
            self.assertIsNotNone(
                footer.select_one("#previewEncCopyright"),
                f"[F13][Etapa 3] {label} missing #previewEncCopyright inside .enc-footer-clean.",
            )
            self.assertIsNotNone(
                footer.select_one(
                    ".enc-footer-logos, #previewEncLogos, .enc-logos-slot, [class*='enc-logos'], [id*='EncLogos']"
                ),
                f"[F13][Etapa 3] {label} .enc-footer-clean must contain logos slot matching finalizado.jpeg.",
            )


class TestTier1Etapa4GraficoMapaVideo(BaseE2ETestCase):
    """Features #14-#16: Gráfico canvas labels/multicor/nota, Mapa tela cheia, Vídeo 3rd mode & placeholder."""

    def test_f14_grafico_canvas_labels_multicor_nota_editor_player(self):
        editor_html = read_text(EDITOR_HTML_PATH)
        player_html = read_text(PLAYER_HTML_PATH)
        editor_js = read_text(EDITOR_JS_PATH)
        player_js = read_text(PLAYER_JS_PATH)

        self.assertIsNotNone(
            re.search(r"(?:id|name)\s*=\s*[\"'][^\"']*chart[-_]?mostrar[-_]?valores", editor_html, re.IGNORECASE),
            "[F14][Etapa 4] Editor HTML missing chartMostrarValores form control.",
        )
        self.assertIsNotNone(
            re.search(r"(?:id|name)\s*=\s*[\"'][^\"']*chart[-_]?multicor", editor_html, re.IGNORECASE),
            "[F14][Etapa 4] Editor HTML missing chartMulticor form control.",
        )

        for label, js_txt in (("Editor JS", editor_js), ("Player JS", player_js)):
            self.assertTrue("chartMostrarValores" in js_txt, f"[F14][Etapa 4] {label} missing chartMostrarValores.")
            self.assertTrue("chartMulticor" in js_txt, f"[F14][Etapa 4] {label} missing chartMulticor.")
            self.assertIsNotNone(
                re.search(r"chartMostrarValores\s*(?:!==\s*false|\?\?\s*true)", js_txt),
                f"[F14][Etapa 4] {label} must default chartMostrarValores to true (!== false).",
            )
            self.assertIsNotNone(
                re.search(r"afterDatasetsDraw|afterDraw", js_txt),
                f"[F14][Etapa 4] {label} missing native Chart.js Canvas value-label plugin hook.",
            )

        self.assertIsNotNone(
            BeautifulSoup(editor_html, "html.parser").select_one("#previewChartNota"),
            "[F14][Etapa 4] Editor HTML missing #previewChartNota.",
        )
        self.assertIsNotNone(
            BeautifulSoup(player_html, "html.parser").select_one("#previewChartNota"),
            "[F14][Etapa 4] Player HTML missing #previewChartNota.",
        )

    def test_f15_mapa_infografico_tela_cheia_toggle(self):
        editor_html = read_text(EDITOR_HTML_PATH)
        css = read_text(EDITOR_CSS_PATH)
        editor_js = read_text(EDITOR_JS_PATH)
        player_js = read_text(PLAYER_JS_PATH)

        self.assertIsNotNone(
            re.search(r"(?:id|name)\s*=\s*[\"'][^\"']*mapa[-_]?tela[-_]?cheia", editor_html, re.IGNORECASE),
            "[F15][Etapa 4] Editor HTML missing mapaTelaCheia form control.",
        )

        has_css_fullscreen_rule = bool(
            re.search(r"mapa-tela-cheia[\s\S]{0,200}mapa-header-band", css)
        )
        for label, js_txt in (("Editor JS", editor_js), ("Player JS", player_js)):
            self.assertTrue("mapaTelaCheia" in js_txt, f"[F15][Etapa 4] {label} missing mapaTelaCheia.")
            toggles_banner_js = bool(
                re.search(
                    r"mapaTelaCheia[\s\S]{0,1500}mapaHeaderBanner|mapaHeaderBanner[\s\S]{0,1500}mapaTelaCheia",
                    js_txt,
                )
            )
            toggles_css_class = has_css_fullscreen_rule and ("mapa-tela-cheia" in js_txt)
            self.assertTrue(
                toggles_banner_js or toggles_css_class,
                f"[F15][Etapa 4] {label} must hide/toggle #mapaHeaderBanner when mapaTelaCheia is enabled.",
            )

    def test_f16_video_rodape_branco_smartphone_bg_unlocked_and_player_placeholder(self):
        editor_html = read_text(EDITOR_HTML_PATH)
        css = read_text(EDITOR_CSS_PATH)
        editor_js = read_text(EDITOR_JS_PATH)
        player_js = read_text(PLAYER_JS_PATH)

        self.assertTrue(
            'data-video-layout="rodape_branco"' in editor_html,
            "[F16][Etapa 4] Editor HTML missing 3rd video mode data-video-layout='rodape_branco'.",
        )
        for label, js_txt in (("Editor JS", editor_js), ("Player JS", player_js)):
            self.assertTrue("rodape_branco" in js_txt, f"[F16][Etapa 4] {label} missing rodape_branco logic.")

        smartphone_css_matches = re.findall(
            r"\.video-mode-smartphone\s*\{([^}]*)\}", css, re.DOTALL
        )
        for block in smartphone_css_matches:
            self.assertIsNone(
                re.search(r"background(?:-color)?\s*:[^;]*!important", block),
                "[F16][Etapa 4] .video-mode-smartphone in CSS must not force background !important.",
            )
        template_video_css_matches = re.findall(
            r"(?:\.slide-surface\.template-video|\.layout-video)\s*\{([^}]*)\}", css, re.DOTALL
        )
        for block in template_video_css_matches:
            self.assertIsNone(
                re.search(r"background(?:-color)?\s*:[^;]*!important", block),
                "[F16][Etapa 4] .slide-surface.template-video / .layout-video in CSS must not unconditionally force background !important.",
            )
        inline_styles = "\n".join(
            s.get_text() for s in BeautifulSoup(editor_html, "html.parser").find_all("style")
        )
        self.assertIsNone(
            re.search(
                r"\.(?:slide-surface\.template-video|layout-video(?:\.video-mode-smartphone)?)\s*\{[^}]*background(?:-color)?\s*:[^;]*!important",
                inline_styles,
            ),
            "[F16][Etapa 4] Inline <style> in criar-apresentacao.html forces video background !important, blocking custom smartphone/rodape_branco bg.",
        )

        self.assertIsNotNone(
            re.search(
                r"videoEmptyPlaceholder[\s\S]{0,400}(display\s*=\s*['\"]flex['\"]|display\s*=\s*['\"]['\"]|is-video-empty)",
                player_js,
            ),
            "[F16][Etapa 4] Player JS must show an elegant placeholder (#videoEmptyPlaceholder) when videoUrl is empty.",
        )


class TestTier1Etapa5PremiosApresentadorModulos(BaseE2ETestCase):
    """Features #17-#19: Prêmios 20+5x4, Apresentador bicolor+2..6 conquistas, Módulos faixa nítida."""

    def test_f17_premios_limit_20_and_grid_5x4_editor_player_css(self):
        editor_html = read_text(EDITOR_HTML_PATH)
        css = read_text(EDITOR_CSS_PATH)
        editor_js = read_text(EDITOR_JS_PATH)
        player_js = read_text(PLAYER_JS_PATH)

        self.assertTrue('data-grid="5x4"' in editor_html, "[F17][Etapa 5] #groupPremiosGrid missing 5x4 button.")
        self.assertTrue(".premios-grid-5x4" in css, "[F17][Etapa 5] CSS missing .premios-grid-5x4.")
        self.assertTrue('"5x4"' in editor_js or "'5x4'" in editor_js, "[F17][Etapa 5] Editor JS missing '5x4' grid preset.")
        self.assertTrue('"5x4"' in player_js or "'5x4'" in player_js, "[F17][Etapa 5] Player JS missing '5x4' grid preset.")
        self.assertIsNone(
            re.search(r"premiosMarcos\.length\s*>=\s*12", editor_js),
            "[F17][Etapa 5] Editor JS still caps premiosMarcos at 12 items.",
        )
        self.assertIsNotNone(
            re.search(
                r"(?:MAX_PREMIOS|PREMIOS_MAX|LIMITE_PREMIOS)\s*=\s*20"
                r"|premiosMarcos\.length\s*(?:>=|===|<)\s*20"
                r"|premiosMarcos\.length\s*>\s*19"
                r"|slice\(\s*0\s*,\s*20\s*\)",
                editor_js,
            ),
            "[F17][Etapa 5] Editor JS must allow up to 20 items in premiosMarcos.",
        )

    def test_f18_apresentador_bicolor_prefix_dynamic_2_to_6_conquistas_and_qr_url(self):
        editor_html = read_text(EDITOR_HTML_PATH)
        css = read_text(EDITOR_CSS_PATH)
        editor_js = read_text(EDITOR_JS_PATH)
        player_js = read_text(PLAYER_JS_PATH)

        self.assertIsNotNone(
            re.search(r"(?:id|name)\s*=\s*[\"'][^\"']*apres[-_]?prefixo", editor_html, re.IGNORECASE),
            "[F18][Etapa 5] Editor HTML missing apresPrefixo form control.",
        )
        for label, txt in (("Editor JS", editor_js), ("Player JS", player_js)):
            self.assertTrue("apresPrefixo" in txt, f"[F18][Etapa 5] {label} missing apresPrefixo.")
            self.assertIsNotNone(
                re.search(r"apresPrefixo[\s\S]{0,600}(?:previewApresPrefixo|apres[-_]?prefix|span)", txt, re.IGNORECASE),
                f"[F18][Etapa 5] {label} must render bicolor apresPrefixo in stage.",
            )

        self.assertIsNone(
            re.search(r"\[\s*0\s*,\s*1\s*,\s*2\s*,\s*3\s*\]\.forEach", editor_js),
            "[F18][Etapa 5] Editor JS still hardcodes fixed 4 conquests ([0,1,2,3].forEach) instead of dynamic 2..6.",
        )
        self.assertIsNone(
            re.search(r"\[\s*0\s*,\s*1\s*,\s*2\s*,\s*3\s*\]\.forEach", player_js),
            "[F18][Etapa 5] Player JS still hardcodes fixed 4 conquests ([0,1,2,3].forEach) instead of dynamic 2..6.",
        )
        self.assertIsNotNone(
            re.search(
                r"apresConquistas[\s\S]{0,400}(?:slice\(\s*0\s*,\s*6\s*\)|length\s*(?:<|<=|>=|>)\s*[56]|MAX_CONQUISTAS\s*=\s*6)"
                r"|(?:slice\(\s*0\s*,\s*6\s*\)|length\s*(?:<|<=|>=|>)\s*[56])[\s\S]{0,300}apresConquistas",
                editor_js,
            ),
            "[F18][Etapa 5] Editor JS must support up to 6 dynamic apresConquistas.",
        )

        qr_above_pat = (
            r"template-apresentador[\s\S]{0,160}(?:#slotQRCode|\.qr-slot-wrap|\.qr-caption-text)?[^{]*\{[^}]*(?:flex-direction\s*:\s*column|qr)"
            r"|apres[-_]?qr[-_]?(?:url|label|texto)|qr[-_]?(?:above|top|acima)"
        )
        has_qr_above = any(
            re.search(qr_above_pat, src, re.IGNORECASE)
            for src in (css, editor_js, player_js, editor_html)
        )
        self.assertTrue(
            has_qr_above,
            "[F18][Etapa 5] Missing URL/label positioning above QR Code for Apresentador (apresentador.jpeg).",
        )

    def test_f19_modulos_pilares_faixa_nitida_and_dashed_terminators(self):
        editor_html = read_text(EDITOR_HTML_PATH)
        css = read_text(EDITOR_CSS_PATH)
        editor_js = read_text(EDITOR_JS_PATH)
        player_js = read_text(PLAYER_JS_PATH)

        self.assertIsNotNone(
            re.search(r"(?:id|name)\s*=\s*[\"'][^\"']*mp[-_]?faixa[-_]?nitida", editor_html, re.IGNORECASE),
            "[F19][Etapa 5] Editor HTML missing mpFaixaNitida form control.",
        )
        for label, txt in (("Editor JS", editor_js), ("Player JS", player_js)):
            self.assertTrue("mpFaixaNitida" in txt, f"[F19][Etapa 5] {label} missing mpFaixaNitida.")

        self.assertIsNotNone(
            re.search(r"mp-faixa-nitida|faixa-nitida", css),
            "[F19][Etapa 5] CSS missing sharp lateral band styling for mpFaixaNitida.",
        )
        self.assertIsNotNone(
            re.search(r"mp-timeline-line::(before|after)|mp-timeline-terminator", css),
            "[F19][Etapa 5] CSS missing diamond/dot terminators on horizontal dashed timeline.",
        )


# =============================================================================
# TIER 2 — BOUNDARY VALUE ANALYSIS & RBAC ISOLATION
# =============================================================================


class TestTier2BoundariesAndRBAC(BaseE2ETestCase):
    """Boundary/corner cases and strict RBAC isolation checks."""

    def test_bva_whitespace_titulo_subtitulo_persistence_and_empty_suppression(self):
        client = make_client(user_id=5)
        pasta = Pasta(usuario_id=5, nome=f"[E2E_TEST_TMP] BVA Pasta {uuid.uuid4().hex[:6]}")
        db.session.add(pasta)
        db.session.commit()
        self.register_tmp_pasta(pasta.id, user_id=5)

        resp = client.post(
            "/apresentacao/salvar",
            json={
                "titulo": "[E2E_TEST_TMP] BVA Empty Titles",
                "projeto_id": pasta.id,
                "slides": [
                    {"template": "premios_marcos", "titulo": "PRÊMIOS", "subtitulo": "   "},
                    {"template": "encerramento", "titulo": "   ", "subtitulo": ""},
                ],
            },
        )
        self.assertEqual(resp.status_code, 200)
        ap_id = resp.get_json()["apresentacao_id"]
        self.register_tmp_ap(ap_id, user_id=5)

        reloaded = carregar_slides_apresentacao(db.session.get(Apresentacao, ap_id))
        self.assertEqual(reloaded[0]["subtitulo"].strip(), "")
        self.assertEqual(reloaded[1]["titulo"].strip(), "")
        # Verify both Editor and Player trim strings before deciding visibility
        self.assertIn(".trim()", read_text(EDITOR_JS_PATH))
        self.assertIn(".trim()", read_text(PLAYER_JS_PATH))

    def test_bva_ods_boundaries_0_7_8_17(self):
        client = make_client(user_id=5)
        pasta = Pasta(usuario_id=5, nome=f"[E2E_TEST_TMP] BVA ODS {uuid.uuid4().hex[:6]}")
        db.session.add(pasta)
        db.session.commit()
        self.register_tmp_pasta(pasta.id, user_id=5)

        slides = [
            {"template": "capa", "titulo": "0 ODS", "ods": False, "odsNums": []},
            {"template": "capa", "titulo": "7 ODS", "ods": True, "odsNums": [str(i) for i in range(1, 8)]},
            {"template": "capa", "titulo": "8 ODS", "ods": True, "odsNums": [str(i) for i in range(1, 9)]},
            {"template": "capa", "titulo": "17 ODS", "ods": True, "odsNums": [str(i) for i in range(1, 18)]},
        ]
        resp = client.post(
            "/apresentacao/salvar",
            json={"titulo": "[E2E_TEST_TMP] BVA ODS", "projeto_id": pasta.id, "slides": slides},
        )
        self.assertEqual(resp.status_code, 200)
        ap_id = resp.get_json()["apresentacao_id"]
        self.register_tmp_ap(ap_id, user_id=5)

        reloaded = carregar_slides_apresentacao(db.session.get(Apresentacao, ap_id))
        self.assertEqual(len(reloaded[0]["odsNums"]), 0)
        self.assertEqual(len(reloaded[1]["odsNums"]), 7)
        self.assertEqual(len(reloaded[2]["odsNums"]), 8)
        self.assertEqual(len(reloaded[3]["odsNums"]), 17)

    def test_bva_premios_boundaries_1_20_and_21(self):
        client = make_client(user_id=5)
        pasta = Pasta(usuario_id=5, nome=f"[E2E_TEST_TMP] BVA Premios {uuid.uuid4().hex[:6]}")
        db.session.add(pasta)
        db.session.commit()
        self.register_tmp_pasta(pasta.id, user_id=5)

        def mk_items(n):
            return [{"id": i, "nome": f"Premio {i}", "ano": "2025", "entidade": "SIT", "categoria": "TI"} for i in range(1, n + 1)]

        resp = client.post(
            "/apresentacao/salvar",
            json={
                "titulo": "[E2E_TEST_TMP] BVA Premios",
                "projeto_id": pasta.id,
                "slides": [
                    {"template": "premios_marcos", "titulo": "1 Item", "premiosGrid": "2x2", "premiosMarcos": mk_items(1)},
                    {"template": "premios_marcos", "titulo": "20 Itens", "premiosGrid": "5x4", "premiosMarcos": mk_items(20)},
                    {"template": "premios_marcos", "titulo": "21 Itens", "premiosGrid": "5x4", "premiosMarcos": mk_items(21)},
                ],
            },
        )
        self.assertEqual(resp.status_code, 200)
        ap_id = resp.get_json()["apresentacao_id"]
        self.register_tmp_ap(ap_id, user_id=5)

        reloaded = carregar_slides_apresentacao(db.session.get(Apresentacao, ap_id))
        self.assertEqual(len(reloaded[0]["premiosMarcos"]), 1)
        self.assertEqual(len(reloaded[1]["premiosMarcos"]), 20)
        self.assertEqual(
            reloaded[1]["premiosGrid"],
            "5x4",
            "[F17][BVA] premiosGrid='5x4' must persist for 20 items.",
        )
        self.assertLessEqual(
            len(reloaded[2]["premiosMarcos"]),
            21,
            "21 items should be accepted/capped cleanly without server 500.",
        )
        # Verify frontend enforces the 20-item ceiling cleanly (concise assertion, no full-file dump)
        editor_js = read_text(EDITOR_JS_PATH)
        self.assertIsNone(
            re.search(r"premiosMarcos\.length\s*>=\s*12", editor_js),
            "[F17][BVA] Editor JS still caps premiosMarcos at 12 items.",
        )
        self.assertIsNotNone(
            re.search(
                r"(?:MAX_PREMIOS|PREMIOS_MAX|LIMITE_PREMIOS)\s*=\s*20"
                r"|premiosMarcos\.length\s*(?:>=|===|<)\s*20"
                r"|premiosMarcos\.length\s*>\s*19"
                r"|slice\(\s*0\s*,\s*20\s*\)",
                editor_js,
            ),
            "[F17][BVA] Editor JS must cap premiosMarcos at 20 items.",
        )

    def test_bva_apresentador_2_and_6_conquistas_round_trip(self):
        client = make_client(user_id=5)
        pasta = Pasta(usuario_id=5, nome=f"[E2E_TEST_TMP] BVA Apres {uuid.uuid4().hex[:6]}")
        db.session.add(pasta)
        db.session.commit()
        self.register_tmp_pasta(pasta.id, user_id=5)

        c2 = ["Marco 1 | Desc 1", "Marco 2 | Desc 2"]
        c6 = [f"Marco {i} | Desc {i}" for i in range(1, 7)]
        resp = client.post(
            "/apresentacao/salvar",
            json={
                "titulo": "[E2E_TEST_TMP] BVA Apresentador",
                "projeto_id": pasta.id,
                "slides": [
                    {"template": "apresentador", "titulo": "Autoridade 2", "apresConquistas": c2},
                    {"template": "apresentador", "titulo": "Autoridade 6", "apresConquistas": c6},
                ],
            },
        )
        self.assertEqual(resp.status_code, 200)
        ap_id = resp.get_json()["apresentacao_id"]
        self.register_tmp_ap(ap_id, user_id=5)

        reloaded = carregar_slides_apresentacao(db.session.get(Apresentacao, ap_id))
        self.assertEqual(len(reloaded[0]["apresConquistas"]), 2)
        self.assertEqual(len(reloaded[1]["apresConquistas"]), 6)

        # Ensure frontend does NOT force-pad a 2-item list back to 4 items
        editor_js = read_text(EDITOR_JS_PATH)
        self.assertIsNone(
            re.search(r"while\s*\(\s*[^)]*apresConquistas\.length\s*<\s*4\s*\)", editor_js),
            "[F18][BVA] Editor JS must not force-pad apresConquistas up to 4 when user chooses 2 items.",
        )

    def test_bva_video_missing_url_player_renders_200_with_placeholder(self):
        client = make_client(user_id=5)
        pasta = Pasta(usuario_id=5, nome=f"[E2E_TEST_TMP] BVA Video {uuid.uuid4().hex[:6]}")
        db.session.add(pasta)
        db.session.commit()
        self.register_tmp_pasta(pasta.id, user_id=5)

        resp = client.post(
            "/apresentacao/salvar",
            json={
                "titulo": "[E2E_TEST_TMP] Video Sem URL",
                "projeto_id": pasta.id,
                "slides": [{"template": "video", "titulo": "Sem Vídeo", "videoUrl": "", "videoLayout": "fullscreen"}],
            },
        )
        self.assertEqual(resp.status_code, 200)
        ap_id = resp.get_json()["apresentacao_id"]
        self.register_tmp_ap(ap_id, user_id=5)

        anon = make_client(user_id=None)
        pub_resp = anon.get(f"/apresentacao/visualizar/{ap_id}")
        self.assertEqual(pub_resp.status_code, 200)
        html = pub_resp.get_data(as_text=True)
        soup = BeautifulSoup(html, "html.parser")
        self.assertIsNotNone(soup.select_one("#videoEmptyPlaceholder"))
        self.assertIn('"videoUrl": ""', html)

    def test_bva_invalid_filtro_fundo_coerced_to_nenhum_via_rollback(self):
        try:
            proj = Projeto(
                slug=f"e2e-tmp-invalid-filtro-{uuid.uuid4().hex[:8]}",
                nome="[E2E_TEST_TMP] Invalid Filtro Rollback",
            )
            db.session.add(proj)
            db.session.flush()

            persistir_lista_slides(
                [{"template": "capa", "titulo": "Teste", "filtroFundo": "hacker_invalid"}],
                projeto_id=proj.id,
            )
            db.session.flush()

            slide = Slide.query.filter_by(projeto_id=proj.id).first()
            self.assertIsNotNone(slide)
            self.assertEqual(slide.filtro_fundo, "nenhum")
            campo = CampoPreenchido.query.filter_by(slide_id=slide.id, chave_campo="filtroFundo").first()
            self.assertIsNotNone(campo)
            self.assertEqual(campo.valor_manual, "nenhum")
        finally:
            db.session.rollback()

    def test_rbac_anonymous_denied_on_protected_routes(self):
        anon = make_client(user_id=None)
        for route in ("/apresentacao", "/apresentacao/criar", "/apresentacao/editar/2", "/admin/fonte-de-dados"):
            r = anon.get(route)
            self.assertEqual(r.status_code, 302, f"Anonymous GET {route} must redirect to login (got {r.status_code}).")
            self.assertIn("/login", r.location)

        r_save = anon.post("/apresentacao/salvar", json={"titulo": "x", "slides": []})
        self.assertIn(r_save.status_code, (302, 401, 403))

    def test_rbac_non_admin_denied_on_foreign_and_admin_endpoints(self):
        # User id=5 is active non-admin; Apresentacao id=2 & Pasta id=2 belong to user id=1
        non_admin = make_client(user_id=5)

        r_save_foreign_ap = non_admin.post(
            "/apresentacao/salvar",
            json={"apresentacao_id": 2, "titulo": "Hack", "slides": [{"template": "capa", "titulo": "X"}]},
        )
        self.assertEqual(r_save_foreign_ap.status_code, 403)
        self.assertEqual(r_save_foreign_ap.get_json()["status"], "erro")

        r_save_foreign_pasta = non_admin.post(
            "/apresentacao/salvar",
            json={"projeto_id": 2, "titulo": "Hack", "slides": [{"template": "capa", "titulo": "X"}]},
        )
        self.assertEqual(r_save_foreign_pasta.status_code, 403)

        r_del_foreign = non_admin.delete("/apresentacao/deletar/2")
        self.assertEqual(r_del_foreign.status_code, 403)

        r_edit_foreign = non_admin.get("/apresentacao/editar/2")
        self.assertEqual(r_edit_foreign.status_code, 302)

        r_apres_post = non_admin.post("/apresentacao/api/apresentadores", json={"nome": "Hack"})
        self.assertEqual(r_apres_post.status_code, 403)

        proj = Projeto.query.first()
        self.assertIsNotNone(proj)
        r_kit_edit = non_admin.get(f"/projetos/{proj.id}/editar")
        self.assertEqual(r_kit_edit.status_code, 302)

        r_kit_save = non_admin.post(
            f"/projetos/{proj.id}/salvar-slides",
            json={"slides": [{"template": "capa", "titulo": "Hack"}]},
        )
        self.assertEqual(r_kit_save.status_code, 403)

        r_admin_fd = non_admin.get("/admin/fonte-de-dados")
        self.assertEqual(r_admin_fd.status_code, 302)

    def test_rbac_non_admin_owner_access_and_public_player_404(self):
        owner = make_client(user_id=5)
        pasta = Pasta(usuario_id=5, nome=f"[E2E_TEST_TMP] Own Pasta {uuid.uuid4().hex[:6]}")
        db.session.add(pasta)
        db.session.commit()
        self.register_tmp_pasta(pasta.id, user_id=5)

        r_save = owner.post(
            "/apresentacao/salvar",
            json={
                "titulo": "[E2E_TEST_TMP] Own Ap",
                "projeto_id": pasta.id,
                "slides": [{"template": "capa", "titulo": "Minha Capa"}],
            },
        )
        self.assertEqual(r_save.status_code, 200)
        ap_id = r_save.get_json()["apresentacao_id"]
        self.register_tmp_ap(ap_id, user_id=5)

        self.assertEqual(owner.get(f"/apresentacao/editar/{ap_id}").status_code, 200)

        anon = make_client(user_id=None)
        for pub_path in (f"/p/{ap_id}", f"/apresentacao/visualizar/{ap_id}", f"/apresentar/{ap_id}"):
            self.assertEqual(anon.get(pub_path).status_code, 200, f"Public route {pub_path} failed.")

        self.assertEqual(anon.get("/p/9999999").status_code, 404)
        self.assertEqual(anon.get("/apresentacao/visualizar/9999999").status_code, 404)

    def test_bva_modulos_pilares_qtd_itens_clamped_1_to_5(self):
        client = make_client(user_id=5)
        pasta = Pasta(usuario_id=5, nome=f"[E2E_TEST_TMP] BVA MP {uuid.uuid4().hex[:6]}")
        db.session.add(pasta)
        db.session.commit()
        self.register_tmp_pasta(pasta.id, user_id=5)

        resp = client.post(
            "/apresentacao/salvar",
            json={
                "titulo": "[E2E_TEST_TMP] BVA MP Clamp",
                "projeto_id": pasta.id,
                "slides": [
                    {"template": "modulos_pilares", "titulo": "Zero", "mp_qtd_itens": 0},
                    {"template": "modulos_pilares", "titulo": "Dez", "mp_qtd_itens": 10},
                ],
            },
        )
        self.assertEqual(resp.status_code, 200)
        ap_id = resp.get_json()["apresentacao_id"]
        self.register_tmp_ap(ap_id, user_id=5)

        reloaded = carregar_slides_apresentacao(db.session.get(Apresentacao, ap_id))
        self.assertEqual(reloaded[0]["mp_qtd_itens"], 1)
        self.assertEqual(reloaded[1]["mp_qtd_itens"], 5)


# =============================================================================
# TIER 3 — PARITY, DOM INTEGRITY, 3-WAY PERSISTENCE & STATIC INTEGRITY
# =============================================================================


class TestTier3ParityContractsAndStaticIntegrity(BaseE2ETestCase):
    """Cross-feature combinations, DOM ID integrity, Editor <-> Player parity, 3-way persistence."""

    def test_zero_duplicate_html_ids_across_editor_and_player_routes(self):
        client = make_client(user_id=1)
        pasta = Pasta(usuario_id=1, nome=f"[E2E_TEST_TMP] IDs Pasta {uuid.uuid4().hex[:6]}")
        db.session.add(pasta)
        db.session.commit()
        self.register_tmp_pasta(pasta.id, user_id=1)

        r_save = client.post(
            "/apresentacao/salvar",
            json={
                "titulo": "[E2E_TEST_TMP] IDs Check",
                "projeto_id": pasta.id,
                "slides": [{"template": "capa", "titulo": "Check IDs"}],
            },
        )
        self.assertEqual(r_save.status_code, 200)
        ap_id = r_save.get_json()["apresentacao_id"]
        self.register_tmp_ap(ap_id, user_id=1)

        routes = [
            "/apresentacao",
            "/apresentacao/criar",
            f"/apresentacao/editar/{ap_id}",
            f"/apresentacao/visualizar/{ap_id}",
            f"/p/{ap_id}",
        ]
        for route in routes:
            resp = client.get(route)
            self.assertEqual(resp.status_code, 200, f"GET {route} failed with {resp.status_code}.")
            soup = BeautifulSoup(resp.get_data(as_text=True), "html.parser")
            ids = [el.get("id") for el in soup.find_all(id=True)]
            dups = {k: v for k, v in Counter(ids).items() if v > 1}
            self.assertEqual(dups, {}, f"Duplicate HTML IDs found on {route}: {dups}")

    def test_editor_and_player_shared_surface_and_field_parity(self):
        editor_soup = BeautifulSoup(read_text(EDITOR_HTML_PATH), "html.parser")
        player_soup = BeautifulSoup(read_text(PLAYER_HTML_PATH), "html.parser")

        shared_selectors = [
            "#activeSlideSurface",
            "#slideBgLayer",
            "#slideBgOverlay",
            "#slotODS",
            "#slotQRCode",
            "#layoutCapa",
            "#layoutModulosPilares",
            ".layout-imagem-texto",
            ".layout-indicadores",
            ".layout-grafico",
            ".layout-mapa",
            "#layoutVideo",
            "#layoutPremiosMarcos",
            ".layout-apresentador",
            ".layout-encerramento",
        ]
        for sel in shared_selectors:
            self.assertIsNotNone(editor_soup.select_one(sel), f"Editor HTML missing shared selector {sel}.")
            self.assertIsNotNone(player_soup.select_one(sel), f"Player HTML missing shared selector {sel}.")

        editor_js = read_text(EDITOR_JS_PATH)
        player_js = read_text(PLAYER_JS_PATH)
        parity_tokens = [
            "clarear_50",
            "clarear_75",
            "qrTexto",
            "capaKicker",
            "capaDestaque",
            "capaDivisorIcone",
            "itLayout",
            "chartMostrarValores",
            "chartMulticor",
            "mapaTelaCheia",
            "rodape_branco",
            "5x4",
            "apresPrefixo",
            "mpFaixaNitida",
        ]
        for tok in parity_tokens:
            self.assertTrue(tok in editor_js, f"[Parity] Editor JS missing token '{tok}'.")
            self.assertTrue(tok in player_js, f"[Parity] Player JS missing token '{tok}'.")

    def test_three_way_persistence_contract_symmetry(self):
        """
        Verify every new field across all 10 templates round-trips symmetrically with exact types
        across:
          1. POST /apresentacao/salvar -> carregar_slides_apresentacao()
          2. persistir_lista_slides(..., projeto_id=...) -> serializar_slides_kit_projeto()
        """
        payload_slides = build_comprehensive_10_slides_payload()
        # Add an extra grafico slide with non-default chartMostrarValores=False so dropped persistence cannot pass via default=True
        payload_slides.append(
            {
                "id": 12,
                "template": "grafico",
                "titulo": "Gráfico Sem Rótulos",
                "subtitulo": "",
                "chartFonte": "manual",
                "chartType": "bar",
                "chartMostrarValores": False,
                "chartMulticor": False,
                "chartDadosManuais": {
                    "serie": "Controle",
                    "itens": [{"label": "A", "valor": 10}, {"label": "B", "valor": 20}],
                },
            }
        )
        expected_checks = [
            (0, "capaKicker", "PREFEITURA DE"),
            (0, "capaDestaque", "Investimento contínuo em projetos e soluções digitais."),
            (0, "qrTexto", "Acesse o QR CODE"),
            (1, "capaDivisorIcone", "bi-lightbulb-fill"),
            (2, "itLayout", "topo"),
            (2, "itFaixaCor", "#0d4a58"),
            (2, "itFaixaImg", "/static/img/logo-barueri.jpeg"),
            (4, "chartMostrarValores", True),
            (4, "chartMulticor", True),
            (4, "chartNota", "Dados extraídos a partir da taxa de crescimento de 30% ao ano."),
            (5, "mapaTelaCheia", True),
            (5, "qrTexto", "Acesse o portal da CIT"),
            (6, "videoLayout", "rodape_branco"),
            (7, "premiosGrid", "5x4"),
            (8, "apresPrefixo", "Conheça "),
            (9, "mpFaixaNitida", True),
            (10, "filtroFundo", "clarear_75"),
            (11, "chartMostrarValores", False),
            (11, "chartMulticor", False),
        ]

        # Path 1: HTTP salvar -> carregar_slides_apresentacao
        client = make_client(user_id=1)
        pasta = Pasta(usuario_id=1, nome=f"[E2E_TEST_TMP] 3Way Pasta {uuid.uuid4().hex[:6]}")
        db.session.add(pasta)
        db.session.commit()
        self.register_tmp_pasta(pasta.id, user_id=1)

        resp = client.post(
            "/apresentacao/salvar",
            json={
                "titulo": "[E2E_TEST_TMP] 3-Way Persistence",
                "projeto_id": pasta.id,
                "slides": payload_slides,
            },
        )
        self.assertEqual(resp.status_code, 200)
        ap_id = resp.get_json()["apresentacao_id"]
        self.register_tmp_ap(ap_id, user_id=1)

        reloaded_ap = carregar_slides_apresentacao(db.session.get(Apresentacao, ap_id))
        self.assertEqual(len(reloaded_ap), len(payload_slides))
        for idx, key, expected_val in expected_checks:
            actual = reloaded_ap[idx].get(key)
            self.assertEqual(
                actual,
                expected_val,
                f"[3-Way carregar_slides_apresentacao] Slide {idx} field {key!r}: expected {expected_val!r}, got {actual!r}.",
            )
            self.assertIs(
                type(actual),
                type(expected_val),
                f"[3-Way carregar_slides_apresentacao] Slide {idx} field {key!r} type mismatch.",
            )
        self.assertEqual(
            reloaded_ap[3]["indicadores"][0].get("imagem"),
            "/static/img/logo-barueri.jpeg",
            "[3-Way carregar_slides_apresentacao] Slide 3 indicadores[0].imagem did not round-trip.",
        )
        self.assertEqual(len(reloaded_ap[7]["premiosMarcos"]), 20)
        self.assertEqual(len(reloaded_ap[8]["apresConquistas"]), 6)

        # Path 2: persistir_lista_slides(projeto_id) -> serializar_slides_kit_projeto (rolled back)
        try:
            proj = Projeto(
                slug=f"e2e-tmp-3way-{uuid.uuid4().hex[:8]}",
                nome="[E2E_TEST_TMP] 3-Way Kit",
            )
            db.session.add(proj)
            db.session.flush()
            persistir_lista_slides(payload_slides, projeto_id=proj.id)
            db.session.flush()
            slides_mestres = Slide.query.filter_by(projeto_id=proj.id).order_by(Slide.ordem.asc()).all()
            reloaded_kit = serializar_slides_kit_projeto(proj, slides_mestres)
            self.assertEqual(len(reloaded_kit), len(payload_slides))
            for idx, key, expected_val in expected_checks:
                actual = reloaded_kit[idx].get(key)
                self.assertEqual(
                    actual,
                    expected_val,
                    f"[3-Way serializar_slides_kit_projeto] Slide {idx} field {key!r}: expected {expected_val!r}, got {actual!r}.",
                )
                self.assertIs(
                    type(actual),
                    type(expected_val),
                    f"[3-Way serializar_slides_kit_projeto] Slide {idx} field {key!r} type mismatch.",
                )
            self.assertEqual(
                reloaded_kit[3]["indicadores"][0].get("imagem"),
                "/static/img/logo-barueri.jpeg",
                "[3-Way serializar_slides_kit_projeto] Slide 3 indicadores[0].imagem did not round-trip.",
            )
            self.assertEqual(len(reloaded_kit[7]["premiosMarcos"]), 20)
            self.assertEqual(len(reloaded_kit[8]["apresConquistas"]), 6)
        finally:
            db.session.rollback()

    def test_zero_native_dialogs_in_active_js_and_templates(self):
        native_re = re.compile(r"(?<![a-zA-Z0-9_.])(alert|confirm|prompt)\s*\(")
        js_dir = REPO_ROOT / "app" / "static" / "js"
        for js_file in sorted(js_dir.glob("*.js")):
            if js_file.name == "criar_apresentacao.js":
                continue  # unreferenced legacy file
            cleaned = strip_js_comments(read_text(js_file))
            m = native_re.search(cleaned)
            self.assertIsNone(
                m,
                f"Native dialog call found in active JS {js_file.name}: {m.group(0) if m else ''}",
            )

        tpl_dir = REPO_ROOT / "app" / "templates"
        for html_file in sorted(tpl_dir.rglob("*.html")):
            if html_file.name == "criar_apresentacao.html":
                continue  # unreferenced legacy file
            soup = BeautifulSoup(read_text(html_file), "html.parser")
            for script_tag in soup.find_all("script"):
                if script_tag.get("type") == "application/json":
                    continue
                cleaned = strip_js_comments(script_tag.get_text() or "")
                m = native_re.search(cleaned)
                self.assertIsNone(
                    m,
                    f"Native dialog call found in template {html_file.relative_to(REPO_ROOT)}: {m.group(0) if m else ''}",
                )

    def test_routes_200_and_importar_tabela_csv_upload(self):
        client = make_client(user_id=1)
        pasta = Pasta(usuario_id=1, nome=f"[E2E_TEST_TMP] Routes Pasta {uuid.uuid4().hex[:6]}")
        db.session.add(pasta)
        db.session.commit()
        self.register_tmp_pasta(pasta.id, user_id=1)

        r_save = client.post(
            "/apresentacao/salvar",
            json={
                "titulo": "[E2E_TEST_TMP] Routes Check",
                "projeto_id": pasta.id,
                "slides": [{"template": "capa", "titulo": "Rotas OK"}],
            },
        )
        self.assertEqual(r_save.status_code, 200)
        ap_id = r_save.get_json()["apresentacao_id"]
        self.register_tmp_ap(ap_id, user_id=1)

        for route in (
            "/apresentacao",
            "/apresentacao/criar",
            f"/apresentacao/editar/{ap_id}",
            "/apresentacao/api/padroes-visuais",
            "/api/ods",
            "/api/templates",
            f"/apresentacao/visualizar/{ap_id}",
            f"/p/{ap_id}",
            f"/apresentar/{ap_id}",
        ):
            r = client.get(route)
            self.assertEqual(r.status_code, 200, f"Route {route} returned HTTP {r.status_code}.")

        # CSV upload via /apresentacao/api/importar-tabela
        csv_bytes = b"Categoria,Valor\nPapel Economizado,70.54\nArvores Salvas,5500\n"
        r_csv = client.post(
            "/apresentacao/api/importar-tabela",
            data={"arquivo": (io.BytesIO(csv_bytes), "indicadores_sit.csv")},
            content_type="multipart/form-data",
        )
        self.assertEqual(r_csv.status_code, 200)
        csv_json = r_csv.get_json()
        self.assertEqual(csv_json["status"], "sucesso")
        self.assertIn("Categoria", csv_json.get("colunas", []))
        self.assertEqual(len(csv_json.get("linhas", [])), 2)

    def test_all_active_templates_url_for_endpoints_registered(self):
        registered_endpoints = {r.endpoint for r in TEST_APP.url_map.iter_rules()}
        pat = re.compile(r"url_for\(\s*['\"]([a-zA-Z0-9_.]+)['\"]")
        tpl_dir = REPO_ROOT / "app" / "templates"
        missing = []
        for html_file in sorted(tpl_dir.rglob("*.html")):
            if html_file.name == "criar_apresentacao.html":
                continue  # unreferenced legacy file
            txt = read_text(html_file)
            for m in pat.finditer(txt):
                ep = m.group(1)
                if ep not in registered_endpoints:
                    missing.append((str(html_file.relative_to(REPO_ROOT)), ep))
        self.assertEqual(
            missing,
            [],
            f"Blueprint url_for() bug — unregistered endpoints referenced in templates: {missing}",
        )


def extract_public_slides_dados(pub_html: str):
    """Extract window.SLIDES_DADOS JSON array safely using JSONDecoder.raw_decode."""
    m = re.search(r"window\.SLIDES_DADOS\s*=\s*", pub_html)
    if not m:
        raise AssertionError("window.SLIDES_DADOS missing from visualizar_publico.html.")
    decoder = json.JSONDecoder()
    data, _ = decoder.raw_decode(pub_html[m.end():].lstrip())
    return data


# =============================================================================
# TIER 4 — REAL-WORLD WORKLOAD SCENARIOS, NODE --CHECK & --FINAL ETAPA 6
# =============================================================================


class TestTier4RealWorldScenariosAndFinalChecks(BaseE2ETestCase):
    """Full multi-slide E2E round-trips, JS syntax checks across all files, and --final Etapa 6 checks."""

    def test_scenario_1_full_10_templates_save_editor_public_player_and_cleanup(self):
        client = make_client(user_id=1)
        pasta = Pasta(usuario_id=1, nome=f"[E2E_TEST_TMP] Scenario 1 {uuid.uuid4().hex[:6]}")
        db.session.add(pasta)
        db.session.commit()
        self.register_tmp_pasta(pasta.id, user_id=1)

        payload_slides = build_comprehensive_10_slides_payload()
        resp_save = client.post(
            "/apresentacao/salvar",
            json={
                "titulo": "[E2E_TEST_TMP] Apresentação Completa 10 Templates",
                "projeto_id": pasta.id,
                "slides": payload_slides,
            },
        )
        self.assertEqual(resp_save.status_code, 200)
        ap_id = resp_save.get_json()["apresentacao_id"]
        self.register_tmp_ap(ap_id, user_id=1)

        # 1. Verify Editor loads injected JSON with all 11 slides (covering all 10 templates)
        resp_edit = client.get(f"/apresentacao/editar/{ap_id}")
        self.assertEqual(resp_edit.status_code, 200)
        edit_soup = BeautifulSoup(resp_edit.get_data(as_text=True), "html.parser")
        init_script = edit_soup.select_one("#dadosIniciaisApresentacao")
        self.assertIsNotNone(init_script)
        init_payload = json.loads(init_script.get_text())
        self.assertEqual(len(init_payload["slides"]), len(payload_slides))
        rendered_tpls = {s["template"] for s in init_payload["slides"]}
        self.assertEqual(rendered_tpls, set(ALL_10_TEMPLATES))

        # 2. Verify Public Player (/apresentacao/visualizar/<id> and /p/<id>) renders anonymously
        anon = make_client(user_id=None)
        resp_pub = anon.get(f"/apresentacao/visualizar/{ap_id}")
        self.assertEqual(resp_pub.status_code, 200)
        pub_html = resp_pub.get_data(as_text=True)
        pub_slides = extract_public_slides_dados(pub_html)
        self.assertEqual(len(pub_slides), len(payload_slides))
        self.assertEqual({s["template"] for s in pub_slides}, set(ALL_10_TEMPLATES))

        # Verify public player does NOT expose restricted internal routes
        pub_soup = BeautifulSoup(pub_html, "html.parser")
        hrefs = [a.get("href", "") for a in pub_soup.find_all("a", href=True)]
        for forbidden in ("/admin", "/logout", "/perfil", "/home"):
            self.assertFalse(
                any(h.startswith(forbidden) for h in hrefs),
                f"Public player leaked restricted link prefix {forbidden}: {hrefs}",
            )

    def test_scenario_2_institutional_flow_create_update_capa_imgtexto_encerramento_delete(self):
        """Scenario 2: Create via form -> update with Capa Geral/Divisor + Img+Texto + Encerramento SIT -> Player -> Delete."""
        client = make_client(user_id=5)
        pasta = Pasta(usuario_id=5, nome=f"[E2E_TEST_TMP] Scenario 2 {uuid.uuid4().hex[:6]}")
        db.session.add(pasta)
        db.session.commit()
        self.register_tmp_pasta(pasta.id, user_id=5)

        ap_name = f"[E2E_TEST_TMP] Institucional SIT {uuid.uuid4().hex[:6]}"
        r_create = client.post(
            "/apresentacao/criar",
            data={
                "nome": ap_name,
                "projeto_id": str(pasta.id),
                "template_inicial": "capa",
            },
            follow_redirects=False,
        )
        self.assertEqual(r_create.status_code, 302)
        m = re.search(r"/apresentacao/editar/(\d+)", r_create.location)
        self.assertIsNotNone(m, f"Unexpected redirect from /apresentacao/criar: {r_create.location}")
        ap_id = int(m.group(1))
        self.register_tmp_ap(ap_id, user_id=5)

        slides_sit = build_comprehensive_10_slides_payload()
        institutional_slides = [slides_sit[0], slides_sit[1], slides_sit[2], slides_sit[10]]
        r_update = client.post(
            "/apresentacao/salvar",
            json={
                "apresentacao_id": ap_id,
                "titulo": f"{ap_name} (Atualizada)",
                "projeto_id": pasta.id,
                "slides": institutional_slides,
            },
        )
        self.assertEqual(r_update.status_code, 200)
        self.assertEqual(r_update.get_json()["apresentacao_id"], ap_id)

        anon = make_client(user_id=None)
        r_pub = anon.get(f"/p/{ap_id}")
        self.assertEqual(r_pub.status_code, 200)
        pub_slides = extract_public_slides_dados(r_pub.get_data(as_text=True))
        self.assertEqual(len(pub_slides), 4)
        self.assertEqual(pub_slides[0].get("capaKicker"), "PREFEITURA DE")
        self.assertEqual(len(pub_slides[0].get("odsNums", [])), 17)
        self.assertEqual(pub_slides[1].get("capaDivisorIcone"), "bi-lightbulb-fill")
        self.assertEqual(pub_slides[2].get("itLayout"), "topo")
        self.assertEqual(pub_slides[3].get("filtroFundo"), "clarear_75")

        r_del = client.delete(f"/apresentacao/deletar/{ap_id}")
        self.assertEqual(r_del.status_code, 200)
        self.assertIsNone(db.session.get(Apresentacao, ap_id))

    def test_scenario_3_data_and_multimedia_csv_grafico_mapa_video_3_modes(self):
        """Scenario 3: CSV import -> Gráfico + Mapa Tela Cheia + Vídeo (fullscreen, smartphone, rodape_branco)."""
        client = make_client(user_id=5)
        pasta = Pasta(usuario_id=5, nome=f"[E2E_TEST_TMP] Scenario 3 {uuid.uuid4().hex[:6]}")
        db.session.add(pasta)
        db.session.commit()
        self.register_tmp_pasta(pasta.id, user_id=5)

        csv_bytes = b"Indicador,Valor\nFolhas Poupadas,70.54\nArvores Preservadas,5500\n"
        r_csv = client.post(
            "/apresentacao/api/importar-tabela",
            data={"arquivo": (io.BytesIO(csv_bytes), "economia_papel.csv")},
            content_type="multipart/form-data",
        )
        self.assertEqual(r_csv.status_code, 200)
        csv_data = r_csv.get_json()
        self.assertEqual(csv_data["status"], "sucesso")
        itens_chart = [
            {"label": row["Indicador"], "valor": float(row["Valor"])}
            for row in csv_data["linhas"]
        ]

        slides = [
            {
                "template": "grafico",
                "titulo": "Economia Digital",
                "subtitulo": "",
                "chartFonte": "manual",
                "chartType": "bar",
                "chartMostrarValores": True,
                "chartMulticor": True,
                "chartNota": "Base: Sistema Sem Papel 2025.",
                "chartDadosManuais": {"serie": "Economia", "itens": itens_chart},
            },
            {
                "template": "mapa",
                "titulo": "Mapa Full-Bleed",
                "subtitulo": "",
                "mapaTelaCheia": True,
                "mapaModo": "imagem",
                "mapaImagem": "/static/img/logo-barueri.jpeg",
            },
            {
                "template": "video",
                "titulo": "Vídeo Fullscreen",
                "videoLayout": "fullscreen",
                "videoUrl": "",
            },
            {
                "template": "video",
                "titulo": "Vídeo Smartphone",
                "videoLayout": "smartphone",
                "corFundo": "#0c2e4e",
                "videoUrl": "https://www.youtube.com/watch?v=ScMzIvxBSi4",
            },
            {
                "template": "video",
                "titulo": "Vídeo Rodapé Institucional",
                "videoLayout": "rodape_branco",
                "videoUrl": "https://www.youtube.com/watch?v=ScMzIvxBSi4",
                "logos": ["barueri", "sit"],
                "ods": True,
                "odsNums": ["9", "11"],
            },
        ]
        r_save = client.post(
            "/apresentacao/salvar",
            json={
                "titulo": "[E2E_TEST_TMP] Dados e Multimídia",
                "projeto_id": pasta.id,
                "slides": slides,
            },
        )
        self.assertEqual(r_save.status_code, 200)
        ap_id = r_save.get_json()["apresentacao_id"]
        self.register_tmp_ap(ap_id, user_id=5)

        anon = make_client(user_id=None)
        r_pub = anon.get(f"/apresentar/{ap_id}")
        self.assertEqual(r_pub.status_code, 200)
        pub_slides = extract_public_slides_dados(r_pub.get_data(as_text=True))
        self.assertEqual(len(pub_slides), 5)
        self.assertIs(pub_slides[0].get("chartMostrarValores"), True)
        self.assertIs(pub_slides[0].get("chartMulticor"), True)
        self.assertEqual(len(pub_slides[0]["chartDadosManuais"]["itens"]), 2)
        self.assertIs(pub_slides[1].get("mapaTelaCheia"), True)
        self.assertEqual([pub_slides[2].get("videoLayout"), pub_slides[3].get("videoLayout"), pub_slides[4].get("videoLayout")], ["fullscreen", "smartphone", "rodape_branco"])

    def test_scenario_4_recognition_leadership_premios_20_apresentador_6_modulos_indicadores(self):
        """Scenario 4: Prêmios 20 itens (5x4) + Apresentador 6 conquistas + Módulos faixa nítida + Indicadores."""
        client = make_client(user_id=5)
        pasta = Pasta(usuario_id=5, nome=f"[E2E_TEST_TMP] Scenario 4 {uuid.uuid4().hex[:6]}")
        db.session.add(pasta)
        db.session.commit()
        self.register_tmp_pasta(pasta.id, user_id=5)

        full_payload = build_comprehensive_10_slides_payload()
        dense_slides = [full_payload[3], full_payload[7], full_payload[8], full_payload[9]]
        r_save = client.post(
            "/apresentacao/salvar",
            json={
                "titulo": "[E2E_TEST_TMP] Reconhecimentos e Liderança",
                "projeto_id": pasta.id,
                "slides": dense_slides,
            },
        )
        self.assertEqual(r_save.status_code, 200)
        ap_id = r_save.get_json()["apresentacao_id"]
        self.register_tmp_ap(ap_id, user_id=5)

        r_edit = client.get(f"/apresentacao/editar/{ap_id}")
        self.assertEqual(r_edit.status_code, 200)

        anon = make_client(user_id=None)
        r_pub = anon.get(f"/apresentacao/visualizar/{ap_id}")
        self.assertEqual(r_pub.status_code, 200)
        pub_slides = extract_public_slides_dados(r_pub.get_data(as_text=True))
        self.assertEqual(len(pub_slides), 4)
        self.assertEqual(len(pub_slides[0]["indicadores"]), 2)
        self.assertEqual(len(pub_slides[1]["premiosMarcos"]), 20)
        self.assertEqual(pub_slides[1].get("premiosGrid"), "5x4")
        self.assertEqual(pub_slides[2].get("apresPrefixo"), "Conheça ")
        self.assertEqual(len(pub_slides[2]["apresConquistas"]), 6)
        self.assertEqual(pub_slides[2].get("qrTexto"), "www.randaloficial.com")
        self.assertIs(pub_slides[3].get("mpFaixaNitida"), True)

    def test_scenario_5_node_check_all_static_js_files_and_public_catalogs(self):
        """Scenario 5: Syntax validation (`node --check`) on all JS files + public catalog endpoints."""
        js_files = sorted((REPO_ROOT / "app" / "static" / "js").glob("*.js"))
        self.assertGreaterEqual(len(js_files), 15)
        for js_file in js_files:
            proc = subprocess.run(
                ["node", "--check", str(js_file)],
                capture_output=True,
                text=True,
                check=False,
            )
            self.assertEqual(
                proc.returncode,
                0,
                f"node --check failed for {js_file.name}:\n{proc.stderr}",
            )

        anon = make_client(user_id=None)
        r_tpl = anon.get("/api/templates")
        self.assertEqual(r_tpl.status_code, 200)
        tpl_codes = {t["codigo"] for t in r_tpl.get_json().get("templates", [])}
        self.assertTrue(set(ALL_10_TEMPLATES).issubset(tpl_codes))

        r_ods = anon.get("/api/ods")
        self.assertEqual(r_ods.status_code, 200)
        self.assertEqual(len(r_ods.get_json().get("ods", [])), 17)

    @unittest.skipUnless(
        FINAL_MODE,
        "Etapa 6 check skipped in default mode (run with --final or E2E_FINAL=1).",
    )
    def test_scenario_6_etapa6_cache_bust_v10_12_and_qa_registry(self):
        editor_html = read_text(EDITOR_HTML_PATH)
        player_html = read_text(PLAYER_HTML_PATH)

        self.assertIsNotNone(
            re.search(r"criar-apresentacao\.css['\"]\s*\)\s*\}\}\?v=10\.12", editor_html),
            "[Etapa 6] criar-apresentacao.html missing criar-apresentacao.css?v=10.12 cache-bust.",
        )
        self.assertIsNotNone(
            re.search(r"criar-apresentacao\.js['\"]\s*\)\s*\}\}\?v=10\.12", editor_html),
            "[Etapa 6] criar-apresentacao.html missing criar-apresentacao.js?v=10.12 cache-bust.",
        )
        self.assertIsNotNone(
            re.search(r"criar-apresentacao\.css['\"]\s*\)\s*\}\}\?v=10\.12", player_html),
            "[Etapa 6] visualizar_publico.html missing criar-apresentacao.css?v=10.12 cache-bust.",
        )
        self.assertIsNotNone(
            re.search(r"visualizar_publico\.js['\"]\s*\)\s*\}\}\?v=10\.12", player_html),
            "[Etapa 6] visualizar_publico.html missing visualizar_publico.js?v=10.12 cache-bust.",
        )

        qa_log = read_text(QA_LOG_PATH)
        self.assertIn("QA-21", qa_log, "[Etapa 6] REGISTRO_QA_E_DIVERGENCIAS.md must document QA-21+.")
        self.assertIn("v=10.12", qa_log, "[Etapa 6] REGISTRO_QA_E_DIVERGENCIAS.md must reference v=10.12.")


if __name__ == "__main__":
    runner = unittest.TextTestRunner(verbosity=2)
    unittest.main(argv=UNITTEST_ARGV, testRunner=runner)
