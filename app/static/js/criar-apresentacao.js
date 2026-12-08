document.addEventListener("DOMContentLoaded", function() {
    let ODS_OPTIONS = {
        "1":  { num: "1",  label: "Erradicação da Pobreza",            color: "#E5243B" },
        "2":  { num: "2",  label: "Fome Zero",                          color: "#DDA63A" },
        "3":  { num: "3",  label: "Saúde e Bem-Estar",                  color: "#4C9F38" },
        "4":  { num: "4",  label: "Educação de Qualidade",              color: "#C5192D" },
        "5":  { num: "5",  label: "Igualdade de Género",                color: "#FF3A21" },
        "6":  { num: "6",  label: "Água Potável e Saneamento",          color: "#26BDE2" },
        "7":  { num: "7",  label: "Energia Acessível e Limpa",          color: "#FCC30B" },
        "8":  { num: "8",  label: "Trabalho e Crescimento",             color: "#A21942" },
        "9":  { num: "9",  label: "Inovação e Infraestrutura",          color: "#FD6925" },
        "10": { num: "10", label: "Redução das Desigualdades",          color: "#DD1367" },
        "11": { num: "11", label: "Cidades Sustentáveis",               color: "#FD9D24" },
        "12": { num: "12", label: "Consumo Responsável",                color: "#BF8B2E" },
        "13": { num: "13", label: "Ação Climática",                     color: "#3F7E44" },
        "14": { num: "14", label: "Vida na Água",                       color: "#0A97D9" },
        "15": { num: "15", label: "Vida Terrestre",                     color: "#56C02B" },
        "16": { num: "16", label: "Paz e Instituições Eficazes",        color: "#00689D" },
        "17": { num: "17", label: "Parcerias e Meios de Implementação", color: "#19486A" }
    };

    // --- CATÁLOGOS PRÉ-DEFINIDOS DE PINS DO MAPA ---
    const MAPA_LOCAIS_CATALOGO = {
        barueri: [
            { id: "alphaville", nome: "Alphaville", lat: -23.4927, lng: -46.8508 },
            { id: "centro", nome: "Centro", lat: -23.5044, lng: -46.8756 },
            { id: "engenho_novo", nome: "Engenho Novo", lat: -23.5123, lng: -46.8934 },
            { id: "parque_camargos", nome: "Parque dos Camargos", lat: -23.5189, lng: -46.8834 },
            { id: "aldeia_serra", nome: "Aldeia da Serra", lat: -23.5389, lng: -46.8923 },
            { id: "jardim_mutinga", nome: "Jardim Mutinga", lat: -23.5156, lng: -46.8612 },
            { id: "tambore", nome: "Tamboré", lat: -23.4890, lng: -46.8370 },
            { id: "jardim_belval", nome: "Jardim Belval", lat: -23.5080, lng: -46.8860 },
            { id: "jardim_silveira", nome: "Jardim Silveira", lat: -23.5220, lng: -46.8670 },
            { id: "cruz_preta", nome: "Cruz Preta", lat: -23.4980, lng: -46.8880 }
        ],
        brasil: [
            { id: "sao_paulo", nome: "São Paulo - SP", lat: -23.5505, lng: -46.6333 },
            { id: "rio_de_janeiro", nome: "Rio de Janeiro - RJ", lat: -22.9068, lng: -43.1729 },
            { id: "brasilia", nome: "Brasília - DF", lat: -15.7975, lng: -47.8919 },
            { id: "salvador", nome: "Salvador - BA", lat: -12.9777, lng: -38.5016 },
            { id: "belo_horizonte", nome: "Belo Horizonte - MG", lat: -19.9167, lng: -43.9345 },
            { id: "curitiba", nome: "Curitiba - PR", lat: -25.4284, lng: -49.2733 },
            { id: "porto_alegre", nome: "Porto Alegre - RS", lat: -30.0346, lng: -51.2177 },
            { id: "recife", nome: "Recife - PE", lat: -8.0476, lng: -34.8770 },
            { id: "fortaleza", nome: "Fortaleza - CE", lat: -3.7319, lng: -38.5267 },
            { id: "manaus", nome: "Manaus - AM", lat: -3.1190, lng: -60.0217 },
            { id: "belem", nome: "Belém - PA", lat: -1.4558, lng: -48.4902 },
            { id: "goiania", nome: "Goiânia - GO", lat: -16.6869, lng: -49.2648 }
        ]
    };

    // Dados para gráficos dos popups de mapa
    const POPUP_CHART_INDICADORES = {
        saude: { label: "Atendimentos Médicos", color: "#ef4444", data: [6420, 6800, 7150, 7400, 7900, 8735] },
        seguranca: { label: "Ocorrências Solucionadas", color: "#3b82f6", data: [890, 940, 980, 1050, 1140, 1243] },
        educacao: { label: "Alunos Matriculados", color: "#8b5cf6", data: [3100, 3250, 3400, 3600, 3750, 3890] },
        mobilidade: { label: "Passageiros Transportados (mil)", color: "#f59e0b", data: [9800, 10400, 11200, 11800, 12100, 12430] },
        "meio-ambiente": { label: "Índice de Coleta Seletiva (%)", color: "#10b981", data: [82, 85, 88, 90, 92, 94.3] },
        social: { label: "Famílias Assistidas", color: "#ec4899", data: [1750, 1860, 1980, 2100, 2240, 2341] }
    };

    const urlParams = new URLSearchParams(window.location.search);
    const initialTemplate = urlParams.get('template') || "capa";

        const dadosScript = document.getElementById("dadosIniciaisApresentacao");
    let initData = {};
    if (dadosScript) {
        try {
            initData = JSON.parse(dadosScript.textContent);
        } catch (e) {
            console.error("Erro ao fazer parse dos dados iniciais da apresentação:", e);
        }
    }

    let slides = (initData.slides && initData.slides.length > 0) ? initData.slides : [{
        "id": 1,
        "template": "capa",
        "capaTipo": "geral",
        "capaBandeiras": false,
        "capaKicker": "",
        "capaDestaque": "",
        "capaDivisorIcone": "bi-lightbulb",
        "titulo": "Capa",
        "subtitulo": "Apresentação Executiva - Indicadores Municipais",
        "logos": ["barueri"],
        "customLogoImg": null,
        "ods": true,
        "odsNums": ["11"],
        "qr": false,
        "qrLink": "",
        "qrTexto": "",
        "bgCapa": null,
        "imgTexto": null,
        "itLayout": "topo",
        "itFaixaCor": null,
        "itFaixaImg": "",
        "chartType": "line",
        "chartIndicador": 1,
        "chartFonte": "manual",
        "chartCor": null,
        "chartNota": "",
        "chartUnidade": "",
        "chartMostrarValores": true,
        "chartMulticor": false,
        "chartDadosManuais": null,
        "mapaTelaCheia": false,
        "mapaImagem": "",
        "videoLayout": "fullscreen",
        "premiosGrid": "3x2",
        "apresPrefixo": "",
        "mpFaixaNitida": false,
        "periodo": "Últimos 12 meses",
        "indicadores": [],
        "tamanhoTitulo": 4.0,
        "tamanhoSubtitulo": 1.8,
        "corTitulo": "#0f172a",
        "corSubtitulo": "#64748b",
        "posTitulo": "",
        "posTexto": "",
        "posImagem": "",
        "posLogos": "top-left",
        "posOds": "top-right"
    }];

    if (urlParams.get('template') && slides.length === 1) { slides[0].template = initialTemplate; }
    window.apresentacaoId = initData.apresentacaoId !== undefined ? initData.apresentacaoId : null;
    window.projetoId = initData.projetoId !== undefined ? initData.projetoId : null;
    const modoEditor = initData.modoEditor || "apresentacao";
    const projetoKitId = initData.projetoKitId !== undefined ? initData.projetoKitId : null;
    const salvarUrl = initData.salvarUrl || "/apresentacao/salvar";
    const syncUrl = initData.syncUrl || "/apresentacao/api/sincronizar-projetos";
    const usuarioAtual = initData.usuarioAtual || { nome: "", email: "", cargo: "" };
    const identidadeVisual = initData.identidadeVisual || { ods: [], logos: [], cores: [], fontes: [], icones: [] };

    function obterIconesSistema() {
        if (Array.isArray(identidadeVisual.icones) && identidadeVisual.icones.length > 0) {
            return identidadeVisual.icones;
        }
        return [
            { id: 1, nome: "Troféu", categoria: "Premiação", classe_css: "bi-trophy-fill", imagem_url: "", cor: "#d97706" },
            { id: 2, nome: "Medalha", categoria: "Premiação", classe_css: "bi-award-fill", imagem_url: "", cor: "#0052ff" },
            { id: 3, nome: "Globo", categoria: "Sustentabilidade", classe_css: "bi-globe-americas", imagem_url: "", cor: "#10b981" },
            { id: 4, nome: "Selo Oficial", categoria: "Premiação", classe_css: "bi-patch-check-fill", imagem_url: "", cor: "#7c3aed" },
            { id: 5, nome: "Estrela", categoria: "Destaque", classe_css: "bi-star-fill", imagem_url: "", cor: "#f59e0b" },
            { id: 6, nome: "Inovação", categoria: "Tecnologia", classe_css: "bi-lightbulb-fill", imagem_url: "", cor: "#ef4444" },
            { id: 7, nome: "Instituição", categoria: "Gestão", classe_css: "bi-building-check", imagem_url: "", cor: "#0c2e4e" },
            { id: 8, nome: "Tecnologia", categoria: "Tecnologia", classe_css: "bi-cpu-fill", imagem_url: "", cor: "#06b6d4" }
        ];
    }

    function obterOdsCatalogo(num) {
        const nStr = String(num || "").trim();
        const dbOds = (identidadeVisual.ods || []).find(o => String(o.numero) === nStr);
        if (dbOds) {
            return {
                num: String(dbOds.numero),
                label: dbOds.titulo || `ODS ${dbOds.numero}`,
                color: dbOds.cor_hex || "#00689D",
                icone_url: (dbOds.icone_url || "").trim()
            };
        }
        const fallback = (typeof ODS_OPTIONS !== "undefined" && ODS_OPTIONS[nStr]) ? ODS_OPTIONS[nStr] : null;
        if (fallback) {
            return {
                num: String(fallback.num || nStr),
                label: fallback.label || `ODS ${nStr}`,
                color: fallback.color || "#00689D",
                icone_url: (fallback.icone_url || "").trim()
            };
        }
        return { num: nStr, label: `ODS ${nStr}`, color: "#00689D", icone_url: "" };
    }

    function obterUrlImagemOds(num) {
        const item = obterOdsCatalogo(num);
        return item.icone_url || `/static/img/ods/${item.num}.svg`;
    }

    function obterLogoCatalogo(codigo) {
        return (identidadeVisual.logos || []).find(l => String(l.codigo) === String(codigo)) || null;
    }

    function obterFamiliaFonte(nomeFonte, padrao = "'Inter', sans-serif") {
        if (!nomeFonte) return padrao;
        const found = (identidadeVisual.fontes || []).find(
            f => String(f.nome || "").toLowerCase() === String(nomeFonte).toLowerCase()
        );
        return found ? found.familia_css : `'${nomeFonte}', sans-serif`;
    }

    function normalizarTextoConquista(valor) {
        if (valor === null || valor === undefined) return "";
        if (typeof valor === "object") {
            const d = String(valor.destaque || valor.titulo || "").trim();
            const r = String(valor.rotulo || valor.subtitulo || valor.texto || "").trim();
            if (d && r) return `${d} | ${r}`;
            return d || r || "";
        }
        return String(valor).trim();
    }

    function separarConquistaApresentador(texto) {
        const clean = normalizarTextoConquista(texto);
        if (!clean) return { head: "", sub: "" };
        if (clean.includes("|")) {
            const [h, ...rest] = clean.split("|");
            return { head: h.trim(), sub: rest.join("|").trim() };
        }
        const criadorMatch = clean.match(/^criador(?:a)?\s+(?:do|da|de)\s+(.+)$/i);
        if (criadorMatch) {
            return { head: criadorMatch[1].trim(), sub: "Criador do projeto" };
        }
        const partes = clean.split(/\s+/);
        if (partes.length >= 3) {
            return { head: partes.slice(0, 2).join(" "), sub: partes.slice(2).join(" ") };
        }
        return { head: clean, sub: "Destaque" };
    }

    // Recolhe automaticamente a sidebar global ao abrir o Editor para maximizar o palco em telas 1280x800
    const globalSidebarEl = document.getElementById("sidebar");
    if (globalSidebarEl && !globalSidebarEl.classList.contains("collapsed")) {
        globalSidebarEl.classList.add("collapsed");
    }

    let activeSlideId = (slides && slides.length > 0) ? slides[0].id : 1;
    let slideCounter = (slides && slides.length > 0) ? slides.reduce((max, s) => Math.max(max, Number(s.id) || 0), 0) : 1;
    if (slideCounter < 1) slideCounter = 1;

    let slideChartInstance = null;

    const selectTemplate = document.getElementById("selectTemplate");
    const layoutCapa = document.querySelector(".layout-capa");
    const layoutImgTexto = document.querySelector(".layout-imagem-texto");
    const layoutIndicadores = document.querySelector(".layout-indicadores");
    const layoutGrafico = document.querySelector(".layout-grafico");

    const tplCapa = document.querySelectorAll(".tpl-capa");
    const tplImgTexto = document.querySelectorAll(".tpl-imgtexto");
    const tplIndicadores = document.querySelectorAll(".tpl-indicadores");
    const tplGrafico = document.querySelectorAll(".tpl-grafico");
    const layoutMapa = document.querySelector(".layout-mapa");
    const tplMapa = document.querySelectorAll(".tpl-mapa");
    const layoutEncerramento = document.querySelector(".layout-encerramento");
    const tplEncerramento = document.querySelectorAll(".tpl-encerramento");
    const layoutModulosPilares = document.querySelector(".layout-modulos-pilares");
    const tplModulosPilares = document.querySelectorAll(".tpl-modulos-pilares");
    const inputPilar1Titulo = document.getElementById("inputPilar1Titulo");
    const inputPilar1Texto = document.getElementById("inputPilar1Texto");
    const inputPilar2Titulo = document.getElementById("inputPilar2Titulo");
    const inputPilar2Texto = document.getElementById("inputPilar2Texto");
    const inputPilar3Titulo = document.getElementById("inputPilar3Titulo");
    const inputPilar3Texto = document.getElementById("inputPilar3Texto");
    const previewPilar1Titulo = document.querySelector(".preview-pilar-1-titulo");
    const previewPilar1Texto = document.querySelector(".preview-pilar-1-texto");
    const previewPilar2Titulo = document.querySelector(".preview-pilar-2-titulo");
    const previewPilar2Texto = document.querySelector(".preview-pilar-2-texto");
    const previewPilar3Titulo = document.querySelector(".preview-pilar-3-titulo");
    const previewPilar3Texto = document.querySelector(".preview-pilar-3-texto");
    const layoutVideo = document.querySelector(".layout-video");
    const tplVideo = document.querySelectorAll(".tpl-video");
    const inputVideoUrl = document.getElementById("inputVideoUrl");
    const btnLimparVideoUrl = document.getElementById("btnLimparVideoUrl");
    const videoEmptyPlaceholder = document.getElementById("videoEmptyPlaceholder");
    const videoPlayerWrapper = document.getElementById("videoPlayerWrapper");
    const btnUploadVideoFile = document.getElementById("btnUploadVideoFile");
    const inputUploadVideoFile = document.getElementById("inputUploadVideoFile");
    const inputEncEmail = document.getElementById("inputEncEmail");
    const inputEncTelefone = document.getElementById("inputEncTelefone");
    const inputEncSite = document.getElementById("inputEncSite");
    const previewEncEmail = document.getElementById("previewEncEmail");
    const previewEncTelefone = document.getElementById("previewEncTelefone");
    const previewEncSite = document.getElementById("previewEncSite");
    const layoutApresentador = document.querySelector(".layout-apresentador");
    const tplApresentador = document.querySelectorAll(".tpl-apresentador");
    const selectImportarAutoridade = document.getElementById("selectImportarAutoridade");
    const btnSalvarAutoridadeCatalogo = document.getElementById("btnSalvarAutoridadeCatalogo");
    const inputApresPrefixo = document.getElementById("inputApresPrefixo");
    const inputApresCargo = document.getElementById("inputApresCargo");
    const inputApresSecretaria = document.getElementById("inputApresSecretaria");
    const btnUploadApresFoto = document.getElementById("btnUploadApresFoto");
    const inputUploadApresFoto = document.getElementById("inputUploadApresFoto");
    const apresFotoThumbPreview = document.getElementById("apresFotoThumbPreview");
    const inputApresPrefixo = document.getElementById("inputApresPrefixo");
    const apresConquistasListEdit = document.getElementById("apresConquistasListEdit");
    const apresConqCountBadge = document.getElementById("apresConqCountBadge");
    const btnAddApresConquista = document.getElementById("btnAddApresConquista");
    const previewApresConquistasGrid = document.getElementById("previewApresConquistasGrid");
    const previewApresFoto = document.getElementById("previewApresFoto");
    const previewApresCargoBadge = document.getElementById("previewApresCargoBadge");
    const previewApresSecretariaBadge = document.getElementById("previewApresSecretariaBadge");
    const layoutPremiosMarcos = document.querySelector(".layout-premios-marcos");
    const tplPremios = document.querySelectorAll(".tpl-premios");
    const premiosGridPreview = document.getElementById("premiosGridPreview");
    const premiosListEdit = document.getElementById("premiosListEdit");
    const premiosCountBadge = document.getElementById("premiosCountBadge");
    const selectPremioCatalogo = document.getElementById("selectPremioCatalogo");
    const btnAddPremioMarco = document.getElementById("btnAddPremioMarco");

    const PREMIOS_CATALOGO_PRESETS = {
        smart_cities: {
            nome: "Ranking Smart Cities 2025",
            ano: "2025",
            entidade: "Urban Systems / Necta",
            categoria: "1º Lugar • Governança & Tecnologia",
            icone: "bi-trophy-fill",
            cor: "#d97706"
        },
        gfhs: {
            nome: "Prêmio GFHS — Cidades Sustentáveis",
            ano: "2024",
            entidade: "Global Forum on Human Settlements (ONU)",
            categoria: "Reconhecimento Internacional",
            icone: "bi-globe-americas",
            cor: "#0052ff"
        },
        inovacidade: {
            nome: "Prêmio InovaCidade",
            ano: "2024",
            entidade: "Smart City Business America",
            categoria: "Inovação & Transformação Digital",
            icone: "bi-award-fill",
            cor: "#10b981"
        },
        sem_papel: {
            nome: "Barueri Sem Papel — Governo Digital",
            ano: "2025",
            entidade: "SIT Barueri / Rede Cidade Digital",
            categoria: "Eficiência & Desburocratização",
            icone: "bi-patch-check-fill",
            cor: "#7c3aed"
        }
    };

    function getDefaultPremiosList() {
        return [
            { id: 1, ...PREMIOS_CATALOGO_PRESETS.smart_cities },
            { id: 2, ...PREMIOS_CATALOGO_PRESETS.gfhs },
            { id: 3, ...PREMIOS_CATALOGO_PRESETS.inovacidade },
            { id: 4, ...PREMIOS_CATALOGO_PRESETS.sem_papel }
        ];
    }

    const DEFAULT_APRES_FOTO = "https://images.unsplash.com/photo-1560250097-0b93528c311a?auto=format&fit=crop&w=800&q=80";
    let catalogoAutoridades = [
        {
            id: "randal_jonatas",
            nome: "Jonatas Randal",
            cargo: "Secretário Municipal",
            secretaria: "Secretaria de Inovação e Tecnologia (SIT)",
            biografia: "Secretário Municipal de Inovação e Tecnologia de Barueri, liderando projetos de transformação digital, governo sem papel e modernização do atendimento ao cidadão.",
            foto_url: DEFAULT_APRES_FOTO,
            conquistas: [
                "+27 anos na política",
                "Criador do Barueri sem Papel",
                "+20 prêmios",
                "1º Secretário do Metaverso"
            ]
        }
    ];
    const slideMapContainer = document.getElementById("slideMapContainer");
    const mapaTipoRadios = document.querySelectorAll("input[name='mapaTipoRadio']");
    const mapaPinsBadge = document.getElementById("mapaPinsBadge");
    const selectPinLocal = document.getElementById("selectPinLocal");
    const btnTipoPopups = document.querySelectorAll(".btn-tipo-popup");
    const pinFieldsTexto = document.getElementById("pinFieldsTexto");
    const pinFieldsGrafico = document.getElementById("pinFieldsGrafico");
    const pinFieldsImagem = document.getElementById("pinFieldsImagem");
    const inputPinTextoTitulo = document.getElementById("inputPinTextoTitulo");
    const inputPinTextoDescricao = document.getElementById("inputPinTextoDescricao");
    const inputPinGraficoTitulo = document.getElementById("inputPinGraficoTitulo");
    const selectPinGraficoTipo = document.getElementById("selectPinGraficoTipo");
    const selectPinGraficoIndicador = document.getElementById("selectPinGraficoIndicador");
    const inputPinImgTitulo = document.getElementById("inputPinImgTitulo");
    const inputPinImgUrl = document.getElementById("inputPinImgUrl");
    const btnUploadPinImg = document.getElementById("btnUploadPinImg");
    const inputUploadPinImgFile = document.getElementById("inputUploadPinImgFile");
    const btnAddPin = document.getElementById("btnAddPinMapa") || document.getElementById("btnAddPin");
    const listaPinsAdicionados = document.getElementById("listaPinsAdicionados");

    let slideMapInstance = null;
    let slideMapMarkers = [];

    const labelTitulo = document.getElementById("labelTitulo");
    const labelSubtitulo = document.getElementById("labelSubtitulo");
    const fgSubtitulo = document.querySelector(".fg-subtitulo");

    const inputTitulo = document.getElementById("inputTitulo");
    const inputSubtitulo = document.getElementById("inputSubtitulo");

    const slotODS = document.getElementById("slotODS");
    const slotQRCode = document.getElementById("slotQRCode");

    const chkLogoItems = document.querySelectorAll(".chk-logo-item");
    const chkLogoCustom = document.getElementById("chkLogoCustom");
    const fgLogoCustom = document.getElementById("fgLogoCustom");
    const inputUploadLogoCustom = document.getElementById("inputUploadLogoCustom");

    const toggleODS = document.getElementById("toggleODS");
    const toggleQR = document.getElementById("toggleQR");
    const fgODSSelect = document.getElementById("fgODSSelect");
    const odsSelectsContainer = document.getElementById("odsSelectsContainer");
    const btnAddOds = document.getElementById("btnAddOds");
    const btnAddAll17Ods = document.getElementById("btnAddAll17Ods");
    const fgQRLink = document.getElementById("fgQRLink");
    const inputQRLink = document.getElementById("inputQRLink");
    const inputQrTexto = document.getElementById("inputQrTexto");
    const qrCodeImg = document.getElementById("qrCodeImg");
    const qrCodePlaceholder = document.getElementById("qrCodePlaceholder");

    const btnNovoSlide = document.getElementById("btnNovoSlide");
    const slidesThumbsList = document.getElementById("slidesThumbsList");

    // Novos elementos para upload de imagem
    const btnUploadBgCapa = document.getElementById("btnUploadBgCapa");
    const inputUploadBgCapa = document.getElementById("inputUploadBgCapa");
    const bgCapaThumbPreview = document.getElementById("bgCapaThumbPreview");

    const btnUploadImgTexto = document.getElementById("btnUploadImgTexto");
    const inputUploadImgTexto = document.getElementById("inputUploadImgTexto");
    const imgTextoThumbPreview = document.getElementById("imgTextoThumbPreview");
    const activeSlideSurface = document.getElementById("activeSlideSurface");
    const imgTextoCanvasImg = document.querySelector(".it-img"); // a imagem no template Imagem+Texto

    function parseVideoUrl(url) {
        if (!url || typeof url !== 'string') return null;
        url = url.trim();
        if (!url) return null;

        // YouTube: watch?v=, youtu.be/, embed/, shorts/
        const ytRegex = /(?:youtube\.com\/(?:[^\/]+\/.+\/|(?:v|e(?:mbed)?)\/|.*[?&]v=)|youtu\.be\/|youtube\.com\/shorts\/)([^"&?\/\s]{11})/i;
        const ytMatch = url.match(ytRegex);
        if (ytMatch && ytMatch[1]) {
            const id = ytMatch[1];
            return {
                type: 'youtube',
                id: id,
                embedUrl: `https://www.youtube.com/embed/${id}?autoplay=1&mute=0&controls=1&rel=0&modestbranding=1&enablejsapi=1`,
                thumbUrl: `https://img.youtube.com/vi/${id}/hqdefault.jpg`
            };
        }

        // Vimeo: vimeo.com/123456789, channels, groups, album
        const vimeoRegex = /vimeo\.com\/(?:channels\/(?:\w+\/)?|groups\/([^\/]*)\/videos\/|album\/(\d+)\/video\/|)(\d+)(?:$|\/|\?)/i;
        const vimeoMatch = url.match(vimeoRegex);
        if (vimeoMatch && vimeoMatch[3]) {
            const id = vimeoMatch[3];
            return {
                type: 'vimeo',
                id: id,
                embedUrl: `https://player.vimeo.com/video/${id}?autoplay=1&muted=0&title=0&byline=0&portrait=0`,
                thumbUrl: null
            };
        }

        // Direct video (mp4, webm, ogg, blob, data URL, etc.)
        if (!/^(https?:\/\/|\/|blob:|data:video\/)/i.test(url)) {
            return null;
        }
        return {
            type: 'direct',
            url: url,
            thumbUrl: null
        };
    }

    function renderSlideVideo(slide) {
        if (!layoutVideo || !videoPlayerWrapper || !videoEmptyPlaceholder) return;

        const layout = (slide.videoLayout === "smartphone" || slide.videoModo === "smartphone")
            ? "smartphone"
            : (slide.videoLayout === "rodape_branco" ? "rodape_branco" : "fullscreen");
        const isPhone = (layout === "smartphone");
        const isRodape = (layout === "rodape_branco");
        const bgUrl = slide.bgGeral || slide.bgCapa || "";
        const useDefaultPhoneBg = isPhone && !bgUrl && (!slide.corFundo || slide.corFundo.toLowerCase() === "#ffffff");

        layoutVideo.classList.toggle("video-mode-smartphone", isPhone);
        layoutVideo.classList.toggle("video-mode-rodape", isRodape);
        layoutVideo.classList.toggle("video-phone-default-bg", useDefaultPhoneBg);

        document.querySelectorAll(".video-layout-btn").forEach(btn => {
            btn.classList.toggle("active", btn.dataset.videoLayout === layout);
        });

        const url = (slide.videoUrl || "").trim();
        const parsed = url ? parseVideoUrl(url) : null;
        layoutVideo.classList.toggle("is-video-empty", !url || !parsed);
        if (!url || !parsed) {
            videoEmptyPlaceholder.style.display = "flex";
            videoPlayerWrapper.style.display = "none";
            videoPlayerWrapper.innerHTML = "";
            return;
        }

        videoEmptyPlaceholder.style.display = "none";
        videoPlayerWrapper.style.display = "block";

        if (parsed.type === 'youtube' || parsed.type === 'vimeo') {
            videoPlayerWrapper.innerHTML = `
                <iframe 
                    src="${parsed.embedUrl}" 
                    style="width: 100%; height: 100%; position: absolute; inset: 0; border: none; margin: 0; padding: 0; display: block;" 
                    referrerpolicy="strict-origin-when-cross-origin"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" 
                    allowfullscreen>
                </iframe>
            `;
        } else {
            videoPlayerWrapper.innerHTML = `
                <video 
                    src="${escapeHtml(parsed.url)}" 
                    controls 
                    autoplay 
                    playsinline 
                    style="width: 100%; height: 100%; position: absolute; inset: 0; object-fit: cover; border: none; margin: 0; padding: 0; display: block;">
                </video>
            `;
            const vEl = videoPlayerWrapper.querySelector("video");
            if (vEl) {
                vEl.addEventListener("error", () => {
                    layoutVideo.classList.add("is-video-empty");
                    videoEmptyPlaceholder.style.display = "flex";
                    videoPlayerWrapper.style.display = "none";
                    videoPlayerWrapper.innerHTML = "";
                });
            }
        }
    }

    // --- IMAGEM + TEXTO: SUPORTE A IMAGEM OU VÍDEO NO MESMO LAYOUT ---
    function renderItVideo(slide) {
        const itVideoWrapper = document.getElementById("itVideoWrapper");
        if (!itVideoWrapper || !imgTextoCanvasImg) return;

        const isVideo = (slide && slide.itMidiaTipo === "video");
        if (!isVideo) {
            itVideoWrapper.style.display = "none";
            if (itVideoWrapper.dataset.renderedUrl) {
                itVideoWrapper.innerHTML = "";
                delete itVideoWrapper.dataset.renderedUrl;
            }
            imgTextoCanvasImg.style.display = "block";
            return;
        }

        imgTextoCanvasImg.style.display = "none";
        itVideoWrapper.style.display = "flex";

        const url = (slide.itVideoUrl || "").trim();
        if (itVideoWrapper.dataset.renderedUrl === url && itVideoWrapper.innerHTML.trim() !== "") {
            return;
        }
        itVideoWrapper.dataset.renderedUrl = url;

        if (!url) {
            itVideoWrapper.innerHTML = `
                <div style="display:flex; flex-direction:column; align-items:center; justify-content:center; gap:0.8cqw; color:#94a3b8; text-align:center; padding:1.6cqw; width:100%; height:100%;">
                    <i class="bi bi-camera-video" style="font-size:3.2cqw; color:#38bdf8;"></i>
                    <span style="font-size:1.2cqw; font-weight:700; color:#e2e8f0;">Vídeo do Slide</span>
                    <span style="font-size:0.9cqw; max-width:82%; line-height:1.35;">Cole um link do YouTube, Vimeo ou envie um arquivo MP4/WebM no painel lateral</span>
                </div>
            `;
            return;
        }

        const parsed = parseVideoUrl(url);
        if (!parsed) {
            itVideoWrapper.innerHTML = "";
            return;
        }

        if (parsed.type === "youtube" || parsed.type === "vimeo") {
            const safeEmbed = parsed.embedUrl.replace("autoplay=1", "autoplay=0");
            itVideoWrapper.innerHTML = `
                <iframe
                    src="${safeEmbed}"
                    style="width:100%; height:100%; border:none; display:block;"
                    referrerpolicy="strict-origin-when-cross-origin"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                    allowfullscreen>
                </iframe>
            `;
        } else {
            itVideoWrapper.innerHTML = `
                <video
                    src="${escapeHtml(parsed.url)}"
                    controls
                    playsinline
                    style="width:100%; height:100%; object-fit:cover; display:block;">
                </video>
            `;
        }
    }

    function hexToRgba(hex, alpha = 0.72) {
        if (!hex || typeof hex !== "string") return `rgba(12, 46, 78, ${alpha})`;
        const clean = hex.trim().replace("#", "");
        if (clean.length !== 3 && clean.length !== 6) return hex;
        const full = clean.length === 3 ? clean.split("").map(c => c + c).join("") : clean;
        const r = parseInt(full.slice(0, 2), 16);
        const g = parseInt(full.slice(2, 4), 16);
        const b = parseInt(full.slice(4, 6), 16);
        if (isNaN(r) || isNaN(g) || isNaN(b)) return hex;
        return `rgba(${r}, ${g}, ${b}, ${alpha})`;
    }

    function syncImagemTextoUI(slide) {
        if (!slide) return;
        const itLayout = (slide.itLayout === "lado") ? "lado" : "topo";
        slide.itLayout = itLayout;

        const layoutEl = document.getElementById("layoutImagemTexto") || document.querySelector(".layout-imagem-texto");
        const topHost = document.getElementById("itTopTitleHost");
        const sideHost = document.getElementById("itSideTitleHost");
        const mainTitle = document.getElementById("itMainTitle");
        if (layoutEl) {
            layoutEl.classList.toggle("it-layout-topo", itLayout === "topo");
            layoutEl.classList.toggle("it-layout-lado", itLayout === "lado");
            layoutEl.classList.toggle("it-media-right", slide.posImagem === "middle-right");
        }
        if (mainTitle && topHost && sideHost) {
            const targetHost = (itLayout === "topo") ? topHost : sideHost;
            if (mainTitle.parentElement !== targetHost) {
                targetHost.appendChild(mainTitle);
            }
        }
        document.querySelectorAll(".it-layout-btn").forEach(btn => {
            btn.classList.toggle("active", btn.dataset.itLayout === itLayout);
        });

        const bgZone = document.getElementById("itBgZone");
        const bgZoneImg = document.getElementById("itBgZoneImg");
        const bgZoneOverlay = document.getElementById("itBgZoneOverlay");
        if (bgZone && bgZoneImg && bgZoneOverlay) {
            const faixaImg = (slide.itFaixaImg || "").trim();
            const faixaCor = (slide.itFaixaCor || "").trim();
            if (faixaImg || faixaCor) {
                bgZone.style.display = "block";
                if (faixaImg) {
                    bgZoneImg.src = faixaImg;
                    bgZoneImg.style.display = "block";
                    bgZone.style.background = faixaCor || "#0c2e4e";
                    bgZoneOverlay.style.background = faixaCor ? hexToRgba(faixaCor, 0.72) : "rgba(12, 46, 78, 0.58)";
                } else {
                    bgZoneImg.src = "";
                    bgZoneImg.style.display = "none";
                    bgZone.style.background = faixaCor;
                    bgZoneOverlay.style.background = "transparent";
                }
            } else {
                bgZone.style.display = "none";
                bgZoneImg.src = "";
                bgZoneImg.style.display = "none";
                bgZone.style.background = "transparent";
                bgZoneOverlay.style.background = "transparent";
            }
        }
    }

    function syncItMidiaUI(slide) {
        if (!slide) return;
        syncImagemTextoUI(slide);
        const tipo = (slide.itMidiaTipo === "video") ? "video" : "imagem";
        slide.itMidiaTipo = tipo;

        document.querySelectorAll(".it-midia-toggle-btn").forEach(btn => {
            btn.classList.toggle("active", btn.dataset.itMidia === tipo);
        });

        const boxImg = document.getElementById("boxItMidiaImagem");
        const boxVid = document.getElementById("boxItMidiaVideo");
        if (boxImg) boxImg.style.display = (tipo === "imagem") ? "block" : "none";
        if (boxVid) boxVid.style.display = (tipo === "video") ? "block" : "none";

        const inpItVid = document.getElementById("inputItVideoUrl");
        if (inpItVid && document.activeElement !== inpItVid) {
            inpItVid.value = slide.itVideoUrl || "";
        }

        renderItVideo(slide);
    }

    function syncPilaresSlide(slide) {
        if (!slide) return;

        // Padrão institucional: modo único Linha Conectada (modo Cards descontinuado)
        slide.mp_estilo = 'linha_tempo';
        const parsedQtd = parseInt(slide.mp_qtd_itens, 10);
        slide.mp_qtd_itens = (!isNaN(parsedQtd) && parsedQtd >= 1 && parsedQtd <= 5) ? parsedQtd : 3;
        slide.mp_fonte = (slide.mp_fonte !== undefined && slide.mp_fonte !== null) ? slide.mp_fonte : "Fonte: Prefeitura Municipal de Barueri";
        slide.mp_imagem = slide.mp_imagem || "";
        slide.mpFaixaNitida = !!slide.mpFaixaNitida;
        slide.mp_icones = Array.isArray(slide.mp_icones) && slide.mp_icones.length >= 5
            ? slide.mp_icones
            : ['bi-person-fill', 'bi-globe2', 'bi-currency-dollar', 'bi-heart-fill', 'bi-award-fill'];

        // Valores padrão limpos dos pontos 1 a 5 (permite editar ou reduzir para 1..5 pontos)
        for (let i = 1; i <= 5; i++) {
            const kTit = `pilar_${i}_titulo`;
            const kTxt = `pilar_${i}_texto`;
            if (slide[kTit] === undefined || slide[kTit] === null) slide[kTit] = `Ponto ${i}`;
            if (slide[kTxt] === undefined || slide[kTxt] === null) slide[kTxt] = `Descrição do ponto ${i}`;
        }

        // Mantém texto padrão limpo ao abrir/criar slide de Módulos e Pilares
        if (!slide.titulo || slide.titulo === "Capa" || slide.titulo === "Novo Slide") {
            slide.titulo = "Módulos e Pilares";
            if (inputTitulo) inputTitulo.value = slide.titulo;
        }
        if (!slide.subtitulo || slide.subtitulo.startsWith("Apresentação Executiva") || slide.subtitulo === "Subtítulo do novo slide") {
            slide.subtitulo = "Principais pontos, indicadores e diretrizes estratégicas do projeto.";
            if (inputSubtitulo) inputSubtitulo.value = slide.subtitulo;
        }

        // Toggle UI views
        const mpViewLinhaTempo = document.getElementById("mpViewLinhaTempo");
        const mpViewCards = document.getElementById("mpViewCards");
        const mpConfigLinhaTempo = document.getElementById("mpConfigLinhaTempo");
        const mpConfigCards = document.getElementById("mpConfigCards");
        const btnMpEstiloLinhaTempo = document.getElementById("btnMpEstiloLinhaTempo");
        const btnMpEstiloCards = document.getElementById("btnMpEstiloCards");

        if (btnMpEstiloLinhaTempo && btnMpEstiloCards) {
            btnMpEstiloLinhaTempo.classList.toggle("active", slide.mp_estilo === 'linha_tempo');
            btnMpEstiloCards.classList.toggle("active", slide.mp_estilo === 'cards');
        }

        // Respeita sempre a cor/imagem de fundo escolhida pelo usuário em Fundo do Slide
        const bgHex = slide.corFundo || "#ffffff";
        const bodyBgImg = slide.bgGeral || slide.bgCapa || "";
        const filtro = slide.filtroFundo || "nenhum";
        const isDarkBg = isDarkBgSurface(bgHex, bodyBgImg, filtro);
        const useTransparentBody = !!bodyBgImg || isLightFilter(filtro);
        const surface = document.getElementById("activeSlideSurface");
        if (surface) {
            surface.style.backgroundColor = bgHex;
        }

        if (mpViewLinhaTempo && mpViewCards) {
            mpViewLinhaTempo.style.background = useTransparentBody ? "transparent" : bgHex;
            mpViewCards.style.background = useTransparentBody ? "transparent" : bgHex;

            if (slide.mp_estilo === 'linha_tempo') {
                mpViewLinhaTempo.style.display = "flex";
                mpViewCards.style.display = "none";
            } else {
                mpViewLinhaTempo.style.display = "none";
                mpViewCards.style.display = "flex";
            }
            // Mantém os inputs de quantidade (1..5) e pontos acessíveis em ambos os estilos
            if (mpConfigLinhaTempo) mpConfigLinhaTempo.style.display = "block";
            if (mpConfigCards) mpConfigCards.style.display = "none";
        }

        // Sincroniza inputs do painel lateral (1 a 5)
        for (let i = 1; i <= 5; i++) {
            const inTit = document.getElementById(`inputPilar${i}Titulo`);
            const inTxt = document.getElementById(`inputPilar${i}Texto`);
            const box = document.getElementById(`mpBoxPonto${i}`);
            if (inTit) inTit.value = slide[`pilar_${i}_titulo`] || "";
            if (inTxt) inTxt.value = slide[`pilar_${i}_texto`] || "";
            if (box) box.style.display = (i <= slide.mp_qtd_itens) ? "block" : "none";
        }

        const inputMpFonte = document.getElementById("inputMpFonte");
        if (inputMpFonte) inputMpFonte.value = slide.mp_fonte || "";
        const selectMpQtdItens = document.getElementById("selectMpQtdItens");
        if (selectMpQtdItens) selectMpQtdItens.value = String(slide.mp_qtd_itens);
        const chkMpFaixaNitida = document.getElementById("chkMpFaixaNitida");
        if (chkMpFaixaNitida) chkMpFaixaNitida.checked = !!slide.mpFaixaNitida;

        // Sync icon selects
        document.querySelectorAll(".select-mp-icone").forEach(sel => {
            const idx = parseInt(sel.getAttribute("data-idx"), 10);
            if (slide.mp_icones && slide.mp_icones[idx]) {
                sel.value = slide.mp_icones[idx];
            }
        });

        // Faixa lateral opcional (suporta imagem OU cor sólida escolhida por zona)
        const mpBgWrap = document.getElementById("mpBgImageWrapper");
        const mpBgImage = document.getElementById("mpBgImage");
        const mpBgOverlay = document.getElementById("mpBgOverlay");
        if (mpBgWrap && mpBgImage) {
            const fadeDir = (slide.posImagem === "middle-right") ? "to left" : "to right";
            const isNitida = !!slide.mpFaixaNitida;
            mpBgWrap.classList.toggle("mp-faixa-nitida", isNitida);
            mpBgWrap.style.width = isNitida ? "36%" : "38%";
            if (slide.mp_imagem) {
                mpBgWrap.style.display = "block";
                mpBgWrap.style.background = slide.mpLateralCor || "transparent";
                mpBgImage.src = slide.mp_imagem;
                mpBgImage.style.display = "block";
                if (isNitida) {
                    mpBgImage.style.opacity = "0.92";
                    if (mpBgOverlay) {
                        mpBgOverlay.style.background = isDarkBg
                            ? "rgba(8, 28, 58, 0.34)"
                            : "rgba(255, 255, 255, 0.24)";
                    }
                } else {
                    mpBgImage.style.opacity = isDarkBg ? "0.48" : "0.28";
                    if (mpBgOverlay) {
                        const edgeColor = useTransparentBody ? "transparent" : bgHex;
                        mpBgOverlay.style.background = isDarkBg
                            ? `linear-gradient(${fadeDir}, rgba(8, 16, 38, 0.12) 0%, rgba(8, 16, 38, 0.58) 65%, ${edgeColor} 100%)`
                            : `linear-gradient(${fadeDir}, rgba(255, 255, 255, 0.16) 0%, rgba(255, 255, 255, 0.72) 68%, ${edgeColor} 100%)`;
                    }
                }
            } else if (slide.mpLateralCor) {
                mpBgWrap.style.display = "block";
                mpBgWrap.style.background = slide.mpLateralCor;
                mpBgImage.src = "";
                mpBgImage.style.display = "none";
                if (mpBgOverlay) {
                    if (isNitida) {
                        mpBgOverlay.style.background = "none";
                    } else {
                        const edgeColor = useTransparentBody ? "transparent" : bgHex;
                        mpBgOverlay.style.background = `linear-gradient(${fadeDir}, rgba(0,0,0,0) 0%, rgba(0,0,0,0) 76%, ${edgeColor} 100%)`;
                    }
                }
            } else {
                mpBgWrap.style.display = "none";
                mpBgWrap.style.background = "transparent";
            }
        }

        const previewMpFonte = document.getElementById("previewMpFonte");
        if (previewMpFonte) {
            previewMpFonte.textContent = slide.mp_fonte || "";
            previewMpFonte.style.color = isDarkBg ? "rgba(255, 255, 255, 0.62)" : "#64748b";
        }
        const mpOdsBannerTitle = document.getElementById("mpOdsBannerTitle");
        if (mpOdsBannerTitle) {
            mpOdsBannerTitle.style.color = isDarkBg ? "rgba(255, 255, 255, 0.82)" : "#475569";
        }

        // Renderiza logos com contraste automático ao fundo atual
        const mpLogosContainers = document.querySelectorAll(".mp-logos-container");
        const logosHtml = buildLogosHtml(slide, false);
        mpLogosContainers.forEach(container => {
            container.innerHTML = logosHtml;
            container.style.display = logosHtml ? "flex" : "none";
        });

        // Renderiza pontos na Linha Conectada (1..5) e nos Cards (1..5)
        renderMpTimelineItems(slide, isDarkBg);
        renderMpCards(slide, isDarkBg);
        renderMpOdsBadges(slide);

        updatePreviewTexts();
        if (typeof applySlideGridPositions === "function") {
            applySlideGridPositions(slide);
        }
        if (typeof syncPosicaoGridUI === "function") {
            syncPosicaoGridUI(slide);
        }
    }

    function renderMpTimelineItems(slide, isDarkBg = false) {
        const container = document.getElementById("mpTimelineItemsRow");
        const lineEl = document.getElementById("mpTimelineLine");
        if (!container) return;

        const qtd = Math.min(Math.max(parseInt(slide.mp_qtd_itens, 10) || 3, 1), 5);
        const icones = slide.mp_icones || ['bi-person-fill', 'bi-globe2', 'bi-currency-dollar', 'bi-heart-fill', 'bi-award-fill'];

        const lineColor = isDarkBg ? "rgba(255, 255, 255, 0.75)" : "#94a3b8";
        const lineSpanMap = { 2: "20%", 3: "11%", 4: "6%", 5: "3.2cqw" };
        const sideInset = lineSpanMap[qtd] || "6cqw";

        // Oculta a linha pontilhada quando há apenas 1 ponto; adapta cor e terminadores ao tema Light/Dark
        if (lineEl) {
            lineEl.style.display = qtd > 1 ? "block" : "none";
            lineEl.style.top = "2.2cqw";
            lineEl.style.left = sideInset;
            lineEl.style.right = sideInset;
            lineEl.style.borderTop = isDarkBg
                ? "1.5px dashed rgba(255, 255, 255, 0.55)"
                : "2px dashed #cbd5e1";
            lineEl.style.setProperty("--mp-line-color", lineColor);
        }

        container.style.gap = qtd === 2 ? "3.5cqw" : (qtd === 5 ? "1.05cqw" : "1.6cqw");

        const circleBg = isDarkBg ? "#ffffff" : "#eff6ff";
        const circleColor = isDarkBg ? "#0b082e" : "#0052ff";
        const circleBorder = isDarkBg ? "2px solid #ffffff" : "2px solid #0052ff";
        const titleColor = isDarkBg ? "#ffffff" : "#0f2454";
        const valColor = isDarkBg ? "rgba(255, 255, 255, 0.85)" : "#475569";
        const itemMaxWidth = qtd === 1 ? "52%" : (qtd === 2 ? "34%" : "none");

        let html = '';
        for (let i = 1; i <= qtd; i++) {
            const titulo = slide[`pilar_${i}_titulo`] || `Ponto ${i}`;
            const valor = slide[`pilar_${i}_texto`] || `Descrição do ponto ${i}`;
            const icon = icones[i - 1] || 'bi-star-fill';
            html += `
                <div class="mp-timeline-item" style="display: flex; flex-direction: column; align-items: center; text-align: center; flex: 1; max-width: ${itemMaxWidth}; min-width: 0;">
                    <div class="mp-timeline-circle" style="width: 4.4cqw; height: 4.4cqw; border-radius: 50%; background: ${circleBg}; color: ${circleColor}; border: ${circleBorder}; display: flex; align-items: center; justify-content: center; font-size: 1.9cqw; box-shadow: 0 4px 14px rgba(15, 23, 42, 0.18); margin-bottom: 0.85cqw; transition: transform 0.2s ease;">
                        <i class="bi ${escapeHtml(icon)}"></i>
                    </div>
                    <div class="mp-item-title" style="font-size: 1.15cqw; font-weight: 700; color: ${titleColor}; line-height: 1.25; margin-bottom: 0.3cqw; white-space: normal; word-break: break-word;">${escapeHtml(titulo)}</div>
                    <div class="mp-item-value" style="font-size: 1.02cqw; font-weight: 500; color: ${valColor}; line-height: 1.3; white-space: normal; word-break: break-word;">${escapeHtml(valor)}</div>
                </div>
            `;
        }
        container.innerHTML = html;
    }

    function renderMpCards(slide, isDarkBg = false) {
        const grid = document.getElementById("mpCardsGrid");
        if (!grid) return;

        const qtd = Math.min(Math.max(parseInt(slide.mp_qtd_itens, 10) || 3, 1), 5);
        const cols = qtd <= 3 ? qtd : (qtd === 4 ? 2 : 3);
        grid.style.gridTemplateColumns = `repeat(${cols}, 1fr)`;

        const cardBg = isDarkBg ? "rgba(255, 255, 255, 0.08)" : "rgba(255, 255, 255, 0.96)";
        const cardBorder = isDarkBg ? "1.5px solid rgba(255, 255, 255, 0.16)" : "1.5px solid #e2e8f0";
        const titleColor = isDarkBg ? "#ffffff" : "#0f172a";
        const textColor = isDarkBg ? "rgba(255, 255, 255, 0.82)" : "#475569";

        let html = '';
        for (let i = 1; i <= qtd; i++) {
            const titulo = slide[`pilar_${i}_titulo`] || `Ponto ${i}`;
            const texto = slide[`pilar_${i}_texto`] || `Descrição do ponto ${i}`;
            html += `
                <div class="mp-card" style="background: ${cardBg}; border: ${cardBorder}; border-radius: 1.2cqw; padding: 1.4cqw; display: flex; flex-direction: column; box-shadow: 0 4px 12px rgba(15, 23, 42, 0.04);">
                    <div class="mp-badge" style="width: 2.5cqw; height: 2.5cqw; border-radius: 0.75cqw; background: #eff6ff; color: #0052ff; display: flex; align-items: center; justify-content: center; font-weight: 800; font-size: 1.2cqw; margin-bottom: 0.9cqw; border: 1px solid #bfdbfe;">${i}</div>
                    <h3 class="preview-pilar-${i}-titulo" style="font-size: 1.3cqw; font-weight: 700; color: ${titleColor}; margin: 0 0 0.5cqw 0; line-height: 1.25;">${escapeHtml(titulo)}</h3>
                    <p class="preview-pilar-${i}-texto" style="font-size: 1.0cqw; color: ${textColor}; line-height: 1.4; margin: 0; flex: 1; word-break: break-word;">${escapeHtml(texto)}</p>
                </div>
            `;
        }
        grid.innerHTML = html;
    }

    function renderMpOdsBadges(slide) {
        const banner = document.getElementById("mpOdsBanner");
        const row = document.getElementById("mpOdsBadgesRow");
        if (!row) return;

        const nums = (slide.ods && Array.isArray(slide.odsNums))
            ? [...new Set(slide.odsNums.map(v => String(v || "").trim()).filter(Boolean))]
            : [];

        if (banner) {
            banner.style.display = nums.length > 0 ? "flex" : "none";
        }
        if (nums.length === 0) {
            row.classList.remove("ods-grid-compact");
            row.style.gridTemplateColumns = "";
            row.innerHTML = "";
            return;
        }

        const isCompactOds = nums.length >= 8;
        row.classList.toggle("ods-grid-compact", isCompactOds);
        if (isCompactOds) {
            const totalTiles = nums.length + 1;
            const cols = Math.min(Math.ceil(totalTiles / 2), 9);
            row.style.gridTemplateColumns = `repeat(${cols}, auto)`;
        } else {
            row.style.gridTemplateColumns = "";
        }

        let html = `
            <div class="mp-ods-onu-tile" style="width: 2.5cqw; height: 2.5cqw; background: #00689D; color: #fff; border-radius: 0.3cqw; display: flex; flex-direction: column; align-items: center; justify-content: center; font-size: 0.42cqw; font-weight: 900; line-height: 1.05; padding: 0.2cqw; text-align: center; margin-right: ${isCompactOds ? '0' : '2px'}; flex-shrink: 0;">
                <span>OBJETIVOS</span>
                <span style="font-size: 0.34cqw;">ONU BR</span>
            </div>
        `;
        nums.forEach(num => {
            const opt = obterOdsCatalogo(num);
            if (!opt || !opt.num) return;
            const imgSrc = obterUrlImagemOds(opt.num);
            const fallbackSvg = `/static/img/ods/${opt.num}.svg`;
            html += `
                <div class="ods-official-tile" style="width: 2.5cqw; height: 2.5cqw; background: ${opt.color};" title="ODS ${opt.num} — ${escapeHtml(opt.label)}">
                    <img src="${escapeHtml(imgSrc)}" alt="ODS ${opt.num}" onerror="if(!this.dataset.fb){this.dataset.fb='1';this.src='${fallbackSvg}';}else{this.remove(); this.parentElement.innerHTML='<span style=&quot;font-size:0.95cqw;font-weight:900;color:#fff;&quot;>${opt.num}</span>';}">
                </div>
            `;
        });
        row.innerHTML = html;
    }

    // --- EVENT LISTENERS DO TEMPLATE MÓDULOS E PILARES (1 A 5 PONTOS) ---
    document.querySelectorAll(".btn-mp-estilo").forEach(btn => {
        btn.addEventListener("click", () => {
            const slide = slides.find(s => s.id === activeSlideId);
            if (!slide) return;
            slide.mp_estilo = btn.dataset.estilo || "linha_tempo";
            syncPilaresSlide(slide);
            updateSlotsVisibility();
            updateActiveThumbnail();
        });
    });

    const selectMpQtdItensEl = document.getElementById("selectMpQtdItens");
    if (selectMpQtdItensEl) {
        selectMpQtdItensEl.addEventListener("change", (e) => {
            const slide = slides.find(s => s.id === activeSlideId);
            if (!slide) return;
            const qtd = Math.min(Math.max(parseInt(e.target.value, 10) || 3, 1), 5);
            slide.mp_qtd_itens = qtd;
            syncPilaresSlide(slide);
            updateActiveThumbnail();
        });
    }

    for (let i = 1; i <= 5; i++) {
        const inTit = document.getElementById(`inputPilar${i}Titulo`);
        const inTxt = document.getElementById(`inputPilar${i}Texto`);
        if (inTit) {
            inTit.addEventListener("input", (e) => {
                const slide = slides.find(s => s.id === activeSlideId);
                if (!slide) return;
                slide[`pilar_${i}_titulo`] = e.target.value;
                const isDarkBg = isDarkBgSurface(slide.corFundo || "#ffffff", slide.bgGeral || slide.bgCapa || "", slide.filtroFundo || "nenhum");
                renderMpTimelineItems(slide, isDarkBg);
                renderMpCards(slide, isDarkBg);
                updateActiveThumbnail();
            });
        }
        if (inTxt) {
            inTxt.addEventListener("input", (e) => {
                const slide = slides.find(s => s.id === activeSlideId);
                if (!slide) return;
                slide[`pilar_${i}_texto`] = e.target.value;
                const isDarkBg = isDarkBgSurface(slide.corFundo || "#ffffff", slide.bgGeral || slide.bgCapa || "", slide.filtroFundo || "nenhum");
                renderMpTimelineItems(slide, isDarkBg);
                renderMpCards(slide, isDarkBg);
                updateActiveThumbnail();
            });
        }
    }

    document.querySelectorAll(".select-mp-icone").forEach(sel => {
        sel.addEventListener("change", (e) => {
            const slide = slides.find(s => s.id === activeSlideId);
            if (!slide) return;
            const idx = parseInt(sel.getAttribute("data-idx"), 10);
            if (!Array.isArray(slide.mp_icones) || slide.mp_icones.length < 5) {
                slide.mp_icones = ['bi-person-fill', 'bi-globe2', 'bi-currency-dollar', 'bi-heart-fill', 'bi-award-fill'];
            }
            if (!isNaN(idx)) {
                slide.mp_icones[idx] = e.target.value;
                const isDarkBg = isDarkBgSurface(slide.corFundo || "#ffffff", slide.bgGeral || slide.bgCapa || "", slide.filtroFundo || "nenhum");
                renderMpTimelineItems(slide, isDarkBg);
                updateActiveThumbnail();
            }
        });
    });

    const inputMpFonteEl = document.getElementById("inputMpFonte");
    if (inputMpFonteEl) {
        inputMpFonteEl.addEventListener("input", (e) => {
            const slide = slides.find(s => s.id === activeSlideId);
            if (!slide) return;
            slide.mp_fonte = e.target.value;
            const prev = document.getElementById("previewMpFonte");
            if (prev) prev.textContent = slide.mp_fonte;
        });
    }

    const btnUploadMpImagemEl = document.getElementById("btnUploadMpImagem");
    const inputUploadMpImagemEl = document.getElementById("inputUploadMpImagem");
    if (btnUploadMpImagemEl && inputUploadMpImagemEl) {
        btnUploadMpImagemEl.addEventListener("click", () => inputUploadMpImagemEl.click());
        inputUploadMpImagemEl.addEventListener("change", (e) => {
            const file = e.target.files && e.target.files[0];
            if (!file) return;
            const reader = new FileReader();
            reader.onload = (ev) => {
                const slide = slides.find(s => s.id === activeSlideId);
                if (!slide) return;
                slide.mp_imagem = ev.target.result;
                syncPilaresSlide(slide);
                updateActiveThumbnail();
            };
            reader.readAsDataURL(file);
        });
    }

    const btnCarregarDadosCanvaEl = document.getElementById("btnCarregarDadosCanva");
    if (btnCarregarDadosCanvaEl) {
        btnCarregarDadosCanvaEl.addEventListener("click", () => {
            const slide = slides.find(s => s.id === activeSlideId);
            if (!slide) return;
            slide.mp_estilo = "linha_tempo";
            slide.mp_qtd_itens = 5;
            slide.titulo = "DADOS GERAIS";
            slide.subtitulo = "Barueri é um dos principais polos empresariais do Estado de São Paulo. Situada na região oeste da Grande São Paulo, com acesso principal pela rodovia Castello Branco, a 26 quilômetros da capital São Paulo.";
            slide.pilar_1_titulo = "População¹";
            slide.pilar_1_texto = "297 Mil pessoas";
            slide.pilar_2_titulo = "Área¹";
            slide.pilar_2_texto = "65,701 km²";
            slide.pilar_3_titulo = "15º PIB do País²";
            slide.pilar_3_texto = "R$ 58 Bilhões";
            slide.pilar_4_titulo = "IDHM³";
            slide.pilar_4_texto = "0,786 Alto";
            slide.pilar_5_titulo = "FIRJAN";
            slide.pilar_5_texto = "0,8529 42º do Estado";
            slide.mp_icones = ['bi-person-fill', 'bi-globe2', 'bi-currency-dollar', 'bi-heart-fill', 'bi-award-fill'];
            slide.mp_fonte = "¹Fonte: IBGE. ²Fonte: SEADE - PIB Per Capita. ³Fonte: Atlas do Desenvolvimento Humano no Brasil.";
            slide.ods = true;
            slide.odsNums = ["9", "11", "12", "16", "17"];
            if (inputTitulo) inputTitulo.value = slide.titulo;
            if (inputSubtitulo) inputSubtitulo.value = slide.subtitulo;
            syncPilaresSlide(slide);
            updateSlotsVisibility();
            updateActiveThumbnail();
        });
    }

    const chkMpFaixaNitidaEl = document.getElementById("chkMpFaixaNitida");
    if (chkMpFaixaNitidaEl) {
        chkMpFaixaNitidaEl.addEventListener("change", (e) => {
            const slide = slides.find(s => s.id === activeSlideId);
            if (!slide) return;
            slide.mpFaixaNitida = !!e.target.checked;
            syncPilaresSlide(slide);
            updateActiveThumbnail();
        });
    }

    function escapeHtml(str) {
        if (!str) return '';
        return String(str)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#039;');
    }

    function isDarkHexColor(hex) {
        if (!hex || typeof hex !== "string") return false;
        const clean = hex.trim().replace("#", "");
        if (clean.length !== 3 && clean.length !== 6) return false;
        const full = clean.length === 3 ? clean.split("").map(c => c + c).join("") : clean;
        const r = parseInt(full.slice(0, 2), 16);
        const g = parseInt(full.slice(2, 4), 16);
        const b = parseInt(full.slice(4, 6), 16);
        if (isNaN(r) || isNaN(g) || isNaN(b)) return false;
        const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
        return lum < 0.45;
    }

    function isLightFilter(filtro) {
        return filtro === "clarear_50" || filtro === "clarear_75";
    }

    function isDarkFilter(filtro) {
        return filtro === "escurecer_25" || filtro === "escurecer_50" || filtro === "escurecer_75" || filtro === "escurecer_borrar" || filtro === "escurecer";
    }

    function isDarkBgSurface(corFundo, bgUrl, filtro) {
        if (isLightFilter(filtro)) return false;
        return isDarkHexColor(corFundo) || (!!bgUrl && filtro !== "nenhum" && filtro !== "borrar") || isDarkFilter(filtro);
    }

    function buildLogosHtml(slide, isMini = false, logosOverride = null) {
        const logos = Array.isArray(logosOverride) ? logosOverride : (slide.logos || ["barueri"]);
        if (logos.length === 0) return "";

        const forceLightCard = (slide.template === "video");
        const posLogosEfetivo = slide.posLogos || (slide.template === "video" ? "bottom-right" : (slide.template === "encerramento" ? "bottom-center" : (slide.template === "imagem_texto" && slide.itLayout !== "lado" ? "top-right" : "top-left")));
        const logosNoTopo = posLogosEfetivo.startsWith("top-");
        const filtro = slide.filtroFundo || "nenhum";
        let hasBg = false;
        if (!forceLightCard) {
            if (slide.template === "premios_marcos" && logosNoTopo) {
                // Logos ficam sobre a faixa superior de Prêmios: contraste segue a faixa
                hasBg = !!(slide.premiosHeaderImg) || !slide.premiosHeaderCor || isDarkHexColor(slide.premiosHeaderCor);
            } else if (slide.template === "mapa" && logosNoTopo) {
                // Logos ficam sobre a faixa superior de Mapa: contraste segue a faixa (padrão claro)
                hasBg = !!(slide.mapaHeaderImg) || (!!slide.mapaHeaderCor && isDarkHexColor(slide.mapaHeaderCor));
            } else if (slide.template === "imagem_texto" && slide.itLayout !== "lado" && logosNoTopo && ((posLogosEfetivo === "top-left" && slide.posImagem !== "middle-right") || (posLogosEfetivo === "top-right" && slide.posImagem === "middle-right"))) {
                hasBg = !!(slide.itFaixaImg) || (!!slide.itFaixaCor && isDarkHexColor(slide.itFaixaCor)) || isDarkBgSurface(slide.corFundo, slide.bgGeral || slide.bgCapa, filtro);
            } else if (isLightFilter(filtro)) {
                hasBg = false;
            } else {
                hasBg = !!(slide.bgGeral || slide.bgCapa) || isDarkHexColor(slide.corFundo) || isDarkFilter(filtro);
            }
        }
        const textColor = hasBg ? '#ffffff' : '#0f172a';
        const barueriColor = hasBg ? '#ffffff' : '#0284c7';

        // Contagem efetiva de logos ativas para encolher proporcionalmente e nunca invadir o título
        const activeCount = logos.filter(l => l !== 'custom' || !!slide.customLogoImg).length;
        const scaleMap = { 1: 0.90, 2: 0.78, 3: 0.66, 4: 0.56 };
        const f = activeCount <= 4 ? (scaleMap[activeCount] || 0.90) : 0.48;
        const sz = (base) => `${(base * f).toFixed(2)}cqw`;

        let html = `<div class="slide-logos-row" data-logo-count="${activeCount}" style="display:flex; align-items:center; gap:${isMini ? '5px' : sz(1.6)}; flex-wrap:nowrap; white-space:nowrap; margin-bottom:${isMini ? '2px' : '0'};">`;

        const renderLogoImgTile = (imgUrl, altNome) => {
            if (isMini) {
                return `<div style="display:flex; align-items:center; flex-shrink:0;"><img src="${escapeHtml(imgUrl)}" alt="${escapeHtml(altNome)}" style="height:8px; max-width:22px; object-fit:contain; border-radius:1px;"></div>`;
            }
            return `<div style="display:flex; align-items:center; flex-shrink:0;"><img src="${escapeHtml(imgUrl)}" alt="${escapeHtml(altNome)}" style="height:${sz(3.5)}; max-width:${sz(11.5)}; object-fit:contain; border-radius:0.35cqw;"></div>`;
        };

        logos.forEach(cod => {
            if (cod === 'custom') return;
            const cat = obterLogoCatalogo(cod);
            const imgCadastrada = cat && cat.imagem_url ? cat.imagem_url.trim() : "";

            if (cod === 'barueri') {
                const srcBarueri = imgCadastrada || "/static/img/logo-barueri.jpeg";
                if (isMini) {
                    html += `
                    <div style="display:flex; align-items:center; gap:2px; flex-shrink:0;">
                        <img src="${escapeHtml(srcBarueri)}" style="width:6px; height:6px; object-fit:contain; border-radius:1px;">
                        <div style="display:flex; flex-direction:column; line-height:1;">
                            <span style="font-size:2px; font-weight:600; color:${textColor};">Prefeitura de</span>
                            <span style="font-size:3.5px; font-weight:700; color:${barueriColor};">Barueri</span>
                        </div>
                    </div>`;
                } else {
                    html += `
                    <div style="display:flex; align-items:center; gap:${sz(0.7)}; flex-shrink:0;">
                        <img src="${escapeHtml(srcBarueri)}" style="width:${sz(3.6)}; height:${sz(3.6)}; object-fit:contain; border-radius:0.4cqw;">
                        <div style="display:flex; flex-direction:column; line-height:1.05;">
                            <span style="font-size:${sz(1.05)}; font-weight:600; color:${textColor}; text-transform:uppercase; letter-spacing:0.02em;">Prefeitura de</span>
                            <span style="font-size:${sz(1.85)}; font-weight:800; color:${barueriColor}; text-transform:uppercase;">Barueri</span>
                        </div>
                    </div>`;
                }
            } else if (imgCadastrada) {
                html += renderLogoImgTile(imgCadastrada, cat.nome || cod);
            } else if (cod === 'sit') {
                html += `
                <div style="display:flex; flex-direction:column; line-height:1.05; text-align:right; flex-shrink:0;">
                    <span style="font-size:${isMini ? '2px' : sz(0.95)}; font-weight:700; color:${textColor}; opacity:0.9;">SECRETARIA DE</span>
                    <span style="font-size:${isMini ? '2.5px' : sz(1.25)}; font-weight:900; color:${textColor};">INOVAÇÃO E</span>
                    <span style="font-size:${isMini ? '2px' : sz(1.1)}; font-weight:800; color:${textColor};">TECNOLOGIA</span>
                </div>`;
            } else if (cod === 'inovacao') {
                html += `
                <div style="display:flex; align-items:center; gap:${isMini ? '1px' : sz(0.45)}; flex-shrink:0;">
                    <i class="bi bi-cpu" style="font-size:${isMini ? '5px' : sz(2.5)}; color:${textColor};"></i>
                    <div style="display:flex; flex-direction:column; line-height:1.02;">
                        <span style="font-size:${isMini ? '3px' : sz(1.55)}; font-weight:900; color:${textColor};">INOVAÇÃO</span>
                        <span style="font-size:${isMini ? '2px' : sz(0.92)}; font-weight:600; color:${textColor}; letter-spacing:0.06em;">BARUERI</span>
                    </div>
                </div>`;
            } else if (cod === 'tv') {
                html += `
                <div style="display:flex; align-items:center; gap:${isMini ? '1px' : sz(0.45)}; flex-shrink:0;">
                    <i class="bi bi-play-btn" style="font-size:${isMini ? '5px' : sz(2.5)}; color:${textColor};"></i>
                    <span style="font-size:${isMini ? '3px' : sz(1.45)}; font-weight:900; color:${textColor}; line-height:1;">TV INOVAÇÃO</span>
                </div>`;
            } else if (cod === 'onu') {
                html += `
                <div style="display:flex; align-items:center; gap:${isMini ? '1px' : sz(0.45)}; flex-shrink:0;">
                    <i class="bi bi-globe-americas" style="font-size:${isMini ? '5px' : sz(2.5)}; color:${textColor};"></i>
                    <div style="display:flex; flex-direction:column; line-height:1.05;">
                        <span style="font-size:${isMini ? '2px' : sz(0.9)}; font-weight:600; color:${textColor};">Projetos alinhados</span>
                        <span style="font-size:${isMini ? '3px' : sz(1.45)}; font-weight:900; color:${textColor};">ONU BR</span>
                    </div>
                </div>`;
            } else if (cat) {
                html += `
                <div style="display:flex; align-items:center; gap:${isMini ? '1px' : sz(0.45)}; flex-shrink:0;">
                    <i class="bi ${escapeHtml(cat.icone || 'bi-patch-check-fill')}" style="font-size:${isMini ? '5px' : sz(2.2)}; color:${textColor};"></i>
                    <span style="font-size:${isMini ? '2.5px' : sz(1.2)}; font-weight:800; color:${textColor}; line-height:1;">${escapeHtml(cat.nome)}</span>
                </div>`;
            }
        });
        if (logos.includes('custom') && slide.customLogoImg) {
            html += `
            <div style="display:flex; align-items:center; flex-shrink:0;">
                <img src="${slide.customLogoImg}" style="height:${isMini ? '6px' : sz(3.4)}; max-width:${isMini ? '15px' : sz(11)}; object-fit:contain;">
            </div>`;
        }

        html += `</div>`;
        return html;
    }

    function renderMiniSlidePreview(slide) {
        const tpl = slide.template || 'capa';
        const title = escapeHtml(slide.titulo || '');
        const subtitle = escapeHtml(slide.subtitulo || '');

        let odsBadge = '';
        const odsClean = (slide.ods && Array.isArray(slide.odsNums))
            ? [...new Set(slide.odsNums.map(v => String(v || "").trim()).filter(Boolean))]
            : [];
        if (odsClean.length > 0) {
            const isCompactThumb = odsClean.length >= 8;
            const thumbCols = isCompactThumb ? Math.min(Math.ceil(odsClean.length / 2), 9) : 2;
            const thumbTileSz = isCompactThumb ? '5px' : '9px';
            odsBadge = `<div class="${isCompactThumb ? 'ods-grid-compact' : ''}" style="position:absolute; top:4px; right:6px; display: grid; grid-template-columns: repeat(${thumbCols}, auto); gap: 1px; z-index: 2;">`;
            odsBadge += odsClean.map(num => {
                const opt = obterOdsCatalogo(num);
                if(!opt || !opt.num) return '';
                const imgSrc = obterUrlImagemOds(opt.num);
                const fallbackSvg = `/static/img/ods/${opt.num}.svg`;
                return `<div style="width:${thumbTileSz}; height:${thumbTileSz}; background:${opt.color}; border-radius:1.5px; overflow:hidden; display:flex; align-items:center; justify-content:center; flex-shrink:0;"><img src="${escapeHtml(imgSrc)}" alt="ODS ${opt.num}" style="width:100%; height:100%; object-fit:cover; display:block;" onerror="if(!this.dataset.fb){this.dataset.fb='1';this.src='${fallbackSvg}';}else{this.remove();}"></div>`;
            }).join('');
            odsBadge += `</div>`;
        }

        const qrBadge = slide.qr ? `
            <div style="position: absolute; bottom: 2px; right: 2px; width: 10px; height: 10px; background: #fff; border: 0.5px solid #cbd5e1; border-radius: 1px; display: flex; align-items: center; justify-content: center; font-size: 6px; color: #0f172a; z-index: 2; line-height: 1; overflow:hidden; padding: 0.5px;">
                ${(slide.qrLink && slide.qrLink.trim() !== '') ? `<img src="https://api.qrserver.com/v1/create-qr-code/?size=50x50&data=${encodeURIComponent(slide.qrLink)}" style="width:100%; height:100%; object-fit:contain;">` : `<i class="bi bi-qr-code" style="font-size: 6px;"></i>`}
            </div>` : '';

        const bgMiniUrl = slide.bgGeral || slide.bgCapa || '';
        const globalBgStyle = bgMiniUrl ? `background: url(${bgMiniUrl}) center/cover no-repeat;` : `background: ${slide.corFundo || '#ffffff'};`;
        const hasBgImg = !!bgMiniUrl;
        const filtroMini = slide.filtroFundo || 'nenhum';
        const isLightMini = isLightFilter(filtroMini);
        const isDarkMini = isDarkBgSurface(slide.corFundo, bgMiniUrl, filtroMini);
        const miniOverlayHtml = (filtroMini === 'clarear_50')
            ? '<div style="position:absolute; inset:0; background:rgba(255,255,255,0.55); z-index:0;"></div>'
            : ((filtroMini === 'clarear_75')
                ? '<div style="position:absolute; inset:0; background:rgba(255,255,255,0.78); z-index:0;"></div>'
                : (hasBgImg ? '<div style="position:absolute; inset:0; background:rgba(0,0,0,0.35); z-index:0;"></div>' : ''));

        if (tpl === 'capa') {
            const defaultTextColor = isDarkMini ? '#ffffff' : '#0f172a';
            const defaultSubColor = isDarkMini ? 'rgba(255,255,255,0.85)' : '#64748b';
            const textColor = slide.corTitulo || defaultTextColor;
            const subColor = slide.corSubtitulo || defaultSubColor;
            const titleSize = slide.tamanhoTitulo ? (slide.tamanhoTitulo * 1.5) + 'px' : '7px';
            const subSize = slide.tamanhoSubtitulo ? (slide.tamanhoSubtitulo * 1.5) + 'px' : '4.5px';
            const isDivisorMini = (slide.capaTipo === 'divisor');
            const kickerTxt = !isDivisorMini ? escapeHtml((slide.capaKicker || '').trim()) : '';
            const destaqueTxt = !isDivisorMini ? escapeHtml((slide.capaDestaque || '').trim()) : '';

            const logoHtml = buildLogosHtml(slide, true);
            const iconeDivisorVal = (slide.capaDivisorIcone || 'bi-lightbulb').trim();
            const cleanDivisorIcon = iconeDivisorVal.startsWith('img::')
                ? iconeDivisorVal.slice(5)
                : (iconeDivisorVal.startsWith('cls::') ? iconeDivisorVal.slice(5) : iconeDivisorVal);
            const isDivisorImg = cleanDivisorIcon.startsWith('http') || cleanDivisorIcon.startsWith('/') || cleanDivisorIcon.startsWith('data:');
            const divisorMiniIconHtml = (isDivisorImg && cleanDivisorIcon)
                ? `<img src="${escapeHtml(cleanDivisorIcon)}" alt="" style="width:5px; height:5px; object-fit:contain; display:block;">`
                : `<i class="bi ${escapeHtml((cleanDivisorIcon || 'bi-lightbulb').replace(/[^a-zA-Z0-9_-]/g, '') || 'bi-lightbulb')}"></i>`;
            const divisorMiniBar = isDivisorMini ? `
                <div style="position:absolute; left:0; right:0; bottom:0; height:4px; display:grid; grid-template-columns:repeat(6,1fr); align-items:end; z-index:2;">
                    <span style="height:4px; background:#f68b2c;"></span>
                    <span style="height:8px; background:#4a82c4; display:flex; align-items:center; justify-content:center; color:#fff; font-size:4.5px;">${divisorMiniIconHtml}</span>
                    <span style="height:4px; background:#c8534b;"></span>
                    <span style="height:4px; background:#95be4e;"></span>
                    <span style="height:4px; background:#8c6bb1;"></span>
                    <span style="height:4px; background:#4eb3cf;"></span>
                </div>` : '';
            return `
                <div style="width:100%; height:100%; position:relative; padding: 4px 6px; display:flex; flex-direction:column; justify-content:space-between; ${globalBgStyle} box-sizing: border-box; overflow:hidden;">
                    ${miniOverlayHtml}
                    ${logoHtml}
                    <div style="position:relative; z-index:1; margin-bottom:${isDivisorMini ? '10px' : '2px'}; ${isDivisorMini ? 'text-align:center;' : ''}">
                        ${kickerTxt ? `<div style="font-size:3px; font-weight:800; color:${textColor}; letter-spacing:0.4px; text-transform:uppercase; line-height:1;">${kickerTxt}</div>` : ''}
                        <div style="font-size:${titleSize}; font-weight:800; color:${textColor}; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; line-height:1.1;">${title || 'Capa'}</div>
                        ${subtitle ? `<div style="font-size:${subSize}; color:${subColor}; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; line-height:1.1;">${subtitle}</div>` : ''}
                        ${destaqueTxt ? `<div style="margin-top:2px; padding:1.5px 3px; background:rgba(10,28,58,0.72); color:#fff; font-size:2.6px; border-radius:1.5px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${destaqueTxt}</div>` : ''}
                    </div>
                    ${divisorMiniBar}
                    ${odsBadge}
                    ${qrBadge}
                </div>
            `;
        }

        if (tpl === 'modulos_pilares') {
            const isLinhaTempo = (slide.mp_estilo !== 'cards');
            if (isLinhaTempo) {
                const qtd = parseInt(slide.mp_qtd_itens) || 5;
                const items = [
                    slide.pilar_1_titulo || 'População¹',
                    slide.pilar_2_titulo || 'Área¹',
                    slide.pilar_3_titulo || 'PIB²',
                    slide.pilar_4_titulo || 'IDHM³',
                    slide.pilar_5_titulo || 'FIRJAN'
                ];
                let dotsHtml = '';
                for (let i = 0; i < qtd; i++) {
                    dotsHtml += `
                        <div style="display:flex; flex-direction:column; align-items:center; flex:1; min-width:0;">
                            <div style="width:5.5px; height:5.5px; border-radius:50%; background:#ffffff; box-shadow:0 1px 3px rgba(0,0,0,0.4); margin-bottom:1.5px;"></div>
                            <span style="font-size:2.2px; font-weight:700; color:#ffffff; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; max-width:100%;">${escapeHtml(items[i])}</span>
                        </div>
                    `;
                }
                const whiteLogosMini = buildLogosHtml({ ...slide, corTitulo: '#ffffff' }, true);
                return `
                    <div style="width:100%; height:100%; position:relative; padding:3px 4px; display:flex; flex-direction:column; justify-content:space-between; background:#081026; box-sizing:border-box; overflow:hidden;">
                        <div style="position:absolute; left:0; top:0; bottom:0; width:45%; background:url(https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=400&q=80) center/cover; opacity:0.45;"></div>
                        <div style="position:absolute; inset:0; background:linear-gradient(to right, rgba(8,16,38,0.2) 0%, rgba(8,16,38,0.7) 45%, #081026 65%);"></div>
                        <div style="position:relative; z-index:2; display:flex; justify-content:space-between; align-items:flex-start;">
                            <div>
                                <div style="font-size:5.5px; font-weight:800; color:#ffffff; text-transform:uppercase; line-height:1.1;">${title || 'DADOS GERAIS'}</div>
                                <div style="font-size:2.8px; color:rgba(255,255,255,0.85); line-height:1.1; margin-top:0.5px; display:-webkit-box; -webkit-line-clamp:2; -webkit-box-orient:vertical; overflow:hidden; max-width:55px;">${subtitle || 'Barueri polo empresarial...'}</div>
                            </div>
                            <div style="transform:scale(0.85); transform-origin:top right;">${whiteLogosMini}</div>
                        </div>
                        <div style="position:relative; z-index:2; width:100%; margin:2px 0;">
                            <div style="position:absolute; top:2.8px; left:5px; right:5px; height:0; border-top:0.5px dashed rgba(255,255,255,0.4);"></div>
                            <div style="position:relative; z-index:2; display:flex; justify-content:space-between; align-items:flex-start;">
                                ${dotsHtml}
                            </div>
                        </div>
                        <div style="position:relative; z-index:2; display:flex; justify-content:space-between; align-items:center;">
                            <span style="font-size:2px; color:rgba(255,255,255,0.45); font-style:italic;">¹Fonte: IBGE, SEADE...</span>
                            <div style="display:flex; gap:1px;">
                                <div style="width:3px; height:3px; border-radius:0.5px; background:#fd6925;"></div>
                                <div style="width:3px; height:3px; border-radius:0.5px; background:#fd9d24;"></div>
                                <div style="width:3px; height:3px; border-radius:0.5px; background:#bf8b2e;"></div>
                                <div style="width:3px; height:3px; border-radius:0.5px; background:#00689d;"></div>
                            </div>
                        </div>
                    </div>
                `;
            }

            const logoHtml = buildLogosHtml(slide, true);
            const defaultTextColor = isDarkMini ? '#ffffff' : '#0f172a';
            const defaultSubColor = isDarkMini ? 'rgba(255,255,255,0.85)' : '#64748b';
            const textColor = slide.corTitulo || defaultTextColor;
            const subColor = slide.corSubtitulo || defaultSubColor;
            const titleSize = slide.tamanhoTitulo ? (slide.tamanhoTitulo * 1.5) + 'px' : '5.5px';
            const subSize = slide.tamanhoSubtitulo ? (slide.tamanhoSubtitulo * 1.3) + 'px' : '3.8px';

            const p1 = escapeHtml(slide.pilar_1_titulo || 'Pilar 1');
            const p2 = escapeHtml(slide.pilar_2_titulo || 'Pilar 2');
            const p3 = escapeHtml(slide.pilar_3_titulo || 'Pilar 3');

            return `
                <div style="width:100%; height:100%; position:relative; padding:3px 4px; display:flex; flex-direction:column; justify-content:space-between; ${globalBgStyle} box-sizing:border-box; overflow:hidden;">
                    ${isLightMini ? miniOverlayHtml : (hasBgImg ? '<div style="position:absolute; inset:0; background:rgba(255,255,255,0.7); z-index:0;"></div>' : '')}
                    <div style="position:relative; z-index:1; display:flex; flex-direction:column;">
                        ${logoHtml}
                        <div style="font-size:${titleSize}; font-weight:800; color:${textColor}; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; line-height:1.1;">${title || 'Pilares de Sustentação'}</div>
                        <div style="font-size:${subSize}; color:${subColor}; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; line-height:1.1; margin-top:1px;">${subtitle || 'Diretrizes estratégicas do projeto'}</div>
                    </div>
                    <div style="position:relative; z-index:1; display:grid; grid-template-columns:repeat(3, 1fr); gap:2px; flex:1; margin-top:2px; align-items:stretch;">
                        <div style="background:#f8fafc; border:0.5px solid #e2e8f0; border-top:1.5px solid #0052ff; border-radius:1.5px; padding:1.5px 1px; display:flex; flex-direction:column; justify-content:center; text-align:center;">
                            <span style="font-size:3px; font-weight:800; color:#0052ff; line-height:1;">1</span>
                            <span style="font-size:2.5px; font-weight:700; color:#0f172a; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; margin-top:0.5px;">${p1}</span>
                        </div>
                        <div style="background:#f8fafc; border:0.5px solid #e2e8f0; border-top:1.5px solid #0052ff; border-radius:1.5px; padding:1.5px 1px; display:flex; flex-direction:column; justify-content:center; text-align:center;">
                            <span style="font-size:3px; font-weight:800; color:#0052ff; line-height:1;">2</span>
                            <span style="font-size:2.5px; font-weight:700; color:#0f172a; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; margin-top:0.5px;">${p2}</span>
                        </div>
                        <div style="background:#f8fafc; border:0.5px solid #e2e8f0; border-top:1.5px solid #0052ff; border-radius:1.5px; padding:1.5px 1px; display:flex; flex-direction:column; justify-content:center; text-align:center;">
                            <span style="font-size:3px; font-weight:800; color:#0052ff; line-height:1;">3</span>
                            <span style="font-size:2.5px; font-weight:700; color:#0f172a; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; margin-top:0.5px;">${p3}</span>
                        </div>
                    </div>
                    ${odsBadge}
                    ${qrBadge}
                </div>
            `;
        }

        if (tpl === 'imagem_texto') {
            const imgSrc = slide.imgTexto || 'https://images.unsplash.com/photo-1506744038136-46273834b3fb';
            const isItVideo = (slide.itMidiaTipo === 'video');
            const itParsed = isItVideo ? parseVideoUrl(slide.itVideoUrl || '') : null;
            const isTopo = (slide.itLayout !== 'lado');
            const faixaCor = (slide.itFaixaCor || '').trim();
            const faixaImg = (slide.itFaixaImg || '').trim();
            const defaultTextColor = isDarkMini ? '#ffffff' : '#0f172a';
            const defaultSubColor = isDarkMini ? 'rgba(255,255,255,0.85)' : '#64748b';
            const textColor = slide.corTitulo || defaultTextColor;
            const subColor = slide.corSubtitulo || defaultSubColor;
            const titleSize = slide.tamanhoTitulo ? (slide.tamanhoTitulo * 1.35) + 'px' : '5.5px';
            const subSize = slide.tamanhoSubtitulo ? (slide.tamanhoSubtitulo * 1.4) + 'px' : '4.2px';
            const faixaBgCss = (faixaImg || faixaCor)
                ? `<div style="position:absolute; top:0; bottom:0; ${slide.posImagem === 'middle-right' ? 'right:0;' : 'left:0;'} width:38%; z-index:0; background:${faixaCor || '#0c2e4e'}; overflow:hidden;">${faixaImg ? `<img src="${escapeHtml(faixaImg)}" style="width:100%; height:100%; object-fit:cover; opacity:0.35;">` : ''}</div>`
                : '';

            const mediaBoxHtml = isItVideo
                ? `<div style="width:45%; height:100%; border-radius:2px; overflow:hidden; flex-shrink:0; background:#0b0f19; position:relative; display:flex; align-items:center; justify-content:center;">
                        ${(itParsed && itParsed.type === 'youtube') ? `<img src="https://img.youtube.com/vi/${itParsed.id}/hqdefault.jpg" style="width:100%; height:100%; object-fit:cover; position:absolute; inset:0; opacity:0.78;">` : ''}
                        <div style="position:relative; z-index:2; width:12px; height:12px; border-radius:50%; background:rgba(239,68,68,0.92); color:#fff; display:flex; align-items:center; justify-content:center;"><i class="bi bi-play-fill" style="font-size:7px; margin-left:0.5px;"></i></div>
                   </div>`
                : `<div style="width:45%; height:100%; border-radius:2px; overflow:hidden; flex-shrink:0; background:#f1f5f9; position:relative;">
                        <img src="${imgSrc}" style="width:100%; height:100%; object-fit:cover; display:block;">
                   </div>`;

            const logoHtml = buildLogosHtml(slide, true);
            return `
                <div style="width:100%; height:100%; position:relative; padding:3px; display:flex; flex-direction:column; ${globalBgStyle} box-sizing:border-box; overflow:hidden;">
                    ${isLightMini ? miniOverlayHtml : (hasBgImg ? '<div style="position:absolute; inset:0; background:rgba(255,255,255,0.7); z-index:0;"></div>' : '')}
                    ${faixaBgCss}
                    <div style="position:relative; z-index:1; display:flex; flex-direction:column; height:100%;">
                        <div style="display:flex; justify-content:space-between; align-items:center; gap:3px; margin-bottom:2px;">
                            ${isTopo ? `<div style="font-size:${titleSize}; font-weight:800; color:${textColor}; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; line-height:1;">${title || 'Título'}</div>` : ''}
                            ${logoHtml}
                        </div>
                        <div style="display:flex; flex:1; gap:4px; align-items:center; min-height:0; ${slide.posImagem === 'middle-right' ? 'flex-direction:row-reverse;' : ''}">
                            ${mediaBoxHtml}
                            <div style="flex:1; min-width:0; display:flex; flex-direction:column; justify-content:center; gap:2px;">
                                ${!isTopo ? `<div style="font-size:${titleSize}; font-weight:800; color:${textColor}; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; line-height:1;">${title || 'Título'}</div>` : ''}
                                <div style="font-size:${subSize}; color:${subColor}; line-height:1.15; display:-webkit-box; -webkit-line-clamp:3; -webkit-box-orient:vertical; overflow:hidden;">${subtitle || 'Texto de apoio'}</div>
                            </div>
                        </div>
                    </div>
                    ${odsBadge}
                    ${qrBadge}
                </div>
            `;
        }

        if (tpl === 'indicadores') {
            const indArray = slide.indicadores || [];
            const indHtml = indArray.map(ind => `
                <div style="background:#f8fafc; border:0.5px solid #e2e8f0; border-radius:2px; padding:1.5px 2px; text-align:center;">
                    <div style="font-size:5px; font-weight:800; color:#0f172a; line-height:1;">${ind.valor}</div>
                    <div style="font-size:3px; color:#64748b; text-transform:uppercase; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; line-height:1;">${ind.nome}</div>
                </div>
            `).join("");

            const defaultTextColor = isDarkMini ? '#ffffff' : '#0f172a';
            const textColor = slide.corTitulo || defaultTextColor;
            const titleSize = slide.tamanhoTitulo ? (slide.tamanhoTitulo * 1.5) + 'px' : '5.5px';

            const logoHtml = buildLogosHtml(slide, true);

            return `
                <div style="width:100%; height:100%; position:relative; padding:3px 4px; display:flex; flex-direction:column; ${globalBgStyle} box-sizing:border-box; overflow:hidden;">
                    ${isLightMini ? miniOverlayHtml : (hasBgImg ? '<div style="position:absolute; inset:0; background:rgba(255,255,255,0.6); z-index:0;"></div>' : '')}
                    <div style="position:relative; z-index:1; display:flex; flex-direction:column; height:100%;">
                        ${logoHtml}
                        <div style="flex:1; display:flex; flex-direction:column; justify-content:center;">
                            <div style="text-align:center; margin-bottom:2px;">
                                <div style="font-size:${titleSize}; font-weight:800; color:${textColor}; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; line-height:1;">${title || 'Indicadores'}</div>
                            </div>
                            <div style="display:grid; grid-template-columns:1fr 1fr; gap:2px;">
                                ${indHtml}
                            </div>
                        </div>
                    </div>
                    ${odsBadge}
                    ${qrBadge}
                </div>
            `;
        }

        if (tpl === 'grafico') {
            const cType = (slide.chartType === 'bar' || slide.chartType === 'pie') ? 'bar' : 'line';
            const cc = slide.chartCor || '#3b82f6';
            let chartSvg = '';
            if (cType === 'bar') {
                chartSvg = `
                    <svg viewBox="0 0 60 22" style="width:80%; height:80%;">
                        <rect x="3" y="11" width="6" height="11" fill="${cc}" rx="1"/>
                        <rect x="13" y="5" width="6" height="17" fill="${cc}" rx="1"/>
                        <rect x="23" y="9" width="6" height="13" fill="${cc}" rx="1"/>
                        <rect x="33" y="2" width="6" height="20" fill="${cc}" rx="1"/>
                        <rect x="43" y="6" width="6" height="16" fill="${cc}" rx="1"/>
                        <rect x="53" y="1" width="6" height="21" fill="${cc}" rx="1"/>
                    </svg>`;
            } else {
                chartSvg = `
                    <svg viewBox="0 0 60 22" style="width:85%; height:85%;">
                        <path d="M 2,16 Q 12,12 20,14 T 38,6 T 58,2 L 58,22 L 2,22 Z" fill="${cc}26"/>
                        <polyline fill="none" stroke="${cc}" stroke-width="2" stroke-linecap="round" points="2,16 12,11 20,14 30,8 38,6 50,8 58,2"/>
                        <circle cx="20" cy="14" r="1.5" fill="${cc}"/>
                        <circle cx="38" cy="6" r="1.5" fill="${cc}"/>
                        <circle cx="58" cy="2" r="1.5" fill="${cc}"/>
                    </svg>`;
            }

            const defaultTextColor = isDarkMini ? '#ffffff' : '#0f172a';
            const textColor = slide.corTitulo || defaultTextColor;
            const titleSize = slide.tamanhoTitulo ? (slide.tamanhoTitulo * 1.5) + 'px' : '5.5px';

            const logoHtml = buildLogosHtml(slide, true);

            return `
                <div style="width:100%; height:100%; position:relative; padding:3px 4px; display:flex; flex-direction:column; ${globalBgStyle} box-sizing:border-box; overflow:hidden;">
                    ${isLightMini ? miniOverlayHtml : (hasBgImg ? '<div style="position:absolute; inset:0; background:rgba(255,255,255,0.6); z-index:0;"></div>' : '')}
                    <div style="position:relative; z-index:1; display:flex; flex-direction:column; height:100%;">
                        ${logoHtml}
                        <div style="font-size:${titleSize}; font-weight:800; color:${textColor}; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; max-width:100%; line-height:1;">${title || 'Gráfico'}</div>
                        <div style="flex:1; margin-top:2px; display:flex; flex-direction:column; padding:1px 0;">
                            <div style="flex:1; display:flex; align-items:flex-end; justify-content:center;">
                                ${chartSvg}
                            </div>
                        </div>
                    </div>
                    ${odsBadge}
                    ${qrBadge}
                </div>
            `;
        }

        if (tpl === 'premios_marcos') {
            const listaP = Array.isArray(slide.premiosMarcos) && slide.premiosMarcos.length ? slide.premiosMarcos : getDefaultPremiosList();
            const cols = listaP.length === 1 ? '1fr' : (listaP.length === 3 || listaP.length >= 5) ? 'repeat(3, 1fr)' : 'repeat(2, 1fr)';
            return `
                <div style="width:100%; height:100%; position:relative; background:#f8fafc; box-sizing:border-box; overflow:hidden; display:flex; flex-direction:column;">
                    <div style="flex:0 0 29%; ${premiosHeaderBgCss(slide)} display:flex; align-items:center; justify-content:center; padding:0 4px;">
                        <div style="font-size:4.4px; font-weight:800; color:#ffffff; text-transform:uppercase; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; line-height:1;">${title || 'Prêmios e Reconhecimentos'}</div>
                    </div>
                    <div style="flex:1; display:grid; grid-template-columns:${cols}; gap:1.5px; padding:2px 3px; align-content:center;">
                        ${listaP.slice(0, 6).map(p => `
                            <div style="background:#ffffff; border:0.4px solid #e2e8f0; border-left:1.2px solid ${p.cor || '#d97706'}; border-radius:1.5px; padding:1px 1.5px; overflow:hidden;">
                                <div style="font-size:2.5px; font-weight:800; color:#0f172a; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; line-height:1.15;">${escapeHtml(p.nome || '')}</div>
                                <div style="font-size:2px; color:${p.cor || '#d97706'}; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; line-height:1.1;">${escapeHtml(p.categoria || '')}</div>
                            </div>
                        `).join('')}
                    </div>
                </div>
            `;
        }

        if (tpl === 'apresentador') {
            const logoHtml = buildLogosHtml(slide, true);
            const defaultTextColor = isDarkMini ? '#ffffff' : '#0f172a';
            const defaultSubColor = isDarkMini ? 'rgba(255,255,255,0.85)' : '#475569';
            const textColor = slide.corTitulo || defaultTextColor;
            const subColor = slide.corSubtitulo || defaultSubColor;
            const titleSize = slide.tamanhoTitulo ? (slide.tamanhoTitulo * 1.4) + 'px' : '5.8px';
            const subSize = slide.tamanhoSubtitulo ? (slide.tamanhoSubtitulo * 1.2) + 'px' : '3.4px';
            const fotoSrc = slide.apresFoto || DEFAULT_APRES_FOTO;
            const cargoVal = escapeHtml(slide.apresCargo || 'Secretário Municipal');
            const prefixoMini = escapeHtml((slide.apresPrefixo || '').trim());
            const conqs = Array.isArray(slide.apresConquistas) && slide.apresConquistas.length ? slide.apresConquistas : ['+27 anos na política', 'Criador do Barueri sem Papel', '+20 prêmios', '1º Secretário do Metaverso'];

            return `
                <div style="width:100%; height:100%; position:relative; padding:3px 4px; display:flex; flex-direction:column; justify-content:space-between; ${globalBgStyle} box-sizing:border-box; overflow:hidden;">
                    ${isLightMini ? miniOverlayHtml : (hasBgImg ? '<div style="position:absolute; inset:0; background:rgba(255,255,255,0.65); z-index:0;"></div>' : '')}
                    <div style="position:relative; z-index:1;">${logoHtml}</div>
                    <div style="position:relative; z-index:1; flex:1; display:grid; grid-template-columns:34% 63%; gap:3%; align-items:center; min-height:0;">
                        <div style="height:92%; border-radius:2px; overflow:hidden; border:0.6px solid #0052ff; position:relative; background:#0f172a;">
                            <img src="${fotoSrc}" style="width:100%; height:100%; object-fit:cover; display:block;">
                            <span style="position:absolute; bottom:1px; left:1px; right:1px; background:rgba(0,82,255,0.9); color:#fff; font-size:2.2px; font-weight:800; padding:0.5px 1px; border-radius:1px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; text-align:center;">${cargoVal}</span>
                        </div>
                        <div style="display:flex; flex-direction:column; justify-content:center; min-width:0; gap:1px;">
                            <div style="font-size:${titleSize}; font-weight:800; color:${prefixoMini ? '#2cb5e8' : textColor}; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; line-height:1;">${prefixoMini ? `<span style="color:#71717a;font-weight:500;">${prefixoMini} </span>` : ''}${title || 'Jonatas Randal'}</div>
                            <div style="font-size:${subSize}; color:${subColor}; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; line-height:1.1;">${subtitle || 'Perfil de Autoridade'}</div>
                            <div style="display:grid; grid-template-columns:1fr 1fr; gap:1px; margin-top:1px;">
                                ${conqs.slice(0, 6).map(c => `<span style="font-size:2.1px; background:#f8fafc; border-left:1px solid #0052ff; padding:0.8px 1px; color:#0f172a; font-weight:700; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${escapeHtml(normalizarTextoConquista(c))}</span>`).join('')}
                            </div>
                        </div>
                        <div style="display:grid; grid-template-columns:1fr 1fr; gap:1.5px; margin-top:2px;">
                            ${conqs.slice(0, 4).map(c => {
                                const h = escapeHtml(String(c).split('|')[0].trim());
                                return `
                                    <div style="background:#f8fafc; border:0.4px solid #e2e8f0; border-radius:1px; padding:1px 1.5px; line-height:1;">
                                        <div style="font-size:2.4px; font-weight:800; color:#38b6d8; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${h}</div>
                                        <span style="display:inline-block; width:8px; height:1px; background:#2e2a72;"></span>
                                    </div>
                                `;
                            }).join('')}
                        </div>
                    </div>
                    ${odsBadge}
                    ${qrBadge}
                </div>
            `;
        }

        if (tpl === 'encerramento') {
            const logoHtml = buildLogosHtml(slide, true);
            const defaultTextColor = isDarkMini ? '#ffffff' : '#0f172a';
            const defaultSubColor = isDarkMini ? 'rgba(255,255,255,0.85)' : '#64748b';
            const textColor = slide.corTitulo || defaultTextColor;
            const subColor = slide.corSubtitulo || defaultSubColor;
            const titleSize = slide.tamanhoTitulo ? (slide.tamanhoTitulo * 1.5) + 'px' : '7px';
            const subSize = slide.tamanhoSubtitulo ? (slide.tamanhoSubtitulo * 1.3) + 'px' : '4px';
            const emailVal = escapeHtml(slide.encEmail || 'contato@barueri.sp.gov.br');
            const telVal = escapeHtml(slide.encTelefone || '(11) 4199-8000');

            return `
                <div style="width:100%; height:100%; position:relative; display:flex; flex-direction:column; justify-content:space-between; ${globalBgStyle} box-sizing:border-box; overflow:hidden;">
                    ${miniOverlayHtml}
                    <div style="flex:1; position:relative; z-index:1; display:flex; flex-direction:column; align-items:center; justify-content:center; text-align:center; padding:4px;">
                        <div style="font-size:${titleSize}; font-weight:800; color:${textColor}; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; line-height:1.1;">${title || 'OBRIGADO'}</div>
                        ${subtitle ? `<div style="font-size:${subSize}; color:${subColor}; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; line-height:1.1; margin-top:1px;">${subtitle}</div>` : ''}
                    </div>
                    <div style="position:relative; z-index:1; background:rgba(110,115,125,0.56); padding:2px 4px; display:flex; align-items:center; justify-content:space-between; gap:3px;">
                        <div style="display:flex; flex-direction:column; min-width:0;">
                            <span style="font-size:2.2px; color:#0f172a; font-weight:700; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${telVal}</span>
                            <span style="font-size:2.2px; color:#0f172a; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${emailVal}</span>
                        </div>
                        <div style="transform:scale(0.85); transform-origin:right center;">${logoHtml}</div>
                    </div>
                    ${odsBadge}
                    ${qrBadge}
                </div>
            `;
        }

        if (tpl === 'video') {
            const videoUrl = slide.videoUrl || '';
            const parsed = parseVideoUrl(videoUrl);
            const logoHtml = buildLogosHtml(slide, true);
            let thumbImg = '';
            if (parsed && parsed.type === 'youtube') {
                thumbImg = `<img src="https://img.youtube.com/vi/${parsed.id}/hqdefault.jpg" style="width:100%; height:100%; object-fit:cover; position:absolute; inset:0; opacity:0.75;">`;
            }
            const videoTitleBadge = title
                ? `<div style="position:relative; z-index:2; font-size:6.2px; font-weight:900; color:#ffffff; text-shadow:0 1px 4px rgba(0,0,0,0.8); text-align:center; padding:0 4px; max-width:92%; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${title}</div>`
                : `<div style="position:relative; z-index:2; width:20px; height:20px; border-radius:50%; background:rgba(239, 68, 68, 0.95); color:#ffffff; display:flex; align-items:center; justify-content:center; box-shadow:0 2px 8px rgba(0,0,0,0.6);"><i class="bi bi-play-fill" style="font-size:12px; margin-left:1px;"></i></div>`;
            return `
                <div style="width:100%; height:100%; position:relative; background:#0b0f19; box-sizing:border-box; overflow:hidden; display:flex; align-items:center; justify-content:center;">
                    ${thumbImg}
                    ${videoTitleBadge}
                    ${logoHtml ? `<div style="position:absolute; bottom:2px; right:3px; z-index:3; background:rgba(255,255,255,0.92); padding:1px 3px; border-radius:1.5px;">${logoHtml}</div>` : ''}
                    ${odsBadge}
                    ${qrBadge}
                </div>
            `;
        }

        if (tpl === 'mapa') {
            const logoHtml = buildLogosHtml(slide, true);
            const pinCount = (slide.mapaPins || []).length;
            const regiaoNome = (slide.mapaTipo === 'brasil') ? 'Brasil' : 'Barueri';
            const defaultTextColor = '#0f172a';
            const defaultSubColor = '#64748b';
            const textColor = slide.corTitulo || defaultTextColor;
            const subtextColor = slide.corSubtitulo || defaultSubColor;
            const titleSize = slide.tamanhoTitulo ? (slide.tamanhoTitulo * 1.5) + 'px' : '5.5px';
            const subtitleSize = slide.tamanhoSubtitulo ? (slide.tamanhoSubtitulo * 1.5) + 'px' : '3.8px';
            return `
                <div style="width:100%; height:100%; position:relative; padding:3px 4px; display:flex; flex-direction:column; justify-content:space-between; background:#f0f9ff; box-sizing:border-box; overflow:hidden;">
                    <div style="position:absolute; inset:0; opacity:0.25; background-image: radial-gradient(#0284c7 1px, transparent 1px); background-size: 6px 6px;"></div>
                    <div style="position:relative; z-index:1; display:flex; flex-direction:column;">
                        ${logoHtml}
                        <div style="font-size:${titleSize}; font-weight:800; color:${textColor}; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; max-width:100%; line-height:1;">${title || 'Mapa Interativo'}</div>
                        <div style="font-size:${subtitleSize}; color:${subtextColor}; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; max-width:100%; line-height:1; margin-top:1px;">${subtitle || ('Região: ' + regiaoNome)}</div>
                    </div>
                    <div style="position:relative; z-index:1; display:flex; align-items:center; justify-content:space-between; margin-top:auto;">
                        <span style="font-size:3px; background:rgba(255,255,255,0.9); padding:0.5px 2px; border-radius:1px; font-weight:700; color:#ef4444; border:0.5px solid #fca5a5; display:inline-flex; align-items:center; gap:1px;">
                            <i class="bi bi-geo-alt-fill" style="font-size:3px;"></i> ${pinCount}/5 pins
                        </span>
                        <span style="font-size:3px; color:#0369a1; font-weight:700; text-transform:uppercase;">${regiaoNome}</span>
                    </div>
                    ${odsBadge}
                    ${qrBadge}
                </div>
            `;
        }

        return '';
    }

    function updateActiveThumbnail() {
        const slide = slides.find(s => s.id === activeSlideId);
        if (!slide) return;
        const thumbCanvas = slidesThumbsList.querySelector(`.slide-thumb-item[data-slide-id="${slide.id}"] .thumb-canvas-mini`);
        if (thumbCanvas) {
            thumbCanvas.innerHTML = renderMiniSlidePreview(slide);
        }
    }

    let dragSourceSlideId = null;

    function renderThumbnails() {
        slidesThumbsList.innerHTML = "";
        slides.forEach((slide, index) => {
            const div = document.createElement("div");
            div.className = `slide-thumb-item ${slide.id === activeSlideId ? 'active' : ''}`;
            div.setAttribute("data-slide-id", slide.id);
            div.setAttribute("draggable", "true");

            const syncBadgeHtml = slide.projeto_origem_id
                ? `<span class="thumb-sync-badge" title="Vinculado ao Kit SIT${slide.projeto_origem_nome ? ': ' + escapeHtml(slide.projeto_origem_nome) : ''}"><i class="bi bi-link-45deg"></i>SIT</span>`
                : '';

            div.title = "Arraste para reordenar • Botão direito: duplicar, mover ou apagar";
            div.innerHTML = `
                <span class="slide-index">${index + 1}</span>
                <div class="thumb-card" style="position:relative;">
                    <div class="thumb-canvas-mini" style="height:62px; aspect-ratio:16/9; width:100%; padding:0; overflow:hidden; border-radius:4px; border:1px solid #e2e8f0; background:#fff;">
                        ${renderMiniSlidePreview(slide)}
                    </div>
                    <span class="thumb-label" style="display:flex; align-items:center; justify-content:center; gap:4px;">Slide ${index + 1}${syncBadgeHtml}</span>
                </div>
            `;

            div.addEventListener("click", () => {
                activeSlideId = slide.id;
                renderThumbnails();
                renderActiveSlide();
            });

            div.addEventListener("contextmenu", (e) => {
                e.preventDefault();
                if (typeof abrirMenuContextoSlide === "function") {
                    abrirMenuContextoSlide(slide.id, e.clientX, e.clientY);
                }
            });

            // Drag-and-drop para reordenar slides (vertical e horizontal no canvas expandido)
            div.addEventListener("dragstart", (e) => {
                dragSourceSlideId = slide.id;
                div.classList.add("dragging");
                if (e.dataTransfer) {
                    e.dataTransfer.effectAllowed = "move";
                    e.dataTransfer.setData("text/plain", String(slide.id));
                }
            });

            div.addEventListener("dragover", (e) => {
                if (dragSourceSlideId === null || dragSourceSlideId === slide.id) return;
                e.preventDefault();
                if (e.dataTransfer) e.dataTransfer.dropEffect = "move";
                const rect = div.getBoundingClientRect();
                const isHorizontal = Boolean(document.querySelector(".editor-workspace.canvas-expanded"));
                const before = isHorizontal
                    ? (e.clientX - rect.left) < rect.width / 2
                    : (e.clientY - rect.top) < rect.height / 2;
                div.classList.toggle("drag-over-before", before);
                div.classList.toggle("drag-over-after", !before);
            });

            div.addEventListener("dragleave", () => {
                div.classList.remove("drag-over-before", "drag-over-after");
            });

            div.addEventListener("drop", (e) => {
                e.preventDefault();
                const dropBefore = div.classList.contains("drag-over-before");
                div.classList.remove("drag-over-before", "drag-over-after");
                if (dragSourceSlideId === null || dragSourceSlideId === slide.id) return;

                const fromIdx = slides.findIndex(s => s.id === dragSourceSlideId);
                let toIdx = slides.findIndex(s => s.id === slide.id);
                if (fromIdx < 0 || toIdx < 0 || fromIdx === toIdx) return;

                const [moved] = slides.splice(fromIdx, 1);
                toIdx = slides.findIndex(s => s.id === slide.id);
                const insertAt = dropBefore ? toIdx : toIdx + 1;
                slides.splice(insertAt, 0, moved);

                activeSlideId = moved.id;
                renderThumbnails();
                renderActiveSlide();
                if (typeof window.__cbCaptureHistory === "function") {
                    window.__cbCaptureHistory(true);
                }
            });

            div.addEventListener("dragend", () => {
                dragSourceSlideId = null;
                div.classList.remove("dragging");
                slidesThumbsList.querySelectorAll(".drag-over-before, .drag-over-after").forEach(el => {
                    el.classList.remove("drag-over-before", "drag-over-after");
                });
            });

            slidesThumbsList.appendChild(div);
        });
    }

    function renderActiveSlide() {
        const slide = slides.find(s => s.id === activeSlideId);
        if (!slide) return;

        selectTemplate.value = slide.template;
        inputTitulo.value = slide.titulo;
        inputSubtitulo.value = slide.subtitulo;

        // Sync text styles
        const inputCorFundo = document.getElementById("inputCorFundo");
        const inputCorTitulo = document.getElementById("inputCorTitulo");
        const inputCorSubtitulo = document.getElementById("inputCorSubtitulo");
        const inputRangeTitulo = document.getElementById("inputRangeTitulo");
        const inputRangeSubtitulo = document.getElementById("inputRangeSubtitulo");

        if(inputCorFundo) inputCorFundo.value = slide.corFundo || "#ffffff";
        if(inputCorTitulo) inputCorTitulo.value = slide.corTitulo || "#0f2454";
        if(inputCorSubtitulo) inputCorSubtitulo.value = slide.corSubtitulo || "#64748b";
        if (typeof syncBarueriColorUI === "function") {
            syncBarueriColorUI(slide);
        }
        if(inputRangeTitulo) {
            inputRangeTitulo.value = slide.tamanhoTitulo || 4.0;
        }
        if(inputRangeSubtitulo) {
            inputRangeSubtitulo.value = slide.tamanhoSubtitulo || 1.8;
        }

        const currentLogos = slide.logos || ["barueri"];
        chkLogoItems.forEach(chk => {
            chk.checked = currentLogos.includes(chk.value);
        });
        if (chkLogoCustom) {
            chkLogoCustom.checked = currentLogos.includes("custom");
            fgLogoCustom.style.display = chkLogoCustom.checked ? "block" : "none";
        }

        toggleODS.checked = slide.ods;
        toggleQR.checked = slide.qr;

        switchTemplate();
        updatePreviewTexts();
        updateSlotsVisibility();
        syncOdsSelects(slide);
        updatePreviewMedia();
        if(slide.template === "capa") {
            syncCapaExtras(slide);
        }
        if(slide.template === "grafico") {
            renderChart(slide);
            syncGraficoExtras(slide);
        }
        if(slide.template === "indicadores") renderIndicadores(slide);
        if(slide.template === "modulos_pilares") syncPilaresSlide(slide);
        if(slide.template === "premios_marcos") {
            if (!slide.titulo || slide.titulo === "Capa" || slide.titulo === "Novo Slide" || slide.titulo === "Obrigado!" || slide.titulo === "Jonatas Randal") {
                slide.titulo = "Prêmios e Reconhecimentos Oficiais";
                inputTitulo.value = slide.titulo;
            }
            if (slide.subtitulo === undefined || slide.subtitulo === null || slide.subtitulo.startsWith("Apresentação Executiva") || slide.subtitulo === "Subtítulo do novo slide" || slide.subtitulo.startsWith("Juntos construindo") || slide.subtitulo.startsWith("Secretário Municipal")) {
                slide.subtitulo = "Premiações nacionais e internacionais que validam a liderança de Barueri em inovação e gestão inteligente.";
                inputSubtitulo.value = slide.subtitulo;
            }
            updatePreviewTexts();
            renderPremiosMarcos(slide);
        }
        if(slide.template === "apresentador") {
            const titulosGenericos = ["", "Capa", "Novo Slide", "Título", "Obrigado!", "Jonatas Randal", "Prêmios e Reconhecimentos Oficiais", "Visão Geral dos Indicadores", "Principais Indicadores Municipais", "Atendimentos médicos", "Mapa de Indicadores"];
            if (titulosGenericos.includes((slide.titulo || "").trim())) {
                slide.titulo = "Randal, Jonatas";
                inputTitulo.value = slide.titulo;
            }
            if (!slide.subtitulo || slide.subtitulo === "Subtítulo" || slide.subtitulo.startsWith("Apresentação Executiva") || slide.subtitulo === "Subtítulo do novo slide" || slide.subtitulo.startsWith("Juntos construindo") || slide.subtitulo.startsWith("Premiações nacionais") || slide.subtitulo.startsWith("Secretário Municipal de Inovação")) {
                slide.subtitulo = "Randal, nascido em 7 de setembro de 1977, é advogado e gestor público. Desde 2016 ocupa o cargo de Secretário Municipal de Inovação e Tecnologia (SIT) da Prefeitura de Barueri, utilizando a tecnologia para modernizar os serviços públicos e tornar a cidade referência nacional em Smart Cities e GovTech.";
                inputSubtitulo.value = slide.subtitulo;
            }
            updatePreviewTexts();
            syncApresentadorSlide(slide);
        }
        if(slide.template === "encerramento") {
            if (!slide.titulo || slide.titulo === "Capa" || slide.titulo === "Novo Slide") {
                slide.titulo = "OBRIGADO";
                inputTitulo.value = slide.titulo;
            }
            if (slide.subtitulo && (slide.subtitulo.startsWith("Apresentação Executiva") || slide.subtitulo === "Subtítulo do novo slide")) {
                slide.subtitulo = "";
                inputSubtitulo.value = "";
            }
            updatePreviewTexts();
            slide.encEmail = slide.encEmail || "contato@barueri.sp.gov.br";
            slide.encTelefone = slide.encTelefone || "(11) 4199-8000";
            slide.encSite = slide.encSite || "www.barueri.sp.gov.br";
            slide.encNome = slide.encNome || "";
            slide.encCargo = slide.encCargo || "";
            if (inputEncEmail) inputEncEmail.value = slide.encEmail;
            if (inputEncTelefone) inputEncTelefone.value = slide.encTelefone;
            if (inputEncSite) inputEncSite.value = slide.encSite;
            if (previewEncEmail) previewEncEmail.textContent = slide.encEmail;
            if (previewEncTelefone) previewEncTelefone.textContent = slide.encTelefone;
            if (previewEncSite) previewEncSite.textContent = slide.encSite;
            syncEncerramentoSpeaker(slide);
        }

        if(slide.template === "mapa") {
            slide.mapaTipo = slide.mapaTipo || "barueri";
            slide.mapaModo = slide.mapaModo || "interativo";
            slide.mapaPins = slide.mapaPins || [];
            syncMapaSidebar(slide);
            renderSlideMap(slide);
        }

        if(slide.template === "video") {
            slide.videoUrl = (slide.videoUrl !== undefined) ? slide.videoUrl : "https://www.youtube.com/watch?v=ScMzIvxBSi4";
            slide.videoLayout = slide.videoLayout || "fullscreen";
            if (inputVideoUrl) inputVideoUrl.value = slide.videoUrl || "";
            renderSlideVideo(slide);
        }

        syncGlobalAlignAndFilterUI(slide);
        applySlideGridPositions(slide);
        syncPosicaoGridUI(slide);
    }

    // --- ODS SELECTS ---
    function syncOdsSelects(slide) {
        if (!odsSelectsContainer) return;
        odsSelectsContainer.innerHTML = "";
        const nums = slide.odsNums || [];

        nums.forEach((num, index) => {
            const group = document.createElement("div");
            group.className = "form-group";
            group.style.margin = "0";

            const labelRow = document.createElement("div");
            labelRow.style.display = "flex";
            labelRow.style.justifyContent = "space-between";
            labelRow.style.alignItems = "center";
            labelRow.style.marginBottom = "2px";

            const label = document.createElement("label");
            label.style.fontSize = "0.82rem";
            label.style.color = "var(--text-muted)";
            label.textContent = `ODS ${index + 1}`;

            const btnRemove = document.createElement("i");
            btnRemove.className = "bi bi-x-circle text-danger";
            btnRemove.style.cursor = "pointer";
            btnRemove.style.fontSize = "0.82rem";
            btnRemove.title = "Remover ODS";
            btnRemove.onclick = () => {
                slide.odsNums.splice(index, 1);
                syncOdsSelects(slide);
                updateSlotsVisibility();
                updateActiveThumbnail();
            };

            labelRow.appendChild(label);
            labelRow.appendChild(btnRemove);

            const select = document.createElement("select");
            select.className = "form-control ods-select";
            select.style.fontSize = "0.82rem";
            select.style.padding = "6px 10px";

            const defOpt = document.createElement("option");
            defOpt.value = "";
            defOpt.textContent = "Selecionar ODS...";
            select.appendChild(defOpt);

            Object.values(ODS_OPTIONS).forEach(opt => {
                const o = document.createElement("option");
                o.value = opt.num;
                o.textContent = `ODS ${opt.num} — ${opt.label}`;
                select.appendChild(o);
            });

            select.value = num || "";

            select.addEventListener("change", (e) => {
                const chosen = String(e.target.value || "").trim();
                if (chosen) {
                    const dupIdx = (slide.odsNums || []).findIndex((v, idx2) => idx2 !== index && String(v || "").trim() === chosen);
                    if (dupIdx !== -1) {
                        slide.odsNums.splice(index, 1);
                        syncOdsSelects(slide);
                        updateSlotsVisibility();
                        if (slide.template === "modulos_pilares") renderMpOdsBadges(slide);
                        updateActiveThumbnail();
                        return;
                    }
                }
                slide.odsNums[index] = chosen;
                updateSlotsVisibility();
                if (slide.template === "modulos_pilares") renderMpOdsBadges(slide);
                updateActiveThumbnail();
            });

            group.appendChild(labelRow);
            group.appendChild(select);
            odsSelectsContainer.appendChild(group);
        });
    }

    if (btnAddOds) {
        btnAddOds.addEventListener("click", () => {
            const slide = slides.find(s => s.id === activeSlideId);
            if (slide) {
                if (!slide.odsNums) slide.odsNums = [];
                slide.odsNums.push("");
                syncOdsSelects(slide);
            }
        });
    }

    if (btnAddAll17Ods) {
        btnAddAll17Ods.addEventListener("click", () => {
            const slide = slides.find(s => s.id === activeSlideId);
            if (!slide) return;
            slide.ods = true;
            if (toggleODS) toggleODS.checked = true;
            const all17 = Array.from({ length: 17 }, (_, i) => String(i + 1));
            const extra = (Array.isArray(slide.odsNums) ? slide.odsNums : [])
                .map(v => String(v || "").trim())
                .filter(v => v && !all17.includes(v));
            slide.odsNums = [...new Set([...all17, ...extra])];
            syncOdsSelects(slide);
            updateSlotsVisibility();
            if (slide.template === "modulos_pilares") {
                renderMpOdsBadges(slide);
            }
            updateActiveThumbnail();
        });
    }


    function renderIndicadores(slide) {
        const gridPreview = document.getElementById("indGridPreview");
        const listEdit = document.getElementById("indListEdit");
        const chkIndIcones = document.getElementById("chkIndMostrarIcones");

        // Ensure array exists
        if (!slide.indicadores) slide.indicadores = [];
        const mostrarIcones = (slide.indMostrarIcones !== false && slide.indMostrarIcones !== "false");
        if (chkIndIcones) chkIndIcones.checked = mostrarIcones;
        if (gridPreview) {
            gridPreview.classList.toggle("hide-ind-icons", !mostrarIcones);
            gridPreview.dataset.indCount = String(slide.indicadores.length);
            gridPreview.classList.toggle("ind-grid-compact-few", slide.indicadores.length >= 1 && slide.indicadores.length <= 2);

            // Render Canvas Preview (Editorial Limpo — sem cards/caixas, apenas texto + linha + ícone/imagem opcional)
            gridPreview.innerHTML = slide.indicadores.map(ind => {
                const cor = ind.cor || "#0052FF";
                const imgUrl = (ind.imagem || "").trim();
                const iconHtml = imgUrl
                    ? `<img src="${escapeHtml(imgUrl)}" alt="${escapeHtml(ind.nome || 'Ícone')}" class="ind-icon-img">`
                    : `<i class="bi ${escapeHtml(ind.icone || 'bi-graph-up-arrow')} ind-icon" style="color: ${escapeHtml(cor)};"></i>`;
                return `
                <div class="ind-card" style="--ind-accent: ${escapeHtml(cor)};">
                    ${iconHtml}
                    <div class="ind-info">
                        <h3>${escapeHtml(ind.valor)}</h3>
                        <div class="ind-metric-rule"></div>
                        <span>${escapeHtml(ind.nome)}</span>
                    </div>
                </div>`;
            }).join("");
        }

        // Render Sidebar Edit List com Biblioteca de Ícones do Sistema (obterIconesSistema())
        if (listEdit) {
            listEdit.innerHTML = slide.indicadores.map((ind, idx) => {
                const cor = ind.cor || "#0052ff";
                const imgUrl = (ind.imagem || "").trim();
                const thumbHtml = imgUrl
                    ? `<img src="${escapeHtml(imgUrl)}" alt="${escapeHtml(ind.nome || '')}" style="width: 18px; height: 18px; object-fit: contain; flex-shrink: 0;">`
                    : `<i class="bi ${escapeHtml(ind.icone || 'bi-graph-up-arrow')}" style="color: ${escapeHtml(cor)};"></i>`;
                return `
                <div class="ind-edit-item" style="display: flex; flex-direction: column; align-items: stretch; gap: 6px; padding: 8px 10px; border: 1px solid #e2e8f0; border-radius: 6px; background: #fff; margin-bottom: 4px;">
                    <div style="display: flex; justify-content: space-between; align-items: center; gap: 8px;">
                        <div style="display: flex; gap: 8px; align-items: center; min-width: 0;">
                            ${thumbHtml}
                            <span style="font-size: 0.82rem; font-weight: 600; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">${escapeHtml(ind.nome || '')} (${escapeHtml(ind.valor || '')})</span>
                        </div>
                        <div class="ind-actions" style="cursor: pointer; flex-shrink: 0;" onclick="window.removeIndicador(${Number(ind.id || 0)}, ${idx})">
                            <i class="bi bi-trash text-danger"></i>
                        </div>
                    </div>
                    <div style="display: flex; align-items: center; gap: 6px;">
                        <select class="form-control-ap sel-ind-icone-lib" data-ind-idx="${idx}" style="font-size: 0.74rem; padding: 4px 8px; background: #f8fafc; flex: 1;">
                            ${buildIconLibraryOptionsHtml(ind, 'bi-graph-up-arrow', '#0052ff')}
                        </select>
                        <input type="color" class="inp-ind-cor-lib" data-ind-idx="${idx}" value="${escapeHtml(cor)}" title="Cor do ícone e destaque" style="width: 30px; height: 28px; padding: 0; border: 1px solid #e2e8f0; border-radius: 6px; background: #fff; flex-shrink: 0;">
                    </div>
                </div>`;
            }).join("");

            listEdit.querySelectorAll(".sel-ind-icone-lib").forEach(sel => {
                sel.addEventListener("change", (e) => {
                    const idx = Number(e.target.dataset.indIdx);
                    const val = e.target.value;
                    if (!val || !slide.indicadores || !slide.indicadores[idx]) return;
                    const opt = e.target.selectedOptions[0];
                    if (val.startsWith("img::")) {
                        slide.indicadores[idx].imagem = val.slice(5);
                    } else if (val.startsWith("cls::")) {
                        slide.indicadores[idx].icone = val.slice(5);
                        delete slide.indicadores[idx].imagem;
                    }
                    if (opt && opt.dataset.cor) {
                        slide.indicadores[idx].cor = opt.dataset.cor;
                    }
                    renderIndicadores(slide);
                    updateActiveThumbnail();
                });
            });

            listEdit.querySelectorAll(".inp-ind-cor-lib").forEach(inp => {
                inp.addEventListener("input", (e) => {
                    const idx = Number(e.target.dataset.indIdx);
                    if (!slide.indicadores || !slide.indicadores[idx]) return;
                    slide.indicadores[idx].cor = e.target.value;
                    renderIndicadores(slide);
                    updateActiveThumbnail();
                });
            });
        }

        // Carimbo de auditoria / fonte dos dados
        const inputIndFonte = document.getElementById("inputIndFonte");
        const previewIndFonte = document.getElementById("previewIndFonte");
        const previewIndFonteTexto = document.getElementById("previewIndFonteTexto");
        const fonteTxt = (slide.indFonte || "").trim();
        if (inputIndFonte) inputIndFonte.value = slide.indFonte || "";
        if (previewIndFonte && previewIndFonteTexto) {
            if (fonteTxt) {
                previewIndFonteTexto.textContent = fonteTxt;
                previewIndFonte.style.display = "flex";
            } else {
                previewIndFonte.style.display = "none";
            }
        }
    }

    // Global function to remove indicator
    window.removeIndicador = function(indId, idx) {
        const slide = slides.find(s => s.id === activeSlideId);
        if (slide && Array.isArray(slide.indicadores)) {
            if (typeof idx === "number" && idx >= 0 && idx < slide.indicadores.length) {
                slide.indicadores.splice(idx, 1);
            } else {
                slide.indicadores = slide.indicadores.filter(i => i.id !== indId);
            }
            renderIndicadores(slide);
            updateActiveThumbnail();
        }
    };

    function updatePreviewTexts() {
        const slide = slides.find(s => s.id === activeSlideId);
        if (!slide) return;
        const rawTitulo = (slide.titulo || "").trim();
        const rawSubtitulo = (slide.subtitulo || "").trim();
        const videoTitleOverlay = document.getElementById("videoTitleOverlay");
        if (videoTitleOverlay) {
            videoTitleOverlay.style.display = (slide.template === "video" && rawTitulo) ? "flex" : "none";
        }
        const alinhamento = slide.alinhamentoTexto || "";
        const famTitulo = obterFamiliaFonte(slide.fonteTitulo || "Montserrat", "'Montserrat', sans-serif");
        const famSubtitulo = obterFamiliaFonte(slide.fonteSubtitulo || "Inter", "'Inter', sans-serif");
        if (slide.template === "grafico") {
            const layoutGraficoEl = document.querySelector(".layout-grafico");
            const isCenteredGra = !rawSubtitulo && !slide.posTitulo && (!alinhamento || alinhamento === "center");
            if (layoutGraficoEl) layoutGraficoEl.classList.toggle("gra-title-centered", isCenteredGra);
        }

        const rawPrefixo = (slide.apresPrefixo || "").trim();
        const premiosBanner = document.getElementById("premiosHeaderBanner");
        if (premiosBanner) {
            premiosBanner.classList.toggle("premios-no-subtitulo", !rawSubtitulo);
        }

        document.querySelectorAll(".preview-titulo").forEach(el => {
            el.style.setProperty('font-family', famTitulo, 'important');
            if (el.classList.contains("video-title-text")) {
                el.textContent = rawTitulo;
                el.style.display = rawTitulo ? "" : "none";
                const isPhoneVid = (slide.template === "video" && (slide.videoLayout === "smartphone" || slide.videoModo === "smartphone"));
                const isDarkVid = !isPhoneVid || (activeSlideSurface && activeSlideSurface.classList.contains("is-dark-bg"));
                const corPadraoEscura = !slide.corTitulo || ["#0f172a", "#0f2454"].includes(slide.corTitulo.toLowerCase());
                const corVideoTit = corPadraoEscura ? (isDarkVid ? "#ffffff" : "#0f2454") : slide.corTitulo;
                el.style.setProperty('color', corVideoTit, 'important');
                if (slide.tamanhoTitulo) el.style.setProperty('font-size', `${Math.max(parseFloat(slide.tamanhoTitulo) || 4.8, 2.2)}cqw`, 'important');
            } else {
                const isApresTitle = el.classList.contains("apres-title");
                const hasVisibleTit = Boolean(rawTitulo || (isApresTitle && rawPrefixo));
                if (!hasVisibleTit) {
                    if (isApresTitle) {
                        const prefEl = el.querySelector("#previewApresPrefixo");
                        const nomeEl = el.querySelector("#previewApresNome");
                        if (prefEl) { prefEl.textContent = ""; prefEl.style.display = "none"; }
                        if (nomeEl) nomeEl.textContent = "";
                    } else {
                        el.textContent = "";
                    }
                    el.style.display = "none";
                } else {
                    el.style.display = "";
                    if (isApresTitle) {
                        const prefEl = el.querySelector("#previewApresPrefixo");
                        const nomeEl = el.querySelector("#previewApresNome");
                        if (prefEl && nomeEl) {
                            if (rawPrefixo) {
                                prefEl.textContent = rawPrefixo + " ";
                                prefEl.style.display = "inline";
                            } else {
                                prefEl.textContent = "";
                                prefEl.style.display = "none";
                            }
                            nomeEl.textContent = slide.titulo || "";
                        } else {
                            el.textContent = (rawPrefixo ? (rawPrefixo + " ") : "") + (slide.titulo || "");
                        }
                    } else {
                        el.textContent = slide.titulo;
                    }
                    const isPrem = slide.template === "premios_marcos";
                    const isMapa = slide.template === "mapa";
                    const isItTopo = (slide.template === "imagem_texto" && slide.itLayout !== "lado");
                    const isDefaultDarkTit = !slide.corTitulo || ["#0f172a", "#0f2454"].includes(String(slide.corTitulo).toLowerCase());
                    let corTit = slide.corTitulo;
                    if (isPrem && isDefaultDarkTit) {
                        const isHeaderDark = !!(slide.premiosHeaderImg) || !slide.premiosHeaderCor || isDarkHexColor(slide.premiosHeaderCor);
                        corTit = isHeaderDark ? "#ffffff" : "#0f2454";
                    } else if (isMapa && isDefaultDarkTit) {
                        const isHeaderDark = !!(slide.mapaHeaderImg) || (!!slide.mapaHeaderCor && isDarkHexColor(slide.mapaHeaderCor));
                        corTit = isHeaderDark ? "#ffffff" : "#0f2454";
                    } else if (isItTopo && isDefaultDarkTit) {
                        const titleOnRight = (slide.posLogos === "top-left");
                        const lateralOnRight = (slide.posImagem === "middle-right");
                        const titleOverLateral = (titleOnRight === lateralOnRight);
                        const hasDarkLateral = titleOverLateral && (!!slide.itFaixaImg || (!!slide.itFaixaCor && isDarkHexColor(slide.itFaixaCor)));
                        const isBodyDark = isDarkBgSurface(slide.corFundo, slide.bgGeral || slide.bgCapa, slide.filtroFundo || "nenhum");
                        if (hasDarkLateral || isBodyDark) corTit = "#ffffff";
                    }
                    const tamTit = (isPrem && (!slide.tamanhoTitulo || Number(slide.tamanhoTitulo) === 4.0))
                        ? 3.1
                        : ((isItTopo && (!slide.tamanhoTitulo || Number(slide.tamanhoTitulo) === 4.0)) ? 2.8 : slide.tamanhoTitulo);
                    if (isApresTitle) {
                        const nomeEl = el.querySelector("#previewApresNome");
                        const isBodyDark = isDarkBgSurface(slide.corFundo, slide.bgGeral || slide.bgCapa, slide.filtroFundo || "nenhum");
                        if (isDefaultDarkTit && rawPrefixo) {
                            el.style.setProperty('color', isBodyDark ? '#e2e8f0' : '#71717a', 'important');
                            if (nomeEl) nomeEl.style.setProperty('color', isBodyDark ? '#38bdf8' : '#2cb5e8', 'important');
                        } else {
                            if (corTit) el.style.setProperty('color', corTit, 'important');
                            if (nomeEl) {
                                if (!isDefaultDarkTit && corTit) nomeEl.style.setProperty('color', corTit, 'important');
                                else nomeEl.style.removeProperty('color');
                            }
                        }
                    } else {
                        if (corTit) el.style.setProperty('color', corTit, 'important');
                    }
                    if (tamTit) el.style.setProperty('font-size', `${tamTit}cqw`, 'important');
                    if (slide.template === "grafico" && !rawSubtitulo && !slide.posTitulo && (!alinhamento || alinhamento === "center")) {
                        el.style.textAlign = "center";
                    } else if (alinhamento && !(slide.template === "capa" && slide.capaTipo === "divisor")) {
                        el.style.textAlign = alinhamento;
                    } else {
                        el.style.textAlign = "";
                    }
                }
            }
        });
        document.querySelectorAll(".preview-subtitulo").forEach(el => {
            el.style.setProperty('font-family', famSubtitulo, 'important');
            if (!rawSubtitulo) {
                el.textContent = "";
                el.style.display = "none";
            } else {
                el.style.display = "";
                el.textContent = slide.subtitulo;
                const isPrem = slide.template === "premios_marcos";
                const isMapa = slide.template === "mapa";
                const isDefaultSub = !slide.corSubtitulo || ["#64748b", "#475569"].includes(String(slide.corSubtitulo).toLowerCase());
                let corSub = slide.corSubtitulo;
                if (isPrem && isDefaultSub) {
                    const isHeaderDark = !!(slide.premiosHeaderImg) || !slide.premiosHeaderCor || isDarkHexColor(slide.premiosHeaderCor);
                    corSub = isHeaderDark ? "#cbd5e1" : "#475569";
                } else if (isMapa && isDefaultSub) {
                    const isHeaderDark = !!(slide.mapaHeaderImg) || (!!slide.mapaHeaderCor && isDarkHexColor(slide.mapaHeaderCor));
                    corSub = isHeaderDark ? "#e2e8f0" : "#64748b";
                }
                const tamSub = (isPrem && (!slide.tamanhoSubtitulo || Number(slide.tamanhoSubtitulo) === 1.8)) ? 1.15 : slide.tamanhoSubtitulo;
                if (corSub) el.style.setProperty('color', corSub, 'important');
                if (tamSub) el.style.setProperty('font-size', `${tamSub}cqw`, 'important');
                if (alinhamento && !(slide.template === "capa" && slide.capaTipo === "divisor")) {
                    el.style.textAlign = alinhamento;
                } else {
                    el.style.textAlign = "";
                }
            }
        });
        if (typeof scheduleCollisionCheck === "function") {
            scheduleCollisionCheck(slide);
        }
    }

    function updateSlotsVisibility() {
        const slide = slides.find(s => s.id === activeSlideId);
        if (!slide) return;

        // Build Logos HTML
        const tpl = slide.template || "capa";
        const logosHtml = buildLogosHtml(slide, false);
        const capaRightBrand = document.getElementById("capaDivisorLogosRight");
        const encFooterLogos = document.getElementById("encFooterLogos");
        const layoutEncEl = document.querySelector(".layout-encerramento");
        const surfaceEl = document.getElementById("activeSlideSurface");
        const isDivisorSplit = (tpl === "capa" && (slide.capaTipo || "geral") === "divisor");

        let splitLeftHtml = logosHtml;
        let splitRightHtml = "";
        let hasCapaSplit = false;
        if (isDivisorSplit) {
            const activeLogos = (slide.logos || ["barueri"]).filter(l => l !== "custom" || !!slide.customLogoImg);
            let leftList = activeLogos.filter(l => l === "barueri" || l === "sit");
            let rightList = activeLogos.filter(l => l !== "barueri" && l !== "sit");
            if (leftList.length === 0 && activeLogos.length >= 2) {
                leftList = [activeLogos[0]];
                rightList = activeLogos.slice(1);
            }
            if (leftList.length > 0 && rightList.length > 0) {
                splitLeftHtml = buildLogosHtml(slide, false, leftList);
                splitRightHtml = buildLogosHtml(slide, false, rightList);
                hasCapaSplit = true;
            }
        }
        if (layoutCapa) {
            if (hasCapaSplit) layoutCapa.dataset.splitLogos = "1";
            else delete layoutCapa.dataset.splitLogos;
        }
        if (surfaceEl) {
            if (hasCapaSplit) surfaceEl.dataset.capaSplitLogos = "1";
            else delete surfaceEl.dataset.capaSplitLogos;
        }
        if (capaRightBrand) {
            if (hasCapaSplit && splitRightHtml) {
                capaRightBrand.innerHTML = splitRightHtml;
                capaRightBrand.style.display = "flex";
            } else {
                capaRightBrand.innerHTML = "";
                capaRightBrand.style.display = "none";
            }
        }

        const encRules = getTemplateGridRules("encerramento", slide);
        const encPosLogos = encRules.posLogos.includes(slide.posLogos) ? slide.posLogos : encRules.defaultLogos;
        const useEncFooterLogos = (tpl === "encerramento" && encPosLogos.startsWith("bottom-"));
        if (layoutEncEl) {
            if (useEncFooterLogos) layoutEncEl.dataset.encLogosFooter = "1";
            else delete layoutEncEl.dataset.encLogosFooter;
        }
        if (encFooterLogos) {
            if (useEncFooterLogos && logosHtml) {
                encFooterLogos.innerHTML = logosHtml;
                encFooterLogos.style.display = "flex";
                encFooterLogos.dataset.footerAlign = encPosLogos;
            } else {
                encFooterLogos.innerHTML = "";
                encFooterLogos.style.display = "none";
                delete encFooterLogos.dataset.footerAlign;
            }
        }

        const isVideoRodape = (tpl === "video" && slide.videoLayout === "rodape_branco");

        // Update Logo visibility & content
        document.querySelectorAll(".slide-top-brand").forEach(el => {
            if (useEncFooterLogos && layoutEncEl && layoutEncEl.contains(el)) {
                el.style.display = "none";
                el.innerHTML = "";
                return;
            }
            if (isVideoRodape && layoutVideo && layoutVideo.contains(el)) {
                el.style.display = "none";
                el.innerHTML = "";
                return;
            }
            const htmlForSlot = (hasCapaSplit && layoutCapa && layoutCapa.contains(el)) ? splitLeftHtml : logosHtml;
            if (htmlForSlot === "") {
                el.style.display = "none";
                el.innerHTML = "";
            } else {
                el.style.display = "flex";
                el.innerHTML = htmlForSlot;
            }
        });

        // Ensure sidebar controls match current state
        if(fgODSSelect) fgODSSelect.style.display = slide.ods ? "flex" : "none";
        if(fgQRLink) fgQRLink.style.display = slide.qr ? "block" : "none";
        if (slide.qr && inputQRLink) inputQRLink.value = slide.qrLink || "";
        if (slide.qr && inputQrTexto) inputQrTexto.value = slide.qrTexto || "";

        // Build HTML for ODS (Imagens oficiais ONU Brasil em SVG)
        const nums = [...new Set((slide.odsNums || []).map(v => String(v || "").trim()).filter(Boolean))];
        const hasOds = slide.ods && nums.length > 0;
        let odsHtml = '';
        if (hasOds) {
            const isCompactOds = nums.length >= 8;
            const cols = isCompactOds ? Math.min(Math.ceil(nums.length / 2), 9) : Math.min(nums.length, 7);
            const tileSize = nums.length <= 4 ? "4.1cqw" : (nums.length < 8 ? "3.3cqw" : "2.35cqw");
            const tileGap = isCompactOds ? "0.25cqw" : "0.45cqw";
            odsHtml = `<div class="${isCompactOds ? 'ods-grid-compact' : ''}" style="display: grid; grid-template-columns: repeat(${cols}, auto); gap: ${tileGap}; z-index: 1000; align-items: center;">`;
            nums.forEach(num => {
                const opt = obterOdsCatalogo(num);
                if (opt && opt.num) {
                    const imgSrc = obterUrlImagemOds(opt.num);
                    const fallbackSvg = `/static/img/ods/${opt.num}.svg`;
                    odsHtml += `
                    <div class="ods-official-tile" style="background-color: ${opt.color}; width: ${tileSize}; height: ${tileSize};" title="ODS ${opt.num} — ${escapeHtml(opt.label)}">
                        <img src="${escapeHtml(imgSrc)}" alt="ODS ${opt.num}" onerror="if(!this.dataset.fb){this.dataset.fb='1';this.src='${fallbackSvg}';}else{this.remove(); this.parentElement.innerHTML='<span style=&quot;font-size:1.5cqw;font-weight:900;color:#fff;&quot;>${opt.num}</span>';}">
                    </div>`;
                }
            });
            odsHtml += `</div>`;
        }

        // Build HTML for QR Code + Legenda/CTA opcional à esquerda
        let qrHtml = '';
        if (slide.qr) {
            let qrInner = `<i class="bi bi-qr-code" style="font-size: 3cqw; color: #64748b;"></i>`;
            if (slide.qrLink && slide.qrLink.trim() !== "") {
                qrInner = `<img src="https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=${encodeURIComponent(slide.qrLink)}" style="width:100%; height:100%; object-fit:contain;">`;
            }
            const qrTextoClean = (slide.qrTexto || "").trim();
            const captionHtml = qrTextoClean ? `<span class="qr-caption-text">${escapeHtml(qrTextoClean)}</span>` : '';
            qrHtml = `
            <div class="qr-slot-wrap">
                ${captionHtml}
                <div class="qr-code-box" style="display: flex; align-items: center; justify-content: center; width: 5.2cqw; height: 5.2cqw; background: #ffffff; border: 0.2cqw solid #cbd5e1; border-radius: 0.6cqw; padding: 0.3cqw; overflow: hidden; flex-shrink: 0; z-index: 1000; box-shadow: 0 0.3cqw 0.8cqw rgba(0,0,0,0.1);">
                    ${qrInner}
                </div>
            </div>`;
        }

        const combinedHtml = `<div style="display: flex; gap: 1.5cqw; align-items: flex-end;">${qrHtml}</div>`;

        // Inject into current template slots (for QR)
        const globalContainer = document.querySelector('.global-slots-container');
        const itOdsSlot = document.querySelector('.it-ods-slot');
        const itQrSlot = document.querySelector('.it-qr-slot');
        const indContent = document.querySelector('.ind-content-wrapper');

        // Global ODS container (4 cantos configuráveis; oculto no modo linha_tempo que já possui banner ODS no rodapé)
        let odsContainer = document.getElementById('global-ods-top-right');
        if (!odsContainer) {
            odsContainer = document.createElement('div');
            odsContainer.id = 'global-ods-top-right';
            odsContainer.style.cssText = "position: absolute; top: 2.2cqw; right: 2.5cqw; z-index: 1000;";
            document.getElementById('activeSlideSurface').appendChild(odsContainer);
        }
        const isMpLinhaTempo = (tpl === "modulos_pilares");
        if (tpl === "modulos_pilares") {
            renderMpOdsBadges(slide);
        }
        const videoFooterBar = document.getElementById("videoFooterBar");
        const videoFooterLogos = document.getElementById("videoFooterLogos");
        const videoFooterOds = document.getElementById("videoFooterOds");
        if (videoFooterBar && videoFooterLogos && videoFooterOds) {
            if (isVideoRodape) {
                videoFooterBar.style.display = "flex";
                videoFooterLogos.innerHTML = logosHtml || "";
                videoFooterOds.innerHTML = odsHtml || "";
            } else {
                videoFooterBar.style.display = "none";
                videoFooterLogos.innerHTML = "";
                videoFooterOds.innerHTML = "";
            }
        }
        const suppressGlobalOds = isMpLinhaTempo || isVideoRodape;
        odsContainer.innerHTML = suppressGlobalOds ? '' : odsHtml;
        odsContainer.style.display = (suppressGlobalOds || !odsHtml) ? 'none' : 'block';

        // Reset all specific slot containers (QR Code sempre vai no container global, nunca sobre a imagem)
        if(globalContainer) {
            globalContainer.innerHTML = qrHtml ? combinedHtml : '';
            globalContainer.style.display = qrHtml ? 'flex' : 'none';
        }
        if(itOdsSlot) itOdsSlot.innerHTML = '';
        if(itQrSlot) itQrSlot.innerHTML = '';
        const oldInd = document.getElementById('dyn-ind-slots');
        if(oldInd) oldInd.remove();

        applySlideGridPositions(slide);
    }

    // =========================================================================
    // MOTOR DE POSICIONAMENTO EM GRID (9 POSIÇÕES CONTEÚDO / 4 CANTOS LOGOS & ODS)
    // =========================================================================
    const VALID_GRID_9 = [
        "top-left", "top-center", "top-right",
        "middle-left", "middle-center", "middle-right",
        "bottom-left", "bottom-center", "bottom-right"
    ];
    const VALID_CORNERS_4 = ["top-left", "top-center", "top-right", "bottom-left", "bottom-center", "bottom-right"];

    function resetGridInlineStyles(el) {
        if (!el) return;
        el.classList.remove("grid-positioned-el", "grid-positioned-image");
        el.style.removeProperty("position");
        el.style.removeProperty("top");
        el.style.removeProperty("bottom");
        el.style.removeProperty("left");
        el.style.removeProperty("right");
        el.style.removeProperty("transform");
        el.style.removeProperty("text-align");
        el.style.removeProperty("max-width");
        el.style.removeProperty("width");
        el.style.removeProperty("height");
        el.style.removeProperty("z-index");
        el.style.removeProperty("background");
        el.style.removeProperty("padding");
        el.style.removeProperty("border-radius");
        el.style.removeProperty("box-shadow");
        el.style.removeProperty("backdrop-filter");
    }

    function applyNineGridToElement(el, pos, opts = {}) {
        if (!el || !VALID_GRID_9.includes(pos)) return;
        const [row, col] = pos.split("-");
        const isImage = !!opts.isImage;
        const sameCell = !!opts.sameCell;
        const isTitulo = !!opts.isTitulo;
        const isTexto = !!opts.isTexto;
        const isMapa = !!opts.isMapa;

        el.classList.add(isImage ? "grid-positioned-image" : "grid-positioned-el");

        let tx = "0";
        let ty = "0";

        // Posição Horizontal
        if (col === "left") {
            el.style.setProperty("left", "4cqw", "important");
            el.style.setProperty("right", "auto", "important");
            if (!isImage) {
                el.style.setProperty("text-align", "left", "important");
                el.style.setProperty("max-width", "60%", "important");
            }
        } else if (col === "center") {
            el.style.setProperty("left", "50%", "important");
            el.style.setProperty("right", "auto", "important");
            tx = "-50%";
            if (!isImage) {
                el.style.setProperty("text-align", "center", "important");
                el.style.setProperty("max-width", "76%", "important");
            }
        } else if (col === "right") {
            el.style.setProperty("right", "4cqw", "important");
            el.style.setProperty("left", "auto", "important");
            if (!isImage) {
                el.style.setProperty("text-align", "right", "important");
                el.style.setProperty("max-width", "60%", "important");
            }
        }

        // Posição Vertical
        if (isImage) {
            const imgW = opts.width || "38%";
            const imgH = opts.height || "44%";
            el.style.setProperty("width", imgW, "important");
            el.style.setProperty("height", imgH, "important");
            if (row === "top") {
                el.style.setProperty("top", "7.5cqw", "important");
                el.style.setProperty("bottom", "auto", "important");
            } else if (row === "middle") {
                el.style.setProperty("top", "50%", "important");
                el.style.setProperty("bottom", "auto", "important");
                ty = "-50%";
            } else if (row === "bottom") {
                el.style.setProperty("bottom", "5cqw", "important");
                el.style.setProperty("top", "auto", "important");
            }
        } else {
            if (row === "top") {
                const topVal = (sameCell && isTexto) ? "15.5cqw" : "7.5cqw";
                el.style.setProperty("top", topVal, "important");
                el.style.setProperty("bottom", "auto", "important");
            } else if (row === "middle") {
                const midVal = sameCell ? (isTitulo ? "43%" : "56%") : "50%";
                el.style.setProperty("top", midVal, "important");
                el.style.setProperty("bottom", "auto", "important");
                ty = "-50%";
            } else if (row === "bottom") {
                const botVal = (sameCell && isTitulo) ? "14cqw" : "5.5cqw";
                el.style.setProperty("bottom", botVal, "important");
                el.style.setProperty("top", "auto", "important");
            }

            if (isMapa) {
                el.style.setProperty("background", "rgba(255, 255, 255, 0.92)", "important");
                el.style.setProperty("padding", "0.8cqw 1.4cqw", "important");
                el.style.setProperty("border-radius", "0.9cqw", "important");
                el.style.setProperty("box-shadow", "0 0.4cqw 1.4cqw rgba(15, 23, 42, 0.16)", "important");
                el.style.setProperty("backdrop-filter", "blur(6px)", "important");
            }
        }

        if (tx !== "0" || ty !== "0") {
            el.style.setProperty("transform", `translate(${tx}, ${ty})`, "important");
        } else {
            el.style.setProperty("transform", "none", "important");
        }
    }

    // =========================================================================
    // REGRAS DE GRID POR TEMPLATE (CADA TEMPLATE SÓ LIBERA POSIÇÕES SEGURAS)
    // =========================================================================
    const TOP_ROW_ONLY = ["top-left", "top-center", "top-right"];
    const LEFT_RIGHT_ONLY = ["middle-left", "middle-right"];
    const TOP_AND_BOTTOM = ["top-left", "top-center", "top-right", "bottom-left", "bottom-center", "bottom-right"];
    const TOP_AND_MIDDLE = ["top-left", "top-center", "top-right", "middle-left", "middle-center", "middle-right"];

    function getTemplateGridRules(tpl, slide) {
        const isMpLinha = (tpl === "modulos_pilares");
        const rulesMap = {
            capa: {
                mode: "nine-grid",
                badge: "Capa: todas as 9 posições",
                cornersBadge: "Topo e rodapé",
                posTitulo: VALID_GRID_9,
                posTexto: VALID_GRID_9,
                posImagem: [],
                posLogos: VALID_CORNERS_4,
                posOds: VALID_CORNERS_4,
                defaultLogos: "top-left",
                defaultOds: "top-right"
            },
            grafico: {
                mode: "header-align",
                badge: "Gráfico: Esq / Centro / Dir",
                cornersBadge: "Topo e rodapé",
                posTitulo: TOP_ROW_ONLY,
                posTexto: TOP_ROW_ONLY,
                posImagem: [],
                posLogos: VALID_CORNERS_4,
                posOds: VALID_CORNERS_4,
                defaultLogos: "top-left",
                defaultOds: "top-right"
            },
            indicadores: {
                mode: "header-align",
                badge: "Indicadores: Esq / Centro / Dir",
                cornersBadge: "Topo e rodapé",
                posTitulo: TOP_ROW_ONLY,
                posTexto: TOP_ROW_ONLY,
                posImagem: [],
                posLogos: VALID_CORNERS_4,
                posOds: VALID_CORNERS_4,
                defaultLogos: "top-left",
                defaultOds: "top-right"
            },
            modulos_pilares: {
                mode: "header-align",
                badge: "Módulos: Esq / Centro / Dir",
                cornersBadge: isMpLinha ? "Logos no topo • ODS rodapé" : "Topo e rodapé",
                posTitulo: TOP_ROW_ONLY,
                posTexto: TOP_ROW_ONLY,
                posImagem: isMpLinha ? LEFT_RIGHT_ONLY : [],
                posLogos: isMpLinha ? ["top-left", "top-center", "top-right"] : VALID_CORNERS_4,
                posOds: isMpLinha ? ["bottom-left", "bottom-center", "bottom-right"] : VALID_CORNERS_4,
                defaultLogos: isMpLinha ? "top-right" : "top-left",
                defaultOds: isMpLinha ? "bottom-right" : "top-right"
            },
            imagem_texto: {
                mode: "column-split",
                badge: "Imagem: Esq/Dir • Texto na coluna",
                cornersBadge: "Topo e rodapé",
                posTitulo: TOP_ROW_ONLY,
                posTexto: TOP_ROW_ONLY,
                posImagem: LEFT_RIGHT_ONLY,
                posLogos: VALID_CORNERS_4,
                posOds: VALID_CORNERS_4,
                defaultLogos: (!slide || slide.itLayout !== "lado") ? "top-right" : "top-left",
                defaultOds: (!slide || slide.itLayout !== "lado") ? "bottom-right" : "top-right"
            },
            apresentador: {
                mode: "column-split",
                badge: "Foto: Esq/Dir • Bio na coluna",
                cornersBadge: "Topo e rodapé",
                posTitulo: TOP_ROW_ONLY,
                posTexto: TOP_ROW_ONLY,
                posImagem: LEFT_RIGHT_ONLY,
                posLogos: VALID_CORNERS_4,
                posOds: VALID_CORNERS_4,
                defaultLogos: "top-left",
                defaultOds: "top-right",
                defaultQr: "top-right"
            },
            premios_marcos: {
                mode: "header-align",
                badge: "Prêmios: Esq / Centro / Dir",
                cornersBadge: "Topo e rodapé",
                posTitulo: TOP_ROW_ONLY,
                posTexto: TOP_ROW_ONLY,
                posImagem: [],
                posLogos: VALID_CORNERS_4,
                posOds: VALID_CORNERS_4,
                defaultLogos: "top-left",
                defaultOds: "top-right"
            },
            mapa: {
                mode: "header-align",
                badge: "Mapa: Topo (Esq / Centro / Dir)",
                cornersBadge: "Topo e rodapé",
                posTitulo: TOP_ROW_ONLY,
                posTexto: TOP_ROW_ONLY,
                posImagem: [],
                posLogos: VALID_CORNERS_4,
                posOds: VALID_CORNERS_4,
                defaultLogos: "top-left",
                defaultOds: "top-right"
            },
            encerramento: {
                mode: "nine-grid",
                badge: "Encerramento: Topo ou Centro",
                cornersBadge: "Topo ou rodapé",
                posTitulo: TOP_AND_MIDDLE,
                posTexto: TOP_AND_MIDDLE,
                posImagem: [],
                posLogos: VALID_CORNERS_4,
                posOds: VALID_CORNERS_4,
                defaultLogos: "bottom-center",
                defaultOds: "top-right"
            },
            video: {
                mode: "nine-grid",
                badge: "Vídeo: Título em 9 posições",
                cornersBadge: "Logos & ODS topo/rodapé",
                posTitulo: VALID_GRID_9,
                posTexto: [],
                posImagem: [],
                posLogos: VALID_CORNERS_4,
                posOds: VALID_CORNERS_4,
                defaultLogos: "bottom-right",
                defaultOds: "top-right"
            }
        };
        const chosen = rulesMap[tpl] || rulesMap.capa;
        return {
            ...chosen,
            posQr: VALID_CORNERS_4,
            defaultQr: chosen.defaultQr || "bottom-right"
        };
    }

    function applyHeaderAlignToText(el, pos) {
        if (!el || !pos) return;
        const col = pos.split("-")[1] || "left";
        el.style.setProperty("text-align", col, "important");
        el.style.setProperty("width", "100%", "important");
        el.style.setProperty("max-width", "100%", "important");
        if (col === "center") {
            el.style.setProperty("align-self", "center", "important");
            el.style.setProperty("margin-left", "auto", "important");
            el.style.setProperty("margin-right", "auto", "important");
        } else if (col === "right") {
            el.style.setProperty("align-self", "flex-end", "important");
            el.style.setProperty("margin-left", "auto", "important");
            el.style.setProperty("margin-right", "0", "important");
        } else {
            el.style.setProperty("align-self", "flex-start", "important");
            el.style.setProperty("margin-left", "0", "important");
            el.style.setProperty("margin-right", "auto", "important");
        }
    }

    function applySlideGridPositions(slide) {
        const surface = document.getElementById("activeSlideSurface");
        if (!surface || !slide) return;

        const tpl = slide.template || "capa";
        const rules = getTemplateGridRules(tpl, slide);

        // Sanitiza posições conforme o que é permitido no template atual
        const posTitulo = rules.posTitulo.includes(slide.posTitulo) ? slide.posTitulo : "";
        const posTexto = rules.posTexto.includes(slide.posTexto) ? slide.posTexto : "";
        const posImagem = rules.posImagem.includes(slide.posImagem) ? slide.posImagem : "";
        const posLogos = rules.posLogos.includes(slide.posLogos) ? slide.posLogos : rules.defaultLogos;
        const posOds = rules.posOds.includes(slide.posOds) ? slide.posOds : rules.defaultOds;
        const posQr = rules.posQr.includes(slide.posQr) ? slide.posQr : rules.defaultQr;

        const isAbsoluteNineGrid = (rules.mode === "nine-grid");

        // 1. Atributos de estado na superfície (somente ativa posicionamento absoluto no modo nine-grid)
        if (posTitulo && isAbsoluteNineGrid) surface.setAttribute("data-has-pos-titulo", "1");
        else surface.removeAttribute("data-has-pos-titulo");

        if (posTexto && isAbsoluteNineGrid) surface.setAttribute("data-has-pos-texto", "1");
        else surface.removeAttribute("data-has-pos-texto");

        if (posImagem && isAbsoluteNineGrid) surface.setAttribute("data-has-pos-imagem", "1");
        else surface.removeAttribute("data-has-pos-imagem");

        const isMpLinhaTempo = (tpl === "modulos_pilares");
        const effectivePosLogos = (isMpLinhaTempo && !rules.posLogos.includes(slide.posLogos))
            ? "top-right"
            : posLogos;

        if (effectivePosLogos) {
            surface.setAttribute("data-has-pos-logos", "1");
            surface.setAttribute("data-pos-logos", effectivePosLogos);
        } else {
            surface.removeAttribute("data-has-pos-logos");
            surface.removeAttribute("data-pos-logos");
        }

        // 2. Limpar estilos de grid anteriores de todos os elementos
        surface.querySelectorAll(".preview-titulo, .preview-subtitulo").forEach(el => {
            resetGridInlineStyles(el);
            el.style.removeProperty("align-self");
            el.style.removeProperty("margin-left");
            el.style.removeProperty("margin-right");
        });
        const itWrapper = surface.querySelector(".layout-imagem-texto .it-content-wrapper");
        const itLeft = surface.querySelector(".layout-imagem-texto .it-left");
        const apresRow = surface.querySelector(".layout-apresentador .apres-editorial-grid, .layout-apresentador .apres-content-row, .layout-apresentador");
        const apresLeftCol = surface.querySelector(".layout-apresentador .apres-photo-col, .layout-apresentador .apres-left-col");
        const mpBgWrap = surface.querySelector(".mp-bg-image-wrapper");
        const mpTopRow = surface.querySelector(".mp-top-bar-row");
        const mpFooterRow = surface.querySelector(".mp-footer-row");
        resetGridInlineStyles(itLeft);
        resetGridInlineStyles(apresLeftCol);
        if (itWrapper) itWrapper.style.removeProperty("flex-direction");
        if (apresRow && (apresRow.classList.contains("apres-editorial-grid") || apresRow.classList.contains("apres-content-row"))) apresRow.style.removeProperty("flex-direction");
        if (mpTopRow) mpTopRow.style.removeProperty("flex-direction");
        if (mpFooterRow) mpFooterRow.style.removeProperty("flex-direction");

        // Restaura estilos padrão do mpBgImageWrapper quando não personalizado
        if (mpBgWrap) {
            mpBgWrap.style.top = "0";
            mpBgWrap.style.bottom = "0";
            mpBgWrap.style.width = (tpl === "modulos_pilares" && slide.mpFaixaNitida) ? "36%" : "38%";
            mpBgWrap.style.height = "auto";
            mpBgWrap.style.transform = "none";
            if (posImagem === "middle-right") {
                mpBgWrap.style.left = "auto";
                mpBgWrap.style.right = "0";
            } else {
                mpBgWrap.style.left = "0";
                mpBgWrap.style.right = "auto";
            }
        }

        // 3. Aplicar posição de Título e Texto conforme o modo do template
        const layout = getActiveLayoutContainer(surface, tpl, slide) || surface;
        if (rules.mode === "header-align" || rules.mode === "column-split") {
            // Alinhamento limpo no fluxo do cabeçalho/coluna (Esquerda / Centro / Direita) — ZERO sobreposição!
            if (posTitulo) {
                layout.querySelectorAll(".preview-titulo").forEach(el => {
                    applyHeaderAlignToText(el, posTitulo);
                    if (tpl === "imagem_texto" && slide.itLayout !== "lado" && el.id === "itMainTitle") {
                        el.style.removeProperty("width");
                        el.style.removeProperty("margin-left");
                        el.style.removeProperty("margin-right");
                    }
                });
            }
            if (posTexto) {
                layout.querySelectorAll(".preview-subtitulo").forEach(el => applyHeaderAlignToText(el, posTexto));
            }

            // Em Módulos/Pilares Linha do Tempo: se logos forem top-left, inverte barra superior para nunca sobrepor o título
            if (isMpLinhaTempo && mpTopRow && effectivePosLogos === "top-left") {
                mpTopRow.style.flexDirection = "row-reverse";
            }
            // Se ODS for bottom-left no Linha do Tempo, inverte rodapé (ODS esquerda, fontes direita)
            if (isMpLinhaTempo && mpFooterRow && posOds === "bottom-left") {
                mpFooterRow.style.flexDirection = "row-reverse";
            }
        } else if (rules.mode === "nine-grid") {
            const sameCell = !!(posTitulo && posTexto && posTitulo === posTexto);
            const isMapa = (tpl === "mapa");

            if (posTitulo) {
                const targetTitulos = (tpl === "video")
                    ? surface.querySelectorAll(".layout-video .video-title-text")
                    : surface.querySelectorAll(".preview-titulo");
                targetTitulos.forEach(el => {
                    applyNineGridToElement(el, posTitulo, { sameCell, isTitulo: true, isMapa });
                    if (tpl === "video") {
                        el.style.setProperty("z-index", "26", "important");
                        el.style.setProperty("pointer-events", "none", "important");
                    }
                });
            }
            if (posTexto) {
                surface.querySelectorAll(".preview-subtitulo").forEach(el => {
                    applyNineGridToElement(el, posTexto, { sameCell, isTexto: true, isMapa });
                });
            }
        }

        // 4. Aplicar posição de Imagem (Esquerda ou Direita sem sobreposição nos layouts de 2 colunas)
        if (posImagem && tpl !== "video") {
            if (tpl === "imagem_texto" && itWrapper) {
                itWrapper.style.flexDirection = (posImagem === "middle-right") ? "row-reverse" : "row";
                const itLayoutNode = surface.querySelector(".layout-imagem-texto");
                if (itLayoutNode) itLayoutNode.classList.toggle("it-media-right", posImagem === "middle-right");
            } else if (tpl === "apresentador" && apresLeftCol && apresLeftCol.parentElement) {
                apresLeftCol.parentElement.style.flexDirection = (posImagem === "middle-right") ? "row-reverse" : "row";
            } else if (tpl === "modulos_pilares" && mpBgWrap) {
                const mpBgOverlay = document.getElementById("mpBgOverlay");
                const bgHex = slide.corFundo || "#ffffff";
                const bodyBgImg = slide.bgGeral || slide.bgCapa || "";
                const filtro = slide.filtroFundo || "nenhum";
                const isDarkBg = isDarkBgSurface(bgHex, bodyBgImg, filtro);
                const edgeColor = (!!bodyBgImg || isLightFilter(filtro)) ? "transparent" : bgHex;
                if (mpBgOverlay && !slide.mpFaixaNitida) {
                    const fadeDir = (posImagem === "middle-right") ? "to left" : "to right";
                    mpBgOverlay.style.background = isDarkBg
                        ? `linear-gradient(${fadeDir}, rgba(8, 16, 38, 0.15) 0%, rgba(8, 16, 38, 0.65) 62%, ${edgeColor} 100%)`
                        : `linear-gradient(${fadeDir}, rgba(255, 255, 255, 0.20) 0%, rgba(255, 255, 255, 0.78) 65%, ${edgeColor} 100%)`;
                }
            }
        }

        // 5. Aplicar posição dos ODS (estritamente cantos permitidos)
        const odsAtivo = Boolean(slide.ods && Array.isArray(slide.odsNums) && slide.odsNums.length > 0);
        activeSlideSurface.dataset.hasOds = odsAtivo ? "1" : "0";
        activeSlideSurface.dataset.posOds = posOds;
        const odsContainer = document.getElementById("global-ods-top-right");
        if (odsContainer) {
            const hasLogos = Array.isArray(slide.logos) && slide.logos.length > 0;
            const effectiveLogosCorner = effectivePosLogos || rules.defaultLogos;
            const collidesWithLogos = hasLogos && (posOds === effectiveLogosCorner);
            const encBottomClear = (tpl === "encerramento" && posOds.startsWith("bottom-")) ? "9.5cqw" : null;
            const vOffset = encBottomClear || (collidesWithLogos ? "8.2cqw" : "2.2cqw");

            odsContainer.style.top = "auto";
            odsContainer.style.bottom = "auto";
            odsContainer.style.left = "auto";
            odsContainer.style.right = "auto";
            odsContainer.style.marginLeft = "0";
            odsContainer.style.marginRight = "0";
            odsContainer.style.width = "auto";
            odsContainer.style.removeProperty("transform");
            odsContainer.style.removeProperty("transform-origin");

            if (posOds === "top-left") {
                odsContainer.style.top = vOffset;
                odsContainer.style.left = "2.5cqw";
            } else if (posOds === "top-center") {
                odsContainer.style.top = vOffset;
                odsContainer.style.left = "0";
                odsContainer.style.right = "0";
                odsContainer.style.width = "fit-content";
                odsContainer.style.marginLeft = "auto";
                odsContainer.style.marginRight = "auto";
            } else if (posOds === "top-right") {
                odsContainer.style.top = vOffset;
                odsContainer.style.right = "2.5cqw";
            } else if (posOds === "bottom-left") {
                odsContainer.style.bottom = vOffset;
                odsContainer.style.left = "2.5cqw";
            } else if (posOds === "bottom-center") {
                odsContainer.style.bottom = vOffset;
                odsContainer.style.left = "0";
                odsContainer.style.right = "0";
                odsContainer.style.width = "fit-content";
                odsContainer.style.marginLeft = "auto";
                odsContainer.style.marginRight = "auto";
            } else if (posOds === "bottom-right") {
                odsContainer.style.bottom = vOffset;
                odsContainer.style.right = "2.5cqw";
            }
        }

        // 5b. Aplicar posição do QR Code (mesmo sistema de 6 posições: Topo e Rodapé)
        const qrContainer = surface.querySelector(".global-slots-container");
        activeSlideSurface.dataset.hasQr = slide.qr ? "1" : "0";
        activeSlideSurface.dataset.posQr = posQr;
        if (qrContainer) {
            const hasLogos = Array.isArray(slide.logos) && slide.logos.length > 0;
            const isVideoRodapeQr = (tpl === "video" && slide.videoLayout === "rodape_branco");
            const effectiveLogosCorner = effectivePosLogos || rules.defaultLogos;
            const collidesLogos = hasLogos && !isVideoRodapeQr && (posQr === effectiveLogosCorner);
            const collidesOds = odsAtivo && !isMpLinhaTempo && !isVideoRodapeQr && (posQr === posOds);
            const encBottomClear = (tpl === "encerramento" && posQr.startsWith("bottom-"))
                ? "9.5cqw"
                : ((isVideoRodapeQr && posQr.startsWith("bottom-")) ? "8.8cqw" : null);
            const qrVOffset = encBottomClear || ((collidesLogos && collidesOds) ? "13.5cqw" : ((collidesLogos || collidesOds) ? "7.8cqw" : "2.2cqw"));

            qrContainer.style.top = "auto";
            qrContainer.style.bottom = "auto";
            qrContainer.style.left = "auto";
            qrContainer.style.right = "auto";
            qrContainer.style.marginLeft = "0";
            qrContainer.style.marginRight = "0";
            qrContainer.style.width = "auto";

            if (posQr === "top-left") {
                qrContainer.style.top = qrVOffset;
                qrContainer.style.left = "2.5cqw";
            } else if (posQr === "top-center") {
                qrContainer.style.top = qrVOffset;
                qrContainer.style.left = "0";
                qrContainer.style.right = "0";
                qrContainer.style.width = "fit-content";
                qrContainer.style.marginLeft = "auto";
                qrContainer.style.marginRight = "auto";
            } else if (posQr === "top-right") {
                qrContainer.style.top = qrVOffset;
                qrContainer.style.right = "2.5cqw";
            } else if (posQr === "bottom-left") {
                qrContainer.style.bottom = qrVOffset;
                qrContainer.style.left = "2.5cqw";
            } else if (posQr === "bottom-center") {
                qrContainer.style.bottom = qrVOffset;
                qrContainer.style.left = "0";
                qrContainer.style.right = "0";
                qrContainer.style.width = "fit-content";
                qrContainer.style.marginLeft = "auto";
                qrContainer.style.marginRight = "auto";
            } else {
                qrContainer.style.bottom = qrVOffset;
                qrContainer.style.right = "2.5cqw";
            }
        }

        // 6. Executa o motor anti-sobreposição geométrica em tempo real
        scheduleCollisionCheck(slide);
    }

    // =========================================================================
    // MOTOR ANTI-SOBREPOSIÇÃO (GARANTE ZERO COLISÃO NO SLIDE)
    // Mede retângulos reais (getBoundingClientRect) e reduz escala ou afasta
    // elementos (Logos, Título, Subtítulo, ODS, QR Code, Imagem) se houver colisão.
    // =========================================================================
    let collisionRafId = null;

    function scheduleCollisionCheck(slide) {
        if (collisionRafId) cancelAnimationFrame(collisionRafId);
        collisionRafId = requestAnimationFrame(() => {
            const surface = document.getElementById("activeSlideSurface");
            if (surface) resolveSlideCollisions(surface, slide || slides.find(s => s.id === activeSlideId));
        });
    }

    function isElementVisibleOnSlide(el) {
        if (!el) return false;
        const style = window.getComputedStyle(el);
        if (style.display === "none" || style.visibility === "hidden" || parseFloat(style.opacity) === 0) return false;
        const r = el.getBoundingClientRect();
        return r.width > 1 && r.height > 1;
    }

    function rectsOverlap(a, b, pad = 6) {
        if (!a || !b || a.width <= 1 || a.height <= 1 || b.width <= 1 || b.height <= 1) return false;
        return !(
            a.right + pad <= b.left ||
            a.left >= b.right + pad ||
            a.bottom + pad <= b.top ||
            a.top >= b.bottom + pad
        );
    }

    function getActiveLayoutContainer(surface, tpl, slide) {
        if (tpl === "modulos_pilares") {
            return (slide && (slide.mp_estilo || "linha_tempo") === "cards")
                ? surface.querySelector(".mp-view-cards")
                : surface.querySelector(".mp-view-linha-tempo");
        }
        const map = {
            capa: ".layout-capa",
            imagem_texto: ".layout-imagem-texto",
            indicadores: ".layout-indicadores",
            grafico: ".layout-grafico",
            mapa: ".layout-mapa",
            video: ".layout-video",
            encerramento: ".layout-encerramento",
            apresentador: ".layout-apresentador",
            premios_marcos: ".layout-premios-marcos"
        };
        return map[tpl] ? surface.querySelector(map[tpl]) : surface;
    }

    function setCornerPositionStyles(el, corner, vOffset = "2cqw", hOffset = "2.5cqw") {
        if (!el) return;
        el.style.setProperty("position", "absolute", "important");
        el.style.setProperty("top", corner.startsWith("top-") ? vOffset : "auto", "important");
        el.style.setProperty("bottom", corner.startsWith("bottom-") ? vOffset : "auto", "important");
        el.style.setProperty("left", corner.endsWith("-left") ? hOffset : "auto", "important");
        el.style.setProperty("right", corner.endsWith("-right") ? hOffset : "auto", "important");
        el.style.setProperty("transform-origin", corner.replace("-", " "), "important");
    }

    function resolveSlideCollisions(surface, slide) {
        if (!surface || !slide) return;
        const tpl = slide.template || "capa";
        if (tpl === "video") return;

        const sRect = surface.getBoundingClientRect();
        if (sRect.width < 40 || sRect.height < 40) return;

        const layout = getActiveLayoutContainer(surface, tpl, slide) || surface;

        // 1. Limpa ajustes transitórios anteriores de anti-sobreposição
        surface.querySelectorAll("[data-ao-adjusted='1']").forEach(el => {
            el.removeAttribute("data-ao-adjusted");
            el.style.removeProperty("margin-top");
            el.style.removeProperty("margin-bottom");
            if (el.classList.contains("slide-top-brand")) {
                el.style.removeProperty("transform");
                el.style.removeProperty("transform-origin");
                el.style.removeProperty("position");
                el.style.removeProperty("top");
                el.style.removeProperty("bottom");
                el.style.removeProperty("left");
                el.style.removeProperty("right");
            }
            if (el.id === "global-ods-top-right") {
                el.style.removeProperty("transform");
                el.style.removeProperty("transform-origin");
            }
        });

        // Restaura tamanhos de fonte configurados pelo usuário antes de recalcular colisões
        const titleEl = layout.querySelector(".preview-titulo");
        const subtitleEl = layout.querySelector(".preview-subtitulo");
        const isPrem = (tpl === "premios_marcos");
        const isItTopo = (tpl === "imagem_texto" && (slide.itLayout || "topo") !== "lado");
        const effectiveTamTit = (isPrem && (!slide.tamanhoTitulo || Number(slide.tamanhoTitulo) === 4.0))
            ? 3.1
            : ((isItTopo && (!slide.tamanhoTitulo || Number(slide.tamanhoTitulo) === 4.0)) ? 2.8 : slide.tamanhoTitulo);
        const effectiveTamSub = (isPrem && (!slide.tamanhoSubtitulo || Number(slide.tamanhoSubtitulo) === 1.8))
            ? 1.15
            : slide.tamanhoSubtitulo;
        if (titleEl && effectiveTamTit) {
            titleEl.style.setProperty("font-size", `${effectiveTamTit}cqw`, "important");
        }
        if (subtitleEl && effectiveTamSub) {
            subtitleEl.style.setProperty("font-size", `${effectiveTamSub}cqw`, "important");
        }

        const logosEl = (tpl === "encerramento" && layout.dataset && layout.dataset.encLogosFooter === "1")
            ? document.getElementById("encFooterLogos")
            : layout.querySelector(".slide-top-brand");
        const odsEl = document.getElementById("global-ods-top-right");
        const qrEl = surface.querySelector(".global-slots-container");
        const imageEl = layout.querySelector(".grid-positioned-image");

        const skipLogoCollisionShift = (
            (tpl === "capa" && surface.dataset.capaSplitLogos === "1") ||
            (tpl === "imagem_texto" && slide.itLayout !== "lado" && ["top-left", "top-right"].includes(surface.getAttribute("data-pos-logos") || "top-right")) ||
            (tpl === "encerramento" && layout.dataset && layout.dataset.encLogosFooter === "1")
        );

        const hasVisibleLogos = isElementVisibleOnSlide(logosEl) && logosEl.innerHTML.trim() !== "";
        const hasVisibleTitle = isElementVisibleOnSlide(titleEl);
        const hasVisibleSubtitle = isElementVisibleOnSlide(subtitleEl);
        const hasVisibleOds = isElementVisibleOnSlide(odsEl) && odsEl.innerHTML.trim() !== "";
        const hasVisibleQr = isElementVisibleOnSlide(qrEl) && qrEl.innerHTML.trim() !== "";
        const hasVisibleImg = isElementVisibleOnSlide(imageEl);

        // 2. Reserva safe-zone dinâmica baseada na altura real das logos absolutas
        if (hasVisibleLogos && !skipLogoCollisionShift && surface.getAttribute("data-has-pos-logos") === "1") {
            const logoPos = surface.getAttribute("data-pos-logos") || "top-left";
            const lr = logosEl.getBoundingClientRect();
            const safeCqw = Math.max(5.8, Math.min(13.5, (lr.height / sRect.width) * 100 + 3.4));
            if (logoPos.startsWith("top-")) {
                surface.style.setProperty("--logo-safe-top", `${safeCqw.toFixed(2)}cqw`);
            } else {
                surface.style.setProperty("--logo-safe-bottom", `${safeCqw.toFixed(2)}cqw`);
            }
        } else {
            surface.style.removeProperty("--logo-safe-top");
            surface.style.removeProperty("--logo-safe-bottom");
        }

        // 3. REGRA CRÍTICA: LOGOS NUNCA PODEM FICAR EM CIMA DO TÍTULO (OU SUBTÍTULO)
        if (hasVisibleLogos && !skipLogoCollisionShift && (hasVisibleTitle || hasVisibleSubtitle)) {
            let lRect = logosEl.getBoundingClientRect();
            let tRect = hasVisibleTitle ? titleEl.getBoundingClientRect() : null;
            let subRect = hasVisibleSubtitle ? subtitleEl.getBoundingClientRect() : null;

            const hitsText = () =>
                (tRect && rectsOverlap(lRect, tRect, 6)) ||
                (subRect && rectsOverlap(lRect, subRect, 6));

            if (hitsText()) {
                logosEl.setAttribute("data-ao-adjusted", "1");
                const currentCorner = surface.getAttribute("data-pos-logos") || "top-right";
                const origin = currentCorner.replace("-", " ");

                // Tentativa A: diminuir progressivamente o tamanho das logos
                for (const sc of [0.85, 0.74, 0.64]) {
                    logosEl.style.setProperty("transform-origin", origin, "important");
                    logosEl.style.setProperty("transform", `scale(${sc})`, "important");
                    lRect = logosEl.getBoundingClientRect();
                    if (!hitsText()) break;
                }

                // Tentativa B: se ainda sobrepõe, mover as logos para o primeiro canto livre sem colisão
                if (hitsText()) {
                    const candidateCorners = ["top-right", "bottom-right", "bottom-left", "top-left"]
                        .filter(c => c !== currentCorner);
                    let foundFree = false;
                    for (const corner of candidateCorners) {
                        setCornerPositionStyles(logosEl, corner, "2cqw", "2.5cqw");
                        logosEl.style.setProperty("transform", "scale(0.82)", "important");
                        lRect = logosEl.getBoundingClientRect();
                        const oRect = hasVisibleOds ? odsEl.getBoundingClientRect() : null;
                        const qRect = hasVisibleQr ? qrEl.getBoundingClientRect() : null;
                        const iRect = hasVisibleImg ? imageEl.getBoundingClientRect() : null;
                        if (
                            !hitsText() &&
                            (!oRect || !rectsOverlap(lRect, oRect, 4)) &&
                            (!qRect || !rectsOverlap(lRect, qRect, 4)) &&
                            (!iRect || !rectsOverlap(lRect, iRect, 4))
                        ) {
                            foundFree = true;
                            break;
                        }
                    }

                    // Tentativa C: se todos os cantos tocarem algo, afasta o título para baixo das logos
                    if (!foundFree && hasVisibleTitle) {
                        setCornerPositionStyles(logosEl, currentCorner, "1.6cqw", "2.5cqw");
                        logosEl.style.setProperty("transform", "scale(0.72)", "important");
                        lRect = logosEl.getBoundingClientRect();
                        tRect = titleEl.getBoundingClientRect();
                        if (rectsOverlap(lRect, tRect, 6)) {
                            const shiftPx = Math.ceil(lRect.bottom + 10 - tRect.top);
                            const isAbs = window.getComputedStyle(titleEl).position === "absolute";
                            titleEl.setAttribute("data-ao-adjusted", "1");
                            if (isAbs) {
                                const newTopPx = Math.min(sRect.height - tRect.height - 12, (tRect.top - sRect.top) + shiftPx);
                                titleEl.style.setProperty("top", `${Math.max(8, newTopPx)}px`, "important");
                                titleEl.style.setProperty("bottom", "auto", "important");
                                titleEl.style.setProperty("transform", "none", "important");
                            } else {
                                titleEl.style.setProperty("margin-top", `${Math.max(8, shiftPx)}px`, "important");
                            }
                        }
                    }
                }
            }
        }

        // 4. REGRA: TÍTULO NUNCA SOBRE O SUBTÍTULO (afasta ou reduz fonte se faltar espaço)
        if (hasVisibleTitle && hasVisibleSubtitle) {
            let tRect = titleEl.getBoundingClientRect();
            let subRect = subtitleEl.getBoundingClientRect();
            if (rectsOverlap(tRect, subRect, 4)) {
                subtitleEl.setAttribute("data-ao-adjusted", "1");
                const gapPx = Math.max(8, Math.round(sRect.height * 0.018));
                const shiftDown = Math.ceil(tRect.bottom + gapPx - subRect.top);
                const isSubAbs = window.getComputedStyle(subtitleEl).position === "absolute";

                if (subRect.bottom + shiftDown <= sRect.bottom - 10) {
                    if (isSubAbs) {
                        const newTop = (subRect.top - sRect.top) + shiftDown;
                        subtitleEl.style.setProperty("top", `${newTop}px`, "important");
                        subtitleEl.style.setProperty("bottom", "auto", "important");
                        // Mantém centralização horizontal se existir
                        const tx = (slide.posTexto && slide.posTexto.endsWith("-center")) ? "-50%" : "0";
                        subtitleEl.style.setProperty("transform", tx !== "0" ? `translate(${tx}, 0)` : "none", "important");
                    } else {
                        subtitleEl.style.setProperty("margin-top", `${shiftDown}px`, "important");
                    }
                } else {
                    // Sem espaço abaixo: reduz levemente as fontes para caber sem sobrepor
                    const curTit = parseFloat(effectiveTamTit) || 4.0;
                    const curSub = parseFloat(effectiveTamSub) || 1.8;
                    titleEl.style.setProperty("font-size", `${Math.max(2.0, curTit * 0.78).toFixed(2)}cqw`, "important");
                    subtitleEl.style.setProperty("font-size", `${Math.max(1.0, curSub * 0.82).toFixed(2)}cqw`, "important");
                    tRect = titleEl.getBoundingClientRect();
                    subRect = subtitleEl.getBoundingClientRect();
                    if (rectsOverlap(tRect, subRect, 4)) {
                        const newShift = Math.ceil(tRect.bottom + 6 - subRect.top);
                        if (isSubAbs) {
                            const clampedTop = Math.min(sRect.height - subRect.height - 8, (subRect.top - sRect.top) + newShift);
                            subtitleEl.style.setProperty("top", `${Math.max(8, clampedTop)}px`, "important");
                            subtitleEl.style.setProperty("bottom", "auto", "important");
                        } else {
                            subtitleEl.style.setProperty("margin-top", `${Math.max(6, newShift)}px`, "important");
                        }
                    }
                }
            }
        }

        // 5. REGRA: IMAGEM EM GRID NUNCA SOBRE TÍTULO OU SUBTÍTULO
        if (hasVisibleImg) {
            const iRect = imageEl.getBoundingClientRect();
            const imgCenterX = iRect.left + iRect.width / 2;
            const slideMidX = sRect.left + sRect.width / 2;
            const pushToRight = imgCenterX <= slideMidX;

            [titleEl, subtitleEl].forEach(txtEl => {
                if (!isElementVisibleOnSlide(txtEl)) return;
                const tr = txtEl.getBoundingClientRect();
                if (rectsOverlap(iRect, tr, 6)) {
                    txtEl.setAttribute("data-ao-adjusted", "1");
                    const isAbs = window.getComputedStyle(txtEl).position === "absolute";
                    if (isAbs) {
                        txtEl.style.setProperty("max-width", "46%", "important");
                        if (pushToRight) {
                            txtEl.style.setProperty("left", "auto", "important");
                            txtEl.style.setProperty("right", "4cqw", "important");
                            txtEl.style.setProperty("text-align", "right", "important");
                        } else {
                            txtEl.style.setProperty("left", "4cqw", "important");
                            txtEl.style.setProperty("right", "auto", "important");
                            txtEl.style.setProperty("text-align", "left", "important");
                        }
                        txtEl.style.setProperty("transform", "none", "important");
                    }
                }
            });
        }

        // 6. REGRA: ODS NUNCA SOBRE LOGOS, TÍTULO, SUBTÍTULO OU QR CODE
        if (hasVisibleOds) {
            const checkOdsCollision = () => {
                const oRect = odsEl.getBoundingClientRect();
                const blockers = [logosEl, titleEl, subtitleEl, imageEl, qrEl].filter(isElementVisibleOnSlide);
                return blockers.some(b => rectsOverlap(oRect, b.getBoundingClientRect(), 5));
            };

            if (checkOdsCollision()) {
                odsEl.setAttribute("data-ao-adjusted", "1");
                const corners = ["bottom-right", "top-right", "bottom-left", "top-left"];
                let moved = false;
                for (const c of corners) {
                    setCornerPositionStyles(odsEl, c, "2.2cqw", "2.5cqw");
                    if (!checkOdsCollision()) {
                        moved = true;
                        break;
                    }
                }
                if (!moved) {
                    // Diminui ODS e posiciona no canto inferior direito com respiro
                    setCornerPositionStyles(odsEl, "bottom-right", "1.8cqw", "2.2cqw");
                    odsEl.style.setProperty("transform", "scale(0.75)", "important");
                }
            }
        }

        // 7. REGRA: QR CODE respeita estritamente a posição posQr escolhida pelo usuário
        // (o deslocamento vertical anti-colisão já é calculado em applySlideGridPositions)
    }

    // Revalida colisões automaticamente se o canvas do editor mudar de tamanho
    const activeSurfaceObserverTarget = document.getElementById("activeSlideSurface");
    if (activeSurfaceObserverTarget && typeof ResizeObserver !== "undefined") {
        const slideResizeObs = new ResizeObserver(() => {
            const currentSlide = slides.find(s => s.id === activeSlideId);
            if (currentSlide) scheduleCollisionCheck(currentSlide);
        });
        slideResizeObs.observe(activeSurfaceObserverTarget);
    }

    function syncPosicaoGridUI(slide) {
        if (!slide) return;
        const tpl = slide.template || "capa";
        const rules = getTemplateGridRules(tpl, slide);

        const controlsWrap = document.getElementById("posGridControlsWrap");
        const videoNotice = document.getElementById("posGridVideoNotice");
        if (controlsWrap && videoNotice) {
            const isDisabled = rules.mode === "disabled";
            controlsWrap.style.display = isDisabled ? "none" : "block";
            videoNotice.style.display = isDisabled ? "block" : "none";
        }

        // Atualiza badges explicativos conforme o template ativo
        const contentBadge = document.getElementById("posGridContentBadge");
        if (contentBadge) contentBadge.textContent = rules.badge;
        const cornersBadge = document.getElementById("posGridCornersBadge");
        if (cornersBadge) cornersBadge.textContent = rules.cornersBadge;

        // Oculta cards de Texto/Imagem nos templates que não utilizam esses blocos
        const cardTexto = document.getElementById("posGridCardTexto");
        const cardImagem = document.getElementById("posGridCardImagem");
        const contentRow = document.getElementById("posGridContentRow");
        const hasTextoGrid = rules.posTexto.length > 0;
        const hasImagemGrid = rules.posImagem.length > 0;
        if (cardTexto) cardTexto.style.display = hasTextoGrid ? "flex" : "none";
        if (cardImagem) cardImagem.style.display = hasImagemGrid ? "flex" : "none";
        if (contentRow) {
            const visibleCols = 1 + (hasTextoGrid ? 1 : 0) + (hasImagemGrid ? 1 : 0);
            contentRow.classList.toggle("pos-grid-3cols", visibleCols === 3);
            contentRow.classList.toggle("pos-grid-2cols", visibleCols === 2);
            contentRow.style.gridTemplateColumns = visibleCols === 1 ? "1fr" : "";
        }

        const mapValues = {
            posTitulo: rules.posTitulo.includes(slide.posTitulo) ? slide.posTitulo : "",
            posTexto: rules.posTexto.includes(slide.posTexto) ? slide.posTexto : "",
            posImagem: rules.posImagem.includes(slide.posImagem) ? slide.posImagem : "",
            posLogos: rules.posLogos.includes(slide.posLogos) ? slide.posLogos : rules.defaultLogos,
            posOds: rules.posOds.includes(slide.posOds) ? slide.posOds : rules.defaultOds,
            posQr: rules.posQr.includes(slide.posQr) ? slide.posQr : rules.defaultQr
        };

        document.querySelectorAll(".pos-grid-matrix").forEach(matrix => {
            const target = matrix.getAttribute("data-grid-target");
            const allowedList = rules[target] || [];
            const activeVal = mapValues[target] || "";

            matrix.querySelectorAll(".pos-grid-btn").forEach(btn => {
                const pos = btn.getAttribute("data-pos");
                const isAllowed = allowedList.includes(pos);
                btn.disabled = !isAllowed;
                btn.classList.toggle("pos-grid-btn-locked", !isAllowed);
                btn.classList.toggle("active", isAllowed && pos === activeVal);
            });
        });
    }

    // Event listeners dos seletores de Grid (respeitando estritamente a matriz permitida do template)
    document.querySelectorAll(".pos-grid-matrix .pos-grid-btn").forEach(btn => {
        btn.addEventListener("click", () => {
            const slide = slides.find(s => s.id === activeSlideId);
            if (!slide) return;
            const matrix = btn.closest(".pos-grid-matrix");
            const target = matrix ? matrix.getAttribute("data-grid-target") : null;
            const pos = btn.getAttribute("data-pos");
            if (!target || !pos) return;

            const rules = getTemplateGridRules(slide.template || "capa", slide);
            const allowedList = rules[target] || [];
            if (!allowedList.includes(pos)) return;

            if (target === "posLogos" || target === "posOds" || target === "posQr") {
                slide[target] = pos;
            } else {
                // Permite alternar (clicar na mesma posição ativa restaura para o padrão do template)
                slide[target] = (slide[target] === pos) ? "" : pos;
            }

            applySlideGridPositions(slide);
            syncPosicaoGridUI(slide);
            updateActiveThumbnail();
        });
    });

    const btnResetPosicoesGrid = document.getElementById("btnResetPosicoesGrid");
    if (btnResetPosicoesGrid) {
        btnResetPosicoesGrid.addEventListener("click", () => {
            const slide = slides.find(s => s.id === activeSlideId);
            if (!slide) return;
            const rules = getTemplateGridRules(slide.template || "capa", slide);
            slide.posTitulo = "";
            slide.posTexto = "";
            slide.posImagem = "";
            slide.posLogos = rules.defaultLogos;
            slide.posOds = rules.defaultOds;
            slide.posQr = rules.defaultQr;
            applySlideGridPositions(slide);
            syncPosicaoGridUI(slide);
            updateActiveThumbnail();
        });
    }

    const CHART_PALETA_SIT = ["#86ad44", "#e59a1a", "#c0392b", "#1e78b4", "#0e9f87", "#233645", "#0052ff", "#39afd3", "#7c3aed", "#f59e0b"];

    function formatarValorChartLabel(rawVal, unit) {
        const num = Number(rawVal);
        if (!isFinite(num)) return "";
        const formatted = Number.isInteger(num)
            ? num.toLocaleString("pt-BR")
            : num.toLocaleString("pt-BR", { minimumFractionDigits: 0, maximumFractionDigits: 2 });
        const u = String(unit || "").trim();
        return u ? `${formatted} ${u}` : formatted;
    }

    function cbParseColorLuminance(colorStr) {
        if (!colorStr || typeof colorStr !== "string") return null;
        const c = colorStr.trim();
        if (c.startsWith("#")) {
            const hex = c.slice(1);
            const full = hex.length === 3 ? hex.split("").map(ch => ch + ch).join("") : hex.slice(0, 6);
            if (full.length !== 6) return null;
            const r = parseInt(full.slice(0, 2), 16);
            const g = parseInt(full.slice(2, 4), 16);
            const b = parseInt(full.slice(4, 6), 16);
            if (isNaN(r) || isNaN(g) || isNaN(b)) return null;
            return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
        }
        const m = c.match(/rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/i);
        if (m) {
            return (0.299 * Number(m[1]) + 0.587 * Number(m[2]) + 0.114 * Number(m[3])) / 255;
        }
        return null;
    }

    function cbChooseChartLabelColor(candidateColor, isDarkBg) {
        const lum = cbParseColorLuminance(candidateColor);
        const fallback = isDarkBg ? "#f8fafc" : "#0f172a";
        if (lum === null) return fallback;
        const bgLum = isDarkBg ? 0.06 : 0.96;
        const contrast = (Math.max(lum, bgLum) + 0.05) / (Math.min(lum, bgLum) + 0.05);
        return contrast >= 2.8 ? candidateColor : fallback;
    }

    const cbValueLabelsPlugin = {
        id: "cbValueLabels",
        afterDatasetsDraw(chart, args, pluginOptions) {
            if (!pluginOptions || pluginOptions.enabled === false) return;
            const ctx = chart.ctx;
            const isDarkBg = Boolean(pluginOptions.isDarkBg);
            const unit = String(pluginOptions.unit || "").trim();
            const isMulticor = Boolean(pluginOptions.multicor);
            const chartArea = chart.chartArea || { top: 0, bottom: chart.height, left: 0, right: chart.width };
            const fontSize = Math.max(10, Math.min(16, Math.round((chart.width || 600) * 0.017)));

            ctx.save();
            ctx.font = `700 ${fontSize}px Inter, sans-serif`;

            (chart.data.datasets || []).forEach((dataset, dsIndex) => {
                const meta = chart.getDatasetMeta(dsIndex);
                if (!meta || meta.hidden) return;
                const isHorizontalBar = (meta.type === "bar" && chart.options && chart.options.indexAxis === "y");
                const isPieLike = (meta.type === "pie" || meta.type === "doughnut");

                (meta.data || []).forEach((el, idx) => {
                    const rawVal = dataset.data[idx];
                    if (rawVal === null || rawVal === undefined || rawVal === "" || isNaN(Number(rawVal))) return;
                    const labelTxt = formatarValorChartLabel(rawVal, unit);
                    if (!labelTxt) return;

                    let candidateColor = dataset.borderColor || dataset.backgroundColor;
                    if (Array.isArray(dataset.backgroundColor) && dataset.backgroundColor[idx]) {
                        candidateColor = dataset.backgroundColor[idx];
                    } else if (Array.isArray(dataset.pointBackgroundColor) && dataset.pointBackgroundColor[idx]) {
                        candidateColor = dataset.pointBackgroundColor[idx];
                    }

                    const isNeg = Number(rawVal) < 0;
                    const haloStroke = isDarkBg ? "rgba(15, 23, 42, 0.88)" : "rgba(255, 255, 255, 0.94)";

                    if (isPieLike) {
                        const pos = typeof el.tooltipPosition === "function" ? el.tooltipPosition() : { x: el.x, y: el.y };
                        const sliceLum = cbParseColorLuminance(candidateColor);
                        ctx.textAlign = "center";
                        ctx.textBaseline = "middle";
                        ctx.fillStyle = (sliceLum !== null && sliceLum > 0.58) ? "#0f172a" : "#ffffff";
                        ctx.fillText(labelTxt, pos.x, pos.y);
                        return;
                    }

                    if (isHorizontalBar) {
                        const xPos = isNeg ? Math.max(4, el.x - 6) : Math.min(chart.width - 6, el.x + 6);
                        const yPos = el.y;
                        ctx.textAlign = isNeg ? "right" : "left";
                        ctx.textBaseline = "middle";
                        ctx.lineJoin = "round";
                        ctx.lineWidth = 3;
                        ctx.strokeStyle = haloStroke;
                        ctx.strokeText(labelTxt, xPos, yPos);
                        ctx.fillStyle = isMulticor ? cbChooseChartLabelColor(candidateColor, isDarkBg) : (isDarkBg ? "#f8fafc" : "#0f172a");
                        ctx.fillText(labelTxt, xPos, yPos);
                        return;
                    }

                    const xPos = el.x;
                    if (meta.type === "bar") {
                        const yPos = isNeg ? Math.min(chart.height - fontSize - 4, el.y + 5) : Math.max(fontSize + 4, el.y - 6);
                        ctx.textAlign = "center";
                        ctx.textBaseline = isNeg ? "top" : "bottom";
                        ctx.lineJoin = "round";
                        ctx.lineWidth = 3;
                        ctx.strokeStyle = haloStroke;
                        ctx.strokeText(labelTxt, xPos, yPos);
                        ctx.fillStyle = isMulticor ? cbChooseChartLabelColor(candidateColor, isDarkBg) : (isDarkBg ? "#f8fafc" : "#0f172a");
                        ctx.fillText(labelTxt, xPos, yPos);
                    } else {
                        const yPos = Math.max(fontSize + 4, el.y - 10);
                        ctx.textAlign = "center";
                        ctx.textBaseline = "bottom";
                        ctx.lineJoin = "round";
                        ctx.lineWidth = 3.5;
                        ctx.strokeStyle = haloStroke;
                        ctx.strokeText(labelTxt, xPos, yPos);
                        ctx.fillStyle = isMulticor ? cbChooseChartLabelColor(candidateColor, isDarkBg) : (isDarkBg ? "#f8fafc" : "#0f172a");
                        ctx.fillText(labelTxt, xPos, yPos);
                    }
                });
            });

            ctx.restore();
        }
    };

        function renderChart(slide) {
        if (slideChartInstance) {
            slideChartInstance.destroy();
        }

        if (typeof syncChartFonteUI === "function") {
            syncChartFonteUI(slide);
        }

        document.querySelectorAll(".btn-chart-type").forEach(btn => {
            if (btn.dataset.type === slide.chartType) {
                btn.classList.add("active");
            } else {
                btn.classList.remove("active");
            }
        });

        const selectChartIndicador = document.getElementById("selectChartIndicador");
        if (selectChartIndicador) selectChartIndicador.value = slide.chartIndicador || 1;

        const selectPeriodo = document.getElementById("selectPeriodo");
        if (selectPeriodo) selectPeriodo.value = slide.periodo || "Últimos 12 meses";

        const previewPeriodo = document.getElementById("previewPeriodo");
        if (previewPeriodo) previewPeriodo.textContent = slide.periodo || "Últimos 12 meses";

        const ctx = document.getElementById('slideChart');
        if (!ctx) return;

        let type = (slide.chartType === "bar" || slide.chartType === "pie") ? "bar" : "line";
        if (slide.chartType === "pie") slide.chartType = "bar";
        let data, options;

        let labels = [];
        let valores = [];
        let corPrincipal = '#0052ff';
        let nomeMetrica = 'Métrica Municipal';
        let unidadeMedida = '';

        // Suporte às 2 fontes de dados do Gráfico: Manual (MVP) ou Banco de Dados (apresentacao.indicador)
        if ((slide.chartFonte || 'manual') === 'manual') {
            const dadosManuais = ensureChartManualDefaults(slide);
            nomeMetrica = dadosManuais.serie || 'Série Manual';
            labels = dadosManuais.itens.map(item => String(item.label || 'Item'));
            valores = dadosManuais.itens.map(item => {
                const n = parseFloat(String(item.valor).replace(',', '.'));
                return isNaN(n) ? 0 : n;
            });
            corPrincipal = '#0d6efd';
        } else {
            const idInd = parseInt(slide.chartIndicador) || 1;
            const ind = (INDICADORES_PREDEFINIDOS && INDICADORES_PREDEFINIDOS.find(i => i.id === idInd || i.id_padrao === idInd)) || (INDICADORES_PREDEFINIDOS && INDICADORES_PREDEFINIDOS[0]) || { nome: "Métrica", cor: "#0052ff", valor: "100" };

            if (ind && Array.isArray(ind.historico) && ind.historico.length > 0) {
                labels = ind.historico.map(h => String(h.periodo || ''));
                valores = ind.historico.map(h => typeof h.valor === 'number' ? h.valor : parseFloat(h.valor) || 0);
            } else {
                labels = ['2020', '2021', '2022', '2023', '2024'];
                const baseVal = parseFloat(String(ind.valor || '100').replace(/[^0-9.]/g, '')) || 100;
                valores = [
                    Math.round(baseVal * 0.70 * 10) / 10,
                    Math.round(baseVal * 0.80 * 10) / 10,
                    Math.round(baseVal * 0.88 * 10) / 10,
                    Math.round(baseVal * 0.94 * 10) / 10,
                    baseVal
                ];
            }
            corPrincipal = ind.cor || '#0052ff';
            nomeMetrica = ind.nome_metrica || ind.nome || 'Métrica Municipal';
            unidadeMedida = ind.unidade_medida || '';
        }

        const corDefault = (slide.chartFonte || 'manual') === 'manual' ? '#0d6efd' : corPrincipal;
        corPrincipal = slide.chartCor || corDefault;

        const inputChartCor = document.getElementById("inputChartCor");
        if (inputChartCor) inputChartCor.value = corPrincipal;

        // Atualiza o subtítulo interno do gráfico com o nome da série ativa
        const chartBoxTitle = document.querySelector('.gra-main-chart h4');
        if (chartBoxTitle) chartBoxTitle.textContent = nomeMetrica;

        const mostrarValores = (slide.chartMostrarValores !== false && slide.chartMostrarValores !== "false");
        const isMulticor = (slide.chartMulticor === true || slide.chartMulticor === "true");
        const unitFinal = String((slide.chartFonte || 'manual') === 'manual' ? (slide.chartUnidade || '') : (slide.chartUnidade || unidadeMedida || '')).trim();
        const isDarkBg = isDarkBgSurface(slide.corFundo, slide.bgGeral || slide.bgCapa, slide.filtroFundo || "nenhum");
        const tickColor = isDarkBg ? "#cbd5e1" : "#64748b";
        const gridColor = isDarkBg ? "rgba(255, 255, 255, 0.12)" : "#f1f5f9";

        const barColors = isMulticor ? valores.map((_, i) => CHART_PALETA_SIT[i % CHART_PALETA_SIT.length]) : corPrincipal;

        data = {
            labels: labels,
            datasets: [{
                label: nomeMetrica,
                data: valores,
                borderColor: type === "bar" && isMulticor ? barColors : corPrincipal,
                backgroundColor: type === "line" ? (corPrincipal + '25') : barColors,
                pointBackgroundColor: type === "line" && isMulticor ? barColors : corPrincipal,
                pointBorderColor: "#ffffff",
                pointBorderWidth: 2,
                pointRadius: type === "line" ? 5 : 0,
                pointHoverRadius: 7,
                borderWidth: type === "line" ? 3 : 0,
                tension: 0.35,
                fill: type === "line",
                borderRadius: type === "bar" ? 5 : 0
            }]
        };
        options = {
            responsive: true,
            maintainAspectRatio: false,
            layout: {
                padding: { top: 28, right: 16, left: 8, bottom: 10 }
            },
            plugins: {
                legend: { display: false },
                tooltip: {
                    callbacks: {
                        label: function(context) {
                            return ` ${nomeMetrica}: ${formatarValorChartLabel(context.parsed.y, unitFinal)}`.trim();
                        }
                    }
                },
                cbValueLabels: {
                    enabled: mostrarValores,
                    unit: unitFinal,
                    isDarkBg: isDarkBg,
                    multicor: isMulticor
                }
            },
            scales: {
                y: { beginAtZero: false, grid: { color: gridColor }, border: { display: false }, ticks: { color: tickColor } },
                x: { grid: { display: false }, border: { display: false }, ticks: { color: tickColor } }
            }
        };

        slideChartInstance = new Chart(ctx, {
            type: type,
            data: data,
            options: options,
            plugins: [cbValueLabelsPlugin]
        });
    }

    const SPLIT_BG_TEMPLATES = {
        premios_marcos: { topo: "Faixa Superior", corpo: "Corpo do Slide" },
        mapa: { topo: "Faixa Superior", corpo: "Área do Infográfico" },
        modulos_pilares: { topo: "Faixa Lateral", corpo: "Corpo do Slide" },
        imagem_texto: { topo: "Faixa Lateral", corpo: "Corpo do Slide" }
    };
    let activeBgZone = "corpo";

    function getZoneMediaState(slide, zone) {
        if (!slide) return { cor: "#ffffff", img: "" };
        if (zone === "topo" && SPLIT_BG_TEMPLATES[slide.template]) {
            if (slide.template === "premios_marcos") {
                return { cor: slide.premiosHeaderCor || "#2e2a72", img: slide.premiosHeaderImg || "" };
            }
            if (slide.template === "mapa") {
                return { cor: slide.mapaHeaderCor || "#ffffff", img: slide.mapaHeaderImg || "" };
            }
            if (slide.template === "modulos_pilares") {
                return { cor: slide.mpLateralCor || "#0c2e4e", img: slide.mp_imagem || "" };
            }
            if (slide.template === "imagem_texto") {
                return { cor: slide.itFaixaCor || "#0c2e4e", img: slide.itFaixaImg || "" };
            }
        }
        return { cor: slide.corFundo || "#ffffff", img: slide.bgGeral || slide.bgCapa || "" };
    }

    function syncBgZoneUI(slide) {
        const wrap = document.getElementById("bgZoneToggleWrap");
        const btnTopo = document.getElementById("btnBgZoneTopo");
        const btnCorpo = document.getElementById("btnBgZoneCorpo");
        const labelCor = document.getElementById("labelCorFundoAtiva");
        const inputBg = document.getElementById("inputCorFundo");
        const bgThumb = document.getElementById("bgGeralThumbPreview");
        const btnRemove = document.getElementById("btnRemoveBgGeral");
        if (!slide) return;

        const splitCfg = SPLIT_BG_TEMPLATES[slide.template];
        if (!splitCfg) {
            activeBgZone = "corpo";
            if (wrap) wrap.style.display = "none";
            if (labelCor) labelCor.textContent = "Cor de Fundo (Padrão Barueri)";
        } else {
            if (wrap) wrap.style.display = "block";
            if (btnTopo) {
                btnTopo.textContent = splitCfg.topo;
                const isTopo = activeBgZone === "topo";
                btnTopo.classList.toggle("active", isTopo);
                btnTopo.classList.toggle("btn-primary", isTopo);
                btnTopo.classList.toggle("btn-outline-primary", !isTopo);
            }
            if (btnCorpo) {
                btnCorpo.textContent = splitCfg.corpo;
                const isCorpo = activeBgZone !== "topo";
                btnCorpo.classList.toggle("active", isCorpo);
                btnCorpo.classList.toggle("btn-primary", isCorpo);
                btnCorpo.classList.toggle("btn-outline-primary", !isCorpo);
            }
            if (labelCor) {
                labelCor.textContent = activeBgZone === "topo"
                    ? `Cor da ${splitCfg.topo}`
                    : `Cor — ${splitCfg.corpo}`;
            }
        }

        const st = getZoneMediaState(slide, activeBgZone);
        if (inputBg) inputBg.value = st.cor || "#ffffff";
        if (bgThumb) {
            if (st.img) {
                bgThumb.src = st.img;
                bgThumb.style.display = "block";
            } else {
                bgThumb.style.display = "none";
            }
        }
        if (btnRemove) btnRemove.style.display = st.img ? "block" : "none";
    }

    function aplicarMapaHeader(slide) {
        const banner = document.getElementById("mapaHeaderBanner");
        const shade = document.getElementById("mapaHeaderShade");
        if (!banner || !slide) return;
        let isHeaderDark = false;
        if (slide.mapaHeaderImg) {
            banner.style.background = "";
            banner.style.backgroundImage = `url("${slide.mapaHeaderImg}")`;
            banner.style.backgroundSize = "cover";
            banner.style.backgroundPosition = "center";
            if (shade) shade.style.display = "block";
            isHeaderDark = true;
        } else if (slide.mapaHeaderCor) {
            banner.style.backgroundImage = "none";
            banner.style.background = slide.mapaHeaderCor;
            if (shade) shade.style.display = "none";
            isHeaderDark = isDarkHexColor(slide.mapaHeaderCor);
        } else {
            banner.style.background = "linear-gradient(180deg, #ffffff 0%, #f8fafd 100%)";
            if (shade) shade.style.display = "none";
            isHeaderDark = false;
        }
        banner.classList.toggle("is-header-dark", isHeaderDark);
        banner.classList.toggle("is-header-light", !isHeaderDark);
    }

    function updatePreviewMedia() {
        const slide = slides.find(s => s.id === activeSlideId);
        if (!slide) return;

        // Tratar imagem de fundo global em camada dedicada (#slideBgLayer) + filtro/scrim (#slideBgOverlay)
        const slideBgLayer = document.getElementById("slideBgLayer");
        const bgUrl = slide.bgGeral || slide.bgCapa || "";
        const filtro = slide.filtroFundo || "nenhum";
        const videoLayoutAtual = (slide.videoLayout === "smartphone" || slide.videoModo === "smartphone")
            ? "smartphone"
            : (slide.videoLayout === "rodape_branco" ? "rodape_branco" : "fullscreen");
        const isVideoSlide = (slide.template === "video");
        const isVideoPhone = (isVideoSlide && videoLayoutAtual === "smartphone");
        const useDefaultPhoneBg = isVideoPhone && !bgUrl && (!slide.corFundo || slide.corFundo.toLowerCase() === "#ffffff");

        activeSlideSurface.dataset.filtroFundo = filtro;
        activeSlideSurface.style.backgroundImage = "";

        if (isVideoSlide && !isVideoPhone) {
            activeSlideSurface.style.backgroundColor = "#000000";
            if (slideBgLayer) {
                slideBgLayer.style.backgroundImage = "";
                slideBgLayer.style.opacity = "0";
            }
        } else {
            activeSlideSurface.style.backgroundColor = slide.corFundo || "#ffffff";
            if (bgUrl) {
                if (slideBgLayer) {
                    slideBgLayer.style.backgroundImage = `url(${bgUrl})`;
                    slideBgLayer.style.opacity = "1";
                } else {
                    activeSlideSurface.style.backgroundImage = `url(${bgUrl})`;
                    activeSlideSurface.style.backgroundSize = "cover";
                    activeSlideSurface.style.backgroundPosition = "center";
                }
            } else {
                if (slideBgLayer) {
                    slideBgLayer.style.backgroundImage = "";
                    slideBgLayer.style.opacity = "0";
                }
            }
        }

        const isDarkBg = (isVideoSlide && (!isVideoPhone || useDefaultPhoneBg))
            ? true
            : isDarkBgSurface(slide.corFundo, bgUrl, filtro);
        activeSlideSurface.classList.toggle("is-dark-bg", isDarkBg);
        activeSlideSurface.classList.toggle("is-light-video-surface", isVideoSlide && !isDarkBg);
        if (layoutVideo) {
            layoutVideo.classList.toggle("video-phone-default-bg", useDefaultPhoneBg);
        }

        if (slide.template === "premios_marcos") {
            aplicarPremiosHeader(slide);
        } else if (slide.template === "mapa") {
            aplicarMapaHeader(slide);
        } else if (slide.template === "modulos_pilares") {
            syncPilaresSlide(slide);
        }

        syncBgZoneUI(slide);

        // Tratar imagem ou vídeo para Imagem + Texto + arredondamento configurável
        if (slide.template === "imagem_texto") {
            if (slide.imgTexto) {
                imgTextoCanvasImg.src = slide.imgTexto;
                imgTextoThumbPreview.src = slide.imgTexto;
            } else {
                imgTextoCanvasImg.src = "https://images.unsplash.com/photo-1506744038136-46273834b3fb";
                imgTextoThumbPreview.src = "https://images.unsplash.com/photo-1506744038136-46273834b3fb";
            }
            const itLeft = document.querySelector(".layout-imagem-texto .it-left");
            const radiusVal = slide.itImgRadius || "8px";
            if (itLeft) itLeft.style.borderRadius = radiusVal;
            const selectItImgRadius = document.getElementById("selectItImgRadius");
            if (selectItImgRadius) selectItImgRadius.value = radiusVal;
            syncItMidiaUI(slide);
        }
    }

    function switchTemplate() {
        const val = selectTemplate.value;

        // Atualiza a pílula do template ativo no cabeçalho do painel de configuração
        const badgeTemplateAtual = document.getElementById("badgeTemplateAtual");
        if (badgeTemplateAtual) {
            const templateLabels = {
                capa: "Capa",
                modulos_pilares: "Módulos",
                imagem_texto: "Imagem + Texto",
                indicadores: "Indicadores",
                grafico: "Gráfico",
                mapa: "Mapa",
                video: "Vídeo",
                premios_marcos: "Prêmios",
                apresentador: "Autoridade",
                encerramento: "Encerramento"
            };
            badgeTemplateAtual.textContent = templateLabels[val] || "Slide";
        }

        if (layoutCapa) layoutCapa.style.display = "none";
        if (layoutModulosPilares) layoutModulosPilares.style.display = "none";
        if (layoutImgTexto) layoutImgTexto.style.display = "none";
        if (layoutIndicadores) layoutIndicadores.style.display = "none";
        if (layoutGrafico) layoutGrafico.style.display = "none";
        if (layoutMapa) layoutMapa.style.display = "none";
        if (layoutVideo) layoutVideo.style.display = "none";
        if (layoutEncerramento) layoutEncerramento.style.display = "none";
        if (layoutApresentador) layoutApresentador.style.display = "none";
        if (layoutPremiosMarcos) layoutPremiosMarcos.style.display = "none";

        if (val !== "video" && videoPlayerWrapper) {
            videoPlayerWrapper.innerHTML = "";
        }
        if (val !== "imagem_texto") {
            const itVideoWrapper = document.getElementById("itVideoWrapper");
            if (itVideoWrapper) {
                itVideoWrapper.innerHTML = "";
                delete itVideoWrapper.dataset.renderedUrl;
            }
        }

        tplCapa.forEach(el => el.style.display = "none");
        tplModulosPilares.forEach(el => el.style.display = "none");
        tplImgTexto.forEach(el => el.style.display = "none");
        tplIndicadores.forEach(el => el.style.display = "none");
        tplGrafico.forEach(el => el.style.display = "none");
        tplMapa.forEach(el => el.style.display = "none");
        tplVideo.forEach(el => el.style.display = "none");
        tplEncerramento.forEach(el => el.style.display = "none");
        tplApresentador.forEach(el => el.style.display = "none");
        tplPremios.forEach(el => el.style.display = "none");

        document.getElementById("activeSlideSurface").className = "slide-surface template-" + val;

        if(val === "capa") {
            layoutCapa.style.display = "flex";
            tplCapa.forEach(el => el.style.display = "flex");
            labelTitulo.textContent = "Título";
            labelSubtitulo.textContent = "Subtítulo";
            fgSubtitulo.style.display = "flex";
        } else if(val === "modulos_pilares") {
            if (layoutModulosPilares) layoutModulosPilares.style.display = "flex";
            tplModulosPilares.forEach(el => el.style.display = "block");
            labelTitulo.textContent = "Título dos Pilares";
            labelSubtitulo.textContent = "Subtítulo / Introdução";
            fgSubtitulo.style.display = "flex";
        } else if(val === "imagem_texto") {
            layoutImgTexto.style.display = "flex";
            tplImgTexto.forEach(el => el.style.display = "flex");
            labelTitulo.textContent = "Título do Slide";
            labelSubtitulo.textContent = "Texto de Apoio";
            fgSubtitulo.style.display = "flex";
        } else if(val === "indicadores") {
            layoutIndicadores.style.display = "flex";
            tplIndicadores.forEach(el => el.style.display = "block");
            labelTitulo.textContent = "Título";
            labelSubtitulo.textContent = "Texto Introdutório";
            fgSubtitulo.style.display = "flex";
        } else if(val === "grafico") {
            layoutGrafico.style.display = "flex";
            tplGrafico.forEach(el => el.style.display = "block");
            labelTitulo.textContent = "Título";
            labelSubtitulo.textContent = "Texto Introdutório";
            fgSubtitulo.style.display = "flex";
        } else if(val === "premios_marcos") {
            if (layoutPremiosMarcos) layoutPremiosMarcos.style.display = "flex";
            tplPremios.forEach(el => el.style.display = "block");
            labelTitulo.textContent = "Título do Slide";
            labelSubtitulo.textContent = "Subtítulo / Contexto";
            fgSubtitulo.style.display = "flex";
        } else if(val === "apresentador") {
            if (layoutApresentador) layoutApresentador.style.display = "flex";
            tplApresentador.forEach(el => el.style.display = "block");
            labelTitulo.textContent = "Nome Completo da Autoridade";
            labelSubtitulo.textContent = "Minibiografia Profissional Oficial";
            fgSubtitulo.style.display = "flex";
        } else if(val === "encerramento") {
            if (layoutEncerramento) layoutEncerramento.style.display = "flex";
            tplEncerramento.forEach(el => el.style.display = "block");
            labelTitulo.textContent = "Título de Encerramento";
            labelSubtitulo.textContent = "Mensagem Final";
            fgSubtitulo.style.display = "flex";
        } else if(val === "mapa") {
            if (layoutMapa) layoutMapa.style.display = "flex";
            tplMapa.forEach(el => el.style.display = "block");
            labelTitulo.textContent = "Título do Slide";
            labelSubtitulo.textContent = "Texto Introdutório";
            fgSubtitulo.style.display = "flex";
        } else if(val === "video") {
            if (layoutVideo) layoutVideo.style.display = "block";
            tplVideo.forEach(el => el.style.display = "block");
            labelTitulo.textContent = "Título sobre o Vídeo";
            fgSubtitulo.style.display = "none";
        }

        updateSlotsVisibility();
    }

    const PREMIOS_GRID_VALIDOS = ["2x2", "3x2", "4x2", "5x3", "5x4"];
    const MAX_PREMIOS = 20;

    function resolverGridPremios(slide) {
        const g = slide && slide.premiosGrid ? String(slide.premiosGrid) : "3x2";
        return PREMIOS_GRID_VALIDOS.includes(g) ? g : "3x2";
    }

    function premiosCardsHtml(lista) {
        const defaultColors = ["#d97706", "#0052ff", "#10b981", "#7c3aed", "#06b6d4", "#ef4444"];
        const defaultIcons = ["bi-trophy-fill", "bi-globe-americas", "bi-award-fill", "bi-patch-check-fill", "bi-star-fill", "bi-lightbulb-fill"];

        return (Array.isArray(lista) ? lista.slice(0, MAX_PREMIOS) : []).map((p, idx) => {
            const cor = p.cor || defaultColors[idx % defaultColors.length];
            const icone = p.icone || defaultIcons[idx % defaultIcons.length];
            const imgUrl = (p.imagem || "").trim();
            const nome = (p.nome || "Nome do Prêmio").trim();
            const ano = (p.ano || "").trim();
            const categoria = (p.categoria || "").trim();
            const entidade = (p.entidade || "").trim();
            return `
                <div class="premio-editorial-item">
                    <div class="premio-editorial-icon" style="color: ${cor};">
                        ${imgUrl
                            ? `<img src="${escapeHtml(imgUrl)}" alt="${escapeHtml(nome)}">`
                            : `<i class="bi ${escapeHtml(icone)}"></i>`}
                    </div>
                    <div class="premio-editorial-body">
                        <div class="premio-editorial-title">${escapeHtml(nome)}${ano ? `<span class="premio-editorial-year">• ${escapeHtml(ano)}</span>` : ""}</div>
                        ${categoria ? `<div class="premio-editorial-cat" style="color: ${cor};">${escapeHtml(categoria)}</div>` : ""}
                        ${entidade ? `<div class="premio-editorial-ent">${escapeHtml(entidade)}</div>` : ""}
                    </div>
                </div>
            `;
        }).join("");
    }

    function aplicarPremiosHeader(slide) {
        const banner = document.getElementById("premiosHeaderBanner");
        const shade = document.getElementById("premiosHeaderShade");
        const layoutEl = document.getElementById("layoutPremiosMarcos") || document.querySelector(".layout-premios-marcos");
        if (!banner || !slide) return;
        let isHeaderDark = true;
        if (slide.premiosHeaderImg) {
            banner.style.background = "";
            banner.style.backgroundImage = `url("${slide.premiosHeaderImg}")`;
            banner.style.backgroundSize = "cover";
            banner.style.backgroundPosition = "center";
            if (shade) shade.style.display = "block";
            isHeaderDark = true;
        } else if (slide.premiosHeaderCor) {
            banner.style.background = slide.premiosHeaderCor;
            banner.style.backgroundImage = `linear-gradient(120deg, ${slide.premiosHeaderCor} 0%, ${slide.premiosHeaderCor}e6 100%)`;
            if (shade) shade.style.display = "none";
            isHeaderDark = isDarkHexColor(slide.premiosHeaderCor);
        } else {
            banner.style.background = "";
            banner.style.backgroundImage = "linear-gradient(120deg, #0b1f4d 0%, #2e2a72 62%, #0b4a7a 100%)";
            if (shade) shade.style.display = "none";
            isHeaderDark = true;
        }
        banner.classList.toggle("is-header-dark", isHeaderDark);
        banner.classList.toggle("is-header-light", !isHeaderDark);

        if (layoutEl) {
            const bgUrl = slide.bgGeral || slide.bgCapa || "";
            const filtro = slide.filtroFundo || "nenhum";
            const isBodyDark = isDarkBgSurface(slide.corFundo, bgUrl, filtro);
            layoutEl.classList.toggle("is-body-dark", isBodyDark);
        }
    }

    function premiosHeaderBgCss(slide) {
        if (slide.premiosHeaderImg) return `background:linear-gradient(rgba(11,31,77,0.55),rgba(11,31,77,0.55)), url('${slide.premiosHeaderImg}') center/cover;`;
        if (slide.premiosHeaderCor) return `background:${slide.premiosHeaderCor};`;
        return 'background:linear-gradient(120deg,#0b1f4d,#2e2a72 62%,#0b4a7a);';
    }

    function lerImagemRedimensionada(file, maxPx, cb) {
        const reader = new FileReader();
        reader.onload = (ev) => {
            const img = new Image();
            img.onload = () => {
                const ratio = Math.min(1, maxPx / Math.max(img.width, img.height));
                const c = document.createElement("canvas");
                c.width = Math.round(img.width * ratio);
                c.height = Math.round(img.height * ratio);
                c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
                cb(c.toDataURL(file.type === "image/png" ? "image/png" : "image/jpeg", 0.85));
            };
            img.onerror = () => cb(ev.target.result);
            img.src = ev.target.result;
        };
        reader.readAsDataURL(file);
    }

    // Seletor de Grid de Prêmios (2x2, 3x2, 4x2, 5x3)
    document.querySelectorAll(".btn-premios-grid").forEach(btn => {
        btn.addEventListener("click", () => {
            const s = slides.find(item => item.id === activeSlideId);
            if (!s) return;
            s.premiosGrid = btn.dataset.grid || "3x2";
            renderPremiosMarcos(s);
            updateActiveThumbnail();
        });
    });

    function syncPremiosGridButtons(slide) {
        const gridAtivo = resolverGridPremios(slide);
        document.querySelectorAll(".btn-premios-grid").forEach(btn => {
            const ativo = btn.dataset.grid === gridAtivo;
            btn.classList.toggle("active", ativo);
            btn.classList.toggle("btn-primary", ativo);
            btn.classList.toggle("btn-outline-primary", !ativo);
        });
    }

    function buildIconLibraryOptionsHtml(item, defaultCls = 'bi-trophy-fill', defaultCor = '#d97706') {
        const iconesSys = obterIconesSistema();
        const curImg = (item && item.imagem ? item.imagem : "").trim();
        const curCls = (item && item.icone ? item.icone : "").trim();
        let matched = false;
        const opts = iconesSys.map(ic => {
            const icImg = (ic.imagem_url || "").trim();
            const icCls = (ic.classe_css || "").trim();
            const val = icImg ? `img::${icImg}` : `cls::${icCls || defaultCls}`;
            const isSel = !matched && ((icImg && curImg === icImg) || (!curImg && icCls && curCls === icCls));
            if (isSel) matched = true;
            const catLabel = ic.categoria ? ` (${ic.categoria})` : "";
            return `<option value="${escapeHtml(val)}" data-cor="${escapeHtml(ic.cor || defaultCor)}" ${isSel ? "selected" : ""}>${escapeHtml(ic.nome || "Ícone")}${escapeHtml(catLabel)}</option>`;
        });
        return `<option value="" ${!matched ? "selected" : ""}>-- Escolher da Biblioteca --</option>` + opts.join("");
    }

    function renderPremiosMarcos(slide) {
        if (!slide) return;
        if (!Array.isArray(slide.premiosMarcos) || slide.premiosMarcos.length === 0) {
            slide.premiosMarcos = getDefaultPremiosList();
        }
        if (slide.premiosMarcos.length > MAX_PREMIOS) {
            slide.premiosMarcos = slide.premiosMarcos.slice(0, MAX_PREMIOS);
        }
        const lista = slide.premiosMarcos;
        const gridMode = resolverGridPremios(slide);
        aplicarPremiosHeader(slide);
        syncPremiosGridButtons(slide);

        const layoutPremEl = document.getElementById("layoutPremiosMarcos") || document.querySelector(".layout-premios-marcos");
        if (layoutPremEl) {
            layoutPremEl.classList.toggle("premios-dense-5x4", gridMode === "5x4");
        }

        if (premiosCountBadge) {
            premiosCountBadge.textContent = `${lista.length} / ${MAX_PREMIOS}`;
        }

        // Renderiza no Palco do Slide (Layout Editorial Limpo sem cards)
        if (premiosGridPreview) {
            premiosGridPreview.className = `premios-editorial-grid premios-grid-${gridMode}`;
            premiosGridPreview.style.gridTemplateColumns = "";
            premiosGridPreview.innerHTML = premiosCardsHtml(lista);
        }

        // Renderiza os itens de edição na Sidebar Direita
        if (premiosListEdit) {
            premiosListEdit.innerHTML = lista.map((p, idx) => `
                <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-left: 3px solid ${p.cor || '#d97706'}; border-radius: 8px; padding: 10px;">
                    <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 6px;">
                        <strong style="font-size: 0.78rem; color: #1e293b;">
                            <i class="bi bi-trophy-fill text-warning me-1"></i> Prêmio / Selo #${idx + 1}
                        </strong>
                        ${lista.length > 1 ? `
                        <button type="button" class="btn-del-premio" data-idx="${idx}" style="background: none; border: none; color: #ef4444; font-size: 0.85rem; cursor: pointer; padding: 0 4px;" title="Remover prêmio">
                            <i class="bi bi-trash"></i>
                        </button>` : ''}
                    </div>

                    <div style="display: grid; grid-template-columns: 1fr 74px; gap: 6px; margin-bottom: 6px;">
                        <div>
                            <label style="font-size: 0.68rem; color: #64748b; display: block; margin-bottom: 2px;">Nome do Prêmio</label>
                            <input type="text" class="form-control-ap inp-premio-field" data-idx="${idx}" data-field="nome" value="${escapeHtml(p.nome || '')}" placeholder="Ex: Ranking Smart Cities" style="font-size: 0.78rem; padding: 5px 8px;">
                        </div>
                        <div>
                            <label style="font-size: 0.68rem; color: #64748b; display: block; margin-bottom: 2px;">Ano</label>
                            <input type="text" class="form-control-ap inp-premio-field" data-idx="${idx}" data-field="ano" value="${escapeHtml(p.ano || '')}" placeholder="2025" style="font-size: 0.78rem; padding: 5px 8px; text-align: center;">
                        </div>
                    </div>

                    <div style="margin-bottom: 6px;">
                        <label style="font-size: 0.68rem; color: #64748b; display: block; margin-bottom: 2px;">Entidade Concedente</label>
                        <input type="text" class="form-control-ap inp-premio-field" data-idx="${idx}" data-field="entidade" value="${escapeHtml(p.entidade || '')}" placeholder="Ex: Urban Systems / ONU" style="font-size: 0.78rem; padding: 5px 8px;">
                    </div>

                    <div style="margin-bottom: 6px;">
                        <label style="font-size: 0.68rem; color: #64748b; display: block; margin-bottom: 2px;">Categoria / Destaque</label>
                        <input type="text" class="form-control-ap inp-premio-field" data-idx="${idx}" data-field="categoria" value="${escapeHtml(p.categoria || '')}" placeholder="Ex: 1º Lugar • Governança" style="font-size: 0.78rem; padding: 5px 8px;">
                    </div>

                    <!-- Biblioteca de Ícones do Sistema (Fontes de Dados) + Cor -->
                    <div style="display: grid; grid-template-columns: 1fr 44px; gap: 6px; align-items: end; margin-bottom: 6px;">
                        <div>
                            <label style="font-size: 0.68rem; color: #64748b; display: block; margin-bottom: 2px;">Biblioteca de Ícones (Sistema)</label>
                            <select class="form-control-ap sel-premio-icone-lib" data-idx="${idx}" style="font-size: 0.76rem; padding: 5px 8px; background: #ffffff;">
                                ${buildIconLibraryOptionsHtml(p)}
                            </select>
                        </div>
                        <div>
                            <label style="font-size: 0.68rem; color: #64748b; display: block; margin-bottom: 2px;">Cor</label>
                            <input type="color" class="inp-premio-field" data-idx="${idx}" data-field="cor" value="${p.cor || '#d97706'}" style="width: 100%; height: 30px; padding: 0; border: 1px solid #e2e8f0; border-radius: 6px; background: #fff;">
                        </div>
                    </div>

                    <!-- Ícone Personalizado por URL ou Upload -->
                    <div style="margin-bottom: 4px;">
                        <label style="font-size: 0.68rem; color: #64748b; display: block; margin-bottom: 2px;">URL do Ícone / Selo (ou Upload)</label>
                        <div style="display: flex; align-items: center; gap: 5px;">
                            <div style="width: 30px; height: 30px; border-radius: 6px; border: 1px solid #e2e8f0; background: #fff; display: flex; align-items: center; justify-content: center; overflow: hidden; flex-shrink: 0; color: ${p.cor || '#d97706'};">
                                ${p.imagem ? `<img src="${escapeHtml(p.imagem)}" style="width: 100%; height: 100%; object-fit: contain;">` : `<i class="bi ${escapeHtml(p.icone || 'bi-trophy-fill')}"></i>`}
                            </div>
                            <input type="url" class="form-control-ap inp-premio-field" data-idx="${idx}" data-field="imagem" value="${escapeHtml(p.imagem || '')}" placeholder="https://.../selo.png" style="flex: 1; font-size: 0.74rem; padding: 4px 7px;">
                            <button type="button" class="btn-premio-img" data-idx="${idx}" title="Enviar imagem do computador" style="background: #eff6ff; color: #0052ff; border: 1px solid #bfdbfe; border-radius: 6px; font-size: 0.75rem; padding: 4px 8px; cursor: pointer;">
                                <i class="bi bi-upload"></i>
                            </button>
                            ${p.imagem ? `<button type="button" class="btn-premio-img-del" data-idx="${idx}" title="Limpar URL/Imagem" style="background: #fef2f2; color: #ef4444; border: 1px solid #fecaca; border-radius: 6px; font-size: 0.75rem; padding: 4px 8px; cursor: pointer;"><i class="bi bi-x-lg"></i></button>` : ''}
                        </div>
                    </div>
                </div>
            `).join("");

            premiosListEdit.querySelectorAll(".inp-premio-field").forEach(inp => {
                const handlerPremio = (e) => {
                    const i = Number(e.target.dataset.idx);
                    const field = e.target.dataset.field;
                    if (slide.premiosMarcos && slide.premiosMarcos[i]) {
                        slide.premiosMarcos[i][field] = e.target.value;
                        if (premiosGridPreview) {
                            renderPremiosMarcosPalcoOnly(slide);
                        }
                        updateActiveThumbnail();
                    }
                };
                inp.addEventListener("input", handlerPremio);
                inp.addEventListener("change", handlerPremio);
            });

            premiosListEdit.querySelectorAll(".sel-premio-icone-lib").forEach(sel => {
                sel.addEventListener("change", (e) => {
                    const i = Number(e.target.dataset.idx);
                    const val = e.target.value;
                    if (!val || !slide.premiosMarcos || !slide.premiosMarcos[i]) return;
                    const opt = e.target.selectedOptions[0];
                    if (val.startsWith("img::")) {
                        slide.premiosMarcos[i].imagem = val.slice(5);
                    } else if (val.startsWith("cls::")) {
                        slide.premiosMarcos[i].icone = val.slice(5);
                        delete slide.premiosMarcos[i].imagem;
                    }
                    if (opt && opt.dataset.cor && !slide.premiosMarcos[i].cor) {
                        slide.premiosMarcos[i].cor = opt.dataset.cor;
                    }
                    renderPremiosMarcos(slide);
                    updateActiveThumbnail();
                });
            });

            premiosListEdit.querySelectorAll(".btn-premio-img").forEach(btn => {
                btn.addEventListener("click", (e) => {
                    const i = Number(e.currentTarget.dataset.idx);
                    const fi = document.createElement("input");
                    fi.type = "file";
                    fi.accept = "image/*";
                    fi.addEventListener("change", () => {
                        const file = fi.files[0];
                        if (!file) return;
                        lerImagemRedimensionada(file, 400, (data) => {
                            if (slide.premiosMarcos[i]) {
                                slide.premiosMarcos[i].imagem = data;
                                renderPremiosMarcos(slide);
                                updateActiveThumbnail();
                            }
                        });
                    });
                    fi.click();
                });
            });

            premiosListEdit.querySelectorAll(".btn-premio-img-del").forEach(btn => {
                btn.addEventListener("click", (e) => {
                    const i = Number(e.currentTarget.dataset.idx);
                    if (slide.premiosMarcos[i]) {
                        delete slide.premiosMarcos[i].imagem;
                        renderPremiosMarcos(slide);
                        updateActiveThumbnail();
                    }
                });
            });

            premiosListEdit.querySelectorAll(".btn-del-premio").forEach(btn => {
                btn.addEventListener("click", (e) => {
                    const i = Number(e.currentTarget.dataset.idx);
                    slide.premiosMarcos.splice(i, 1);
                    renderPremiosMarcos(slide);
                    updateActiveThumbnail();
                });
            });
        }
    }

    function renderPremiosMarcosPalcoOnly(slide) {
        if (!premiosGridPreview || !slide || !Array.isArray(slide.premiosMarcos)) return;
        const lista = slide.premiosMarcos.slice(0, MAX_PREMIOS);
        const gridMode = resolverGridPremios(slide);
        const layoutPremEl = document.getElementById("layoutPremiosMarcos") || document.querySelector(".layout-premios-marcos");
        if (layoutPremEl) {
            layoutPremEl.classList.toggle("premios-dense-5x4", gridMode === "5x4");
        }
        premiosGridPreview.className = `premios-editorial-grid premios-grid-${gridMode}`;
        premiosGridPreview.style.gridTemplateColumns = "";
        premiosGridPreview.innerHTML = premiosCardsHtml(lista);
    }

    if (btnAddPremioMarco) {
        btnAddPremioMarco.addEventListener("click", () => {
            const s = slides.find(item => item.id === activeSlideId);
            if (!s) return;
            if (!Array.isArray(s.premiosMarcos)) s.premiosMarcos = getDefaultPremiosList();
            if (s.premiosMarcos.length >= MAX_PREMIOS) {
                window.cbAlert("O grid comporta no máximo 20 prêmios/selos por slide. Remova um item caso queira substituí-lo.", { tipo: "warning" });
                return;
            }
            const key = selectPremioCatalogo ? selectPremioCatalogo.value : "custom";
            const preset = PREMIOS_CATALOGO_PRESETS[key] || {
                nome: "Novo Prêmio / Reconhecimento",
                ano: "2025",
                entidade: "Entidade Concedente Oficial",
                categoria: "Destaque Institucional",
                icone: "bi-trophy-fill",
                cor: "#d97706"
            };
            s.premiosMarcos.push({ id: Date.now(), ...preset });
            renderPremiosMarcos(s);
            updateActiveThumbnail();
        });
    }

    const MIN_CONQUISTAS = 2;
    const MAX_CONQUISTAS = 6;

    function renderApresConquistasStage(conquistas) {
        const grid = previewApresConquistasGrid || document.getElementById("previewApresConquistasGrid");
        if (!grid) return;
        const items = (Array.isArray(conquistas) ? conquistas : [])
            .map(raw => normalizarTextoConquista(raw))
            .slice(0, MAX_CONQUISTAS)
            .filter(val => val.trim() !== "");

        grid.dataset.count = String(items.length);
        grid.classList.toggle("apres-milestones-dense", items.length >= 5);

        grid.innerHTML = items.map((val, idx) => {
            const sep = separarConquistaApresentador(val);
            return `
                <div class="apres-milestone-item">
                    <div class="apres-milestone-head" id="previewApresConq${idx + 1}Head">${escapeHtml(sep.head)}</div>
                    <div class="apres-milestone-bar-row">
                        <span class="apres-milestone-bar"></span>
                        <span class="apres-milestone-sub" id="previewApresConq${idx + 1}">${escapeHtml(sep.sub)}</span>
                    </div>
                </div>
            `;
        }).join("");
    }

    function renderApresConquistasSidebar(slide) {
        const len = slide.apresConquistas.length;
        if (apresConqCountBadge) {
            apresConqCountBadge.textContent = `${len} / ${MAX_CONQUISTAS}`;
        }
        if (btnAddApresConquista) {
            btnAddApresConquista.disabled = len >= MAX_CONQUISTAS;
            btnAddApresConquista.style.opacity = len >= MAX_CONQUISTAS ? "0.5" : "1";
        }
        if (!apresConquistasListEdit) return;

        apresConquistasListEdit.innerHTML = slide.apresConquistas.map((val, idx) => `
            <div style="display: flex; align-items: center; gap: 6px;">
                <input type="text" class="form-control-ap inp-apres-conq" data-idx="${idx}" value="${escapeHtml(val || '')}" placeholder="Conquista ${idx + 1} (ex: +27 anos | Na política)" style="flex: 1; font-size: 0.8rem; padding: 6px 10px;">
                ${len > MIN_CONQUISTAS ? `
                <button type="button" class="btn-del-apres-conq" data-idx="${idx}" style="background: #fef2f2; color: #ef4444; border: 1px solid #fecaca; border-radius: 6px; padding: 5px 8px; font-size: 0.78rem; cursor: pointer; flex-shrink: 0;" title="Remover conquista">
                    <i class="bi bi-trash"></i>
                </button>` : ''}
            </div>
        `).join("");

        apresConquistasListEdit.querySelectorAll(".inp-apres-conq").forEach(inp => {
            inp.addEventListener("input", (e) => {
                const idx = Number(e.target.dataset.idx);
                if (!Array.isArray(slide.apresConquistas)) return;
                slide.apresConquistas[idx] = e.target.value;
                renderApresConquistasStage(slide.apresConquistas);
                updateActiveThumbnail();
            });
        });

        apresConquistasListEdit.querySelectorAll(".btn-del-apres-conq").forEach(btn => {
            btn.addEventListener("click", (e) => {
                const idx = Number(e.currentTarget.dataset.idx);
                if (!Array.isArray(slide.apresConquistas) || slide.apresConquistas.length <= MIN_CONQUISTAS) return;
                slide.apresConquistas.splice(idx, 1);
                syncApresentadorSlide(slide);
                updateActiveThumbnail();
            });
        });
    }

    function syncApresentadorSlide(slide) {
        if (!slide) return;
        slide.apresPrefixo = slide.apresPrefixo || "";
        slide.apresCargo = slide.apresCargo || "Secretário Municipal";
        slide.apresSecretaria = slide.apresSecretaria || "Secretaria de Inovação e Tecnologia (SIT)";
        slide.apresFoto = slide.apresFoto || DEFAULT_APRES_FOTO;
        if (!Array.isArray(slide.apresConquistas) || slide.apresConquistas.length === 0) {
            slide.apresConquistas = [
                "+27 anos | Na política",
                "Criador do Barueri sem Papel",
                "+20 prêmios | Reconhecimentos",
                "1º Secretário | do Metaverso"
            ];
        } else {
            slide.apresConquistas = slide.apresConquistas.map(item => normalizarTextoConquista(item));
        }
        while (slide.apresConquistas.length < MIN_CONQUISTAS) {
            slide.apresConquistas.push("");
        }
        if (slide.apresConquistas.length > MAX_CONQUISTAS) {
            slide.apresConquistas = slide.apresConquistas.slice(0, MAX_CONQUISTAS);
        }

        if (inputApresPrefixo && document.activeElement !== inputApresPrefixo) inputApresPrefixo.value = slide.apresPrefixo;
        if (inputApresCargo) inputApresCargo.value = slide.apresCargo;
        if (inputApresSecretaria) inputApresSecretaria.value = slide.apresSecretaria;
        if (apresFotoThumbPreview) apresFotoThumbPreview.src = slide.apresFoto;
        if (previewApresFoto) previewApresFoto.src = slide.apresFoto;
        if (previewApresCargoBadge) previewApresCargoBadge.textContent = slide.apresCargo;
        if (previewApresSecretariaBadge) previewApresSecretariaBadge.textContent = slide.apresSecretaria;

        renderApresConquistasSidebar(slide);
        renderApresConquistasStage(slide.apresConquistas);
    }

    function popularSelectAutoridades() {
        if (!selectImportarAutoridade) return;
        selectImportarAutoridade.innerHTML =
            `<option value="">-- Selecionar autoridade cadastrada (1 clique) --</option>` +
            catalogoAutoridades.map((a, idx) => `<option value="${idx}">${escapeHtml(a.nome)} — ${escapeHtml(a.cargo || '')}</option>`).join("");
    }

    async function carregarCatalogoAutoridadesBanco() {
        popularSelectAutoridades();
        try {
            const resp = await fetch("/apresentacao/api/apresentadores");
            if (resp.ok) {
                const dados = await resp.json();
                if (dados.status === "sucesso" && Array.isArray(dados.apresentadores) && dados.apresentadores.length > 0) {
                    catalogoAutoridades = dados.apresentadores;
                    popularSelectAutoridades();
                }
            }
        } catch (err) {
            console.warn("Usando catálogo local de autoridades:", err);
        }
    }
    carregarCatalogoAutoridadesBanco();

    if (selectImportarAutoridade) {
        selectImportarAutoridade.addEventListener("change", (e) => {
            const idx = e.target.value;
            if (idx === "") return;
            const aut = catalogoAutoridades[Number(idx)];
            const s = slides.find(item => item.id === activeSlideId);
            if (!aut || !s) return;

            s.titulo = aut.nome || "Jonatas Randal";
            s.subtitulo = aut.biografia || "";
            s.apresPrefixo = aut.prefixo || s.apresPrefixo || "";
            s.apresCargo = aut.cargo || "Secretário Municipal";
            s.apresSecretaria = aut.secretaria || "Secretaria Municipal de Barueri";
            s.apresFoto = aut.foto_url || DEFAULT_APRES_FOTO;
            const topicos = Array.isArray(aut.conquistas) && aut.conquistas.length
                ? aut.conquistas.map(item => normalizarTextoConquista(item))
                : ["+27 anos | Na política", "Criador do Barueri sem Papel", "+20 prêmios | Reconhecimentos", "1º Secretário | do Metaverso"];
            while (topicos.length < MIN_CONQUISTAS) topicos.push("");
            s.apresConquistas = topicos.slice(0, MAX_CONQUISTAS);

            inputTitulo.value = s.titulo;
            inputSubtitulo.value = s.subtitulo;
            updatePreviewTexts();
            syncApresentadorSlide(s);
            updateActiveThumbnail();
        });
    }

    if (btnSalvarAutoridadeCatalogo) {
        btnSalvarAutoridadeCatalogo.addEventListener("click", async () => {
            const s = slides.find(item => item.id === activeSlideId);
            if (!s) return;
            const payload = {
                nome: (s.titulo || "").trim(),
                cargo: (s.apresCargo || "").trim(),
                secretaria: (s.apresSecretaria || "").trim(),
                biografia: (s.subtitulo || "").trim(),
                foto_url: s.apresFoto || DEFAULT_APRES_FOTO,
                conquistas: Array.isArray(s.apresConquistas) ? s.apresConquistas : []
            };
            try {
                const resp = await fetch("/apresentacao/api/apresentadores", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify(payload)
                });
                const dados = await resp.json();
                if (resp.ok && dados.status === "sucesso") {
                    await carregarCatalogoAutoridadesBanco();
                    window.cbToast(dados.mensagem || "Autoridade salva no catálogo com sucesso!", "success");
                } else {
                    await window.cbAlert(dados.mensagem || "Não foi possível salvar no catálogo.", { tipo: "error" });
                }
            } catch (err) {
                console.error("Erro ao salvar autoridade no catálogo:", err);
            }
        });
    }

    if (inputApresCargo) {
        inputApresCargo.addEventListener("input", (e) => {
            const s = slides.find(item => item.id === activeSlideId);
            if (s) s.apresCargo = e.target.value;
            if (previewApresCargoBadge) previewApresCargoBadge.textContent = e.target.value || "Cargo";
            updateActiveThumbnail();
        });
    }

    if (inputApresSecretaria) {
        inputApresSecretaria.addEventListener("input", (e) => {
            const s = slides.find(item => item.id === activeSlideId);
            if (s) s.apresSecretaria = e.target.value;
            if (previewApresSecretariaBadge) previewApresSecretariaBadge.textContent = e.target.value || "Secretaria";
            updateActiveThumbnail();
        });
    }

    if (btnUploadApresFoto && inputUploadApresFoto) {
        btnUploadApresFoto.addEventListener("click", () => inputUploadApresFoto.click());
        inputUploadApresFoto.addEventListener("change", (e) => {
            const file = e.target.files[0];
            if (file) {
                const reader = new FileReader();
                reader.onload = function (ev) {
                    const s = slides.find(item => item.id === activeSlideId);
                    if (s) {
                        s.apresFoto = ev.target.result;
                        syncApresentadorSlide(s);
                        updateActiveThumbnail();
                    }
                };
                reader.readAsDataURL(file);
            }
        });
    }

    if (inputApresPrefixo) {
        inputApresPrefixo.addEventListener("input", (e) => {
            const s = slides.find(item => item.id === activeSlideId);
            if (!s) return;
            s.apresPrefixo = e.target.value;
            updatePreviewTexts();
            updateActiveThumbnail();
        });
    }

    if (btnAddApresConquista) {
        btnAddApresConquista.addEventListener("click", () => {
            const s = slides.find(item => item.id === activeSlideId);
            if (!s) return;
            if (!Array.isArray(s.apresConquistas)) s.apresConquistas = [];
            if (s.apresConquistas.length >= MAX_CONQUISTAS) {
                window.cbToast?.("Máximo de 6 conquistas por slide.", "warning");
                return;
            }
            s.apresConquistas.push("Novo destaque | Descrição");
            syncApresentadorSlide(s);
            updateActiveThumbnail();
            const inputs = apresConquistasListEdit ? apresConquistasListEdit.querySelectorAll(".inp-apres-conq") : [];
            if (inputs.length > 0) inputs[inputs.length - 1].focus();
        });
    }

    if (inputEncEmail) {
        inputEncEmail.addEventListener("input", (e) => {
            const s = slides.find(item => item.id === activeSlideId);
            if (s) s.encEmail = e.target.value;
            if (previewEncEmail) previewEncEmail.textContent = e.target.value || "contato@barueri.sp.gov.br";
            updateActiveThumbnail();
        });
    }
    if (inputEncTelefone) {
        inputEncTelefone.addEventListener("input", (e) => {
            const s = slides.find(item => item.id === activeSlideId);
            if (s) s.encTelefone = e.target.value;
            if (previewEncTelefone) previewEncTelefone.textContent = e.target.value || "(11) 4199-8000";
            updateActiveThumbnail();
        });
    }
    if (inputEncSite) {
        inputEncSite.addEventListener("input", (e) => {
            const s = slides.find(item => item.id === activeSlideId);
            if (s) s.encSite = e.target.value;
            if (previewEncSite) previewEncSite.textContent = e.target.value || "www.barueri.sp.gov.br";
            updateActiveThumbnail();
        });
    }

    inputTitulo.addEventListener("input", (e) => {
        const slide = slides.find(s => s.id === activeSlideId);
        if (slide) slide.titulo = e.target.value;
        updatePreviewTexts();
        updateActiveThumbnail();
    });

    inputSubtitulo.addEventListener("input", (e) => {
        const slide = slides.find(s => s.id === activeSlideId);
        if (slide) slide.subtitulo = e.target.value;
        updatePreviewTexts();
        updateActiveThumbnail();
    });

    const inputRangeTitulo = document.getElementById("inputRangeTitulo");
    const lblRangeTitulo = document.getElementById("lblRangeTitulo");
    const inputRangeSubtitulo = document.getElementById("inputRangeSubtitulo");
    const lblRangeSubtitulo = document.getElementById("lblRangeSubtitulo");
    const inputCorTitulo = document.getElementById("inputCorTitulo");
    const inputCorSubtitulo = document.getElementById("inputCorSubtitulo");

    if (inputRangeTitulo) {
        inputRangeTitulo.addEventListener("input", (e) => {
            const val = parseFloat(e.target.value).toFixed(1);
            if (lblRangeTitulo) lblRangeTitulo.textContent = val;
            const slide = slides.find(s => s.id === activeSlideId);
            if (slide) { slide.tamanhoTitulo = val; updatePreviewTexts(); updateActiveThumbnail(); }
        });
    }
    if (inputRangeSubtitulo) {
        inputRangeSubtitulo.addEventListener("input", (e) => {
            const val = parseFloat(e.target.value).toFixed(1);
            if (lblRangeSubtitulo) lblRangeSubtitulo.textContent = val;
            const slide = slides.find(s => s.id === activeSlideId);
            if (slide) { slide.tamanhoSubtitulo = val; updatePreviewTexts(); updateActiveThumbnail(); }
        });
    }
    if (inputCorTitulo) {
        inputCorTitulo.addEventListener("input", (e) => {
            const slide = slides.find(s => s.id === activeSlideId);
            if (slide) { slide.corTitulo = e.target.value; updatePreviewTexts(); updateActiveThumbnail(); syncBarueriColorUI(slide); }
        });
    }
    if (inputCorSubtitulo) {
        inputCorSubtitulo.addEventListener("input", (e) => {
            const slide = slides.find(s => s.id === activeSlideId);
            if (slide) { slide.corSubtitulo = e.target.value; updatePreviewTexts(); updateActiveThumbnail(); syncBarueriColorUI(slide); }
        });
    }

    // =========================================================================
    // PALETA OFICIAL DE CORES DO TEXTO (PADRÃO BARUERI)
    // Controla a seleção entre Título/Subtítulo e os 8 swatches institucionais.
    // =========================================================================
    let activeColorTarget = "titulo";

    function syncBarueriColorUI(slide) {
        if (!slide) return;
        const corTit = (slide.corTitulo || "#0f2454").toLowerCase();
        const corSub = (slide.corSubtitulo || "#64748b").toLowerCase();

        // Sincroniza bolinhas da barra de resumo (Título e Subtítulo)
        const dotTit = document.getElementById("previewDotCorTitulo");
        const dotSub = document.getElementById("previewDotCorSubtitulo");
        if (dotTit) dotTit.style.backgroundColor = corTit;
        if (dotSub) dotSub.style.backgroundColor = corSub;

        // Atualiza destaque do alternador (Título | Subtítulo) e itens do resumo
        document.querySelectorAll(".cor-target-btn, .cor-resumo-item").forEach(btn => {
            btn.classList.toggle("active", btn.dataset.corTarget === activeColorTarget);
        });

        // Destaca o swatch oficial correspondente à cor atualmente ativa
        const corAtualAlvo = activeColorTarget === "titulo" ? corTit : corSub;
        document.querySelectorAll(".barueri-swatch").forEach(swatch => {
            const swatchHex = (swatch.dataset.color || "").toLowerCase();
            swatch.classList.toggle("active", swatchHex === corAtualAlvo);
        });

        // Sincroniza o seletor livre de qualquer cor e o rótulo HEX
        const customColorInput = document.getElementById("inputCorTextoCustom");
        const lblCorHex = document.getElementById("lblCorTextoHex");
        const normalizedHex = /^#[0-9a-f]{6}$/i.test(corAtualAlvo) ? corAtualAlvo : "#0f2454";
        if (customColorInput && customColorInput.value.toLowerCase() !== normalizedHex) {
            customColorInput.value = normalizedHex;
        }
        if (lblCorHex) {
            lblCorHex.textContent = normalizedHex.toUpperCase();
        }
    }

    const inputCorTextoCustom = document.getElementById("inputCorTextoCustom");
    if (inputCorTextoCustom) {
        inputCorTextoCustom.addEventListener("input", (e) => {
            const corLivre = e.target.value;
            const slide = slides.find(s => s.id === activeSlideId);
            if (!slide || !corLivre) return;

            if (activeColorTarget === "titulo") {
                slide.corTitulo = corLivre;
                if (inputCorTitulo) inputCorTitulo.value = corLivre;
            } else {
                slide.corSubtitulo = corLivre;
                if (inputCorSubtitulo) inputCorSubtitulo.value = corLivre;
            }
            updatePreviewTexts();
            updateActiveThumbnail();
            syncBarueriColorUI(slide);
        });
    }

    document.querySelectorAll(".cor-target-btn, .cor-resumo-item").forEach(btn => {
        btn.addEventListener("click", () => {
            const target = btn.dataset.corTarget;
            if (target === "titulo" || target === "subtitulo") {
                activeColorTarget = target;
                const slide = slides.find(s => s.id === activeSlideId);
                syncBarueriColorUI(slide);
            }
        });
    });

    document.querySelectorAll(".barueri-swatch").forEach(swatch => {
        swatch.addEventListener("click", () => {
            const cor = swatch.dataset.color;
            const slide = slides.find(s => s.id === activeSlideId);
            if (!slide || !cor) return;

            if (activeColorTarget === "titulo") {
                slide.corTitulo = cor;
                if (inputCorTitulo) inputCorTitulo.value = cor;
            } else {
                slide.corSubtitulo = cor;
                if (inputCorSubtitulo) inputCorSubtitulo.value = cor;
            }
            updatePreviewTexts();
            updateActiveThumbnail();
            syncBarueriColorUI(slide);
        });
    });

    // Presets rápidos de cor de fundo no accordion "Fundo do Slide"
    document.querySelectorAll(".bg-preset-dot").forEach(btn => {
        btn.addEventListener("click", () => {
            const bgColor = btn.dataset.bgColor;
            const inputBg = document.getElementById("inputCorFundo");
            if (inputBg && bgColor) {
                inputBg.value = bgColor;
                inputBg.dispatchEvent(new Event("input", { bubbles: true }));
            }
        });
    });

    // =========================================================================
    // FONTE DOS DADOS DO GRÁFICO (MANUAL vs BANCO DE DADOS)
    // Permite alternar entre preenchimento manual (MVP) e indicadores tratados.
    // =========================================================================
    function ensureChartManualDefaults(slide) {
        if (!slide.chartDadosManuais || !Array.isArray(slide.chartDadosManuais.itens) || slide.chartDadosManuais.itens.length === 0) {
            slide.chartDadosManuais = {
                serie: "Total de atendimentos",
                itens: [
                    { label: "Jan", valor: 120 },
                    { label: "Fev", valor: 165 },
                    { label: "Mar", valor: 190 },
                    { label: "Abr", valor: 240 },
                    { label: "Mai", valor: 310 }
                ]
            };
        }
        return slide.chartDadosManuais;
    }

    function syncChartFonteUI(slide) {
        if (!slide) return;
        const fonte = slide.chartFonte || "manual";
        const btnManual = document.getElementById("btnChartFonteManual");
        const btnBanco = document.getElementById("btnChartFonteBanco");
        const boxManual = document.getElementById("boxChartFonteManual");
        const boxBanco = document.getElementById("boxChartFonteBanco");

        if (btnManual) btnManual.classList.toggle("active", fonte === "manual");
        if (btnBanco) btnBanco.classList.toggle("active", fonte === "banco");
        if (boxManual) boxManual.style.display = fonte === "manual" ? "block" : "none";
        if (boxBanco) boxBanco.style.display = fonte === "banco" ? "block" : "none";

        if (fonte === "manual") {
            if (typeof renderTabelaMapperParaSlide === "function") {
                renderTabelaMapperParaSlide(slide);
            }
            const dados = ensureChartManualDefaults(slide);
            const inputSerie = document.getElementById("inputChartManualSerie");
            if (inputSerie && document.activeElement !== inputSerie) {
                inputSerie.value = dados.serie || "";
            }

            const rowsContainer = document.getElementById("chartManualRows");
            if (rowsContainer) {
                rowsContainer.innerHTML = "";
                dados.itens.forEach((item, idx) => {
                    const row = document.createElement("div");
                    row.className = "chart-manual-row";
                    row.innerHTML = `
                        <input type="text" class="chart-manual-label" data-idx="${idx}" value="${String(item.label || '').replace(/"/g, '&quot;')}" placeholder="Rótulo">
                        <input type="number" step="any" class="chart-manual-valor" data-idx="${idx}" value="${item.valor}" placeholder="Valor">
                        <button type="button" class="btn-remove-chart-ponto" data-idx="${idx}" title="Remover ponto"><i class="bi bi-x"></i></button>
                    `;
                    rowsContainer.appendChild(row);
                });
            }
        }
    }

    document.querySelectorAll(".fonte-toggle-btn").forEach(btn => {
        btn.addEventListener("click", () => {
            const fonteEscolhida = btn.dataset.fonte;
            const slide = slides.find(s => s.id === activeSlideId);
            if (!slide || !fonteEscolhida) return;
            slide.chartFonte = fonteEscolhida;
            if (fonteEscolhida === "manual") {
                ensureChartManualDefaults(slide);
            }
            renderChart(slide);
        });
    });

    const inputChartManualSerie = document.getElementById("inputChartManualSerie");
    if (inputChartManualSerie) {
        inputChartManualSerie.addEventListener("input", (e) => {
            const slide = slides.find(s => s.id === activeSlideId);
            if (!slide) return;
            const dados = ensureChartManualDefaults(slide);
            dados.serie = e.target.value;
            renderChart(slide);
        });
    }

    // =========================================================================
    // IMPORTAÇÃO TABULAR PARA GRÁFICOS (CSV, TSV, TXT, XLSX, JSON -> EIXO X / Y)
    // Arquitetura extensível para futuras consultas diretas de tabelas do banco.
    // =========================================================================
    const importarTabelaUrl = (initData && initData.importarTabelaUrl) || "/apresentacao/api/importar-tabela";
    const btnImportarTabela = document.getElementById("btnImportarTabelaGrafico");
    const inputImportarTabela = document.getElementById("inputImportarTabelaGrafico");
    const boxTabelaImportada = document.getElementById("boxChartTabelaImportada");
    const lblTabelaArquivo = document.getElementById("lblChartTabelaArquivo");
    const btnFecharTabela = document.getElementById("btnFecharTabelaGrafico");
    const selectChartColX = document.getElementById("selectChartColX");
    const selectChartColY = document.getElementById("selectChartColY");
    const selectChartAgregacao = document.getElementById("selectChartAgregacao");

    // Cache em memória por slideId (evita gravar 500 linhas brutas no banco; salva apenas a série resultante)
    const tabelasImportadasPorSlide = {};

    function parseNumeroBrLocal(valor) {
        if (typeof valor === "number") return isNaN(valor) ? 0 : valor;
        let s = String(valor || "").trim().replace(/[R$\s%]/g, "");
        if (!s) return 0;
        if (s.includes(",") && s.includes(".")) {
            s = s.lastIndexOf(",") > s.lastIndexOf(".")
                ? s.replace(/\./g, "").replace(",", ".")
                : s.replace(/,/g, "");
        } else if (s.includes(",")) {
            s = (s.match(/,/g) || []).length === 1 ? s.replace(",", ".") : s.replace(/,/g, "");
        } else if ((s.match(/\./g) || []).length > 1) {
            s = s.replace(/\./g, "");
        }
        const n = parseFloat(s);
        return isNaN(n) ? 0 : n;
    }

    function aplicarColunasTabelaNoGrafico(slide, tabela) {
        if (!slide || !tabela || !selectChartColX || !selectChartColY) return;
        const colX = selectChartColX.value;
        const colY = selectChartColY.value;
        const agregacao = (selectChartAgregacao && selectChartAgregacao.value) || "nenhuma";
        if (!colX || !colY) return;

        tabela.colX = colX;
        tabela.colY = colY;
        tabela.agregacao = agregacao;

        let itens = [];
        if (agregacao === "nenhuma") {
            itens = (tabela.linhas || [])
                .map(row => ({
                    label: String(row[colX] ?? "").trim() || "-",
                    valor: parseNumeroBrLocal(row[colY])
                }))
                .slice(0, 60);
        } else {
            const grupos = new Map();
            (tabela.linhas || []).forEach(row => {
                const chave = String(row[colX] ?? "").trim() || "-";
                const val = parseNumeroBrLocal(row[colY]);
                if (!grupos.has(chave)) grupos.set(chave, { soma: 0, qtd: 0 });
                const g = grupos.get(chave);
                g.soma += val;
                g.qtd += 1;
            });
            grupos.forEach((g, chave) => {
                const v = agregacao === "media" ? (g.soma / Math.max(1, g.qtd)) : g.soma;
                itens.push({ label: chave, valor: Math.round(v * 100) / 100 });
            });
            itens = itens.slice(0, 60);
        }

        if (!itens.length) return;

        slide.chartFonte = "manual";
        slide.chartDadosManuais = {
            serie: colY,
            itens: itens
        };
        renderChart(slide);
        updateActiveThumbnail();
        if (typeof window.__cbCaptureHistory === "function") {
            window.__cbCaptureHistory(true);
        }
    }

    function renderTabelaMapperParaSlide(slide) {
        if (!boxTabelaImportada) return;
        const tabela = slide ? tabelasImportadasPorSlide[slide.id] : null;
        if (!tabela) {
            boxTabelaImportada.style.display = "none";
            return;
        }
        boxTabelaImportada.style.display = "block";
        if (lblTabelaArquivo) {
            lblTabelaArquivo.textContent = `${tabela.nome_arquivo} • ${tabela.total_linhas} linha(s)`;
            lblTabelaArquivo.title = tabela.nome_arquivo;
        }
        const optsHtml = (tabela.colunas || [])
            .map(c => `<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`)
            .join("");
        if (selectChartColX) {
            selectChartColX.innerHTML = optsHtml;
            selectChartColX.value = tabela.colX || tabela.sugestao_x || (tabela.colunas[0] || "");
        }
        if (selectChartColY) {
            selectChartColY.innerHTML = optsHtml;
            selectChartColY.value = tabela.colY || tabela.sugestao_y || (tabela.colunas[1] || tabela.colunas[0] || "");
        }
        if (selectChartAgregacao) {
            selectChartAgregacao.value = tabela.agregacao || "nenhuma";
        }
    }

    if (btnImportarTabela && inputImportarTabela) {
        btnImportarTabela.addEventListener("click", () => {
            inputImportarTabela.value = "";
            inputImportarTabela.click();
        });

        inputImportarTabela.addEventListener("change", async (e) => {
            const file = e.target.files && e.target.files[0];
            if (!file) return;
            const slide = slides.find(s => s.id === activeSlideId);
            if (!slide) return;

            const origHtml = btnImportarTabela.innerHTML;
            btnImportarTabela.disabled = true;
            btnImportarTabela.innerHTML = `<i class="bi bi-hourglass-split"></i><span>Lendo planilha...</span>`;

            try {
                const fd = new FormData();
                fd.append("arquivo", file);
                const resp = await fetch(importarTabelaUrl, {
                    method: "POST",
                    headers: { "X-Requested-With": "XMLHttpRequest" },
                    body: fd
                });
                const data = await resp.json();
                if (!resp.ok || data.status !== "sucesso") {
                    await window.cbAlert(data.mensagem || "Não foi possível ler a planilha.", { tipo: "error" });
                    return;
                }

                const tabela = {
                    nome_arquivo: data.nome_arquivo,
                    colunas: data.colunas || [],
                    linhas: data.linhas || [],
                    total_linhas: data.total_linhas || (data.linhas || []).length,
                    sugestao_x: data.sugestao_x,
                    sugestao_y: data.sugestao_y,
                    colX: data.sugestao_x,
                    colY: data.sugestao_y,
                    agregacao: "nenhuma"
                };
                tabelasImportadasPorSlide[slide.id] = tabela;
                renderTabelaMapperParaSlide(slide);
                aplicarColunasTabelaNoGrafico(slide, tabela);

                if (typeof window.cbToast === "function") {
                    window.cbToast(`Planilha "${tabela.nome_arquivo}" importada! Escolha as colunas X e Y abaixo.`, "success");
                }
            } catch (err) {
                console.error("Erro ao importar tabela:", err);
                await window.cbAlert("Erro de comunicação ao importar a planilha.", { tipo: "error" });
            } finally {
                btnImportarTabela.disabled = false;
                btnImportarTabela.innerHTML = origHtml;
            }
        });
    }

    [selectChartColX, selectChartColY, selectChartAgregacao].forEach(sel => {
        if (!sel) return;
        sel.addEventListener("change", () => {
            const slide = slides.find(s => s.id === activeSlideId);
            const tabela = slide ? tabelasImportadasPorSlide[slide.id] : null;
            if (slide && tabela) aplicarColunasTabelaNoGrafico(slide, tabela);
        });
    });

    if (btnFecharTabela) {
        btnFecharTabela.addEventListener("click", () => {
            const slide = slides.find(s => s.id === activeSlideId);
            if (slide) delete tabelasImportadasPorSlide[slide.id];
            if (boxTabelaImportada) boxTabelaImportada.style.display = "none";
        });
    }

    const btnAddChartPonto = document.getElementById("btnAddChartPonto");
    if (btnAddChartPonto) {
        btnAddChartPonto.addEventListener("click", () => {
            const slide = slides.find(s => s.id === activeSlideId);
            if (!slide) return;
            const dados = ensureChartManualDefaults(slide);
            if (dados.itens.length >= 12) return;
            dados.itens.push({ label: `Item ${dados.itens.length + 1}`, valor: 100 });
            renderChart(slide);
        });
    }

    const chartManualRowsEl = document.getElementById("chartManualRows");
    if (chartManualRowsEl) {
        chartManualRowsEl.addEventListener("input", (e) => {
            const slide = slides.find(s => s.id === activeSlideId);
            if (!slide) return;
            const dados = ensureChartManualDefaults(slide);
            const idx = parseInt(e.target.dataset.idx, 10);
            if (isNaN(idx) || !dados.itens[idx]) return;

            if (e.target.classList.contains("chart-manual-label")) {
                dados.itens[idx].label = e.target.value;
            } else if (e.target.classList.contains("chart-manual-valor")) {
                dados.itens[idx].valor = e.target.value;
            }

            // Atualiza o gráfico preservando o foco no input atual
            if (slideChartInstance) {
                const newLabels = dados.itens.map(i => String(i.label || "Item"));
                const newVals = dados.itens.map(i => {
                    const n = parseFloat(String(i.valor).replace(",", "."));
                    return isNaN(n) ? 0 : n;
                });
                slideChartInstance.data.labels = newLabels;
                slideChartInstance.data.datasets[0].data = newVals;
                if (slide.chartMulticor === true || slide.chartMulticor === "true") {
                    const pal = newVals.map((_, i) => CHART_PALETA_SIT[i % CHART_PALETA_SIT.length]);
                    if (slideChartInstance.config.type === "bar") {
                        slideChartInstance.data.datasets[0].backgroundColor = pal;
                        slideChartInstance.data.datasets[0].borderColor = pal;
                    } else {
                        slideChartInstance.data.datasets[0].pointBackgroundColor = pal;
                    }
                }
                if (slideChartInstance.options?.plugins?.cbValueLabels) {
                    slideChartInstance.options.plugins.cbValueLabels.unit = String(slide.chartUnidade || "").trim();
                }
                slideChartInstance.update("none");
            }
        });

        chartManualRowsEl.addEventListener("click", (e) => {
            const btnRem = e.target.closest(".btn-remove-chart-ponto");
            if (!btnRem) return;
            const slide = slides.find(s => s.id === activeSlideId);
            if (!slide) return;
            const dados = ensureChartManualDefaults(slide);
            const idx = parseInt(btnRem.dataset.idx, 10);
            if (dados.itens.length > 1 && !isNaN(idx)) {
                dados.itens.splice(idx, 1);
                renderChart(slide);
            }
        });
    }

    // Botão "Salvar Alterações" no rodapé do painel lateral reutiliza o fluxo oficial de salvamento
    const btnSalvarPainel = document.getElementById("btnSalvarPainel");
    if (btnSalvarPainel) {
        btnSalvarPainel.addEventListener("click", () => {
            const btnSalvarTopo = document.getElementById("btnSalvar");
            if (btnSalvarTopo) btnSalvarTopo.click();
        });
    }

    selectTemplate.addEventListener("change", (e) => {
        const slide = slides.find(s => s.id === activeSlideId);
        if (slide) {
            slide.template = e.target.value;
            // Sanitiza posições do grid conforme as regras do novo template (evita sobreposição ao trocar)
            const newRules = getTemplateGridRules(slide.template, slide);
            if (!newRules.posTitulo.includes(slide.posTitulo)) slide.posTitulo = "";
            if (!newRules.posTexto.includes(slide.posTexto)) slide.posTexto = "";
            if (!newRules.posImagem.includes(slide.posImagem)) slide.posImagem = "";
            if (!newRules.posLogos.includes(slide.posLogos)) slide.posLogos = newRules.defaultLogos;
            if (!newRules.posOds.includes(slide.posOds)) slide.posOds = newRules.defaultOds;
            if (!slide.posQr || !newRules.posQr.includes(slide.posQr) || slide.template === "apresentador") {
                if (slide.template === "apresentador" && (!slide.posQr || slide.posQr === "bottom-right")) {
                    slide.posQr = "top-right";
                } else if (!newRules.posQr.includes(slide.posQr)) {
                    slide.posQr = newRules.defaultQr;
                }
            }
            switchTemplate();
            updatePreviewMedia();
            updateSlotsVisibility();
            syncPosicaoGridUI(slide);
            if(slide.template === "capa") syncCapaExtras(slide);
            if(slide.template === "imagem_texto") updatePreviewTexts();
            if(slide.template === "grafico") {
                renderChart(slide);
                syncGraficoExtras(slide);
            }
            if(slide.template === "indicadores") renderIndicadores(slide);
        if(slide.template === "premios_marcos") {
            if (!slide.titulo || slide.titulo === "Capa" || slide.titulo === "Novo Slide" || slide.titulo === "Obrigado!" || slide.titulo === "Jonatas Randal") {
                slide.titulo = "Prêmios e Reconhecimentos Oficiais";
                inputTitulo.value = slide.titulo;
            }
            if (slide.subtitulo === undefined || slide.subtitulo === null || slide.subtitulo.startsWith("Apresentação Executiva") || slide.subtitulo === "Subtítulo do novo slide" || slide.subtitulo.startsWith("Juntos construindo") || slide.subtitulo.startsWith("Secretário Municipal")) {
                slide.subtitulo = "Premiações nacionais e internacionais que validam a liderança de Barueri em inovação e gestão inteligente.";
                inputSubtitulo.value = slide.subtitulo;
            }
            updatePreviewTexts();
            renderPremiosMarcos(slide);
        }
        if(slide.template === "apresentador") {
            if (!slide.titulo || slide.titulo === "Capa" || slide.titulo === "Novo Slide" || slide.titulo === "Obrigado!") {
                slide.titulo = "Jonatas Randal";
                inputTitulo.value = slide.titulo;
            }
            if (!slide.subtitulo || slide.subtitulo.startsWith("Apresentação Executiva") || slide.subtitulo === "Subtítulo do novo slide" || slide.subtitulo.startsWith("Juntos construindo")) {
                slide.subtitulo = "Secretário Municipal de Inovação e Tecnologia de Barueri, liderando projetos de transformação digital, governo sem papel e modernização do atendimento ao cidadão.";
                inputSubtitulo.value = slide.subtitulo;
            }
            updatePreviewTexts();
            syncApresentadorSlide(slide);
        }
        if(slide.template === "encerramento") {
            if (!slide.titulo || slide.titulo === "Capa" || slide.titulo === "Novo Slide") {
                slide.titulo = "OBRIGADO";
                inputTitulo.value = slide.titulo;
            }
            if (slide.subtitulo && (slide.subtitulo.startsWith("Apresentação Executiva") || slide.subtitulo === "Subtítulo do novo slide")) {
                slide.subtitulo = "";
                inputSubtitulo.value = "";
            }
            updatePreviewTexts();
            slide.encEmail = slide.encEmail || "contato@barueri.sp.gov.br";
            slide.encTelefone = slide.encTelefone || "(11) 4199-8000";
            slide.encSite = slide.encSite || "www.barueri.sp.gov.br";
            if (inputEncEmail) inputEncEmail.value = slide.encEmail;
            if (inputEncTelefone) inputEncTelefone.value = slide.encTelefone;
            if (inputEncSite) inputEncSite.value = slide.encSite;
            if (previewEncEmail) previewEncEmail.textContent = slide.encEmail;
            if (previewEncTelefone) previewEncTelefone.textContent = slide.encTelefone;
            if (previewEncSite) previewEncSite.textContent = slide.encSite;
            syncEncerramentoSpeaker(slide);
        }
            if(slide.template === "mapa") {
                slide.mapaTipo = slide.mapaTipo || "barueri";
                slide.mapaModo = slide.mapaModo || "interativo";
                slide.mapaPins = slide.mapaPins || [];
                syncMapaSidebar(slide);
                renderSlideMap(slide);
            }
            if(slide.template === "modulos_pilares") {
                syncPilaresSlide(slide);
            }
            if(slide.template === "video") {
                slide.videoUrl = (slide.videoUrl !== undefined) ? slide.videoUrl : "https://www.youtube.com/watch?v=ScMzIvxBSi4";
                slide.videoLayout = slide.videoLayout || "fullscreen";
                if (inputVideoUrl) inputVideoUrl.value = slide.videoUrl || "";
                updatePreviewTexts();
                renderSlideVideo(slide);
            }
            syncGlobalAlignAndFilterUI(slide);
            renderThumbnails();
        }
    });

    // --- EVENT LISTENERS DO TEMPLATE DE VÍDEO ---
    if (inputVideoUrl) {
        let videoDebounceTimer = null;
        inputVideoUrl.addEventListener("input", (e) => {
            const slide = slides.find(s => s.id === activeSlideId);
            if (!slide) return;
            slide.videoUrl = e.target.value.trim();
            clearTimeout(videoDebounceTimer);
            videoDebounceTimer = setTimeout(() => {
                renderSlideVideo(slide);
                updateActiveThumbnail();
            }, 250);
        });
        inputVideoUrl.addEventListener("change", (e) => {
            const slide = slides.find(s => s.id === activeSlideId);
            if (!slide) return;
            slide.videoUrl = e.target.value.trim();
            renderSlideVideo(slide);
            updateActiveThumbnail();
        });
    }

    if (btnLimparVideoUrl) {
        btnLimparVideoUrl.addEventListener("click", () => {
            const slide = slides.find(s => s.id === activeSlideId);
            if (!slide) return;
            slide.videoUrl = "";
            if (inputVideoUrl) inputVideoUrl.value = "";
            renderSlideVideo(slide);
            updateActiveThumbnail();
        });
    }

    document.querySelectorAll(".btn-exemplo-video").forEach(btn => {
        btn.addEventListener("click", () => {
            const url = btn.getAttribute("data-url") || "";
            const slide = slides.find(s => s.id === activeSlideId);
            if (!slide) return;
            slide.videoUrl = url;
            if (inputVideoUrl) inputVideoUrl.value = url;
            renderSlideVideo(slide);
            updateActiveThumbnail();
        });
    });

    if (btnUploadVideoFile && inputUploadVideoFile) {
        btnUploadVideoFile.addEventListener("click", () => inputUploadVideoFile.click());
        inputUploadVideoFile.addEventListener("change", (e) => {
            const file = e.target.files[0];
            if (!file) return;
            const slide = slides.find(s => s.id === activeSlideId);
            if (!slide) return;
            const blobUrl = URL.createObjectURL(file);
            slide.videoUrl = blobUrl;
            if (inputVideoUrl) inputVideoUrl.value = blobUrl;
            renderSlideVideo(slide);
            updateActiveThumbnail();
        });
    }

    function syncSlideLogos() {
        const slide = slides.find(s => s.id === activeSlideId);
        if (!slide) return;
        slide.logos = [];
        chkLogoItems.forEach(chk => {
            if (chk.checked) slide.logos.push(chk.value);
        });
        if (chkLogoCustom && chkLogoCustom.checked) {
            slide.logos.push("custom");
        }
        updateSlotsVisibility();
        updateActiveThumbnail();
    }

    chkLogoItems.forEach(chk => chk.addEventListener("change", syncSlideLogos));

    if (chkLogoCustom) {
        chkLogoCustom.addEventListener("change", (e) => {
            fgLogoCustom.style.display = e.target.checked ? "block" : "none";
            syncSlideLogos();
        });
    }

    if (inputUploadLogoCustom) {
        inputUploadLogoCustom.addEventListener("change", (e) => {
            const file = e.target.files[0];
            if (file) {
                const reader = new FileReader();
                reader.onload = function(event) {
                    const slide = slides.find(s => s.id === activeSlideId);
                    if (slide) {
                        slide.customLogoImg = event.target.result;
                        updateSlotsVisibility();
                        updateActiveThumbnail();
                    }
                };
                reader.readAsDataURL(file);
            }
        });
    }

    toggleODS.addEventListener("change", (e) => {
        const slide = slides.find(s => s.id === activeSlideId);
        if (slide) slide.ods = e.target.checked;
        updateSlotsVisibility();
        updateActiveThumbnail();
    });

    toggleQR.addEventListener("change", (e) => {
        const slide = slides.find(s => s.id === activeSlideId);
        if (slide) slide.qr = e.target.checked;
        updateSlotsVisibility();
        updateActiveThumbnail();
    });

    if (inputQRLink) {
        inputQRLink.addEventListener("input", (e) => {
            const slide = slides.find(s => s.id === activeSlideId);
            if (slide) {
                slide.qrLink = e.target.value;
                updateSlotsVisibility();
                updateActiveThumbnail();
            }
        });
    }

    if (inputQrTexto) {
        inputQrTexto.addEventListener("input", (e) => {
            const slide = slides.find(s => s.id === activeSlideId);
            if (slide) {
                slide.qrTexto = e.target.value;
                updateSlotsVisibility();
                updateActiveThumbnail();
            }
        });
    }

    // Fundo do Slide (com suporte a zonas independentes: Faixa Superior/Lateral vs Corpo)
    const btnUploadBgGeral = document.getElementById("btnUploadBgGeral");
    const inputUploadBgGeral = document.getElementById("inputUploadBgGeral");
    const btnRemoveBgGeral = document.getElementById("btnRemoveBgGeral");
    const inputCorFundo = document.getElementById("inputCorFundo");
    const btnResetBgZone = document.getElementById("btnResetBgZone");

    function aplicarBgZonaCor(slide, corHex) {
        if (activeBgZone === "topo" && SPLIT_BG_TEMPLATES[slide.template]) {
            if (slide.template === "premios_marcos") {
                slide.premiosHeaderCor = corHex;
                slide.premiosHeaderImg = null;
            } else if (slide.template === "mapa") {
                slide.mapaHeaderCor = corHex;
                slide.mapaHeaderImg = null;
            } else if (slide.template === "modulos_pilares") {
                slide.mpLateralCor = corHex;
            } else if (slide.template === "imagem_texto") {
                slide.itFaixaCor = corHex;
            }
        } else {
            slide.corFundo = corHex;
        }
        updatePreviewMedia();
        updatePreviewTexts();
        updateSlotsVisibility();
        updateActiveThumbnail();
    }

    function aplicarBgZonaImagem(slide, imgUrl) {
        if (activeBgZone === "topo" && SPLIT_BG_TEMPLATES[slide.template]) {
            if (slide.template === "premios_marcos") {
                slide.premiosHeaderImg = imgUrl;
            } else if (slide.template === "mapa") {
                slide.mapaHeaderImg = imgUrl;
            } else if (slide.template === "modulos_pilares") {
                slide.mp_imagem = imgUrl || "";
            } else if (slide.template === "imagem_texto") {
                slide.itFaixaImg = imgUrl || "";
            }
        } else {
            slide.bgGeral = imgUrl;
            slide.bgCapa = imgUrl;
        }
        updatePreviewMedia();
        updatePreviewTexts();
        updateSlotsVisibility();
        updateActiveThumbnail();
    }

    document.querySelectorAll(".bg-zone-btn").forEach(btn => {
        btn.addEventListener("click", () => {
            activeBgZone = btn.dataset.bgZone || "corpo";
            const slide = slides.find(s => s.id === activeSlideId);
            if (slide) syncBgZoneUI(slide);
        });
    });

    if (btnResetBgZone) {
        btnResetBgZone.addEventListener("click", () => {
            const slide = slides.find(s => s.id === activeSlideId);
            if (!slide) return;
            if (activeBgZone === "topo" && SPLIT_BG_TEMPLATES[slide.template]) {
                if (slide.template === "premios_marcos") {
                    slide.premiosHeaderCor = null;
                    slide.premiosHeaderImg = null;
                } else if (slide.template === "mapa") {
                    slide.mapaHeaderCor = null;
                    slide.mapaHeaderImg = null;
                } else if (slide.template === "modulos_pilares") {
                    slide.mpLateralCor = null;
                    slide.mp_imagem = "";
                } else if (slide.template === "imagem_texto") {
                    slide.itFaixaCor = null;
                    slide.itFaixaImg = "";
                }
            } else {
                slide.corFundo = "#ffffff";
                slide.bgGeral = null;
                slide.bgCapa = null;
            }
            updatePreviewMedia();
            updatePreviewTexts();
            updateSlotsVisibility();
            updateActiveThumbnail();
        });
    }

    if (btnUploadBgGeral) {
        btnUploadBgGeral.addEventListener("click", () => inputUploadBgGeral.click());
    }
    if (inputUploadBgGeral) {
        inputUploadBgGeral.addEventListener("change", (e) => {
            const file = e.target.files[0];
            if (!file) return;
            const slide = slides.find(s => s.id === activeSlideId);
            if (!slide) return;
            if (activeBgZone === "topo" && SPLIT_BG_TEMPLATES[slide.template]) {
                lerImagemRedimensionada(file, 1400, (data) => {
                    aplicarBgZonaImagem(slide, data);
                });
            } else {
                const reader = new FileReader();
                reader.onload = function(event) {
                    aplicarBgZonaImagem(slide, event.target.result);
                };
                reader.readAsDataURL(file);
            }
            e.target.value = "";
        });
    }
    if (btnRemoveBgGeral) {
        btnRemoveBgGeral.addEventListener("click", () => {
            const slide = slides.find(s => s.id === activeSlideId);
            if (slide) aplicarBgZonaImagem(slide, null);
        });
    }
    if (inputCorFundo) {
        inputCorFundo.addEventListener("input", (e) => {
            const slide = slides.find(s => s.id === activeSlideId);
            if (slide) aplicarBgZonaCor(slide, e.target.value);
        });
    }

    // Upload de Imagem para Imagem+Texto
    btnUploadImgTexto.addEventListener("click", () => {
        inputUploadImgTexto.click();
    });

    inputUploadImgTexto.addEventListener("change", (e) => {
        const file = e.target.files[0];
        if (file) {
            const reader = new FileReader();
            reader.onload = function(event) {
                const slide = slides.find(s => s.id === activeSlideId);
                if (slide) {
                    slide.imgTexto = event.target.result;
                    slide.itMidiaTipo = "imagem";
                    updatePreviewMedia();
                    updateActiveThumbnail();
                }
            };
            reader.readAsDataURL(file);
        }
    });

    // Alternância Imagem | Vídeo no template Imagem + Texto
    document.querySelectorAll(".it-midia-toggle-btn").forEach(btn => {
        btn.addEventListener("click", () => {
            const slide = slides.find(s => s.id === activeSlideId);
            if (!slide) return;
            slide.itMidiaTipo = (btn.dataset.itMidia === "video") ? "video" : "imagem";
            syncItMidiaUI(slide);
            updateActiveThumbnail();
        });
    });

    const inputItVideoUrl = document.getElementById("inputItVideoUrl");
    if (inputItVideoUrl) {
        let itVideoDebounce = null;
        inputItVideoUrl.addEventListener("input", (e) => {
            const slide = slides.find(s => s.id === activeSlideId);
            if (!slide) return;
            slide.itMidiaTipo = "video";
            slide.itVideoUrl = e.target.value.trim();
            clearTimeout(itVideoDebounce);
            itVideoDebounce = setTimeout(() => {
                renderItVideo(slide);
                updateActiveThumbnail();
            }, 250);
        });
        inputItVideoUrl.addEventListener("change", (e) => {
            const slide = slides.find(s => s.id === activeSlideId);
            if (!slide) return;
            slide.itMidiaTipo = "video";
            slide.itVideoUrl = e.target.value.trim();
            renderItVideo(slide);
            updateActiveThumbnail();
        });
    }

    const btnLimparItVideoUrl = document.getElementById("btnLimparItVideoUrl");
    if (btnLimparItVideoUrl) {
        btnLimparItVideoUrl.addEventListener("click", () => {
            const slide = slides.find(s => s.id === activeSlideId);
            if (!slide) return;
            slide.itVideoUrl = "";
            if (inputItVideoUrl) inputItVideoUrl.value = "";
            renderItVideo(slide);
            updateActiveThumbnail();
        });
    }

    const btnUploadItVideo = document.getElementById("btnUploadItVideo");
    const inputUploadItVideo = document.getElementById("inputUploadItVideo");
    if (btnUploadItVideo && inputUploadItVideo) {
        btnUploadItVideo.addEventListener("click", () => inputUploadItVideo.click());
        inputUploadItVideo.addEventListener("change", (e) => {
            const file = e.target.files[0];
            if (!file) return;
            const slide = slides.find(s => s.id === activeSlideId);
            if (!slide) return;
            const blobUrl = URL.createObjectURL(file);
            slide.itMidiaTipo = "video";
            slide.itVideoUrl = blobUrl;
            if (inputItVideoUrl) inputItVideoUrl.value = blobUrl;
            syncItMidiaUI(slide);
            updateActiveThumbnail();
        });
    }

    document.querySelectorAll(".btn-chart-type").forEach(btn => {
        btn.addEventListener("click", (e) => {
            const slide = slides.find(s => s.id === activeSlideId);
            if (slide && slide.template === "grafico") {
                slide.chartType = e.currentTarget.dataset.type;
                renderChart(slide);
                updateActiveThumbnail();
            }
        });
    });

    const selectChartIndicador = document.getElementById("selectChartIndicador");
    if(selectChartIndicador) {
        selectChartIndicador.addEventListener("change", (e) => {
            const slide = slides.find(s => s.id === activeSlideId);
            if (slide && slide.template === "grafico") {
                slide.chartIndicador = parseInt(e.target.value);
                renderChart(slide);
                updateActiveThumbnail();
            }
        });
    }

    const inputChartCor = document.getElementById("inputChartCor");
    if (inputChartCor) {
        inputChartCor.addEventListener("input", (e) => {
            const slide = slides.find(s => s.id === activeSlideId);
            if (slide && slide.template === "grafico") {
                slide.chartCor = e.target.value;
                renderChart(slide);
                updateActiveThumbnail();
            }
        });
    }

    // --- INDICADORES OFICIAIS DO BANCO DE DADOS (apresentacao.indicador) ---
    let INDICADORES_PREDEFINIDOS = [
        { id: 1, id_padrao: 1, secretaria: "Inovação e Tecnologia (SIT)", nome: "Processos 100% Digitais (Barueri Sem Papel)", nome_metrica: "Processos 100% Digitais (Barueri Sem Papel)", valor: "98.4 %", valor_numerico: 98.4, unidade_medida: "%", icone: "bi-cpu", cor: "#0052ff", historico: [{"periodo": "2020", "valor": 34.0}, {"periodo": "2021", "valor": 61.5}, {"periodo": "2022", "valor": 82.0}, {"periodo": "2023", "valor": 94.2}, {"periodo": "2024", "valor": 98.4}] },
        { id: 2, id_padrao: 2, secretaria: "Inovação e Tecnologia (SIT)", nome: "Pontos de Conexão Wi-Fi Gratuita nos Bairros", nome_metrica: "Pontos de Conexão Wi-Fi Gratuita nos Bairros", valor: "185 pontos", valor_numerico: 185, unidade_medida: "pontos", icone: "bi-wifi", cor: "#10b981", historico: [{"periodo": "2020", "valor": 45}, {"periodo": "2021", "valor": 80}, {"periodo": "2022", "valor": 120}, {"periodo": "2023", "valor": 160}, {"periodo": "2024", "valor": 185}] },
        { id: 3, id_padrao: 3, secretaria: "Saúde", nome: "Consultas Médicas Realizadas na Rede Básica", nome_metrica: "Consultas Médicas Realizadas na Rede Básica", valor: "2.45 milhões", valor_numerico: 2.45, unidade_medida: "milhões", icone: "bi-heart-pulse", cor: "#3b82f6", historico: [{"periodo": "2020", "valor": 1.8}, {"periodo": "2021", "valor": 1.95}, {"periodo": "2022", "valor": 2.15}, {"periodo": "2023", "valor": 2.38}, {"periodo": "2024", "valor": 2.45}] },
        { id: 4, id_padrao: 4, secretaria: "Saúde", nome: "Índice de Cobertura Vacinal Pediátrica", nome_metrica: "Índice de Cobertura Vacinal Pediátrica", valor: "96.8 %", valor_numerico: 96.8, unidade_medida: "%", icone: "bi-shield-check", cor: "#a855f7", historico: [{"periodo": "2020", "valor": 88.5}, {"periodo": "2021", "valor": 91.2}, {"periodo": "2022", "valor": 93.7}, {"periodo": "2023", "valor": 95.4}, {"periodo": "2024", "valor": 96.8}] },
        { id: 5, id_padrao: 5, secretaria: "Educação", nome: "Alunos Matriculados na Rede Municipal", nome_metrica: "Alunos Matriculados na Rede Municipal", valor: "68.2 mil alunos", valor_numerico: 68.2, unidade_medida: "mil alunos", icone: "bi-book", cor: "#f59e0b", historico: [{"periodo": "2020", "valor": 61.0}, {"periodo": "2021", "valor": 62.8}, {"periodo": "2022", "valor": 65.4}, {"periodo": "2023", "valor": 67.1}, {"periodo": "2024", "valor": 68.2}] },
        { id: 6, id_padrao: 6, secretaria: "Educação", nome: "Escolas com Laboratórios Maker e Robótica", nome_metrica: "Escolas com Laboratórios Maker e Robótica", valor: "74 escolas", valor_numerico: 74, unidade_medida: "escolas", icone: "bi-robot", cor: "#f59e0b", historico: [{"periodo": "2020", "valor": 12}, {"periodo": "2021", "valor": 28}, {"periodo": "2022", "valor": 45}, {"periodo": "2023", "valor": 62}, {"periodo": "2024", "valor": 74}] },
        { id: 7, id_padrao: 7, secretaria: "Segurança Urbana", nome: "Câmeras Inteligentes Conectadas ao COI", nome_metrica: "Câmeras Inteligentes Conectadas ao COI", valor: "620 câmeras", valor_numerico: 620, unidade_medida: "câmeras", icone: "bi-shield-check", cor: "#a855f7", historico: [{"periodo": "2020", "valor": 210}, {"periodo": "2021", "valor": 320}, {"periodo": "2022", "valor": 440}, {"periodo": "2023", "valor": 530}, {"periodo": "2024", "valor": 620}] },
        { id: 8, id_padrao: 8, secretaria: "Finanças e Planejamento", nome: "Investimento Municipal em Modernização Tecnológica", nome_metrica: "Investimento Municipal em Modernização Tecnológica", valor: "142.5 R$ Milhões", valor_numerico: 142.5, unidade_medida: "R$ Milhões", icone: "bi-graph-up-arrow", cor: "#ef4444", historico: [{"periodo": "2020", "valor": 48.2}, {"periodo": "2021", "valor": 72.5}, {"periodo": "2022", "valor": 98.0}, {"periodo": "2023", "valor": 121.4}, {"periodo": "2024", "valor": 142.5}] }
    ];

    function popularSelectsIndicadores() {
        const selectIndicadorNovo = document.getElementById("selectIndicadorNovo");
        if (selectIndicadorNovo) {
            const valAntigo = selectIndicadorNovo.value;
            selectIndicadorNovo.innerHTML = INDICADORES_PREDEFINIDOS.map(ind => 
                `<option value="${ind.id}">${escapeHtml(ind.nome_metrica || ind.nome)} (${escapeHtml(ind.valor)})</option>`
            ).join("");
            if (valAntigo && INDICADORES_PREDEFINIDOS.some(i => String(i.id) === String(valAntigo))) {
                selectIndicadorNovo.value = valAntigo;
            }
        }

        const selectChartIndicador = document.getElementById("selectChartIndicador");
        if (selectChartIndicador) {
            const valAntigo = selectChartIndicador.value;
            selectChartIndicador.innerHTML = INDICADORES_PREDEFINIDOS.map(ind => 
                `<option value="${ind.id}">${escapeHtml(ind.nome_metrica || ind.nome)} (${escapeHtml(ind.secretaria || '')})</option>`
            ).join("");
            if (valAntigo && INDICADORES_PREDEFINIDOS.some(i => String(i.id) === String(valAntigo))) {
                selectChartIndicador.value = valAntigo;
            }
        }

        const selectPinGraficoIndicador = document.getElementById("selectPinGraficoIndicador");
        if (selectPinGraficoIndicador) {
            const valAntigo = selectPinGraficoIndicador.value;
            selectPinGraficoIndicador.innerHTML = INDICADORES_PREDEFINIDOS.map(ind => 
                `<option value="${ind.id}">${escapeHtml(ind.nome_metrica || ind.nome)}</option>`
            ).join("");
            if (valAntigo && INDICADORES_PREDEFINIDOS.some(i => String(i.id) === String(valAntigo))) {
                selectPinGraficoIndicador.value = valAntigo;
            }
        }
    }

    async function carregarIndicadoresDoBanco() {
        try {
            const resp = await fetch('/api/indicadores');
            const data = await resp.json();
            if (resp.ok && data.status === 'sucesso' && Array.isArray(data.indicadores) && data.indicadores.length > 0) {
                INDICADORES_PREDEFINIDOS = data.indicadores;
                popularSelectsIndicadores();
                const curSlide = slides.find(s => s.id === activeSlideId);
                if (curSlide && curSlide.template === 'grafico') {
                    renderChart(curSlide);
                } else if (curSlide && curSlide.template === 'indicadores') {
                    renderIndicadores(curSlide);
                }
            }
        } catch (err) {
            console.warn("Aviso ao carregar indicadores dinâmicos do banco:", err);
        }
    }

    async function carregarOdsDoBanco() {
        try {
            const resp = await fetch('/api/ods');
            const data = await resp.json();
            if (resp.ok && data.status === 'sucesso' && Array.isArray(data.ods) && data.ods.length > 0) {
                identidadeVisual.ods = data.ods;
                data.ods.forEach(o => {
                    const numKey = String(o.numero);
                    ODS_OPTIONS[numKey] = {
                        num: numKey,
                        label: o.titulo,
                        color: o.cor_hex || '#0052ff',
                        icone_url: o.icone_url
                    };
                });
                const curSlide = slides.find(s => s.id === activeSlideId);
                if (curSlide && curSlide.ods) {
                    updateSlotsVisibility();
                }
            }
        } catch (err) {
            console.warn("Aviso ao carregar ODS do banco:", err);
        }
    }

    const btnAddIndicador = document.getElementById("btnAddIndicador");
    if (btnAddIndicador) {
        btnAddIndicador.addEventListener("click", () => {
            const selectInd = document.getElementById("selectIndicadorNovo");
            const val = parseInt(selectInd.value);
            const template = INDICADORES_PREDEFINIDOS.find(i => i.id === val || i.id_padrao === val);

            if (template) {
                const slide = slides.find(s => s.id === activeSlideId);
                if (slide && slide.template === "indicadores") {
                    if (!slide.indicadores) slide.indicadores = [];

                    if (slide.indicadores.length >= 4) {
                        window.cbAlert("Você só pode adicionar no máximo 4 indicadores por slide.", { tipo: "warning" });
                        return;
                    }

                    // Verify if it's already added
                    if (slide.indicadores.some(i => i.id_padrao === val || i.id === val)) {
                        window.cbAlert("Este indicador já está no slide.", { tipo: "warning" });
                        return;
                    }

                    slide.indicadores.push({
                        id: Date.now(),
                        id_padrao: template.id_padrao,
                        nome: template.nome,
                        valor: template.valor,
                        icone: template.icone,
                        cor: template.cor
                    });

                    renderIndicadores(slide);
                    updateActiveThumbnail();
                }
            }
        });
    }

    btnNovoSlide.addEventListener("click", () => {
        slideCounter++;
        const currentSlide = slides.find(s => s.id === activeSlideId) || {};

        slides.push({
            id: slideCounter,
            template: "capa",
            capaTipo: "geral",
            capaBandeiras: false,
            capaKicker: "",
            capaDestaque: "",
            capaDivisorIcone: "bi-lightbulb",
            titulo: "Novo Slide",
            subtitulo: "Subtítulo do novo slide",
            logos: currentSlide.logos ? [...currentSlide.logos] : ["barueri"],
            customLogoImg: currentSlide.customLogoImg || null,
            ods: false,
            odsNums: [],
            qr: false,
            qrLink: "",
            qrTexto: "",
            bgCapa: null,
            imgTexto: null,
            itLayout: "topo",
            itFaixaCor: null,
            itFaixaImg: "",
            chartType: "line",
            chartIndicador: 1,
            chartFonte: "manual",
            chartCor: null,
            chartNota: "",
            chartUnidade: "",
            chartMostrarValores: true,
            chartMulticor: false,
            chartDadosManuais: null,
            periodo: "Últimos 12 meses",
            indicadores: [],
            mapaTipo: "barueri",
            mapaModo: "imagem",
            mapaImagem: "",
            mapaTelaCheia: false,
            mapaPins: [],
            videoUrl: "",
            videoLayout: "fullscreen",
            premiosGrid: "3x2",
            apresPrefixo: "",
            mpFaixaNitida: false,
            pilar_1_titulo: "Pilar 1",
            pilar_1_texto: "Descrição do pilar 1",
            pilar_2_titulo: "Pilar 2",
            pilar_2_texto: "Descrição do pilar 2",
            pilar_3_titulo: "Pilar 3",
            pilar_3_texto: "Descrição do pilar 3",
            encEmail: "contato@barueri.sp.gov.br",
            encTelefone: "(11) 4199-8000",
            encSite: "www.barueri.sp.gov.br" ,
            tamanhoTitulo: currentSlide.tamanhoTitulo || 4.0,
            tamanhoSubtitulo: currentSlide.tamanhoSubtitulo || 1.8,
            corTitulo: currentSlide.corTitulo || "#0f172a",
            corSubtitulo: currentSlide.corSubtitulo || "#64748b",
            posTitulo: "",
            posTexto: "",
            posImagem: "",
            posLogos: currentSlide.posLogos || "top-left",
            posOds: currentSlide.posOds || "top-right"
        });
        activeSlideId = slideCounter;
        renderThumbnails();
        renderActiveSlide();
        slidesThumbsList.scrollTop = slidesThumbsList.scrollHeight;
    });

    // --- Lógica de Salvar ---
    const btnSalvar = document.getElementById("btnSalvar");
    const saveToast = document.getElementById("saveToast");
    const saveModal = document.getElementById("saveModal");
    const btnCloseSave = document.getElementById("btnCloseSave");
    const btnCancelSave = document.getElementById("btnCancelSave");
    const btnConfirmSave = document.getElementById("btnConfirmSave");
    const inputSaveNome = document.getElementById("inputSaveNome");
    const selectSaveProjeto = document.getElementById("selectSaveProjeto");

    // Sincronização entre o input do cabeçalho e o modal de salvar
    const displayTituloInput = document.getElementById("displayApresentacaoTitulo");
    if (displayTituloInput) {
        displayTituloInput.addEventListener("input", (e) => {
            if (inputSaveNome) inputSaveNome.value = e.target.value;
        });
    }

    btnSalvar.addEventListener("click", async () => {
        // Preenche o nome padrão baseado no input do cabeçalho ou no primeiro slide
        const currentTitle = displayTituloInput ? (displayTituloInput.value || displayTituloInput.innerText || "").trim() : "";

        // Modo Kit de Projeto do CIT: salva diretamente os slides mestres no PostgreSQL sem pedir pasta pessoal
        if (modoEditor === "projeto_kit") {
            const origHtml = btnSalvar.innerHTML;
            btnSalvar.disabled = true;
            btnSalvar.innerHTML = `<i class="bi bi-arrow-repeat spin"></i> <span>Salvando Kit...</span>`;
            try {
                const response = await fetch(salvarUrl, {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                        projeto_kit_id: projetoKitId,
                        titulo: currentTitle || (slides[0]?.titulo || "Projeto SIT"),
                        slides: slides
                    })
                });
                const data = await response.json();
                if (response.ok && data.status === "sucesso") {
                    if (typeof window.__cbMarkSaved === "function") window.__cbMarkSaved();
                    if (saveToast) {
                        const msgSpan = saveToast.querySelector("span");
                        if (msgSpan) msgSpan.textContent = data.mensagem || "Kit de slides do projeto salvo com sucesso!";
                        saveToast.style.display = "flex";
                        setTimeout(() => { saveToast.style.display = "none"; }, 3500);
                    }
                } else {
                    await window.cbAlert("Erro ao salvar kit do projeto: " + (data.mensagem || "Falha no servidor."), { tipo: "error" });
                }
            } catch (err) {
                console.error("Erro ao salvar kit do projeto:", err);
                await window.cbAlert("Erro de comunicação ao salvar o kit do projeto.", { tipo: "error" });
            } finally {
                btnSalvar.disabled = false;
                btnSalvar.innerHTML = origHtml;
            }
            return;
        }

        if (currentTitle) {
            inputSaveNome.value = currentTitle;
        } else if (slides.length > 0 && !inputSaveNome.value) {
            inputSaveNome.value = slides[0].titulo || "Nova Apresentação";
        }
        if (window.projetoId && selectSaveProjeto) {
            selectSaveProjeto.value = window.projetoId;
        }
        saveModal.style.display = "flex";
    });

    function fecharSaveModal() {
        saveModal.style.display = "none";
    }

    if (btnCloseSave) btnCloseSave.addEventListener("click", fecharSaveModal);
    if (btnCancelSave) btnCancelSave.addEventListener("click", fecharSaveModal);

    if (btnConfirmSave) {
        btnConfirmSave.addEventListener("click", async () => {
            const originalBtnHtml = btnConfirmSave.innerHTML;
            btnConfirmSave.disabled = true;
            btnConfirmSave.innerHTML = `<i class="bi bi-arrow-repeat spin"></i> <span>Salvando...</span>`;

            const nomeStr = inputSaveNome.value.trim() || (slides[0]?.titulo || "Apresentação sem título");
            const projetoIdVal = selectSaveProjeto.value ? parseInt(selectSaveProjeto.value) : window.projetoId;

            const payload = {
                apresentacao_id: window.apresentacaoId,
                projeto_id: projetoIdVal,
                titulo: nomeStr,
                slides: slides
            };

            try {
                const response = await fetch(salvarUrl, {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify(payload)
                });

                const data = await response.json();

                if (response.ok && data.status === 'sucesso') {
                    if (data.apresentacao_id) {
                        window.apresentacaoId = data.apresentacao_id;
                        window.projetoId = projetoIdVal;
                        // Atualiza a URL no navegador sem recarregar a página
                        if (!window.location.pathname.includes('/apresentacao/editar/')) {
                            window.history.replaceState(null, '', `/apresentacao/editar/${data.apresentacao_id}`);
                        }
                    }

                    // Atualiza o título exibido no header
                    const displayTitulo = document.getElementById("displayApresentacaoTitulo");
                    if (displayTitulo) {
                        if ('value' in displayTitulo) displayTitulo.value = nomeStr;
                        else displayTitulo.textContent = nomeStr;
                    }

                    fecharSaveModal();
                    if (typeof window.__cbMarkSaved === "function") window.__cbMarkSaved();

                    if (saveToast) {
                        const msgSpan = saveToast.querySelector('span');
                        if (msgSpan) msgSpan.textContent = data.mensagem || "Apresentação salva com sucesso no banco!";
                        saveToast.style.display = "flex";
                        setTimeout(() => {
                            saveToast.style.display = "none";
                        }, 3500);
                    }
                } else {
                    await window.cbAlert("Erro ao salvar apresentação: " + (data.mensagem || "Falha no servidor."), { tipo: "error" });
                }
            } catch (error) {
                console.error("Erro na requisição ao salvar:", error);
                await window.cbAlert("Erro de conexão ao salvar apresentação no banco de dados.", { tipo: "error" });
            } finally {
                btnConfirmSave.disabled = false;
                btnConfirmSave.innerHTML = originalBtnHtml;
            }
        });
    }

    // --- Lógica de Visualizar (Apresentação Full Screen Proporcional) ---
    const btnVisualizar = document.getElementById("btnVisualizar");
    const previewModal = document.getElementById("previewModal");
    const previewContainer = document.getElementById("previewContainer");
    const btnPrevSlide = document.getElementById("btnPrevSlide");
    const btnNextSlide = document.getElementById("btnNextSlide");
    const btnClosePreview = document.getElementById("btnClosePreview");
    const previewSlideCounter = document.getElementById("previewSlideCounter");
    const canvasStage = document.querySelector(".canvas-stage");

    function atualizarPreviewNavegacao() {
        const currentIndex = slides.findIndex(s => s.id === activeSlideId);
        const total = slides.length;
        if (previewSlideCounter) {
            previewSlideCounter.textContent = `Slide ${currentIndex + 1} / ${total}`;
        }

        if (btnPrevSlide) {
            btnPrevSlide.disabled = (currentIndex === 0);
        }

        if (btnNextSlide) {
            btnNextSlide.disabled = (currentIndex === total - 1);
        }
    }

    function navegarSlidePreview(delta) {
        const currentIndex = slides.findIndex(s => s.id === activeSlideId);
        const nextIndex = currentIndex + delta;
        if (nextIndex >= 0 && nextIndex < slides.length) {
            activeSlideId = slides[nextIndex].id;
            renderThumbnails();
            renderActiveSlide();
            atualizarPreviewNavegacao();

            setTimeout(() => {
                const curSlide = slides.find(s => s.id === activeSlideId);
                if (curSlide && curSlide.template === "mapa" && slideMapInstance) {
                    slideMapInstance.invalidateSize();
                } else if (curSlide && curSlide.template === "grafico" && slideChartInstance) {
                    slideChartInstance.resize();
                }
            }, 180);
        }
    }

    async function abrirModoApresentacao() {
        if (!previewModal || !previewContainer || !activeSlideSurface) return;

        // 1. Move o slide para o container de preview
        previewContainer.innerHTML = "";
        previewContainer.appendChild(activeSlideSurface);

        // 2. Limpa estilos inline fixos para ocupar 100% da tela sem bordas
        activeSlideSurface.style.maxWidth = "none";
        activeSlideSurface.style.maxHeight = "none";
        activeSlideSurface.style.width = "100%";
        activeSlideSurface.style.height = "100%";
        activeSlideSurface.style.borderRadius = "0";
        activeSlideSurface.style.boxShadow = "none";
        activeSlideSurface.style.border = "none";

        // 3. Exibe o modal ocupando 100% da tela sem barras nem botões
        previewModal.style.display = "flex";
        atualizarPreviewNavegacao();

        // 4. Solicita tela cheia nativa do navegador
        try {
            if (!document.fullscreenElement && !document.webkitFullscreenElement) {
                if (previewModal.requestFullscreen) {
                    await previewModal.requestFullscreen();
                } else if (previewModal.webkitRequestFullscreen) {
                    await previewModal.webkitRequestFullscreen();
                } else if (previewModal.msRequestFullscreen) {
                    await previewModal.msRequestFullscreen();
                } else if (document.documentElement.requestFullscreen) {
                    await document.documentElement.requestFullscreen();
                }
            }
        } catch (err) {
            console.warn("Fullscreen request blocked or not permitted:", err);
        }

        // 5. Redimensiona mapas e gráficos após a transição
        setTimeout(() => {
            const curSlide = slides.find(s => s.id === activeSlideId);
            if (curSlide && curSlide.template === "mapa" && slideMapInstance) {
                slideMapInstance.invalidateSize();
            } else if (curSlide && curSlide.template === "grafico" && slideChartInstance) {
                slideChartInstance.resize();
            }
        }, 220);
        setTimeout(() => {
            const curSlide = slides.find(s => s.id === activeSlideId);
            if (curSlide && curSlide.template === "mapa" && slideMapInstance) {
                slideMapInstance.invalidateSize();
            } else if (curSlide && curSlide.template === "grafico" && slideChartInstance) {
                slideChartInstance.resize();
            }
        }, 550);
    }

    async function fecharModoApresentacao() {
        // 1. Sai de tela cheia se estiver ativa
        if (document.fullscreenElement || document.webkitFullscreenElement || document.mozFullScreenElement) {
            try {
                if (document.exitFullscreen) {
                    await document.exitFullscreen();
                } else if (document.webkitExitFullscreen) {
                    await document.webkitExitFullscreen();
                }
            } catch (e) {
                console.warn("Erro ao sair de tela cheia:", e);
            }
        }

        // 2. Oculta o modal de preview
        if (previewModal) previewModal.style.display = "none";

        // 3. Devolve activeSlideSurface para o palco do editor (.canvas-stage)
        if (canvasStage && activeSlideSurface) {
            canvasStage.innerHTML = "";
            canvasStage.appendChild(activeSlideSurface);
            activeSlideSurface.style.removeProperty("max-width");
            activeSlideSurface.style.removeProperty("max-height");
            activeSlideSurface.style.removeProperty("width");
            activeSlideSurface.style.removeProperty("height");
            activeSlideSurface.style.removeProperty("border");
            activeSlideSurface.style.removeProperty("border-radius");
            activeSlideSurface.style.removeProperty("box-shadow");
        }

        const curSlideClosed = slides.find(s => s.id === activeSlideId);
        if (curSlideClosed && curSlideClosed.template === "mapa" && slideMapInstance) {
            setTimeout(() => { slideMapInstance.invalidateSize(); }, 250);
        } else if (curSlideClosed && curSlideClosed.template === "grafico" && slideChartInstance) {
            setTimeout(() => { slideChartInstance.resize(); }, 250);
        }
    }

    function copiarLinkCompartilhamentoPublico() {
        if (!apresentacaoId) {
            mostrarToastNotificacao("Por favor, salve a apresentação primeiro para gerar o link de compartilhamento público!");
            return;
        }
        const shareUrl = `${window.location.origin}/apresentacao/visualizar/${apresentacaoId}`;
        if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(shareUrl).then(() => {
                mostrarToastNotificacao("Link de compartilhamento copiado! Qualquer pessoa pode visualizar a apresentação sem login.");
            }).catch(() => {
                window.cbPrompt("Copie o link de compartilhamento público abaixo:", shareUrl, { titulo: "Compartilhar Apresentação", readonly: true, copiar: true });
            });
        } else {
            window.cbPrompt("Copie o link de compartilhamento público abaixo:", shareUrl, { titulo: "Compartilhar Apresentação", readonly: true, copiar: true });
        }
    }

    const btnCompartilhar = document.getElementById("btnCompartilhar");
    if (btnCompartilhar) {
        btnCompartilhar.addEventListener("click", copiarLinkCompartilhamentoPublico);
    }

    const btnPreviewCompartilhar = document.getElementById("btnPreviewCompartilhar");
    if (btnPreviewCompartilhar) {
        btnPreviewCompartilhar.addEventListener("click", copiarLinkCompartilhamentoPublico);
    }

    window.copiarLinkCompartilhamentoPublico = copiarLinkCompartilhamentoPublico;

    if (btnVisualizar) {
        btnVisualizar.addEventListener("click", abrirModoApresentacao);
    }

    if (btnClosePreview) {
        btnClosePreview.addEventListener("click", fecharModoApresentacao);
    }

    if (btnPrevSlide) {
        btnPrevSlide.addEventListener("click", () => navegarSlidePreview(-1));
    }

    if (btnNextSlide) {
        btnNextSlide.addEventListener("click", () => navegarSlidePreview(1));
    }

    // Monitora evento de saída de tela cheia (ex: tecla ESC nativa do navegador)
    const onFullscreenChangeHandler = () => {
        if (!document.fullscreenElement && !document.webkitFullscreenElement && previewModal && previewModal.style.display === "flex") {
            fecharModoApresentacao();
        } else if ((document.fullscreenElement || document.webkitFullscreenElement) && previewModal && previewModal.style.display === "flex") {
            setTimeout(() => {
                const curSlide = slides.find(s => s.id === activeSlideId);
                if (curSlide && curSlide.template === "mapa" && slideMapInstance) {
                    slideMapInstance.invalidateSize();
                } else if (curSlide && curSlide.template === "grafico" && slideChartInstance) {
                    slideChartInstance.resize();
                }
            }, 200);
        }
    };
    document.addEventListener("fullscreenchange", onFullscreenChangeHandler);
    document.addEventListener("webkitfullscreenchange", onFullscreenChangeHandler);

    window.addEventListener("resize", () => {
        if (previewModal && previewModal.style.display === "flex") {
            const curSlide = slides.find(s => s.id === activeSlideId);
            if (curSlide && curSlide.template === "mapa" && slideMapInstance) {
                slideMapInstance.invalidateSize();
            } else if (curSlide && curSlide.template === "grafico" && slideChartInstance) {
                slideChartInstance.resize();
            }
        }
    });

    // Teclas de atalho no modo apresentação: Setas, Espaço, PageUp/Down, Enter, Backspace, Home/End, Esc
    document.addEventListener("keydown", (e) => {
        if (previewModal && previewModal.style.display === "flex") {
            if (e.key === "ArrowRight" || e.key === " " || e.key === "PageDown" || e.key === "Enter" || e.key === "ArrowDown") {
                e.preventDefault();
                navegarSlidePreview(1);
            } else if (e.key === "ArrowLeft" || e.key === "PageUp" || e.key === "Backspace" || e.key === "ArrowUp") {
                e.preventDefault();
                navegarSlidePreview(-1);
            } else if (e.key === "Home") {
                e.preventDefault();
                if (slides.length > 0) {
                    activeSlideId = slides[0].id;
                    renderThumbnails();
                    renderActiveSlide();
                    atualizarPreviewNavegacao();
                }
            } else if (e.key === "End") {
                e.preventDefault();
                if (slides.length > 0) {
                    activeSlideId = slides[slides.length - 1].id;
                    renderThumbnails();
                    renderActiveSlide();
                    atualizarPreviewNavegacao();
                }
            } else if (e.key === "Escape") {
                e.preventDefault();
                fecharModoApresentacao();
            }
        }
    });

    // Navegação por clique e toque no modo apresentação fullscreen (ignorando elementos interativos)
    if (previewModal) {
        previewModal.addEventListener("click", (e) => {
            if (previewModal.style.display !== "flex") return;
            if (e.target.closest("#slideMapContainer, .leaflet-container, #mapaCalloutLayer, .map-callout-card, #mapaPontosInteresseCard, #slideVideoContainer, video, iframe, button, a, input, select, textarea")) {
                return;
            }
            const clickX = e.clientX;
            const threshold = window.innerWidth * 0.25;
            if (clickX < threshold) {
                navegarSlidePreview(-1);
            } else {
                navegarSlidePreview(1);
            }
        });

        let previewTouchStartX = 0;
        let previewTouchStartY = 0;
        previewModal.addEventListener("touchstart", (e) => {
            if (previewModal.style.display !== "flex" || e.touches.length !== 1) return;
            previewTouchStartX = e.touches[0].clientX;
            previewTouchStartY = e.touches[0].clientY;
        }, { passive: true });

        previewModal.addEventListener("touchend", (e) => {
            if (previewModal.style.display !== "flex" || e.changedTouches.length !== 1) return;
            if (e.target.closest("#slideMapContainer, .leaflet-container")) return;
            const diffX = e.changedTouches[0].clientX - previewTouchStartX;
            const diffY = e.changedTouches[0].clientY - previewTouchStartY;
            if (Math.abs(diffX) > 50 && Math.abs(diffX) > Math.abs(diffY)) {
                navegarSlidePreview(diffX < 0 ? 1 : -1);
            }
        }, { passive: true });
    }

    // Fallback manual para as abas retráteis (caso o JS do Bootstrap não esteja carregado/funcionando)
    document.querySelectorAll('.slots-header[data-bs-toggle="collapse"]').forEach(btn => {
        btn.addEventListener('click', function(e) {
            e.preventDefault();
            const targetId = this.getAttribute('data-bs-target');
            if (targetId) {
                const targetEl = document.querySelector(targetId);
                if (targetEl) {
                    const isExpanded = this.getAttribute('aria-expanded') === 'true';

                    if (isExpanded) {
                        targetEl.classList.remove('show');
                        this.setAttribute('aria-expanded', 'false');
                    } else {
                        targetEl.classList.add('show');
                        this.setAttribute('aria-expanded', 'true');
                    }
                }
            }
        });
    });
    // ==========================================
    // --- LÓGICA DO ACERVO COMPARTILHADO DA PASTA ---
    // ==========================================
    let acervoCache = null;
    let acervoTargetField = null;
    let acervoFiltroDadoAtual = 'todos';

    function getEffectiveProjetoId() {
        if (window.projetoId) return window.projetoId;
        if (selectSaveProjeto && selectSaveProjeto.value) return parseInt(selectSaveProjeto.value);
        const urlParams = new URLSearchParams(window.location.search);
        const pId = urlParams.get('projeto_id');
        if (pId) return parseInt(pId);
        return null;
    }

    const modalAcervoPasta = document.getElementById("modalAcervoPasta");
    const btnCloseAcervoModal = document.getElementById("btnCloseAcervoModal");
    const btnFecharAcervoModal = document.getElementById("btnFecharAcervoModal");
    const tabBtnKitsCit = document.getElementById("tabBtnKitsCit");
    const tabBtnAcervoSlides = document.getElementById("tabBtnAcervoSlides");
    const tabBtnAcervoDados = document.getElementById("tabBtnAcervoDados");
    const painelKitsCit = document.getElementById("painelKitsCit");
    const painelAcervoSlides = document.getElementById("painelAcervoSlides");
    const painelAcervoDados = document.getElementById("painelAcervoDados");
    const countKitsCit = document.getElementById("countKitsCit");
    const countAcervoSlides = document.getElementById("countAcervoSlides");
    const countAcervoDados = document.getElementById("countAcervoDados");
    const gridKitsCit = document.getElementById("gridKitsCit");
    const emptyKitsCit = document.getElementById("emptyKitsCit");
    const gridAcervoSlides = document.getElementById("gridAcervoSlides");
    const emptyAcervoSlides = document.getElementById("emptyAcervoSlides");
    const gridAcervoDados = document.getElementById("gridAcervoDados");
    const emptyAcervoDados = document.getElementById("emptyAcervoDados");
    const inputBuscaKitsCit = document.getElementById("inputBuscaKitsCit");
    const selectFiltroSecretariaCit = document.getElementById("selectFiltroSecretariaCit");
    const inputBuscaAcervoSlides = document.getElementById("inputBuscaAcervoSlides");
    const selectFiltroPastaAcervo = document.getElementById("selectFiltroPastaAcervo");
    const selectFiltroTemplateAcervo = document.getElementById("selectFiltroTemplateAcervo");
    const btnAcervoPasta = document.getElementById("btnAcervoPasta");

    let kitsCitCache = null;

    function fecharAcervoModal() {
        if (modalAcervoPasta) modalAcervoPasta.style.display = "none";
    }

    if (btnCloseAcervoModal) btnCloseAcervoModal.addEventListener("click", fecharAcervoModal);
    if (btnFecharAcervoModal) btnFecharAcervoModal.addEventListener("click", fecharAcervoModal);
    if (modalAcervoPasta) {
        modalAcervoPasta.addEventListener("click", (e) => {
            if (e.target === modalAcervoPasta) fecharAcervoModal();
        });
    }

    function alternarAbaAcervo(aba) {
        if (painelKitsCit) painelKitsCit.style.display = (aba === 'kits') ? 'block' : 'none';
        if (painelAcervoSlides) painelAcervoSlides.style.display = (aba === 'slides') ? 'block' : 'none';
        if (painelAcervoDados) painelAcervoDados.style.display = (aba === 'dados') ? 'block' : 'none';

        [tabBtnKitsCit, tabBtnAcervoSlides, tabBtnAcervoDados].forEach(btn => {
            if (btn) {
                btn.style.color = '#64748b';
                btn.style.borderBottom = '2px solid transparent';
            }
        });

        if (aba === 'kits' && tabBtnKitsCit) {
            tabBtnKitsCit.style.color = '#0052ff';
            tabBtnKitsCit.style.borderBottom = '2px solid #0052ff';
        } else if (aba === 'slides' && tabBtnAcervoSlides) {
            tabBtnAcervoSlides.style.color = '#0052ff';
            tabBtnAcervoSlides.style.borderBottom = '2px solid #0052ff';
        } else if (aba === 'dados' && tabBtnAcervoDados) {
            tabBtnAcervoDados.style.color = '#0052ff';
            tabBtnAcervoDados.style.borderBottom = '2px solid #0052ff';
        }
    }

    if (tabBtnKitsCit) tabBtnKitsCit.addEventListener("click", () => alternarAbaAcervo('kits'));
    if (tabBtnAcervoSlides) tabBtnAcervoSlides.addEventListener("click", () => alternarAbaAcervo('slides'));
    if (tabBtnAcervoDados) tabBtnAcervoDados.addEventListener("click", () => alternarAbaAcervo('dados'));

    function mostrarToastNotificacao(msg, cor = "#10b981") {
        if (saveToast) {
            saveToast.style.background = cor;
            const msgSpan = document.getElementById("saveToastText") || saveToast.querySelector('span');
            if (msgSpan) msgSpan.textContent = msg;
            saveToast.style.display = "flex";
            setTimeout(() => { saveToast.style.display = "none"; }, 3500);
        }
    }

    async function carregarAcervoPasta(tabPadrao = 'kits', targetFilter = null) {
        acervoTargetField = targetFilter;
        if (modalAcervoPasta) modalAcervoPasta.style.display = "flex";
        alternarAbaAcervo(tabPadrao);

        if (targetFilter) {
            acervoFiltroDadoAtual = targetFilter;
            document.querySelectorAll('.filter-dado-btn').forEach(btn => {
                if (btn.dataset.tipo === targetFilter) {
                    btn.classList.remove('btn-outline-secondary');
                    btn.classList.add('btn-primary');
                } else {
                    btn.classList.remove('btn-primary');
                    btn.classList.add('btn-outline-secondary');
                }
            });
        }

        carregarKitsCit();
        carregarAcervoGlobal();
    }

    // =========================================================================
    // KITS DE PROJETOS OFICIAIS DO CIT
    // =========================================================================
    async function carregarKitsCit() {
        if (!gridKitsCit) return;
        if (!kitsCitCache) {
            gridKitsCit.innerHTML = `
                <div style="grid-column: 1/-1; text-align:center; padding: 40px; color: #64748b;">
                    <i class="bi bi-arrow-repeat spin" style="font-size: 2rem; color: #0052ff; display:block; margin-bottom: 8px;"></i>
                    Carregando 114 projetos oficiais da SIT de Barueri...
                </div>
            `;
            try {
                const resp = await fetch('/api/projetos-cit');
                const data = await resp.json();
                if (resp.ok && data.status === 'sucesso') {
                    kitsCitCache = data.projetos || [];
                    if (countKitsCit) countKitsCit.textContent = kitsCitCache.length;
                    popularFiltroSecretarias(kitsCitCache);
                } else {
                    gridKitsCit.innerHTML = '<p class="text-danger text-center w-100">Falha ao carregar projetos da SIT.</p>';
                    return;
                }
            } catch (err) {
                console.error("Erro ao buscar projetos do CIT:", err);
                gridKitsCit.innerHTML = '<p class="text-danger text-center w-100">Erro de rede ao buscar projetos da SIT.</p>';
                return;
            }
        }
        renderGradeKitsCit();
    }

    function popularFiltroSecretarias(projetos) {
        if (!selectFiltroSecretariaCit) return;
        const secretarias = new Set();
        projetos.forEach(p => {
            if (p.secretaria) secretarias.add(p.secretaria);
        });
        const atual = selectFiltroSecretariaCit.value;
        selectFiltroSecretariaCit.innerHTML = '<option value="todas">Todas as Secretarias</option>';
        Array.from(secretarias).sort().forEach(sec => {
            const opt = document.createElement('option');
            opt.value = sec;
            opt.textContent = sec;
            selectFiltroSecretariaCit.appendChild(opt);
        });
        if (atual) selectFiltroSecretariaCit.value = atual;
    }

    function renderGradeKitsCit() {
        if (!gridKitsCit || !kitsCitCache) return;
        const termo = (inputBuscaKitsCit ? inputBuscaKitsCit.value : '').toLowerCase().trim();
        const secFiltro = selectFiltroSecretariaCit ? selectFiltroSecretariaCit.value : 'todas';

        const filtrados = kitsCitCache.filter(p => {
            const matchBusca = !termo ||
                (p.nome && p.nome.toLowerCase().includes(termo)) ||
                (p.resumo && p.resumo.toLowerCase().includes(termo)) ||
                (p.secretaria && p.secretaria.toLowerCase().includes(termo));
            const matchSec = (secFiltro === 'todas') || (p.secretaria === secFiltro);
            return matchBusca && matchSec;
        });

        if (countKitsCit) countKitsCit.textContent = filtrados.length;

        if (filtrados.length === 0) {
            gridKitsCit.innerHTML = '';
            if (emptyKitsCit) emptyKitsCit.style.display = 'block';
            return;
        }

        if (emptyKitsCit) emptyKitsCit.style.display = 'none';

        gridKitsCit.innerHTML = filtrados.map(p => {
            const fotoEstilo = p.foto_url 
                ? `background-image: url('${escapeHtml(p.foto_url)}'); background-size: cover; background-position: center;`
                : `background: linear-gradient(135deg, #0052ff 0%, #0284c7 100%);`;

            return `
                <div style="background: #ffffff; border: 1px solid #e2e8f0; border-radius: 12px; overflow: hidden; display: flex; flex-direction: column; transition: all 0.2s ease; box-shadow: 0 2px 8px rgba(0,0,0,0.04);">
                    <div style="height: 110px; ${fotoEstilo} position: relative; padding: 10px; display: flex; flex-direction: column; justify-content: space-between;">
                        <div style="position: absolute; inset: 0; background: linear-gradient(180deg, rgba(15,23,42,0.2) 0%, rgba(15,23,42,0.75) 100%); z-index: 1;"></div>
                        <div style="position: relative; z-index: 2; display: flex; justify-content: space-between; align-items: flex-start;">
                            <span style="font-size: 0.68rem; font-weight: 700; background: rgba(255,255,255,0.92); color: #0052ff; padding: 2px 8px; border-radius: 12px; text-transform: uppercase;">SIT Oficial</span>
                            <span style="font-size: 0.68rem; font-weight: 600; background: rgba(16,185,129,0.9); color: #fff; padding: 2px 8px; border-radius: 12px;">${escapeHtml(p.status_operacional || 'Ativo')}</span>
                        </div>
                        <div style="position: relative; z-index: 2; color: #fff;">
                            <span style="font-size: 0.72rem; opacity: 0.9; display: block; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${escapeHtml(p.secretaria || 'Prefeitura de Barueri')}</span>
                        </div>
                    </div>
                    <div style="padding: 12px 14px; display: flex; flex-direction: column; gap: 8px; flex: 1; justify-content: space-between;">
                        <div>
                            <h4 style="margin: 0 0 6px 0; font-size: 0.95rem; font-weight: 700; color: #0f172a; line-height: 1.3;" title="${escapeHtml(p.nome)}">${escapeHtml(p.nome)}</h4>
                            <p style="margin: 0; font-size: 0.8rem; color: #64748b; line-height: 1.4; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden;" title="${escapeHtml(p.resumo || '')}">
                                ${escapeHtml(p.resumo || 'Iniciativa inovadora integrada ao catálogo de projetos municipais.')}
                            </p>
                        </div>
                        <div style="margin-top: 6px;">
                            <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 8px;">
                                <span style="font-size: 0.72rem; font-weight: 600; color: #0052ff; background: #eff6ff; padding: 3px 8px; border-radius: 6px; border: 1px solid #bfdbfe;">
                                    <i class="bi bi-stack me-1"></i> Kit com ${p.total_slides || 3} slides
                                </span>
                            </div>
                            <button type="button" class="btn btn-primary w-100 d-inline-flex align-items-center justify-content-center gap-1" onclick="window.inserirKitProjeto(${p.id})" style="background: #0052ff; border: none; font-size: 0.82rem; padding: 8px 12px; border-radius: 8px; font-weight: 600;">
                                <i class="bi bi-plus-circle-fill"></i> Inserir Kit Completo (${p.total_slides || 3} slides)
                            </button>
                        </div>
                    </div>
                </div>
            `;
        }).join('');
    }

    window.inserirKitProjeto = async function(projetoId) {
        try {
            mostrarToastNotificacao("Carregando kit de slides do projeto...", "#0052ff");
            const resp = await fetch(`/api/projetos-cit/${projetoId}/slides`);
            const data = await resp.json();

            if (!resp.ok || data.status !== 'sucesso') {
                await window.cbAlert("Erro ao obter kit de slides: " + (data.mensagem || "Erro inesperado"), { tipo: "error" });
                return;
            }

            const slidesKit = data.slides || [];
            if (slidesKit.length === 0) {
                await window.cbAlert("Este projeto não possui slides pré-configurados no kit.", { tipo: "warning" });
                return;
            }

            let primeiroNovoId = null;

            slidesKit.forEach((sMestre, idx) => {
                slideCounter++;
                const novoSlide = {
                    id: slideCounter,
                    template: sMestre.template || 'capa',
                    titulo: sMestre.titulo || '',
                    subtitulo: sMestre.subtitulo || '',
                    tamanhoTitulo: sMestre.tamanhoTitulo || 4.0,
                    tamanhoSubtitulo: sMestre.tamanhoSubtitulo || 1.8,
                    corTitulo: sMestre.corTitulo || '#0f172a',
                    corSubtitulo: sMestre.corSubtitulo || '#64748b',
                    corFundo: sMestre.corFundo || '#ffffff',
                    posTitulo: sMestre.posTitulo || '',
                    posTexto: sMestre.posTexto || '',
                    posImagem: sMestre.posImagem || '',
                    posLogos: sMestre.posLogos || 'top-left',
                    posOds: sMestre.posOds || 'top-right',
                    posQr: sMestre.posQr || (sMestre.template === 'apresentador' ? 'top-right' : 'bottom-right'),
                    logos: Array.isArray(sMestre.logos) ? [...sMestre.logos] : ['barueri'],
                    customLogoImg: sMestre.customLogoImg || null,
                    ods: !!sMestre.ods,
                    odsNums: Array.isArray(sMestre.odsNums) ? [...sMestre.odsNums] : [],
                    qr: !!sMestre.qr,
                    qrLink: sMestre.qrLink || '',
                    qrTexto: sMestre.qrTexto || '',
                    bgCapa: sMestre.bgCapa || null,
                    bgGeral: sMestre.bgGeral || sMestre.bgCapa || null,
                    imgTexto: sMestre.imgTexto || null,
                    chartType: sMestre.chartType || 'line',
                    chartIndicador: sMestre.chartIndicador || 1,
                    chartFonte: sMestre.chartFonte || 'manual',
                    chartCor: sMestre.chartCor || null,
                    chartDadosManuais: sMestre.chartDadosManuais ? JSON.parse(JSON.stringify(sMestre.chartDadosManuais)) : null,
                    chartUnidade: sMestre.chartUnidade || '',
                    chartMostrarValores: (sMestre.chartMostrarValores !== undefined) ? (sMestre.chartMostrarValores === true || sMestre.chartMostrarValores === 'true') : true,
                    chartMulticor: (sMestre.chartMulticor === true || sMestre.chartMulticor === 'true'),
                    periodo: sMestre.periodo || 'Últimos 12 meses',
                    indicadores: Array.isArray(sMestre.indicadores) ? JSON.parse(JSON.stringify(sMestre.indicadores)) : [],
                    mapaTipo: sMestre.mapaTipo || 'barueri',
                    mapaModo: sMestre.mapaModo || 'imagem',
                    mapaImagem: sMestre.mapaImagem || '',
                    mapaTelaCheia: (sMestre.mapaTelaCheia === true || sMestre.mapaTelaCheia === 'true'),
                    mapaPins: Array.isArray(sMestre.mapaPins) ? JSON.parse(JSON.stringify(sMestre.mapaPins)) : [],
                    videoUrl: sMestre.videoUrl || '',
                    videoLayout: sMestre.videoLayout || 'fullscreen',
                    alinhamentoTexto: sMestre.alinhamentoTexto || 'left',
                    filtroFundo: sMestre.filtroFundo || 'nenhum',
                    capaTipo: sMestre.capaTipo || 'geral',
                    capaBandeiras: !!sMestre.capaBandeiras,
                    capaKicker: sMestre.capaKicker || '',
                    capaDestaque: sMestre.capaDestaque || '',
                    capaDivisorIcone: sMestre.capaDivisorIcone || 'bi-lightbulb',
                    itLayout: sMestre.itLayout || 'topo',
                    itFaixaCor: sMestre.itFaixaCor || null,
                    itFaixaImg: sMestre.itFaixaImg || '',
                    itImgRadius: sMestre.itImgRadius || '8px',
                    itMidiaTipo: sMestre.itMidiaTipo || 'imagem',
                    itVideoUrl: sMestre.itVideoUrl || '',
                    chartNota: sMestre.chartNota || '',
                    indFonte: sMestre.indFonte || '',
                    encNome: sMestre.encNome || '',
                    encCargo: sMestre.encCargo || '',
                    encEmail: sMestre.encEmail || 'contato@barueri.sp.gov.br',
                    encTelefone: sMestre.encTelefone || '(11) 4199-8000',
                    encSite: sMestre.encSite || 'www.barueri.sp.gov.br',
                    encContatoCor: sMestre.encContatoCor || '#0C2E4E',
                    encMostrarIcones: (sMestre.encMostrarIcones !== undefined) ? !!sMestre.encMostrarIcones : true,
                    indMostrarIcones: (sMestre.indMostrarIcones !== undefined) ? !!sMestre.indMostrarIcones : true,
                    mp_estilo: sMestre.mp_estilo || 'linha_tempo',
                    mp_qtd_itens: sMestre.mp_qtd_itens || 3,
                    mp_fonte: sMestre.mp_fonte || '',
                    mp_imagem: sMestre.mp_imagem || '',
                    mpLateralCor: sMestre.mpLateralCor || null,
                    mp_icones: Array.isArray(sMestre.mp_icones) ? [...sMestre.mp_icones] : ['bi-person-fill', 'bi-globe2', 'bi-currency-dollar', 'bi-heart-fill', 'bi-award-fill'],
                    mpFaixaNitida: (sMestre.mpFaixaNitida === true || sMestre.mpFaixaNitida === 'true'),
                    pilar_1_titulo: sMestre.pilar_1_titulo || '',
                    pilar_1_texto: sMestre.pilar_1_texto || '',
                    pilar_2_titulo: sMestre.pilar_2_titulo || '',
                    pilar_2_texto: sMestre.pilar_2_texto || '',
                    pilar_3_titulo: sMestre.pilar_3_titulo || '',
                    pilar_3_texto: sMestre.pilar_3_texto || '',
                    pilar_4_titulo: sMestre.pilar_4_titulo || '',
                    pilar_4_texto: sMestre.pilar_4_texto || '',
                    pilar_5_titulo: sMestre.pilar_5_titulo || '',
                    pilar_5_texto: sMestre.pilar_5_texto || '',
                    apresPrefixo: sMestre.apresPrefixo || '',
                    apresCargo: sMestre.apresCargo || 'Secretário Municipal',
                    apresSecretaria: sMestre.apresSecretaria || 'Secretaria de Inovação e Tecnologia (SIT)',
                    apresFoto: sMestre.apresFoto || null,
                    apresConquistas: Array.isArray(sMestre.apresConquistas) ? [...sMestre.apresConquistas].slice(0, MAX_CONQUISTAS) : [],
                    premiosMarcos: Array.isArray(sMestre.premiosMarcos) ? JSON.parse(JSON.stringify(sMestre.premiosMarcos)).slice(0, MAX_PREMIOS) : [],
                    premiosHeaderCor: sMestre.premiosHeaderCor || null,
                    premiosHeaderImg: sMestre.premiosHeaderImg || null,
                    premiosGrid: PREMIOS_GRID_VALIDOS.includes(String(sMestre.premiosGrid || '')) ? String(sMestre.premiosGrid) : '3x2',
                    projeto_origem_id: Number(projetoId),
                    projeto_origem_nome: data.projeto?.nome || sMestre.projeto_origem_nome || '',
                    projeto_origem_ordem: sMestre.projeto_origem_ordem || (idx + 1),
                    origens_campos: {}
                };

                slides.push(novoSlide);
                if (idx === 0) primeiroNovoId = novoSlide.id;
            });

            if (primeiroNovoId) activeSlideId = primeiroNovoId;
            renderThumbnails();
            renderActiveSlide();
            if (slidesThumbsList) slidesThumbsList.scrollTop = slidesThumbsList.scrollHeight;

            fecharAcervoModal();
            mostrarToastNotificacao(`Kit "${data.projeto?.nome || 'Projeto'}" inserido com sucesso (${slidesKit.length} slides)!`);
        } catch (err) {
            console.error("Erro ao inserir kit do projeto:", err);
            await window.cbAlert("Erro de comunicação ao inserir kit do projeto.", { tipo: "error" });
        }
    };

    // =========================================================================
    // SLIDES E DADOS COMPARTILHADOS DE TODA A PLATAFORMA
    // =========================================================================
    async function carregarAcervoGlobal() {
        if (!gridAcervoSlides) return;
        gridAcervoSlides.innerHTML = `
            <div style="grid-column: 1/-1; text-align:center; padding: 40px; color: #64748b;">
                <i class="bi bi-arrow-repeat spin" style="font-size: 2rem; color: #0052ff; display:block; margin-bottom: 8px;"></i>
                Carregando slides compartilhados de toda a plataforma...
            </div>
        `;

        try {
            const resp = await fetch('/api/acervo/global');
            const data = await resp.json();

            if (!resp.ok || data.status !== 'sucesso') {
                gridAcervoSlides.innerHTML = '<p class="text-danger text-center w-100">Falha ao buscar acervo.</p>';
                return;
            }

            acervoCache = data;
            if (countAcervoSlides) countAcervoSlides.textContent = data.total_slides || (data.slides ? data.slides.length : 0);

            // Popula o select de filtro por pasta
            if (selectFiltroPastaAcervo && data.pastas) {
                const pastaAtual = selectFiltroPastaAcervo.value;
                selectFiltroPastaAcervo.innerHTML = '<option value="">Todas as Pastas</option>';
                data.pastas.forEach(p => {
                    const opt = document.createElement('option');
                    opt.value = p.id;
                    opt.textContent = p.nome;
                    selectFiltroPastaAcervo.appendChild(opt);
                });
                if (pastaAtual) selectFiltroPastaAcervo.value = pastaAtual;
            }

            const totalDados = (data.dados_manuais.midias?.length || 0) +
                               (data.dados_manuais.textos?.length || 0) +
                               (data.dados_manuais.indicadores?.length || 0) +
                               (data.dados_manuais.links?.length || 0);
            if (countAcervoDados) countAcervoDados.textContent = totalDados;

            renderGradeAcervoSlides();
            renderGradeAcervoDados(acervoFiltroDadoAtual);
        } catch (err) {
            console.error("Falha ao carregar acervo global:", err);
            gridAcervoSlides.innerHTML = '<p class="text-danger text-center w-100">Erro de conexão ao buscar acervo.</p>';
        }
    }

    function renderGradeAcervoSlides() {
        if (!gridAcervoSlides || !acervoCache) return;

        const termo = (inputBuscaAcervoSlides ? inputBuscaAcervoSlides.value : '').toLowerCase().trim();
        const tplFiltro = selectFiltroTemplateAcervo ? selectFiltroTemplateAcervo.value : '';
        const pastaFiltro = selectFiltroPastaAcervo ? selectFiltroPastaAcervo.value : '';

        const slidesFiltrados = (acervoCache.slides || []).filter(s => {
            const matchBusca = !termo ||
                (s.titulo && s.titulo.toLowerCase().includes(termo)) ||
                (s.subtitulo && s.subtitulo.toLowerCase().includes(termo)) ||
                (s.apresentacao_nome && s.apresentacao_nome.toLowerCase().includes(termo)) ||
                (s.pasta_nome && s.pasta_nome.toLowerCase().includes(termo));
            const matchTpl = !tplFiltro || s.template === tplFiltro;
            const matchPasta = !pastaFiltro || (s.pasta_id && String(s.pasta_id) === String(pastaFiltro));
            return matchBusca && matchTpl && matchPasta;
        });

        if (slidesFiltrados.length === 0) {
            gridAcervoSlides.innerHTML = "";
            if (emptyAcervoSlides) emptyAcervoSlides.style.display = "block";
            return;
        }

        if (emptyAcervoSlides) emptyAcervoSlides.style.display = "none";

        gridAcervoSlides.innerHTML = slidesFiltrados.map(s => {
            const tplBadge = {
                'capa': { label: 'Capa', bg: '#eff6ff', color: '#1d4ed8' },
                'modulos_pilares': { label: 'Pilares', bg: '#ecfdf5', color: '#047857' },
                'imagem_texto': { label: 'Imagem + Texto', bg: '#f0fdf4', color: '#15803d' },
                'grafico': { label: 'Gráfico', bg: '#fef3c7', color: '#b45309' },
                'indicadores': { label: 'Indicadores', bg: '#f5f3ff', color: '#6d28d9' },
                'mapa': { label: 'Mapa', bg: '#e0f2fe', color: '#0369a1' }
            }[s.template] || { label: 'Slide', bg: '#f1f5f9', color: '#475569' };

            return `
                <div style="background: #ffffff; border: 1px solid #e2e8f0; border-radius: 10px; overflow: hidden; display: flex; flex-direction: column; transition: all 0.2s ease; box-shadow: 0 2px 6px rgba(0,0,0,0.04);">
                    <div style="padding: 10px 12px; background: #f8fafc; border-bottom: 1px solid #f1f5f9; display: flex; justify-content: space-between; align-items: center;">
                        <span style="font-size: 0.74rem; font-weight: 700; color: #1e293b; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 140px;" title="${escapeHtml(s.apresentacao_nome)}">
                            <i class="bi bi-file-earmark-slides text-primary me-1"></i>${escapeHtml(s.apresentacao_nome)}
                        </span>
                        <div style="display: flex; gap: 4px; align-items: center;">
                            <span style="font-size: 0.66rem; font-weight: 600; padding: 2px 5px; border-radius: 4px; background: #f1f5f9; color: #475569;" title="Pasta: ${escapeHtml(s.pasta_nome || 'Geral')}">
                                <i class="bi bi-folder2 me-1"></i>${escapeHtml(s.pasta_nome || 'Geral')}
                            </span>
                            <span style="font-size: 0.68rem; font-weight: 600; padding: 2px 6px; border-radius: 4px; background: ${tplBadge.bg}; color: ${tplBadge.color};">
                                ${tplBadge.label}
                            </span>
                        </div>
                    </div>
                    <div style="padding: 10px; display: flex; justify-content: center; align-items: center; background: #f8fafc;">
                        <div class="thumb-canvas-mini" style="height: 90px; aspect-ratio: 16/9; border-radius: 6px; overflow: hidden; box-shadow: 0 2px 8px rgba(0,0,0,0.08); background: #fff; position: relative;">
                            ${renderMiniSlidePreview(s)}
                        </div>
                    </div>
                    <div style="padding: 10px 12px; display: flex; flex-direction: column; gap: 8px; flex: 1; justify-content: space-between;">
                        <div style="font-size: 0.8rem; font-weight: 600; color: #0f172a; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;" title="${escapeHtml(s.titulo || 'Sem título')}">
                            ${escapeHtml(s.titulo || 'Slide sem título')}
                        </div>
                        <button type="button" class="btn btn-sm btn-primary w-100 d-inline-flex align-items-center justify-content-center gap-1 btn-importar-slide-acervo" data-slide-id="${s.slide_id}" onclick="window.importarSlideDoAcervo(${s.slide_id})" style="background: #0052ff; border: none; font-size: 0.8rem; padding: 6px 10px; border-radius: 6px; font-weight: 600;">
                            <i class="bi bi-plus-circle"></i> Inserir este Slide
                        </button>
                    </div>
                </div>
            `;
        }).join("");
    }

    window.importarSlideDoAcervo = function(slideOrigemId) {
        if (!acervoCache || !acervoCache.slides) return;
        const sOrigem = acervoCache.slides.find(s => s.slide_id === slideOrigemId);
        if (!sOrigem) return;

        slideCounter++;
        const novoSlide = {
            id: slideCounter,
            template: sOrigem.template || 'capa',
            titulo: sOrigem.titulo || '',
            subtitulo: sOrigem.subtitulo || '',
            tamanhoTitulo: sOrigem.tamanhoTitulo || 4.0,
            tamanhoSubtitulo: sOrigem.tamanhoSubtitulo || 1.8,
            corTitulo: sOrigem.corTitulo || '#0f172a',
            corSubtitulo: sOrigem.corSubtitulo || '#64748b',
            corFundo: sOrigem.corFundo || '#ffffff',
            filtroFundo: sOrigem.filtroFundo || 'nenhum',
            posTitulo: sOrigem.posTitulo || '',
            posTexto: sOrigem.posTexto || '',
            posImagem: sOrigem.posImagem || '',
            posLogos: sOrigem.posLogos || 'top-left',
            posOds: sOrigem.posOds || 'top-right',
            posQr: sOrigem.posQr || (sOrigem.template === 'apresentador' ? 'top-right' : 'bottom-right'),
            logos: Array.isArray(sOrigem.logos) ? [...sOrigem.logos] : ['barueri'],
            customLogoImg: sOrigem.customLogoImg || null,
            ods: (sOrigem.ods === true || sOrigem.ods === 'true'),
            odsNums: Array.isArray(sOrigem.odsNums) ? [...sOrigem.odsNums] : [],
            qr: (sOrigem.qr === true || sOrigem.qr === 'true'),
            qrLink: sOrigem.qrLink || '',
            qrTexto: sOrigem.qrTexto || '',
            bgCapa: sOrigem.bgCapa || null,
            bgGeral: sOrigem.bgGeral || sOrigem.bgCapa || null,
            imgTexto: sOrigem.imgTexto || null,
            capaTipo: sOrigem.capaTipo || 'geral',
            capaBandeiras: (sOrigem.capaBandeiras !== undefined) ? (sOrigem.capaBandeiras === true || sOrigem.capaBandeiras === 'true') : false,
            capaKicker: sOrigem.capaKicker || '',
            capaDestaque: sOrigem.capaDestaque || '',
            capaDivisorIcone: sOrigem.capaDivisorIcone || 'bi-lightbulb',
            itLayout: sOrigem.itLayout || 'topo',
            itFaixaCor: sOrigem.itFaixaCor || null,
            itFaixaImg: sOrigem.itFaixaImg || '',
            itImgRadius: sOrigem.itImgRadius || '8px',
            itMidiaTipo: sOrigem.itMidiaTipo || 'imagem',
            itVideoUrl: sOrigem.itVideoUrl || '',
            alinhamentoTexto: sOrigem.alinhamentoTexto || 'left',
            encNome: sOrigem.encNome || '',
            encCargo: sOrigem.encCargo || '',
            encEmail: sOrigem.encEmail || 'contato@barueri.sp.gov.br',
            encTelefone: sOrigem.encTelefone || '(11) 4199-8000',
            encSite: sOrigem.encSite || 'www.barueri.sp.gov.br',
            encContatoCor: sOrigem.encContatoCor || '#0C2E4E',
            encMostrarIcones: (sOrigem.encMostrarIcones !== undefined) ? (sOrigem.encMostrarIcones === true || sOrigem.encMostrarIcones === 'true') : true,
            indMostrarIcones: (sOrigem.indMostrarIcones !== undefined) ? (sOrigem.indMostrarIcones === true || sOrigem.indMostrarIcones === 'true') : true,
            chartType: sOrigem.chartType || 'line',
            chartIndicador: sOrigem.chartIndicador || 1,
            chartFonte: sOrigem.chartFonte || 'manual',
            chartCor: sOrigem.chartCor || null,
            chartNota: sOrigem.chartNota || '',
            chartUnidade: sOrigem.chartUnidade || '',
            chartDadosManuais: sOrigem.chartDadosManuais ? JSON.parse(JSON.stringify(sOrigem.chartDadosManuais)) : null,
            chartMostrarValores: (sOrigem.chartMostrarValores !== undefined) ? (sOrigem.chartMostrarValores === true || sOrigem.chartMostrarValores === 'true') : true,
            chartMulticor: (sOrigem.chartMulticor === true || sOrigem.chartMulticor === 'true'),
            periodo: sOrigem.periodo || 'Últimos 12 meses',
            indicadores: Array.isArray(sOrigem.indicadores) ? JSON.parse(JSON.stringify(sOrigem.indicadores)) : [],
            mapaTipo: sOrigem.mapaTipo || 'barueri',
            mapaModo: sOrigem.mapaModo || 'imagem',
            mapaImagem: sOrigem.mapaImagem || '',
            mapaTelaCheia: (sOrigem.mapaTelaCheia === true || sOrigem.mapaTelaCheia === 'true'),
            mapaPins: Array.isArray(sOrigem.mapaPins) ? JSON.parse(JSON.stringify(sOrigem.mapaPins)) : [],
            videoUrl: sOrigem.videoUrl || '',
            videoLayout: sOrigem.videoLayout || 'fullscreen',
            mp_estilo: sOrigem.mp_estilo || 'linha_tempo',
            mp_qtd_itens: sOrigem.mp_qtd_itens || 3,
            mp_fonte: sOrigem.mp_fonte || '',
            mp_imagem: sOrigem.mp_imagem || '',
            mpLateralCor: sOrigem.mpLateralCor || null,
            mp_icones: Array.isArray(sOrigem.mp_icones) ? [...sOrigem.mp_icones] : ['bi-person-fill', 'bi-globe2', 'bi-currency-dollar', 'bi-heart-fill', 'bi-award-fill'],
            mpFaixaNitida: (sOrigem.mpFaixaNitida === true || sOrigem.mpFaixaNitida === 'true'),
            pilar_1_titulo: sOrigem.pilar_1_titulo || '',
            pilar_1_texto: sOrigem.pilar_1_texto || '',
            pilar_2_titulo: sOrigem.pilar_2_titulo || '',
            pilar_2_texto: sOrigem.pilar_2_texto || '',
            pilar_3_titulo: sOrigem.pilar_3_titulo || '',
            pilar_3_texto: sOrigem.pilar_3_texto || '',
            pilar_4_titulo: sOrigem.pilar_4_titulo || '',
            pilar_4_texto: sOrigem.pilar_4_texto || '',
            pilar_5_titulo: sOrigem.pilar_5_titulo || '',
            pilar_5_texto: sOrigem.pilar_5_texto || '',
            apresPrefixo: sOrigem.apresPrefixo || '',
            apresCargo: sOrigem.apresCargo || 'Secretário Municipal',
            apresSecretaria: sOrigem.apresSecretaria || 'Secretaria de Inovação e Tecnologia (SIT)',
            apresFoto: sOrigem.apresFoto || null,
            apresConquistas: Array.isArray(sOrigem.apresConquistas) ? [...sOrigem.apresConquistas].slice(0, MAX_CONQUISTAS) : [],
            premiosMarcos: Array.isArray(sOrigem.premiosMarcos) ? JSON.parse(JSON.stringify(sOrigem.premiosMarcos)).slice(0, MAX_PREMIOS) : [],
            premiosHeaderCor: sOrigem.premiosHeaderCor || null,
            premiosHeaderImg: sOrigem.premiosHeaderImg || null,
            premiosGrid: PREMIOS_GRID_VALIDOS.includes(String(sOrigem.premiosGrid || '')) ? String(sOrigem.premiosGrid) : '3x2',
            origens_campos: {}
        };

        slides.push(novoSlide);
        activeSlideId = novoSlide.id;
        renderThumbnails();
        renderActiveSlide();
        if (slidesThumbsList) slidesThumbsList.scrollTop = slidesThumbsList.scrollHeight;

        fecharAcervoModal();
        mostrarToastNotificacao(`Slide importado com sucesso!`);
    };

    function renderGradeAcervoDados(filtro = 'todos') {
        if (!gridAcervoDados || !acervoCache || !acervoCache.dados_manuais) return;

        const { midias = [], textos = [], indicadores = [], links = [] } = acervoCache.dados_manuais;
        let htmlCards = '';
        let totalExibidos = 0;

        // Renderização de Mídias
        let midiasFiltradas = [];
        if (filtro === 'todos' || filtro === 'bgCapa' || filtro === 'imgTexto' || filtro === 'customLogoImg') {
            midiasFiltradas = midias.filter(m => filtro === 'todos' || m.tipo === filtro);
            midiasFiltradas.forEach((m, idx) => {
                totalExibidos++;
                const tipoBadge = m.tipo === 'bgCapa' ? 'Fundo' : (m.tipo === 'imgTexto' ? 'Imagem' : 'Logotipo');
                htmlCards += `
                    <div style="background: #ffffff; border: 1px solid #e2e8f0; border-radius: 10px; overflow: hidden; display: flex; flex-direction: column;">
                        <div style="height: 100px; background: #f8fafc; display: flex; align-items: center; justify-content: center; position: relative; border-bottom: 1px solid #f1f5f9; overflow: hidden;">
                            <img src="${m.valor}" alt="${tipoBadge}" style="width: 100%; height: 100%; object-fit: contain; padding: 4px;">
                            <span style="position: absolute; top: 6px; right: 6px; background: rgba(15,23,42,0.7); color: #fff; font-size: 0.65rem; padding: 2px 6px; border-radius: 4px; font-weight: 600;">
                                ${tipoBadge}
                            </span>
                        </div>
                        <div style="padding: 10px; display: flex; flex-direction: column; gap: 6px; flex: 1; justify-content: space-between;">
                            <span style="font-size: 0.72rem; color: #64748b; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;" title="${escapeHtml(m.apresentacao_nome)}">
                                De: ${escapeHtml(m.apresentacao_nome)}
                            </span>
                            <button type="button" class="btn btn-sm btn-outline-primary w-100 btn-aplicar-midia-acervo" data-idx="${idx}" style="font-size: 0.78rem; font-weight: 600; padding: 5px;">
                                <i class="bi bi-box-arrow-in-down me-1"></i> Usar Mídia
                            </button>
                        </div>
                    </div>
                `;
            });
        }

        // Renderização de Textos
        let textosFiltrados = [];
        if (filtro === 'todos' || filtro === 'textos') {
            textosFiltrados = textos;
            textosFiltrados.forEach((t, idx) => {
                totalExibidos++;
                const chaveRotulo = t.chave === 'titulo' ? 'Título' : 'Subtítulo';
                htmlCards += `
                    <div style="background: #ffffff; border: 1px solid #e2e8f0; border-radius: 10px; padding: 12px; display: flex; flex-direction: column; justify-content: space-between; gap: 8px;">
                        <div>
                            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 6px;">
                                <span style="font-size: 0.7rem; font-weight: 700; color: #0052ff; text-transform: uppercase;">${chaveRotulo}</span>
                                <span style="font-size: 0.7rem; color: #94a3b8;">${escapeHtml(t.apresentacao_nome)}</span>
                            </div>
                            <p style="margin: 0; font-size: 0.85rem; color: #1e293b; font-weight: 600; display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden;" title="${escapeHtml(t.valor)}">
                                "${escapeHtml(t.valor)}"
                            </p>
                        </div>
                        <div style="display: flex; gap: 6px; margin-top: 4px;">
                            <button type="button" class="btn btn-sm btn-outline-primary flex-fill btn-aplicar-texto-acervo" data-alvo="titulo" data-idx="${idx}" style="font-size: 0.72rem; padding: 4px;">
                                Como Título
                            </button>
                            <button type="button" class="btn btn-sm btn-outline-secondary flex-fill btn-aplicar-texto-acervo" data-alvo="subtitulo" data-idx="${idx}" style="font-size: 0.72rem; padding: 4px;">
                                Como Subtítulo
                            </button>
                        </div>
                    </div>
                `;
            });
        }

        // Renderização de Indicadores
        let indicadoresFiltrados = [];
        if (filtro === 'todos' || filtro === 'indicadores') {
            indicadoresFiltrados = indicadores;
            indicadoresFiltrados.forEach((ind, idx) => {
                totalExibidos++;
                htmlCards += `
                    <div style="background: #ffffff; border: 1px solid #e2e8f0; border-radius: 10px; padding: 12px; display: flex; flex-direction: column; justify-content: space-between; gap: 8px;">
                        <div>
                            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 6px;">
                                <span style="font-size: 0.7rem; font-weight: 700; color: ${ind.cor || '#0052ff'}; text-transform: uppercase;">Indicador</span>
                                <span style="font-size: 0.7rem; color: #94a3b8;">${escapeHtml(ind.apresentacao_nome)}</span>
                            </div>
                            <div style="display: flex; align-items: center; gap: 8px; margin: 4px 0;">
                                <i class="bi ${ind.icone || 'bi-graph-up'}" style="font-size: 1.2rem; color: ${ind.cor || '#0052ff'};"></i>
                                <div>
                                    <div style="font-size: 1rem; font-weight: 700; color: #0f172a;">${escapeHtml(ind.valor || '-')}</div>
                                    <div style="font-size: 0.75rem; color: #64748b;">${escapeHtml(ind.nome || 'Métrica')}</div>
                                </div>
                            </div>
                        </div>
                        <button type="button" class="btn btn-sm btn-outline-primary w-100 btn-aplicar-indicador-acervo" data-idx="${idx}" style="font-size: 0.74rem; font-weight: 600; padding: 4px;">
                            <i class="bi bi-plus-circle me-1"></i> Inserir no Slide
                        </button>
                    </div>
                `;
            });
        }

        if (totalExibidos === 0) {
            gridAcervoDados.innerHTML = "";
            if (emptyAcervoDados) emptyAcervoDados.style.display = "block";
            return;
        }

        if (emptyAcervoDados) emptyAcervoDados.style.display = "none";
        gridAcervoDados.innerHTML = htmlCards;

        // Binds de botões de aplicação avulsa
        gridAcervoDados.querySelectorAll('.btn-aplicar-midia-acervo').forEach(btn => {
            btn.addEventListener('click', () => {
                const idx = parseInt(btn.dataset.idx);
                const item = midiasFiltradas[idx];
                if (item) window.aplicarMidiaDoAcervo(item);
            });
        });

        gridAcervoDados.querySelectorAll('.btn-aplicar-texto-acervo').forEach(btn => {
            btn.addEventListener('click', () => {
                const idx = parseInt(btn.dataset.idx);
                const alvo = btn.dataset.alvo;
                const item = textosFiltrados[idx];
                if (item) window.aplicarTextoDoAcervo(item, alvo);
            });
        });

        gridAcervoDados.querySelectorAll('.btn-aplicar-indicador-acervo').forEach(btn => {
            btn.addEventListener('click', () => {
                const idx = parseInt(btn.dataset.idx);
                const item = indicadoresFiltrados[idx];
                if (item) window.aplicarIndicadorDoAcervo(item);
            });
        });
    }

    window.aplicarMidiaDoAcervo = function(item) {
        const slide = slides.find(s => s.id === activeSlideId);
        if (!slide) return;
        const target = acervoTargetField || item.tipo;
        if (target === 'bgCapa' || target === 'bgGeral') {
            if (activeBgZone === "topo" && SPLIT_BG_TEMPLATES[slide.template]) {
                if (slide.template === "premios_marcos") slide.premiosHeaderImg = item.valor;
                else if (slide.template === "mapa") slide.mapaHeaderImg = item.valor;
                else if (slide.template === "modulos_pilares") slide.mp_imagem = item.valor;
                else if (slide.template === "imagem_texto") slide.itFaixaImg = item.valor;
            } else {
                slide.bgCapa = item.valor;
                slide.bgGeral = item.valor;
            }
        } else if (target === 'imgTexto') {
            slide.imgTexto = item.valor;
        } else if (target === 'mapaImagem') {
            slide.mapaImagem = item.valor;
            slide.mapaModo = 'imagem';
            const inputMapaImagemUrl = document.getElementById("inputMapaImagemUrl");
            if (inputMapaImagemUrl) inputMapaImagemUrl.value = item.valor;
            syncMapaSidebar(slide);
            renderSlideMap(slide);
        } else if (target === 'customLogoImg') {
            slide.customLogoImg = item.valor;
            slide.logos = ['custom'];
        }
        slide.origens_campos = slide.origens_campos || {};
        slide.origens_campos[target] = item.campo_id;
        updatePreviewMedia();
        updatePreviewTexts();
        updateSlotsVisibility();
        updateActiveThumbnail();
        fecharAcervoModal();
        mostrarToastNotificacao(`Mídia aplicada com sucesso ao slide!`);
    };

    window.aplicarTextoDoAcervo = function(item, alvo) {
        const slide = slides.find(s => s.id === activeSlideId);
        if (!slide) return;
        if (alvo === 'titulo') {
            slide.titulo = item.valor;
            if (inputTitulo) inputTitulo.value = item.valor;
        } else {
            slide.subtitulo = item.valor;
            if (inputSubtitulo) inputSubtitulo.value = item.valor;
        }
        slide.origens_campos = slide.origens_campos || {};
        slide.origens_campos[alvo] = item.campo_id;
        updatePreviewTexts();
        updateActiveThumbnail();
        fecharAcervoModal();
        mostrarToastNotificacao(`Texto aplicado como ${alvo} com sucesso!`);
    };

    window.aplicarIndicadorDoAcervo = function(item) {
        const slide = slides.find(s => s.id === activeSlideId);
        if (!slide) return;
        if (slide.template !== 'indicadores') {
            slide.template = 'indicadores';
            if (selectTemplate) selectTemplate.value = 'indicadores';
            switchTemplate();
        }
        slide.indicadores = slide.indicadores || [];
        slide.indicadores.push({
            id: Date.now(),
            nome: item.nome,
            valor: item.valor,
            icone: item.icone || 'bi-graph-up',
            imagem: item.imagem || '',
            cor: item.cor || '#0284c7'
        });
        renderIndicadores(slide);
        updateActiveThumbnail();
        fecharAcervoModal();
        mostrarToastNotificacao(`Indicador "${item.nome}" inserido no slide!`);
    };

    if (btnAcervoPasta) {
        btnAcervoPasta.addEventListener("click", () => {
            carregarAcervoPasta('kits');
        });
    }

    if (inputBuscaKitsCit) inputBuscaKitsCit.addEventListener("input", renderGradeKitsCit);
    if (selectFiltroSecretariaCit) selectFiltroSecretariaCit.addEventListener("change", renderGradeKitsCit);
    if (inputBuscaAcervoSlides) inputBuscaAcervoSlides.addEventListener("input", renderGradeAcervoSlides);
    if (selectFiltroPastaAcervo) selectFiltroPastaAcervo.addEventListener("change", renderGradeAcervoSlides);
    if (selectFiltroTemplateAcervo) selectFiltroTemplateAcervo.addEventListener("change", renderGradeAcervoSlides);

    document.querySelectorAll(".btn-abrir-acervo-midia").forEach(btn => {
        btn.addEventListener("click", () => {
            const target = btn.getAttribute("data-target") || 'bgCapa';
            carregarAcervoPasta('dados', target);
        });
    });

    document.querySelectorAll(".btn-abrir-acervo-dados").forEach(btn => {
        btn.addEventListener("click", () => {
            const tipo = btn.getAttribute("data-tipo") || 'textos';
            carregarAcervoPasta('dados', tipo);
        });
    });

    document.querySelectorAll('.filter-dado-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            document.querySelectorAll('.filter-dado-btn').forEach(b => {
                b.classList.remove('btn-primary');
                b.classList.add('btn-outline-secondary');
            });
            btn.classList.remove('btn-outline-secondary');
            btn.classList.add('btn-primary');
            acervoFiltroDadoAtual = btn.dataset.tipo;
            renderGradeAcervoDados(acervoFiltroDadoAtual);
        });
    });


    // =========================================================================
    // MAPA TEMPLATE - IMPLEMENTAÇÃO COMPLETA COM BANCO DE DADOS & TRAVAMENTO
    // =========================================================================
    let activeTipoPopup = "texto";

    function populateSelectPinLocal(regiao) {
        if (!selectPinLocal) return;
        const catalog = MAPA_LOCAIS_CATALOGO[regiao] || MAPA_LOCAIS_CATALOGO.barueri;
        selectPinLocal.innerHTML = catalog.map(item => `<option value="${item.id}">${escapeHtml(item.nome)}</option>`).join("");
    }

    function syncMapaSidebar(slide) {
        if (!slide) return;
        const regiao = slide.mapaTipo || "barueri";
        const modo = slide.mapaModo || "interativo";

        document.querySelectorAll(".mapa-modo-btn").forEach(btn => {
            btn.classList.toggle("active", btn.dataset.mapaModo === modo);
        });
        const boxInterativo = document.getElementById("boxMapaModoInterativo");
        const boxImagem = document.getElementById("boxMapaModoImagem");
        const inputMapaImgUrl = document.getElementById("inputMapaImagemUrl");
        const chkTelaCheia = document.getElementById("chkMapaTelaCheia");
        slide.mapaModo = "imagem";
        if (boxInterativo) boxInterativo.style.display = "none";
        if (boxImagem) boxImagem.style.display = "block";
        if (inputMapaImgUrl) inputMapaImgUrl.value = slide.mapaImagem || "";
        if (chkTelaCheia) chkTelaCheia.checked = (slide.mapaTelaCheia === true || slide.mapaTelaCheia === "true");

        mapaTipoRadios.forEach(r => {
            r.checked = (r.value === regiao);
        });

        populateSelectPinLocal(regiao);

        const pins = slide.mapaPins || [];
        if (mapaPinsBadge) {
            mapaPinsBadge.textContent = `${pins.length} / 5`;
            mapaPinsBadge.style.background = pins.length >= 5 ? "#fee2e2" : "#eff6ff";
            mapaPinsBadge.style.color = pins.length >= 5 ? "#ef4444" : "#0052ff";
            mapaPinsBadge.style.borderColor = pins.length >= 5 ? "#fca5a5" : "#bfdbfe";
        }

        if (btnAddPin) {
            btnAddPin.disabled = (pins.length >= 5);
            btnAddPin.style.opacity = pins.length >= 5 ? "0.5" : "1";
            btnAddPin.style.cursor = pins.length >= 5 ? "not-allowed" : "pointer";
            btnAddPin.title = pins.length >= 5 ? "Máximo de 5 pins atingido." : "Adicionar pin";
        }

        renderListaPinsAdicionados(slide);
    }

    function renderListaPinsAdicionados(slide) {
        if (!listaPinsAdicionados) return;
        const pins = slide.mapaPins || [];

        if (pins.length === 0) {
            listaPinsAdicionados.innerHTML = `
                <div style="text-align:center; padding:16px 8px; color:#94a3b8; font-size:0.78rem; background:#f8fafc; border-radius:6px; border:1px dashed #cbd5e1;">
                    <i class="bi bi-geo-alt" style="font-size:1.2rem; display:block; margin-bottom:4px; color:#cbd5e1;"></i>
                    Nenhum pin adicionado ao mapa ainda.<br>Selecione um local acima e adicione até 5 pins.
                </div>
            `;
            return;
        }

        listaPinsAdicionados.innerHTML = pins.map((pin, idx) => {
            let badgeTipo = '';
            if (pin.tipoPopup === 'grafico') {
                badgeTipo = '<span style="font-size:0.7rem; background:#eff6ff; color:#2563eb; padding:2px 6px; border-radius:4px; font-weight:600;"><i class="bi bi-bar-chart"></i> Gráfico</span>';
            } else if (pin.tipoPopup === 'imagem') {
                badgeTipo = '<span style="font-size:0.7rem; background:#ecfdf5; color:#059669; padding:2px 6px; border-radius:4px; font-weight:600;"><i class="bi bi-image"></i> Imagem</span>';
            } else {
                badgeTipo = '<span style="font-size:0.7rem; background:#f1f5f9; color:#475569; padding:2px 6px; border-radius:4px; font-weight:600;"><i class="bi bi-fonts"></i> Texto</span>';
            }

            return `
                <div style="display:flex; align-items:center; justify-content:space-between; padding:8px 10px; background:#fff; border:1px solid #e2e8f0; border-radius:6px; box-shadow:0 1px 3px rgba(0,0,0,0.02);">
                    <div style="display:flex; align-items:center; gap:8px; overflow:hidden;">
                        <span style="width:20px; height:20px; border-radius:50%; background:#fee2e2; color:#ef4444; font-size:0.72rem; font-weight:700; display:flex; align-items:center; justify-content:center; flex-shrink:0;">${idx + 1}</span>
                        <div style="display:flex; flex-direction:column; min-width:0;">
                            <span style="font-size:0.8rem; font-weight:700; color:#1e293b; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${escapeHtml(pin.localNome)}</span>
                            <div style="margin-top:2px;">${badgeTipo}</div>
                        </div>
                    </div>
                    <div style="display:flex; align-items:center; gap:6px;">
                        <button type="button" class="btn-pan-pin" data-pin-id="${pin.id}" style="background:none; border:none; color:#0052ff; cursor:pointer; font-size:0.85rem; padding:4px;" title="Centralizar e abrir popup"><i class="bi bi-crosshair"></i></button>
                        <button type="button" class="btn-remover-pin" data-pin-id="${pin.id}" style="background:none; border:none; color:#ef4444; cursor:pointer; font-size:0.85rem; padding:4px;" title="Remover este pin"><i class="bi bi-trash"></i></button>
                    </div>
                </div>
            `;
        }).join("");

        listaPinsAdicionados.querySelectorAll(".btn-remover-pin").forEach(btn => {
            btn.addEventListener("click", () => {
                const pinId = btn.getAttribute("data-pin-id");
                removerPinDoMapa(pinId);
            });
        });

        listaPinsAdicionados.querySelectorAll(".btn-pan-pin").forEach(btn => {
            btn.addEventListener("click", () => {
                const pinId = btn.getAttribute("data-pin-id");
                focarPinNoMapa(pinId);
            });
        });
    }

    function removerPinDoMapa(pinId) {
        const slide = slides.find(s => s.id === activeSlideId);
        if (!slide || !slide.mapaPins) return;
        slide.mapaPins = slide.mapaPins.filter(p => String(p.id) !== String(pinId));
        syncMapaSidebar(slide);
        renderSlideMap(slide);
        renderThumbnails();
        updateActiveThumbnail();
    }

    function focarPinNoMapa(pinId) {
        const slide = slides.find(s => s.id === activeSlideId);
        if (!slide || !slide.mapaPins || !slideMapInstance) return;
        const pin = slide.mapaPins.find(p => String(p.id) === String(pinId));
        if (!pin) return;

        slideMapInstance.panTo([pin.lat, pin.lng], { animate: true, duration: 0.5 });
        const markerObj = slideMapMarkers.find(m => String(m._pinId) === String(pinId));
        if (markerObj) {
            setTimeout(() => {
                markerObj.openPopup();
            }, 400);
        }
    }

    function renderSlideMap(slide) {
        const container = document.getElementById("slideMapContainer");
        if (!container) return;

        const infoWrap = document.getElementById("mapaInfograficoWrap");
        const infoImg = document.getElementById("mapaInfograficoImg");
        const infoPlaceholder = document.getElementById("mapaInfograficoPlaceholder");
        const cardPontosMap = document.getElementById("mapaPontosInteresseCard");
        const scaleBadge = document.querySelector(".mapa-scale-badge");

        // Modo único: Infográfico / Imagem Oficial Estática (100% fiel em PDF)
        const layoutMapaEl = document.querySelector(".layout-mapa");
        const mapaBannerEl = document.getElementById("mapaHeaderBanner");
        const isTelaCheia = (slide.mapaTelaCheia === true || slide.mapaTelaCheia === "true");
        if (layoutMapaEl) layoutMapaEl.classList.toggle("mapa-tela-cheia", isTelaCheia);
        if (mapaBannerEl) mapaBannerEl.style.display = isTelaCheia ? "none" : "flex";
        if (!isTelaCheia) aplicarMapaHeader(slide);
        slide.mapaModo = "imagem";
        if (true) {
            if (slideMapInstance) {
                try { slideMapInstance.remove(); } catch (e) {}
                slideMapInstance = null;
                slideMapMarkers = [];
            }
            container.style.display = "none";
            if (cardPontosMap) cardPontosMap.style.display = "none";
            if (scaleBadge) scaleBadge.style.display = "none";
            if (infoWrap) infoWrap.style.display = "flex";
            const imgUrl = (slide.mapaImagem || "").trim();
            if (imgUrl && infoImg && infoPlaceholder) {
                infoImg.src = imgUrl;
                infoImg.style.display = "block";
                infoPlaceholder.style.display = "none";
            } else if (infoImg && infoPlaceholder) {
                infoImg.src = "";
                infoImg.style.display = "none";
                infoPlaceholder.style.display = "flex";
            }
            const tagHeader = document.getElementById("mapaRegiaoTag");
            if (tagHeader) tagHeader.textContent = "Infográfico Cartográfico Oficial";
            return;
        }

        // Modo Interativo (Leaflet)
        if (infoWrap) infoWrap.style.display = "none";
        container.style.display = "block";
        if (scaleBadge) scaleBadge.style.display = "flex";

        if (typeof L === "undefined") {
            console.warn("Leaflet não carregado ainda.");
            return;
        }

        if (slideMapInstance) {
            try {
                slideMapInstance.remove();
            } catch (e) {
                console.warn("Erro ao remover mapa anterior:", e);
            }
            slideMapInstance = null;
            slideMapMarkers = [];
        }

        const isBrasil = (slide.mapaTipo === "brasil");

        const tagHeader = document.getElementById("mapaRegiaoTag");
        if (tagHeader) {
            tagHeader.textContent = isBrasil ? "República Federativa do Brasil" : "Município de Barueri";
        }
        const badgeInferior = document.getElementById("mapaRegiaoBadgeInferior");
        if (badgeInferior) {
            badgeInferior.textContent = isBrasil ? "Brasil • Nacional" : "Barueri • SP";
        }

        // Bounding box e limites rígidos de travamento
        const barueriBounds = [[-23.565, -46.985], [-23.455, -46.775]];
        const barueriCenter = [-23.5080, -46.8760];

        const brasilBounds = [[-34.5, -74.5], [5.5, -34.0]];
        const brasilCenter = [-14.235, -51.925];

        const currentBounds = isBrasil ? brasilBounds : barueriBounds;
        const centerCoord = isBrasil ? brasilCenter : barueriCenter;
        const zoomLevel = isBrasil ? 4 : 12;
        const minZ = isBrasil ? 3 : 11;
        const maxZ = isBrasil ? 8 : 16;

        slideMapInstance = L.map('slideMapContainer', {
            center: centerCoord,
            zoom: zoomLevel,
            minZoom: minZ,
            maxZoom: maxZ,
            zoomSnap: 0.25,
            maxBounds: currentBounds,
            maxBoundsViscosity: 1.0,
            zoomControl: false,
            attributionControl: false
        });

        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
            attribution: '&copy; OpenStreetMap contributors',
            maxZoom: 19
        }).addTo(slideMapInstance);

        L.control.zoom({ position: 'bottomright' }).addTo(slideMapInstance);

        // GeoJSON com borda azul e máscara
        const geojsonUrl = isBrasil ? '/static/data/brasil.geojson' : '/static/data/barueri.geojson';

        fetch(geojsonUrl)
            .then(res => res.json())
            .then(geoData => {
                if (!slideMapInstance) return;

                const mundo = [[-90, -180], [-90, 180], [90, 180], [90, -180], [-90, -180]];
                let polyHoles = [];
                if (geoData.features && geoData.features.length > 0) {
                    geoData.features.forEach(feat => {
                        const geom = feat.geometry;
                        if (geom.type === 'Polygon') {
                            polyHoles.push(geom.coordinates[0].map(pt => [pt[1], pt[0]]));
                        } else if (geom.type === 'MultiPolygon') {
                            geom.coordinates.forEach(poly => {
                                polyHoles.push(poly[0].map(pt => [pt[1], pt[0]]));
                            });
                        }
                    });
                }

                if (polyHoles.length > 0) {
                    polyHoles.forEach(hole => {
                        L.polygon([mundo, hole], {
                            color: 'none',
                            fillColor: '#ffffff',
                            fillOpacity: 0.82,
                            interactive: false
                        }).addTo(slideMapInstance);
                    });
                }

                const geoLayer = L.geoJSON(geoData, {
                    filter: (feat) => feat && feat.geometry && feat.geometry.type !== 'Point',
                    style: {
                        color: '#0052ff',
                        weight: 3,
                        opacity: 1,
                        fillColor: '#38bdf8',
                        fillOpacity: 0.16
                    },
                    interactive: false
                }).addTo(slideMapInstance);
                try {
                    const gb = geoLayer.getBounds();
                    if (gb && gb.isValid()) {
                        slideMapInstance.invalidateSize();
                        slideMapInstance.fitBounds(gb, { padding: [18, 18], maxZoom: isBrasil ? 4 : 13 });
                    }
                } catch (e) {}
            })
            .catch(err => console.warn('Erro ao carregar GeoJSON de limites:', err));

        const pins = slide.mapaPins || [];
        slideMapMarkers = [];

        const pinColors = {
            grafico: { bg: '#0052ff', icon: 'bi-bar-chart-fill' },
            imagem: { bg: '#059669', icon: 'bi-image-fill' },
            texto: { bg: '#7c3aed', icon: 'bi-geo-alt-fill' }
        };

        pins.forEach((pin, idx) => {
            const col = pinColors[pin.tipoPopup] || pinColors.texto;
            const nomePin = pin.localNome || pin.nome || pin.titulo || pin.label || 'Ponto';
            const textoPin = pin.popupTexto || pin.desc || pin.descricao || 'Nenhuma descrição detalhada informada para esta região.';

            // Ícone original do bairro com ícone colorido + nome do bairro
            const pinIcon = L.divIcon({
                className: 'map-pin-div-wrapper',
                html: `
                    <div class="map-pin-badge" style="border-color: ${col.bg};" title="${escapeHtml(nomePin)}">
                        <div class="map-pin-icon-circle" style="background: ${col.bg};">
                            <i class="bi ${col.icon}"></i>
                        </div>
                        <span class="map-pin-text">${escapeHtml(nomePin)}</span>
                    </div>
                `,
                iconSize: [120, 32],
                iconAnchor: [20, 16],
                popupAnchor: [0, -18]
            });

            const marker = L.marker([pin.lat, pin.lng], { icon: pinIcon }).addTo(slideMapInstance);
            marker._pinId = pin.id;

            let popupContent = '';
            if (pin.tipoPopup === 'grafico') {
                const chartCanvasId = 'popupChart_' + pin.id + '_' + Date.now();
                popupContent = `
                    <div class="popup-box-inner">
                        <div class="popup-box-header">
                            <i class="bi bi-bar-chart-fill text-primary" style="font-size:1.05rem;"></i>
                            <h5>${escapeHtml(pin.popupTitulo || pin.localNome)}</h5>
                        </div>
                        <div class="popup-box-body">
                            <div class="popup-chart-container">
                                <canvas id="${chartCanvasId}"></canvas>
                            </div>
                        </div>
                    </div>
                `;
                marker.bindPopup(popupContent);

                marker.on('popupopen', () => {
                    setTimeout(() => {
                        const canvas = document.getElementById(chartCanvasId);
                        if (!canvas) return;

                        const indKey = pin.chartIndicador || 1;
                        const indId = parseInt(indKey) || 1;
                        const indData = (INDICADORES_PREDEFINIDOS && INDICADORES_PREDEFINIDOS.find(i => i.id === indId || i.id_padrao === indId || String(i.id) === String(indKey))) ||
                                        (POPUP_CHART_INDICADORES && POPUP_CHART_INDICADORES[indKey]) ||
                                        (INDICADORES_PREDEFINIDOS && INDICADORES_PREDEFINIDOS[0]);

                        const ctype = pin.chartType || 'bar';

                        let pLabels = [];
                        let pData = [];
                        let pColor = '#0052ff';
                        let pNome = 'Métrica';

                        if (indData && Array.isArray(indData.historico) && indData.historico.length > 0) {
                            pLabels = indData.historico.map(h => String(h.periodo || ''));
                            pData = indData.historico.map(h => typeof h.valor === 'number' ? h.valor : parseFloat(h.valor) || 0);
                            pColor = indData.cor || '#0052ff';
                            pNome = indData.nome_metrica || indData.nome || 'Métrica';
                        } else if (indData && Array.isArray(indData.data)) {
                            pLabels = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun'];
                            pData = indData.data;
                            pColor = indData.color || '#0052ff';
                            pNome = indData.label || 'Métrica';
                        } else {
                            pLabels = ['2020', '2021', '2022', '2023', '2024'];
                            pData = [100, 120, 150, 180, 200];
                        }

                        new Chart(canvas.getContext('2d'), {
                            type: ctype,
                            data: {
                                labels: pLabels,
                                datasets: [{
                                    label: pNome,
                                    data: pData,
                                    backgroundColor: ctype === 'pie' ? ['#3b82f6','#10b981','#f59e0b','#ef4444','#8b5cf6','#ec4899'] : pColor + 'cc',
                                    borderColor: pColor,
                                    borderWidth: 1.5,
                                    borderRadius: ctype === 'bar' ? 4 : 0,
                                    fill: (ctype === 'line')
                                }]
                            },
                            options: {
                                responsive: true,
                                maintainAspectRatio: false,
                                plugins: {
                                    legend: { display: (ctype === 'pie'), position: 'bottom', labels: { boxWidth: 8, font: { size: 9 } } }
                                },
                                scales: ctype === 'pie' ? {} : {
                                    x: { grid: { display: false }, ticks: { font: { size: 8 } } },
                                    y: { grid: { color: '#f1f5f9' }, ticks: { font: { size: 8 } } }
                                }
                            }
                        });
                    }, 80);
                });

            } else if (pin.tipoPopup === 'imagem') {
                const imgUrl = pin.popupImagem || 'https://images.unsplash.com/photo-1506744038136-46273834b3fb';
                popupContent = `
                    <div class="popup-box-inner" style="padding: 10px;">
                        <div class="popup-box-header" style="margin-bottom: 6px;">
                            <i class="bi bi-image text-success" style="font-size:1.05rem;"></i>
                            <h5>${escapeHtml(pin.popupTitulo || pin.localNome)}</h5>
                        </div>
                        <div class="popup-box-body">
                            <img src="${escapeHtml(imgUrl)}" style="width: 100%; height: 130px; object-fit: cover; border-radius: 8px; display: block; border: 1px solid #e2e8f0;">
                        </div>
                    </div>
                `;
                marker.bindPopup(popupContent);

            } else {
                popupContent = `
                    <div class="popup-box-inner">
                        <div class="popup-box-header">
                            <i class="bi bi-geo-alt-fill text-danger" style="font-size:1.05rem;"></i>
                            <h5>${escapeHtml(pin.popupTitulo || nomePin)}</h5>
                        </div>
                        <div class="popup-box-body">
                            <p>${escapeHtml(textoPin)}</p>
                        </div>
                    </div>
                `;
                marker.bindPopup(popupContent);
            }

            slideMapMarkers.push(marker);
        });

        // Legenda flutuante de pontos de interesse
        const cardPontos = document.getElementById("mapaPontosInteresseCard");
        const listaPontos = document.getElementById("mapaPontosInteresseLista");
        if (cardPontos && listaPontos) {
            if (pins.length > 0) {
                cardPontos.style.display = "block";
                listaPontos.innerHTML = pins.map(p => {
                    const col = pinColors[p.tipoPopup] || pinColors.texto;
                    return `
                        <div class="ponto-legenda-item" data-pin-id="${p.id}" style="display:flex; align-items:center; gap:0.6cqw; cursor:pointer; padding:0.25cqw 0.4cqw; border-radius:0.4cqw; transition:background 0.15s ease;" onmouseover="this.style.background='#f1f5f9'" onmouseout="this.style.background='transparent'" title="Centralizar no mapa">
                            <div style="width:1.6cqw; height:1.6cqw; min-width:1.6cqw; border-radius:50%; background:${col.bg}; color:#fff; display:flex; align-items:center; justify-content:center; font-size:0.85cqw;">
                                <i class="bi ${col.icon}"></i>
                            </div>
                            <span style="font-size:1.05cqw; font-weight:700; color:#334155; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${escapeHtml(p.localNome || p.nome || p.titulo || p.label || 'Ponto')}</span>
                        </div>
                    `;
                }).join("");

                listaPontos.querySelectorAll(".ponto-legenda-item").forEach(item => {
                    item.addEventListener("click", () => {
                        const pid = item.getAttribute("data-pin-id");
                        focarPinNoMapa(pid);
                    });
                });
            } else {
                cardPontos.style.display = "none";
                listaPontos.innerHTML = "";
            }
        }

        setTimeout(() => {
            if (slideMapInstance) {
                slideMapInstance.invalidateSize();
            }
        }, 180);
    }

    // Ouvintes de eventos do Mapa
    mapaTipoRadios.forEach(radio => {
        radio.addEventListener("change", (e) => {
            const slide = slides.find(s => s.id === activeSlideId);
            if (!slide) return;
            slide.mapaTipo = e.target.value;
            syncMapaSidebar(slide);
            renderSlideMap(slide);
            renderThumbnails();
            updateActiveThumbnail();
        });
    });

    btnTipoPopups.forEach(btn => {
        btn.addEventListener("click", () => {
            btnTipoPopups.forEach(b => {
                b.classList.remove("active");
                b.style.background = "#f8fafc";
                b.style.color = "#475569";
                b.style.borderColor = "#cbd5e1";
            });
            btn.classList.add("active");
            btn.style.background = "#0052ff";
            btn.style.color = "#ffffff";
            btn.style.borderColor = "#0052ff";

            activeTipoPopup = btn.getAttribute("data-popup") || "texto";

            if (pinFieldsTexto) pinFieldsTexto.style.display = (activeTipoPopup === "texto") ? "block" : "none";
            if (pinFieldsGrafico) pinFieldsGrafico.style.display = (activeTipoPopup === "grafico") ? "block" : "none";
            if (pinFieldsImagem) pinFieldsImagem.style.display = (activeTipoPopup === "imagem") ? "block" : "none";
        });
    });

    if (btnUploadPinImg && inputUploadPinImgFile) {
        btnUploadPinImg.addEventListener("click", () => inputUploadPinImgFile.click());
        inputUploadPinImgFile.addEventListener("change", (e) => {
            const file = e.target.files[0];
            if (!file) return;
            const reader = new FileReader();
            reader.onload = (re) => {
                if (inputPinImgUrl) inputPinImgUrl.value = re.target.result;
            };
            reader.readAsDataURL(file);
        });
    }

    if (btnAddPin) {
        btnAddPin.addEventListener("click", () => {
            const slide = slides.find(s => s.id === activeSlideId);
            if (!slide) return;
            if (!slide.mapaPins) slide.mapaPins = [];

            if (slide.mapaPins.length >= 5) {
                window.cbAlert("Você só pode adicionar no máximo 5 pins no mapa.", { tipo: "warning" });
                return;
            }

            const regiao = slide.mapaTipo || "barueri";
            const catalog = MAPA_LOCAIS_CATALOGO[regiao] || MAPA_LOCAIS_CATALOGO.barueri;
            const localId = selectPinLocal ? selectPinLocal.value : "";
            const localObj = catalog.find(item => item.id === localId) || catalog[0];

            if (!localObj) {
                window.cbAlert("Selecione um local válido.", { tipo: "warning" });
                return;
            }

            const novoPin = {
                id: 'pin_' + Date.now(),
                localKey: localObj.id,
                localNome: localObj.nome,
                lat: localObj.lat,
                lng: localObj.lng,
                tipoPopup: activeTipoPopup
            };

            if (activeTipoPopup === "grafico") {
                novoPin.popupTitulo = inputPinGraficoTitulo ? inputPinGraficoTitulo.value.trim() : "";
                if (!novoPin.popupTitulo) novoPin.popupTitulo = localObj.nome;
                novoPin.chartType = selectPinGraficoTipo ? selectPinGraficoTipo.value : "bar";
                novoPin.chartIndicador = selectPinGraficoIndicador ? selectPinGraficoIndicador.value : "1";
            } else if (activeTipoPopup === "imagem") {
                novoPin.popupTitulo = inputPinImgTitulo ? inputPinImgTitulo.value.trim() : "";
                if (!novoPin.popupTitulo) novoPin.popupTitulo = localObj.nome;
                novoPin.popupImagem = inputPinImgUrl ? inputPinImgUrl.value.trim() : "";
                if (!novoPin.popupImagem) novoPin.popupImagem = "https://images.unsplash.com/photo-1506744038136-46273834b3fb";
            } else {
                novoPin.popupTitulo = inputPinTextoTitulo ? inputPinTextoTitulo.value.trim() : "";
                if (!novoPin.popupTitulo) novoPin.popupTitulo = localObj.nome;
                novoPin.popupTexto = inputPinTextoDescricao ? inputPinTextoDescricao.value.trim() : "";
                if (!novoPin.popupTexto) novoPin.popupTexto = `Indicadores e métricas institucionais registrados para a região de ${localObj.nome}.`;
            }

            slide.mapaPins.push(novoPin);

            if (inputPinTextoTitulo) inputPinTextoTitulo.value = "";
            if (inputPinTextoDescricao) inputPinTextoDescricao.value = "";
            if (inputPinGraficoTitulo) inputPinGraficoTitulo.value = "";
            if (inputPinImgTitulo) inputPinImgTitulo.value = "";
            if (inputPinImgUrl) inputPinImgUrl.value = "";

            syncMapaSidebar(slide);
            renderSlideMap(slide);
            renderThumbnails();
            updateActiveThumbnail();

            setTimeout(() => {
                focarPinNoMapa(novoPin.id);
            }, 300);
        });
    }

    // =========================================================================
    // REFINAMENTOS DE TEMPLATES CANVA, ALINHAMENTO, FILTROS & SINCRONIZAÇÃO CIT
    // =========================================================================
    function syncCapaExtras(slide) {
        if (!slide) return;
        const tipo = slide.capaTipo || "geral";
        const bandeiras = !!slide.capaBandeiras;
        const isDivisor = (tipo === "divisor");

        if (layoutCapa) {
            layoutCapa.classList.toggle("capa-modo-divisor", isDivisor);
        }
        const bandeirasEl = document.getElementById("capaBandeirasTop");
        if (bandeirasEl) {
            bandeirasEl.style.display = bandeiras ? "flex" : "none";
        }
        document.querySelectorAll(".capa-tipo-btn").forEach(btn => {
            btn.classList.toggle("active", btn.dataset.capaTipo === tipo);
        });
        const chkBandeiras = document.getElementById("chkCapaBandeiras");
        if (chkBandeiras) chkBandeiras.checked = bandeiras;

        const boxGeralExtras = document.getElementById("boxCapaGeralExtras");
        const boxDivisorExtras = document.getElementById("boxCapaDivisorExtras");
        if (boxGeralExtras) boxGeralExtras.style.display = isDivisor ? "none" : "block";
        if (boxDivisorExtras) boxDivisorExtras.style.display = isDivisor ? "block" : "none";

        const inputKicker = document.getElementById("inputCapaKicker");
        const inputDestaque = document.getElementById("inputCapaDestaque");
        const kickerTxt = (slide.capaKicker || "").trim();
        const destaqueTxt = (slide.capaDestaque || "").trim();
        if (inputKicker && document.activeElement !== inputKicker) inputKicker.value = slide.capaKicker || "";
        if (inputDestaque && document.activeElement !== inputDestaque) inputDestaque.value = slide.capaDestaque || "";

        const kickerPreview = document.getElementById("capaKickerPreview");
        if (kickerPreview) {
            kickerPreview.textContent = kickerTxt;
            kickerPreview.style.display = (!isDivisor && kickerTxt) ? "block" : "none";
        }
        const destaqueBox = document.getElementById("capaDestaqueBox");
        if (destaqueBox) {
            destaqueBox.textContent = destaqueTxt;
            destaqueBox.style.display = (!isDivisor && destaqueTxt) ? "block" : "none";
            destaqueBox.dataset.align = slide.alinhamentoTexto || "left";
        }

        const iconeVal = (slide.capaDivisorIcone || "bi-lightbulb").trim();
        const selDivIcone = document.getElementById("selectCapaDivisorIcone");
        if (selDivIcone) {
            const isImgVal = iconeVal.startsWith("img::") || iconeVal.startsWith("http") || iconeVal.startsWith("/") || iconeVal.startsWith("data:");
            const rawImg = iconeVal.startsWith("img::") ? iconeVal.slice(5) : (isImgVal ? iconeVal : "");
            const rawCls = iconeVal.startsWith("cls::") ? iconeVal.slice(5) : (!isImgVal ? iconeVal : "");
            const libOpts = buildIconLibraryOptionsHtml({ imagem: rawImg, icone: rawCls }, "bi-lightbulb", "#ffffff");
            const isDefaultBulb = !rawImg && (!rawCls || rawCls === "bi-lightbulb");
            selDivIcone.innerHTML = `<option value="cls::bi-lightbulb" ${isDefaultBulb ? "selected" : ""}>Lâmpada (Padrão Divisor)</option>` +
                libOpts.replace('<option value="" >-- Escolher da Biblioteca --</option>', '').replace('<option value="" selected>-- Escolher da Biblioteca --</option>', '');
        }

        const barIcon = document.getElementById("capaDivisorBarIcon");
        const barImg = document.getElementById("capaDivisorBarImg");
        if (barIcon && barImg) {
            const cleanVal = iconeVal.startsWith("img::")
                ? iconeVal.slice(5)
                : (iconeVal.startsWith("cls::") ? iconeVal.slice(5) : iconeVal);
            const isImg = cleanVal.startsWith("http") || cleanVal.startsWith("/") || cleanVal.startsWith("data:");
            if (isImg && cleanVal) {
                barImg.src = cleanVal;
                barImg.style.display = "block";
                barIcon.style.display = "none";
            } else {
                barImg.src = "";
                barImg.style.display = "none";
                barIcon.className = `bi ${cleanVal || "bi-lightbulb"}`;
                barIcon.style.display = "inline-block";
            }
        }
    }

    function syncGraficoExtras(slide) {
        if (!slide) return;
        const inputNota = document.getElementById("inputChartNota");
        const previewNota = document.getElementById("previewChartNota");
        const chkMostrarValores = document.getElementById("chkChartMostrarValores");
        const chkMulticor = document.getElementById("chkChartMulticor");
        const inputUnidade = document.getElementById("inputChartUnidade");

        const nota = (slide.chartNota || "").trim();
        if (inputNota) inputNota.value = slide.chartNota || "";
        if (previewNota) {
            if (nota) {
                previewNota.textContent = nota;
                previewNota.style.display = "block";
            } else {
                previewNota.style.display = "none";
            }
        }
        if (chkMostrarValores) {
            chkMostrarValores.checked = (slide.chartMostrarValores !== false && slide.chartMostrarValores !== "false");
        }
        if (chkMulticor) {
            chkMulticor.checked = (slide.chartMulticor === true || slide.chartMulticor === "true");
        }
        if (inputUnidade && document.activeElement !== inputUnidade) {
            inputUnidade.value = slide.chartUnidade || "";
        }
    }

    function syncEncerramentoSpeaker(slide) {
        if (!slide) return;
        const inputNome = document.getElementById("inputEncNome");
        const inputCargo = document.getElementById("inputEncCargo");
        const speakerBlock = document.getElementById("previewEncSpeaker");
        const nomeEl = document.getElementById("previewEncNome");
        const cargoEl = document.getElementById("previewEncCargo");
        const linesWrap = document.getElementById("previewEncContactLines");
        const inputCor = document.getElementById("inputEncContatoCor");
        const chkIcones = document.getElementById("chkEncMostrarIcones");

        const nome = (slide.encNome || "").trim();
        const cargo = (slide.encCargo || "").trim();
        const corContatos = slide.encContatoCor || "#0C2E4E";
        const mostrarIcones = (slide.encMostrarIcones !== undefined) ? !!slide.encMostrarIcones : true;

        if (inputNome) inputNome.value = slide.encNome || "";
        if (inputCargo) inputCargo.value = slide.encCargo || "";
        if (inputCor) inputCor.value = corContatos;
        if (chkIcones) chkIcones.checked = mostrarIcones;

        if (nomeEl) { nomeEl.textContent = nome; nomeEl.style.color = corContatos; }
        if (cargoEl) { cargoEl.textContent = cargo; cargoEl.style.color = corContatos; }
        if (speakerBlock) {
            speakerBlock.style.display = (nome || cargo) ? "flex" : "none";
        }
        if (linesWrap) {
            linesWrap.style.setProperty("--enc-contact-color", corContatos);
            linesWrap.classList.toggle("hide-icons", !mostrarIcones);
        }
        const lineTel = document.getElementById("lineEncTelefone");
        const lineEmail = document.getElementById("lineEncEmail");
        const lineSite = document.getElementById("lineEncSite");
        if (lineTel) lineTel.style.display = (slide.encTelefone || "").trim() ? "inline-flex" : "none";
        if (lineEmail) lineEmail.style.display = (slide.encEmail || "").trim() ? "inline-flex" : "none";
        if (lineSite) lineSite.style.display = (slide.encSite || "").trim() ? "inline-flex" : "none";
    }

    function syncGlobalAlignAndFilterUI(slide) {
        if (!slide) return;
        const align = slide.alinhamentoTexto || "left";
        document.querySelectorAll("#groupAlinhamentoTexto .btn-align-opt").forEach(btn => {
            btn.classList.toggle("active", btn.dataset.align === align);
        });
        const selectFiltro = document.getElementById("selectFiltroFundo");
        if (selectFiltro) {
            selectFiltro.value = slide.filtroFundo || "nenhum";
        }
        const selFonteTit = document.getElementById("selectFonteTitulo");
        const selFonteSub = document.getElementById("selectFonteSubtitulo");
        if (selFonteTit) selFonteTit.value = slide.fonteTitulo || "Montserrat";
        if (selFonteSub) selFonteSub.value = slide.fonteSubtitulo || "Inter";
    }

    // =========================================================================
    // MENU DE CONTEXTO DO NAVEGADOR DE SLIDES (DUPLICAR / MOVER / APAGAR)
    // =========================================================================
    const slideContextMenu = document.getElementById("slideContextMenu");
    const ctxBtnDuplicar = document.getElementById("ctxSlideDuplicar");
    const ctxBtnCima = document.getElementById("ctxSlideMoverCima");
    const ctxBtnBaixo = document.getElementById("ctxSlideMoverBaixo");
    const ctxBtnApagar = document.getElementById("ctxSlideApagar");
    let ctxTargetSlideId = null;

    function fecharMenuContextoSlide() {
        if (slideContextMenu) {
            slideContextMenu.classList.remove("open");
            slideContextMenu.setAttribute("aria-hidden", "true");
        }
        ctxTargetSlideId = null;
    }

    function abrirMenuContextoSlide(slideId, clientX, clientY) {
        if (!slideContextMenu) return;
        const idx = slides.findIndex(s => s.id === slideId);
        if (idx < 0) return;

        ctxTargetSlideId = slideId;
        if (ctxBtnCima) ctxBtnCima.disabled = (idx === 0);
        if (ctxBtnBaixo) ctxBtnBaixo.disabled = (idx >= slides.length - 1);
        if (ctxBtnApagar) ctxBtnApagar.disabled = (slides.length <= 1);

        slideContextMenu.classList.add("open");
        slideContextMenu.setAttribute("aria-hidden", "false");

        const rect = slideContextMenu.getBoundingClientRect();
        const posX = Math.min(clientX, window.innerWidth - rect.width - 10);
        const posY = Math.min(clientY, window.innerHeight - rect.height - 10);
        slideContextMenu.style.left = `${Math.max(8, posX)}px`;
        slideContextMenu.style.top = `${Math.max(8, posY)}px`;
    }

    document.addEventListener("click", (e) => {
        if (slideContextMenu && !slideContextMenu.contains(e.target)) {
            fecharMenuContextoSlide();
        }
    });
    document.addEventListener("keydown", (e) => {
        if (e.key === "Escape") fecharMenuContextoSlide();
    });

    ctxBtnDuplicar?.addEventListener("click", () => {
        const idx = slides.findIndex(s => s.id === ctxTargetSlideId);
        if (idx < 0) return;
        slideCounter++;
        const clone = JSON.parse(JSON.stringify(slides[idx]));
        clone.id = slideCounter;
        slides.splice(idx + 1, 0, clone);
        activeSlideId = clone.id;
        fecharMenuContextoSlide();
        renderThumbnails();
        renderActiveSlide();
        window.cbToast?.("Slide duplicado!", "success");
    });

    ctxBtnCima?.addEventListener("click", () => {
        const idx = slides.findIndex(s => s.id === ctxTargetSlideId);
        if (idx <= 0) return;
        const [item] = slides.splice(idx, 1);
        slides.splice(idx - 1, 0, item);
        activeSlideId = item.id;
        fecharMenuContextoSlide();
        renderThumbnails();
        renderActiveSlide();
    });

    ctxBtnBaixo?.addEventListener("click", () => {
        const idx = slides.findIndex(s => s.id === ctxTargetSlideId);
        if (idx < 0 || idx >= slides.length - 1) return;
        const [item] = slides.splice(idx, 1);
        slides.splice(idx + 1, 0, item);
        activeSlideId = item.id;
        fecharMenuContextoSlide();
        renderThumbnails();
        renderActiveSlide();
    });

    ctxBtnApagar?.addEventListener("click", async () => {
        const targetId = ctxTargetSlideId;
        fecharMenuContextoSlide();
        if (slides.length <= 1) {
            window.cbToast?.("A apresentação precisa manter pelo menos 1 slide.", "warning");
            return;
        }
        const idx = slides.findIndex(s => s.id === targetId);
        if (idx < 0) return;
        const ok = await window.cbConfirm(`Deseja apagar o Slide ${idx + 1} desta apresentação?`, {
            titulo: "Apagar Slide",
            confirmarTexto: "Apagar",
            tipo: "danger"
        });
        if (!ok) return;
        slides = slides.filter(s => s.id !== targetId);
        if (activeSlideId === targetId) {
            activeSlideId = slides[Math.max(0, idx - 1)].id;
        }
        renderThumbnails();
        renderActiveSlide();
        window.cbToast?.("Slide removido!", "info");
    });

    // Listeners de Fontes (Título e Subtítulo)
    document.getElementById("selectFonteTitulo")?.addEventListener("change", (e) => {
        const slide = slides.find(s => s.id === activeSlideId);
        if (!slide) return;
        slide.fonteTitulo = e.target.value || "Montserrat";
        updatePreviewTexts();
        updateActiveThumbnail();
    });

    document.getElementById("selectFonteSubtitulo")?.addEventListener("change", (e) => {
        const slide = slides.find(s => s.id === activeSlideId);
        if (!slide) return;
        slide.fonteSubtitulo = e.target.value || "Inter";
        updatePreviewTexts();
        updateActiveThumbnail();
    });

    // Listeners de Cor dos Contatos e Ícones Opcionais no Encerramento
    document.getElementById("inputEncContatoCor")?.addEventListener("input", (e) => {
        const slide = slides.find(s => s.id === activeSlideId);
        if (!slide) return;
        slide.encContatoCor = e.target.value || "#0C2E4E";
        syncEncerramentoSpeaker(slide);
    });

    document.querySelectorAll(".enc-cor-preset-dot").forEach(btn => {
        btn.addEventListener("click", () => {
            const slide = slides.find(s => s.id === activeSlideId);
            if (!slide) return;
            slide.encContatoCor = btn.dataset.encCor || "#0C2E4E";
            syncEncerramentoSpeaker(slide);
        });
    });

    document.getElementById("chkEncMostrarIcones")?.addEventListener("change", (e) => {
        const slide = slides.find(s => s.id === activeSlideId);
        if (!slide) return;
        slide.encMostrarIcones = !!e.target.checked;
        syncEncerramentoSpeaker(slide);
    });

    // 1. Expandir / Recolher Canvas (move o navegador para tira horizontal na base)
    const btnToggleExpandCanvas = document.getElementById("btnToggleExpandCanvas");
    const editorWorkspaceEl = document.querySelector(".editor-workspace");
    if (btnToggleExpandCanvas && editorWorkspaceEl) {
        btnToggleExpandCanvas.addEventListener("click", () => {
            const expanded = editorWorkspaceEl.classList.toggle("canvas-expanded");
            btnToggleExpandCanvas.classList.toggle("active", expanded);
            btnToggleExpandCanvas.innerHTML = expanded
                ? '<i class="bi bi-arrows-angle-contract"></i><span>Navegador Lateral</span>'
                : '<i class="bi bi-arrows-angle-expand"></i><span>Expandir Canvas</span>';
            setTimeout(() => {
                if (slideMapInstance) slideMapInstance.invalidateSize();
                if (slideChartInstance) slideChartInstance.resize();
            }, 220);
        });
    }

    // 2. Capa: Capa Geral vs Divisor de Projeto + Bandeiras Brasil/SP + Kicker/Destaque/Ícone
    document.querySelectorAll(".capa-tipo-btn").forEach(btn => {
        btn.addEventListener("click", () => {
            const slide = slides.find(s => s.id === activeSlideId);
            if (!slide) return;
            slide.capaTipo = btn.dataset.capaTipo || "geral";
            syncCapaExtras(slide);
            updatePreviewTexts();
            updateSlotsVisibility();
            updateActiveThumbnail();
        });
    });

    const inputCapaKicker = document.getElementById("inputCapaKicker");
    if (inputCapaKicker) {
        inputCapaKicker.addEventListener("input", (e) => {
            const slide = slides.find(s => s.id === activeSlideId);
            if (!slide) return;
            slide.capaKicker = e.target.value;
            syncCapaExtras(slide);
            updateActiveThumbnail();
        });
    }

    const inputCapaDestaque = document.getElementById("inputCapaDestaque");
    if (inputCapaDestaque) {
        inputCapaDestaque.addEventListener("input", (e) => {
            const slide = slides.find(s => s.id === activeSlideId);
            if (!slide) return;
            slide.capaDestaque = e.target.value;
            syncCapaExtras(slide);
            updateActiveThumbnail();
        });
    }

    const selectCapaDivisorIcone = document.getElementById("selectCapaDivisorIcone");
    if (selectCapaDivisorIcone) {
        selectCapaDivisorIcone.addEventListener("change", (e) => {
            const slide = slides.find(s => s.id === activeSlideId);
            if (!slide) return;
            const val = e.target.value || "cls::bi-lightbulb";
            slide.capaDivisorIcone = val.startsWith("img::") ? val.slice(5) : (val.startsWith("cls::") ? val.slice(5) : val);
            syncCapaExtras(slide);
            updateActiveThumbnail();
        });
    }

    const chkCapaBandeiras = document.getElementById("chkCapaBandeiras");
    if (chkCapaBandeiras) {
        chkCapaBandeiras.addEventListener("change", (e) => {
            const slide = slides.find(s => s.id === activeSlideId);
            if (!slide) return;
            slide.capaBandeiras = !!e.target.checked;
            syncCapaExtras(slide);
            updateActiveThumbnail();
        });
    }

    // 3. Imagem+Texto: Layout do Slide (Título no Topo vs Título ao Lado) e Arredondamento
    document.querySelectorAll(".it-layout-btn").forEach(btn => {
        btn.addEventListener("click", () => {
            const slide = slides.find(s => s.id === activeSlideId);
            if (!slide) return;
            const prevLayout = (slide.itLayout === "lado") ? "lado" : "topo";
            const nextLayout = (btn.dataset.itLayout === "lado") ? "lado" : "topo";
            slide.itLayout = nextLayout;
            if (prevLayout !== nextLayout) {
                if (nextLayout === "topo") {
                    if (!slide.posLogos || slide.posLogos === "top-left") slide.posLogos = "top-right";
                    if (!slide.posOds || slide.posOds === "top-right") slide.posOds = "bottom-right";
                } else {
                    if (!slide.posLogos || slide.posLogos === "top-right") slide.posLogos = "top-left";
                    if (!slide.posOds || slide.posOds === "bottom-right") slide.posOds = "top-right";
                }
            }
            syncImagemTextoUI(slide);
            updatePreviewTexts();
            updateSlotsVisibility();
            syncPosicaoGridUI(slide);
            updateActiveThumbnail();
        });
    });

    const selectItImgRadius = document.getElementById("selectItImgRadius");
    if (selectItImgRadius) {
        selectItImgRadius.addEventListener("change", (e) => {
            const slide = slides.find(s => s.id === activeSlideId);
            if (!slide) return;
            slide.itImgRadius = e.target.value || "8px";
            updatePreviewMedia();
            updateActiveThumbnail();
        });
    }

    // 4. Indicadores: Carimbo de Auditoria / Fonte e Ícones Opcionais
    const inputIndFonte = document.getElementById("inputIndFonte");
    if (inputIndFonte) {
        inputIndFonte.addEventListener("input", (e) => {
            const slide = slides.find(s => s.id === activeSlideId);
            if (!slide) return;
            slide.indFonte = e.target.value;
            renderIndicadores(slide);
        });
    }
    const chkIndMostrarIcones = document.getElementById("chkIndMostrarIcones");
    if (chkIndMostrarIcones) {
        chkIndMostrarIcones.addEventListener("change", (e) => {
            const slide = slides.find(s => s.id === activeSlideId);
            if (!slide) return;
            slide.indMostrarIcones = e.target.checked;
            renderIndicadores(slide);
            updateActiveThumbnail();
        });
    }

    // 5. Gráfico: Nota Metodológica, Rótulos em Canvas, Multicor e Unidade
    const inputChartNota = document.getElementById("inputChartNota");
    if (inputChartNota) {
        inputChartNota.addEventListener("input", (e) => {
            const slide = slides.find(s => s.id === activeSlideId);
            if (!slide) return;
            slide.chartNota = e.target.value;
            syncGraficoExtras(slide);
        });
    }

    const chkChartMostrarValores = document.getElementById("chkChartMostrarValores");
    if (chkChartMostrarValores) {
        chkChartMostrarValores.addEventListener("change", (e) => {
            const slide = slides.find(s => s.id === activeSlideId);
            if (!slide) return;
            slide.chartMostrarValores = !!e.target.checked;
            renderChart(slide);
            updateActiveThumbnail();
        });
    }

    const chkChartMulticor = document.getElementById("chkChartMulticor");
    if (chkChartMulticor) {
        chkChartMulticor.addEventListener("change", (e) => {
            const slide = slides.find(s => s.id === activeSlideId);
            if (!slide) return;
            slide.chartMulticor = !!e.target.checked;
            renderChart(slide);
            updateActiveThumbnail();
        });
    }

    const inputChartUnidade = document.getElementById("inputChartUnidade");
    if (inputChartUnidade) {
        inputChartUnidade.addEventListener("input", (e) => {
            const slide = slides.find(s => s.id === activeSlideId);
            if (!slide) return;
            slide.chartUnidade = e.target.value;
            if (slideChartInstance && slideChartInstance.options && slideChartInstance.options.plugins && slideChartInstance.options.plugins.cbValueLabels) {
                slideChartInstance.options.plugins.cbValueLabels.unit = String(e.target.value || "").trim();
                slideChartInstance.update("none");
            } else {
                renderChart(slide);
            }
            updateActiveThumbnail();
        });
    }

    // 6. Mapa: Modo Interativo vs Infográfico Oficial (PDF)
    document.querySelectorAll(".mapa-modo-btn").forEach(btn => {
        btn.addEventListener("click", () => {
            const slide = slides.find(s => s.id === activeSlideId);
            if (!slide) return;
            slide.mapaModo = btn.dataset.mapaModo || "interativo";
            syncMapaSidebar(slide);
            renderSlideMap(slide);
            updateActiveThumbnail();
        });
    });

    const inputMapaImagemUrl = document.getElementById("inputMapaImagemUrl");
    if (inputMapaImagemUrl) {
        inputMapaImagemUrl.addEventListener("input", (e) => {
            const slide = slides.find(s => s.id === activeSlideId);
            if (!slide) return;
            slide.mapaImagem = e.target.value.trim();
            if (slide.mapaModo === "imagem") renderSlideMap(slide);
        });
    }

    const btnUploadMapaImagem = document.getElementById("btnUploadMapaImagem");
    const inputUploadMapaImagem = document.getElementById("inputUploadMapaImagem");
    if (btnUploadMapaImagem && inputUploadMapaImagem) {
        btnUploadMapaImagem.addEventListener("click", () => inputUploadMapaImagem.click());
        inputUploadMapaImagem.addEventListener("change", (e) => {
            const file = e.target.files[0];
            if (!file) return;
            const slide = slides.find(s => s.id === activeSlideId);
            if (!slide) return;
            const applyImg = (dataUrl) => {
                slide.mapaImagem = dataUrl;
                slide.mapaModo = "imagem";
                if (inputMapaImagemUrl) inputMapaImagemUrl.value = dataUrl;
                syncMapaSidebar(slide);
                renderSlideMap(slide);
                updateActiveThumbnail();
            };
            if (typeof lerImagemRedimensionada === "function") {
                lerImagemRedimensionada(file, 1600, applyImg);
            } else {
                const reader = new FileReader();
                reader.onload = (ev) => applyImg(ev.target.result);
                reader.readAsDataURL(file);
            }
            e.target.value = "";
        });
    }

    const btnLimparMapaImagem = document.getElementById("btnLimparMapaImagem");
    if (btnLimparMapaImagem) {
        btnLimparMapaImagem.addEventListener("click", () => {
            const slide = slides.find(s => s.id === activeSlideId);
            if (!slide) return;
            slide.mapaImagem = "";
            if (inputMapaImagemUrl) inputMapaImagemUrl.value = "";
            renderSlideMap(slide);
            updateActiveThumbnail();
        });
    }

    const btnUsarMapaBarueri = document.getElementById("btnUsarMapaBarueriPadrao");
    if (btnUsarMapaBarueri) {
        btnUsarMapaBarueri.addEventListener("click", () => {
            const slide = slides.find(s => s.id === activeSlideId);
            if (!slide) return;
            slide.mapaModo = "imagem";
            slide.mapaImagem = "/static/img/mapa-barueri.jpeg";
            if (inputMapaImagemUrl) inputMapaImagemUrl.value = slide.mapaImagem;
            renderSlideMap(slide);
            updateActiveThumbnail();
        });
    }

    const chkMapaTelaCheia = document.getElementById("chkMapaTelaCheia");
    if (chkMapaTelaCheia) {
        chkMapaTelaCheia.addEventListener("change", (e) => {
            const slide = slides.find(s => s.id === activeSlideId);
            if (!slide) return;
            slide.mapaTelaCheia = !!e.target.checked;
            renderSlideMap(slide);
            applySlideGridPositions(slide);
            updateActiveThumbnail();
        });
    }

    // 7. Vídeo: Tela Cheia 16:9 vs Depoimento Vertical Smartphone 9:16 vs Com Rodapé Institucional
    document.querySelectorAll(".video-layout-btn").forEach(btn => {
        btn.addEventListener("click", () => {
            const slide = slides.find(s => s.id === activeSlideId);
            if (!slide) return;
            slide.videoLayout = btn.dataset.videoLayout || "fullscreen";
            renderSlideVideo(slide);
            updatePreviewMedia();
            updatePreviewTexts();
            updateSlotsVisibility();
            updateActiveThumbnail();
        });
    });

    // 8. Encerramento: Nome, Cargo e Auto-preenchimento
    const inputEncNome = document.getElementById("inputEncNome");
    const inputEncCargo = document.getElementById("inputEncCargo");
    if (inputEncNome) {
        inputEncNome.addEventListener("input", (e) => {
            const slide = slides.find(s => s.id === activeSlideId);
            if (!slide) return;
            slide.encNome = e.target.value;
            syncEncerramentoSpeaker(slide);
        });
    }
    if (inputEncCargo) {
        inputEncCargo.addEventListener("input", (e) => {
            const slide = slides.find(s => s.id === activeSlideId);
            if (!slide) return;
            slide.encCargo = e.target.value;
            syncEncerramentoSpeaker(slide);
        });
    }
    const btnAutoPreencherEnc = document.getElementById("btnAutoPreencherEnc");
    if (btnAutoPreencherEnc) {
        btnAutoPreencherEnc.addEventListener("click", () => {
            const slide = slides.find(s => s.id === activeSlideId);
            if (!slide) return;
            const slideApres = slides.find(s => s.template === "apresentador");
            if (slideApres && (slideApres.titulo || slideApres.apresCargo)) {
                slide.encNome = slideApres.titulo || usuarioAtual.nome || "";
                slide.encCargo = [slideApres.apresCargo, slideApres.apresSecretaria].filter(Boolean).join(" • ") || usuarioAtual.cargo || "";
            } else {
                slide.encNome = usuarioAtual.nome || "Equipe Prefeitura de Barueri";
                slide.encCargo = usuarioAtual.cargo || "Secretaria de Inovação e Tecnologia (SIT)";
            }
            if (usuarioAtual.email && (!slide.encEmail || slide.encEmail === "contato@barueri.sp.gov.br")) {
                slide.encEmail = usuarioAtual.email;
                if (inputEncEmail) inputEncEmail.value = slide.encEmail;
                if (previewEncEmail) previewEncEmail.textContent = slide.encEmail;
            }
            syncEncerramentoSpeaker(slide);
            mostrarToastNotificacao("Dados do palestrante preenchidos automaticamente!", "#0052ff");
        });
    }

    // 9. Alinhamento Global de Texto & Filtro de Fundo
    document.querySelectorAll("#groupAlinhamentoTexto .btn-align-opt").forEach(btn => {
        btn.addEventListener("click", () => {
            const slide = slides.find(s => s.id === activeSlideId);
            if (!slide) return;
            slide.alinhamentoTexto = btn.dataset.align || "left";
            syncGlobalAlignAndFilterUI(slide);
            updatePreviewTexts();
            if (slide.template === "capa") syncCapaExtras(slide);
            updateActiveThumbnail();
        });
    });

    const selectFiltroFundo = document.getElementById("selectFiltroFundo");
    if (selectFiltroFundo) {
        selectFiltroFundo.addEventListener("change", (e) => {
            const slide = slides.find(s => s.id === activeSlideId);
            if (!slide) return;
            slide.filtroFundo = e.target.value || "nenhum";
            updatePreviewMedia();
            updatePreviewTexts();
            updateSlotsVisibility();
            updateActiveThumbnail();
        });
    }

    // 10. Botão Sincronizar Projetos CIT (PROJ-URG-03)
    const btnSincronizarProjetos = document.getElementById("btnSincronizarProjetos");
    if (btnSincronizarProjetos) {
        btnSincronizarProjetos.addEventListener("click", async () => {
            const projetoIds = [...new Set(
                slides
                    .map(s => Number(s.projeto_origem_id || 0))
                    .filter(id => id > 0)
            )];

            if (projetoIds.length === 0) {
                await window.cbAlert(
                    "Nenhum slide desta apresentação está vinculado a um Projeto oficial da SIT. Utilize o botão 'Banco de Slides & Kits SIT' para importar slides sincronizáveis.",
                    { titulo: "Sincronizar Projetos SIT", tipo: "info" }
                );
                return;
            }

            const confirmado = await window.cbConfirm(
                `Deseja sincronizar os slides vinculados a ${projetoIds.length} projeto(s) oficial(is) da SIT com a versão mais recente do catálogo?`,
                {
                    titulo: "Sincronizar Projetos SIT",
                    confirmarTexto: "Sincronizar Agora",
                    cancelarTexto: "Cancelar"
                }
            );
            if (!confirmado) return;

            const origHtml = btnSincronizarProjetos.innerHTML;
            btnSincronizarProjetos.disabled = true;
            btnSincronizarProjetos.innerHTML = '<i class="bi bi-arrow-repeat"></i><span>Sincronizando...</span>';

            try {
                const resp = await fetch(syncUrl, {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ projeto_ids: projetoIds })
                });
                const data = await resp.json();
                if (!resp.ok || data.status !== "sucesso") {
                    await window.cbAlert(data.mensagem || "Não foi possível sincronizar os projetos.", { tipo: "error" });
                    return;
                }

                const kits = data.kits || {};
                let atualizados = 0;

                slides.forEach((sl, idx) => {
                    const pid = String(sl.projeto_origem_id || "");
                    if (!pid || !kits[pid] || !Array.isArray(kits[pid].slides)) return;
                    const mestres = kits[pid].slides;
                    if (!mestres.length) return;

                    const ordemAlvo = Number(sl.projeto_origem_ordem || 0);
                    let mestre = null;
                    if (ordemAlvo > 0 && mestres[ordemAlvo - 1]) {
                        mestre = mestres[ordemAlvo - 1];
                    } else {
                        mestre = mestres.find(m => m.template === sl.template) || mestres[0];
                    }
                    if (!mestre) return;

                    const localId = sl.id;
                    slides[idx] = {
                        ...sl,
                        ...JSON.parse(JSON.stringify(mestre)),
                        id: localId,
                        projeto_origem_id: Number(pid),
                        projeto_origem_nome: kits[pid].nome || sl.projeto_origem_nome || "",
                        projeto_origem_ordem: ordemAlvo || mestre.projeto_origem_ordem || 1
                    };
                    atualizados++;
                });

                renderThumbnails();
                renderActiveSlide();
                if (typeof window.__cbCaptureHistory === "function") {
                    window.__cbCaptureHistory(true);
                }
                const syncBadgeDone = document.getElementById("syncPendingBadge");
                if (syncBadgeDone) {
                    syncBadgeDone.style.display = "none";
                    syncBadgeDone.textContent = "";
                }
                btnSincronizarProjetos.classList.remove("has-updates");
                if (typeof window.cbToast === "function") {
                    window.cbToast(`${atualizados} slide(s) sincronizado(s) com o catálogo oficial da SIT!`, "success");
                } else {
                    mostrarToastNotificacao(`${atualizados} slide(s) sincronizado(s) com sucesso!`);
                }
            } catch (err) {
                console.error("Erro ao sincronizar projetos CIT:", err);
                await window.cbAlert("Erro de comunicação ao sincronizar projetos com o servidor.", { tipo: "error" });
            } finally {
                btnSincronizarProjetos.disabled = false;
                btnSincronizarProjetos.innerHTML = origHtml;
            }
        });
    }

    window.removerPinDoMapa = removerPinDoMapa;
    window.focarPinNoMapa = focarPinNoMapa;

    // --- INICIALIZAÇÃO DE DADOS DINÂMICOS DO BANCO ---
    popularSelectsIndicadores();
    carregarIndicadoresDoBanco();
    carregarOdsDoBanco();

    renderThumbnails();
    renderActiveSlide();

    // =========================================================================
    // FLUXO PROFISSIONAL DO EDITOR: UNDO/REDO, CTRL+S, ESTADO SUJO (BEFOREUNLOAD)
    // =========================================================================
    const MAX_HISTORY = 40;
    const btnUndo = document.getElementById("btnUndo");
    const btnRedo = document.getElementById("btnRedo");
    const editorDirtyBadge = document.getElementById("editorDirtyBadge");
    let historyStack = [];
    let historyIndex = -1;
    let isRestoringHistory = false;
    let historyDebounceTimer = null;
    let lastSavedSnapshot = "";
    let isEditorDirty = false;

    function buildEditorSnapshot() {
        const titleEl = document.getElementById("displayApresentacaoTitulo");
        return JSON.stringify({
            titulo: titleEl ? (titleEl.value || "") : "",
            activeSlideId: activeSlideId,
            slides: slides
        });
    }

    function setEditorDirty(dirty) {
        isEditorDirty = Boolean(dirty);
        if (editorDirtyBadge) {
            editorDirtyBadge.style.display = isEditorDirty ? "inline-flex" : "none";
        }
    }

    function updateHistoryButtons() {
        if (btnUndo) btnUndo.disabled = historyIndex <= 0;
        if (btnRedo) btnRedo.disabled = historyIndex < 0 || historyIndex >= historyStack.length - 1;
    }

    function captureHistorySnapshot(immediate = false) {
        if (isRestoringHistory) return;
        const doCapture = () => {
            if (isRestoringHistory) return;
            const snap = buildEditorSnapshot();
            if (historyIndex >= 0 && historyStack[historyIndex] === snap) {
                setEditorDirty(snap !== lastSavedSnapshot);
                return;
            }
            if (historyIndex < historyStack.length - 1) {
                historyStack = historyStack.slice(0, historyIndex + 1);
            }
            historyStack.push(snap);
            if (historyStack.length > MAX_HISTORY) {
                historyStack.shift();
            }
            historyIndex = historyStack.length - 1;
            updateHistoryButtons();
            setEditorDirty(snap !== lastSavedSnapshot);
        };

        if (historyDebounceTimer) clearTimeout(historyDebounceTimer);
        if (immediate) {
            doCapture();
        } else {
            historyDebounceTimer = setTimeout(doCapture, 350);
        }
    }

    function restoreHistoryIndex(targetIndex) {
        if (targetIndex < 0 || targetIndex >= historyStack.length) return;
        isRestoringHistory = true;
        try {
            const parsed = JSON.parse(historyStack[targetIndex]);
            historyIndex = targetIndex;
            slides.length = 0;
            (parsed.slides || []).forEach(s => slides.push(s));
            activeSlideId = parsed.activeSlideId || (slides[0] ? slides[0].id : 1);
            const titleEl = document.getElementById("displayApresentacaoTitulo");
            if (titleEl && typeof parsed.titulo === "string") {
                titleEl.value = parsed.titulo;
                if (inputSaveNome) inputSaveNome.value = parsed.titulo;
            }
            renderThumbnails();
            renderActiveSlide();
            updateHistoryButtons();
            setEditorDirty(historyStack[historyIndex] !== lastSavedSnapshot);
        } catch (err) {
            console.error("Erro ao restaurar histórico do editor:", err);
        } finally {
            isRestoringHistory = false;
        }
    }

    window.__cbCaptureHistory = captureHistorySnapshot;
    window.__cbMarkSaved = () => {
        const snap = buildEditorSnapshot();
        lastSavedSnapshot = snap;
        if (historyIndex < 0 || historyStack[historyIndex] !== snap) {
            captureHistorySnapshot(true);
        }
        setEditorDirty(false);
    };

    // Snapshot inicial limpo após renderização inicial
    lastSavedSnapshot = buildEditorSnapshot();
    historyStack = [lastSavedSnapshot];
    historyIndex = 0;
    updateHistoryButtons();
    setEditorDirty(false);

    // Captura alterações de formulário e cliques estruturais no editor
    const configPanelEl = document.querySelector(".slide-config-panel");
    if (configPanelEl) {
        configPanelEl.addEventListener("input", () => captureHistorySnapshot(false));
        configPanelEl.addEventListener("change", () => captureHistorySnapshot(true));
        configPanelEl.addEventListener("click", (e) => {
            if (e.target.closest("button:not(.config-accordion-trigger)")) {
                setTimeout(() => captureHistorySnapshot(true), 60);
            }
        });
    }
    const navPanelEl = document.querySelector(".slides-nav-panel");
    if (navPanelEl) {
        navPanelEl.addEventListener("click", (e) => {
            if (e.target.closest("#btnNovoSlide")) {
                setTimeout(() => captureHistorySnapshot(true), 60);
            }
        });
    }
    const ctxMenuEl = document.getElementById("slideContextMenu");
    if (ctxMenuEl) {
        ctxMenuEl.addEventListener("click", () => {
            setTimeout(() => captureHistorySnapshot(true), 80);
        });
    }
    if (displayTituloInput) {
        displayTituloInput.addEventListener("input", () => captureHistorySnapshot(false));
    }

    if (btnUndo) {
        btnUndo.addEventListener("click", () => {
            if (historyIndex > 0) restoreHistoryIndex(historyIndex - 1);
        });
    }
    if (btnRedo) {
        btnRedo.addEventListener("click", () => {
            if (historyIndex < historyStack.length - 1) restoreHistoryIndex(historyIndex + 1);
        });
    }

    // Salvamento rápido via Ctrl+S / Cmd+S (sem abrir modal se já tiver ID salvo)
    async function executarSalvamentoRapido() {
        if (modoEditor === "projeto_kit") {
            if (btnSalvar) btnSalvar.click();
            return;
        }
        if (window.apresentacaoId && btnConfirmSave) {
            const titleEl = document.getElementById("displayApresentacaoTitulo");
            const currentTitle = titleEl ? (titleEl.value || "").trim() : "";
            if (inputSaveNome) inputSaveNome.value = currentTitle || (slides[0]?.titulo || "Apresentação sem título");
            if (window.projetoId && selectSaveProjeto) selectSaveProjeto.value = window.projetoId;
            btnConfirmSave.click();
        } else if (btnSalvar) {
            btnSalvar.click();
        }
    }

    // Atalhos globais do editor: Ctrl+S, Ctrl+Z, Ctrl+Y / Ctrl+Shift+Z
    document.addEventListener("keydown", (e) => {
        if (previewModal && previewModal.style.display === "flex") return;
        const mod = e.ctrlKey || e.metaKey;
        if (!mod) return;

        const key = (e.key || "").toLowerCase();
        if (key === "s") {
            e.preventDefault();
            executarSalvamentoRapido();
            return;
        }

        const tag = (document.activeElement?.tagName || "").toLowerCase();
        const isTypingField = tag === "input" || tag === "textarea" || document.activeElement?.isContentEditable;
        if (key === "z" && !e.shiftKey) {
            if (isTypingField) return;
            e.preventDefault();
            if (historyIndex > 0) restoreHistoryIndex(historyIndex - 1);
        } else if (key === "y" || (key === "z" && e.shiftKey)) {
            if (isTypingField) return;
            e.preventDefault();
            if (historyIndex < historyStack.length - 1) restoreHistoryIndex(historyIndex + 1);
        }
    });

    // Aviso de proteção ao tentar sair da página com alterações não salvas
    window.addEventListener("beforeunload", (e) => {
        if (isEditorDirty) {
            e.preventDefault();
            e.returnValue = "";
        }
    });

    // =========================================================================
    // SELO AUTOMÁTICO DE PROJETO CIT DESATUALIZADO NO EDITOR
    // =========================================================================
    async function verificarAtualizacoesProjetosCit() {
        if (modoEditor === "projeto_kit" || !btnSincronizarProjetos) return;
        const syncBadge = document.getElementById("syncPendingBadge");
        const projetoIds = [...new Set(
            slides
                .map(s => Number(s.projeto_origem_id || 0))
                .filter(id => id > 0)
        )];
        if (!projetoIds.length) {
            btnSincronizarProjetos.classList.remove("has-updates");
            if (syncBadge) syncBadge.style.display = "none";
            return;
        }

        try {
            const resp = await fetch(syncUrl, {
                method: "POST",
                headers: { "Content-Type": "application/json", "X-Requested-With": "XMLHttpRequest" },
                body: JSON.stringify({ projeto_ids: projetoIds })
            });
            if (!resp.ok) return;
            const data = await resp.json();
            if (data.status !== "sucesso" || !data.kits) return;

            const projetosDesatualizados = new Set();
            const normTxt = (v) => String(v || "").trim().replace(/\s+/g, " ");

            slides.forEach(sl => {
                const pid = String(sl.projeto_origem_id || "");
                const kit = pid ? data.kits[pid] : null;
                if (!kit || !Array.isArray(kit.slides) || !kit.slides.length) return;
                const ordemAlvo = Number(sl.projeto_origem_ordem || 0);
                const mestre = (ordemAlvo > 0 && kit.slides[ordemAlvo - 1])
                    ? kit.slides[ordemAlvo - 1]
                    : (kit.slides.find(m => m.template === sl.template) || kit.slides[0]);
                if (!mestre) return;

                const camposComparar = [
                    "titulo", "subtitulo", "capaKicker", "capaDestaque", "capaDivisorIcone",
                    "itLayout", "itFaixaCor", "itFaixaImg", "pilar_1_titulo", "pilar_2_titulo",
                    "pilar_3_titulo", "bgCapa", "imgTexto",
                    "chartNota", "chartUnidade", "chartCor", "chartType", "chartFonte",
                    "mapaImagem", "videoLayout"
                ];
                const mudouTexto = camposComparar.some(k => normTxt(sl[k]) !== normTxt(mestre[k]));
                const mudouBoolM4 = ((sl.chartMostrarValores !== false) !== (mestre.chartMostrarValores !== false))
                    || (Boolean(sl.chartMulticor) !== Boolean(mestre.chartMulticor))
                    || (Boolean(sl.mapaTelaCheia) !== Boolean(mestre.mapaTelaCheia));
                const mudouChartMan = JSON.stringify(sl.chartDadosManuais || null) !== JSON.stringify(mestre.chartDadosManuais || null);
                const mudouInd = JSON.stringify(sl.indicadores || []) !== JSON.stringify(mestre.indicadores || []);
                if (mudouTexto || mudouBoolM4 || mudouChartMan || mudouInd) {
                    projetosDesatualizados.add(kit.nome || `Projeto #${pid}`);
                }
            });

            if (projetosDesatualizados.size > 0) {
                btnSincronizarProjetos.classList.add("has-updates");
                const listaNomes = Array.from(projetosDesatualizados).join(", ");
                btnSincronizarProjetos.title = `${projetosDesatualizados.size} projeto(s) SIT com versão mais recente no catálogo (${listaNomes}) — clique para sincronizar`;
                if (syncBadge) {
                    syncBadge.textContent = String(projetosDesatualizados.size);
                    syncBadge.style.display = "inline-flex";
                }
            } else {
                btnSincronizarProjetos.classList.remove("has-updates");
                if (syncBadge) syncBadge.style.display = "none";
            }
        } catch (err) {
            // Silencioso para não incomodar na abertura do editor
            console.debug("Verificação de atualizações CIT ignorada:", err);
        }
    }

    setTimeout(verificarAtualizacoesProjetosCit, 600);

    // =========================================================================
    // EXPORTAÇÃO DIRETA PARA PDF 16:9 FIEL (TODOS OS SLIDES + CHART.JS HD)
    // =========================================================================
    const btnExportarPdf = document.getElementById("btnExportarPdf");
    if (btnExportarPdf) {
        const aguardarMs = (ms) => new Promise(resolve => setTimeout(resolve, ms));

        btnExportarPdf.addEventListener("click", async () => {
            if (!slides.length || !activeSlideSurface) return;
            const origHtml = btnExportarPdf.innerHTML;
            btnExportarPdf.disabled = true;
            btnExportarPdf.innerHTML = `<i class="bi bi-hourglass-split"></i><span>Preparando...</span>`;

            const originalActiveId = activeSlideId;
            let printDeck = document.getElementById("pdfPrintDeck");
            if (!printDeck) {
                printDeck = document.createElement("div");
                printDeck.id = "pdfPrintDeck";
                document.body.appendChild(printDeck);
            }
            printDeck.innerHTML = "";

            try {
                for (let i = 0; i < slides.length; i++) {
                    const s = slides[i];
                    activeSlideId = s.id;
                    renderActiveSlide();

                    // Aguarda renderização de Chart.js / Leaflet / imagens
                    const delay = s.template === "grafico" ? 320 : (s.template === "mapa" ? 380 : 70);
                    await aguardarMs(delay);

                    const origCanvases = Array.from(activeSlideSurface.querySelectorAll("canvas"));
                    const canvasSnapshots = origCanvases.map(c => {
                        try {
                            return c.width > 0 && c.height > 0 ? c.toDataURL("image/png", 1.0) : null;
                        } catch (e) {
                            return null;
                        }
                    });

                    const clone = activeSlideSurface.cloneNode(true);
                    const cloneCanvases = Array.from(clone.querySelectorAll("canvas"));
                    cloneCanvases.forEach((cc, idx) => {
                        const dataUrl = canvasSnapshots[idx];
                        if (dataUrl) {
                            const img = document.createElement("img");
                            img.src = dataUrl;
                            img.alt = "Gráfico do Slide";
                            img.style.width = "100%";
                            img.style.height = "100%";
                            img.style.objectFit = "contain";
                            img.style.display = "block";
                            cc.replaceWith(img);
                        }
                    });

                    // Evita colisão de IDs no documento durante a impressão
                    clone.removeAttribute("id");
                    clone.querySelectorAll("[id]").forEach(el => el.removeAttribute("id"));

                    const page = document.createElement("div");
                    page.className = "pdf-print-page";
                    page.appendChild(clone);
                    printDeck.appendChild(page);
                }

                // Restaura o slide que o usuário estava editando
                activeSlideId = originalActiveId;
                renderActiveSlide();

                const limparPosImpressao = () => {
                    document.body.classList.remove("cb-printing-pdf");
                    if (printDeck) printDeck.innerHTML = "";
                    window.removeEventListener("afterprint", limparPosImpressao);
                };
                window.addEventListener("afterprint", limparPosImpressao);

                document.body.classList.add("cb-printing-pdf");
                await aguardarMs(120);
                window.print();
                // Fallback caso o navegador não dispare afterprint (ex: headless)
                setTimeout(() => {
                    if (document.body.classList.contains("cb-printing-pdf")) {
                        limparPosImpressao();
                    }
                }, 4000);
            } catch (err) {
                console.error("Erro ao preparar exportação PDF:", err);
                document.body.classList.remove("cb-printing-pdf");
                if (typeof window.cbAlert === "function") {
                    await window.cbAlert("Não foi possível preparar a exportação em PDF.", { tipo: "error" });
                }
            } finally {
                btnExportarPdf.disabled = false;
                btnExportarPdf.innerHTML = origHtml;
            }
        });
    }
});
