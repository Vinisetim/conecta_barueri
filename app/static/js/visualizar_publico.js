/**
 * Conecta Barueri - Modo Apresentação Unificado (Link de Compartilhamento & Visualizar Projeto/Apresentação)
 * Fidelidade visual e geométrica 100% idêntica ao Visualizar do Editor (criar-apresentacao.js).
 * Suporta F11 automático, 100vw x 100dvh sem cortar elementos, OpenStreetMap, Chart.js, ODS oficiais e QR Code.
 */

document.addEventListener("DOMContentLoaded", () => {
    const ODS_OPTIONS = {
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

    const POPUP_CHART_INDICADORES = {
        saude: { label: "Atendimentos Médicos", color: "#ef4444", data: [6420, 6800, 7150, 7400, 7900, 8735] },
        seguranca: { label: "Ocorrências Solucionadas", color: "#3b82f6", data: [890, 940, 980, 1050, 1140, 1243] },
        educacao: { label: "Alunos Matriculados", color: "#8b5cf6", data: [3100, 3250, 3400, 3600, 3750, 3890] },
        mobilidade: { label: "Passageiros Transportados (mil)", color: "#f59e0b", data: [9800, 10400, 11200, 11800, 12100, 12430] },
        "meio-ambiente": { label: "Índice de Coleta Seletiva (%)", color: "#10b981", data: [82, 85, 88, 90, 92, 94.3] },
        social: { label: "Famílias Assistidas", color: "#ec4899", data: [1750, 1860, 1980, 2100, 2240, 2341] }
    };

    // --- DADOS DOS SLIDES VINDOS DO SERVIDOR ---
    const slides = Array.isArray(window.SLIDES_DADOS) ? window.SLIDES_DADOS : [];
    let currentIndex = 0;

    if (slides.length === 0) {
        slides.push({
            id: 1,
            template: "capa",
            titulo: window.APRESENTACAO_NOME || "Apresentação Barueri",
            subtitulo: "Apresentação Executiva - Indicadores Municipais",
            corFundo: "#ffffff",
            corTitulo: "#0f172a",
            corSubtitulo: "#64748b",
            tamanhoTitulo: 4.0,
            tamanhoSubtitulo: 1.8,
            logos: ["barueri"],
            ods: true,
            odsNums: ["11"],
            qr: false
        });
    }

    // --- ELEMENTOS DO DOM ---
    const previewModal = document.getElementById("previewModal");
    const activeSlideSurface = document.getElementById("activeSlideSurface");

    const layoutCapa = activeSlideSurface ? activeSlideSurface.querySelector(".layout-capa") : null;
    const layoutModulosPilares = activeSlideSurface ? activeSlideSurface.querySelector(".layout-modulos-pilares") : null;
    const layoutIndicadores = activeSlideSurface ? activeSlideSurface.querySelector(".layout-indicadores") : null;
    const layoutGrafico = activeSlideSurface ? activeSlideSurface.querySelector(".layout-grafico") : null;
    const layoutImgTexto = activeSlideSurface ? activeSlideSurface.querySelector(".layout-imagem-texto") : null;
    const layoutMapa = activeSlideSurface ? activeSlideSurface.querySelector(".layout-mapa") : null;
    const layoutPremiosMarcos = activeSlideSurface ? activeSlideSurface.querySelector(".layout-premios-marcos") : null;
    const layoutApresentador = activeSlideSurface ? activeSlideSurface.querySelector(".layout-apresentador") : null;
    const layoutEncerramento = activeSlideSurface ? activeSlideSurface.querySelector(".layout-encerramento") : null;
    const layoutVideo = activeSlideSurface ? activeSlideSurface.querySelector(".layout-video") : null;

    const slotODS = document.getElementById("slotODS");
    const slotQRCode = document.getElementById("slotQRCode");

    let slideMapInstance = null;
    let slideMapMarkers = [];
    let slideChartInstance = null;

    const INDICADORES_FALLBACK = [
        { id: 1, id_padrao: 1, nome: "Processos 100% Digitais (Barueri Sem Papel)", valor: "98.4 %", unidade_medida: "%", icone: "bi-cpu", cor: "#0052ff", historico: [{ periodo: "2020", valor: 34.0 }, { periodo: "2021", valor: 61.5 }, { periodo: "2022", valor: 82.0 }, { periodo: "2023", valor: 94.2 }, { periodo: "2024", valor: 98.4 }] },
        { id: 2, id_padrao: 2, nome: "Pontos de Conexão Wi-Fi Gratuita nos Bairros", valor: "185 pontos", unidade_medida: "pontos", icone: "bi-wifi", cor: "#10b981", historico: [{ periodo: "2020", valor: 45 }, { periodo: "2021", valor: 80 }, { periodo: "2022", valor: 120 }, { periodo: "2023", valor: 160 }, { periodo: "2024", valor: 185 }] },
        { id: 3, id_padrao: 3, nome: "Consultas Médicas Realizadas na Rede Básica", valor: "2.45 milhões", unidade_medida: "milhões", icone: "bi-heart-pulse", cor: "#3b82f6", historico: [{ periodo: "2020", valor: 1.8 }, { periodo: "2021", valor: 1.95 }, { periodo: "2022", valor: 2.15 }, { periodo: "2023", valor: 2.38 }, { periodo: "2024", valor: 2.45 }] },
        { id: 4, id_padrao: 4, nome: "Índice de Cobertura Vacinal Pediátrica", valor: "96.8 %", unidade_medida: "%", icone: "bi-shield-check", cor: "#a855f7", historico: [{ periodo: "2020", valor: 88.5 }, { periodo: "2021", valor: 91.2 }, { periodo: "2022", valor: 93.7 }, { periodo: "2023", valor: 95.4 }, { periodo: "2024", valor: 96.8 }] }
    ];

    let catalogoIndicadores = INDICADORES_FALLBACK;
    fetch("/apresentacao/api/indicadores")
        .then(res => res.json())
        .then(data => {
            if (Array.isArray(data) && data.length > 0) {
                catalogoIndicadores = data;
                const cur = slides[currentIndex];
                if (cur && cur.template === "grafico") renderSlideChart(cur);
            }
        })
        .catch(() => {});

    fetch("/apresentacao/api/ods")
        .then(res => res.ok ? res.json() : null)
        .then(data => {
            if (Array.isArray(data)) {
                data.forEach(item => {
                    const key = String(item.numero || item.id || "");
                    if (key && ODS_OPTIONS[key]) {
                        ODS_OPTIONS[key].label = item.titulo || ODS_OPTIONS[key].label;
                        if (item.cor_hex) ODS_OPTIONS[key].color = item.cor_hex;
                    }
                });
            }
        })
        .catch(() => {});

    function escapeHtml(text) {
        if (!text) return "";
        return String(text)
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#039;");
    }

    function isDarkHexPublic(hex) {
        if (!hex || typeof hex !== "string") return false;
        const clean = hex.trim().replace("#", "");
        if (clean.length !== 3 && clean.length !== 6) return false;
        const full = clean.length === 3 ? clean.split("").map(c => c + c).join("") : clean;
        const r = parseInt(full.slice(0, 2), 16);
        const g = parseInt(full.slice(2, 4), 16);
        const b = parseInt(full.slice(4, 6), 16);
        if (isNaN(r) || isNaN(g) || isNaN(b)) return false;
        return ((0.299 * r + 0.587 * g + 0.114 * b) / 255) < 0.45;
    }

    // --- RENDERIZADOR DO SLIDE ATIVO (100% FIEL AO EDITOR) ---
    function renderActiveSlide() {
        if (!activeSlideSurface || slides.length === 0) return;

        const slide = slides[currentIndex] || slides[0];
        const tpl = slide.template || "capa";

        // 1. Classe da superfície
        activeSlideSurface.className = `slide-surface template-${tpl}`;

        // 2. Ocultar todos os layouts
        if (layoutCapa) layoutCapa.style.display = "none";
        if (layoutModulosPilares) layoutModulosPilares.style.display = "none";
        if (layoutIndicadores) layoutIndicadores.style.display = "none";
        if (layoutGrafico) layoutGrafico.style.display = "none";
        if (layoutImgTexto) layoutImgTexto.style.display = "none";
        if (layoutMapa) layoutMapa.style.display = "none";
        if (layoutPremiosMarcos) layoutPremiosMarcos.style.display = "none";
        if (layoutApresentador) layoutApresentador.style.display = "none";
        if (layoutEncerramento) layoutEncerramento.style.display = "none";
        if (layoutVideo) layoutVideo.style.display = "none";

        if (tpl !== "video") {
            const vWrap = document.getElementById("videoPlayerWrapper");
            if (vWrap) vWrap.innerHTML = "";
        }
        if (tpl !== "imagem_texto") {
            const itVWrap = document.getElementById("itVideoWrapper");
            if (itVWrap) {
                itVWrap.innerHTML = "";
                itVWrap.style.display = "none";
            }
        }

        // 3. Cor/Imagem de fundo em camada dedicada (#slideBgLayer) + Filtro (#slideBgOverlay) — idêntico a updatePreviewMedia()
        const slideBgLayer = document.getElementById("slideBgLayer");
        const bgImgUrl = slide.bgGeral || slide.bgCapa || "";
        const filtroFundo = slide.filtroFundo || "nenhum";
        activeSlideSurface.dataset.filtroFundo = filtroFundo;
        activeSlideSurface.style.backgroundImage = "";
        activeSlideSurface.style.background = "";
        activeSlideSurface.style.backgroundColor = slide.corFundo || "#ffffff";

        if (tpl === "video") {
            activeSlideSurface.style.backgroundColor = "#000000";
            if (slideBgLayer) { slideBgLayer.style.backgroundImage = ""; slideBgLayer.style.opacity = "0"; }
        } else if (bgImgUrl) {
            if (slideBgLayer) {
                slideBgLayer.style.backgroundImage = `url('${bgImgUrl}')`;
                slideBgLayer.style.opacity = "1";
            } else {
                activeSlideSurface.style.backgroundImage = `url('${bgImgUrl}')`;
                activeSlideSurface.style.backgroundSize = "cover";
                activeSlideSurface.style.backgroundPosition = "center";
            }
        } else {
            if (slideBgLayer) { slideBgLayer.style.backgroundImage = ""; slideBgLayer.style.opacity = "0"; }
        }

        const isDarkSurface = isDarkHexPublic(slide.corFundo)
            || (!!bgImgUrl && filtroFundo !== "nenhum" && filtroFundo !== "borrar")
            || filtroFundo === "escurecer_75"
            || filtroFundo === "escurecer_50"
            || filtroFundo === "escurecer_borrar";
        activeSlideSurface.classList.toggle("is-dark-bg", isDarkSurface);

        // 4. Exibir layout ativo e renderizar conteúdo específico
        if (tpl === "capa") {
            if (layoutCapa) {
                layoutCapa.style.display = "block";
                renderSlideCapa(slide);
            }
        } else if (tpl === "modulos_pilares") {
            if (layoutModulosPilares) {
                layoutModulosPilares.style.display = "flex";
                renderSlideModulosPilares(slide);
            }
        } else if (tpl === "indicadores") {
            if (layoutIndicadores) {
                layoutIndicadores.style.display = "flex";
                renderSlideIndicadores(slide);
            }
        } else if (tpl === "grafico") {
            if (layoutGrafico) {
                layoutGrafico.style.display = "flex";
                renderSlideChart(slide);
            }
        } else if (tpl === "imagem_texto") {
            if (layoutImgTexto) {
                layoutImgTexto.style.display = "flex";
                renderSlideImagemTexto(slide);
            }
        } else if (tpl === "mapa") {
            if (layoutMapa) {
                layoutMapa.style.display = "flex";
                renderSlideMap(slide);
            }
        } else if (tpl === "premios_marcos") {
            if (layoutPremiosMarcos) {
                layoutPremiosMarcos.style.display = "flex";
                renderSlidePremiosMarcos(slide);
            }
        } else if (tpl === "apresentador") {
            if (layoutApresentador) {
                layoutApresentador.style.display = "flex";
                renderSlideApresentador(slide);
            }
        } else if (tpl === "encerramento") {
            if (layoutEncerramento) {
                layoutEncerramento.style.display = "flex";
                renderSlideEncerramento(slide);
            }
        } else if (tpl === "video") {
            if (layoutVideo) {
                layoutVideo.style.display = "block";
                renderSlideVideo(slide);
            }
        }

        // 5. Atualizar Textos Gerais (idêntico a updatePreviewTexts() do editor)
        const rawTitulo = (slide.titulo || "").trim();
        const videoTitleOverlay = document.getElementById("videoTitleOverlay");
        if (videoTitleOverlay) {
            videoTitleOverlay.style.display = (tpl === "video" && rawTitulo) ? "flex" : "none";
        }
        const alinhamento = slide.alinhamentoTexto || "";
        const isDivisorCapa = (tpl === "capa" && slide.capaTipo === "divisor");

        activeSlideSurface.querySelectorAll(".preview-titulo").forEach(el => {
            if (el.classList.contains("video-title-text")) {
                el.textContent = rawTitulo;
                const corPadraoEscura = !slide.corTitulo || ["#0f172a", "#0f2454"].includes(String(slide.corTitulo).toLowerCase());
                const corVideoTit = corPadraoEscura ? "#ffffff" : slide.corTitulo;
                el.style.setProperty("color", corVideoTit, "important");
                if (slide.tamanhoTitulo) el.style.setProperty("font-size", `${Math.max(parseFloat(slide.tamanhoTitulo) || 4.8, 2.2)}cqw`, "important");
            } else {
                const isPrem = tpl === "premios_marcos";
                const isApres = tpl === "apresentador";
                const temTitulo = Boolean(rawTitulo);
                el.textContent = temTitulo ? slide.titulo : "Título";
                el.style.opacity = (isApres && !temTitulo) ? "0.42" : "";
                let corTit = slide.corTitulo;
                if (isPrem && (!corTit || corTit === "#0f172a")) corTit = "#ffffff";
                if (isApres && (!corTit || corTit === "#0f172a")) corTit = "#38b6d8";
                let tamTit = slide.tamanhoTitulo;
                if (isPrem && (!tamTit || Number(tamTit) === 4.0)) tamTit = 3.4;
                if (isApres && (!tamTit || Number(tamTit) === 4.0)) tamTit = 3.1;
                if (corTit) el.style.setProperty("color", corTit, "important");
                if (tamTit) el.style.setProperty("font-size", `${tamTit}cqw`, "important");
                el.style.textAlign = (alinhamento && !isDivisorCapa) ? alinhamento : "";
            }
        });

        activeSlideSurface.querySelectorAll(".preview-subtitulo").forEach(el => {
            const isPrem = tpl === "premios_marcos";
            const isApres = tpl === "apresentador";
            const temSub = Boolean((slide.subtitulo || "").trim());
            el.textContent = temSub ? slide.subtitulo : "Subtítulo";
            el.style.opacity = (isApres && !temSub) ? "0.45" : "";
            let corSub = slide.corSubtitulo;
            if (isPrem && (!corSub || corSub === "#64748b")) corSub = "#cbd5e1";
            if (isApres && (!corSub || corSub === "#64748b")) corSub = "#475569";
            let tamSub = slide.tamanhoSubtitulo;
            if (isPrem && (!tamSub || Number(tamSub) === 1.8)) tamSub = 1.25;
            if (isApres && (!tamSub || Number(tamSub) === 1.8)) tamSub = 1.15;
            if (corSub) el.style.setProperty("color", corSub, "important");
            if (tamSub) el.style.setProperty("font-size", `${tamSub}cqw`, "important");
            el.style.textAlign = (alinhamento && !isDivisorCapa) ? alinhamento : "";
        });

        // 6. Atualizar Slots Globais (Logos, ODS & QR Code) + Posicionamento em Grid
        renderSlideSlots(slide);
        applySlideGridPositions(slide);
    }

    // --- TEMPLATE 1: CAPA ---
    function renderSlideCapa(slide) {
        if (!layoutCapa) return;
        layoutCapa.style.backgroundImage = "none";
        layoutCapa.classList.toggle("capa-modo-divisor", (slide.capaTipo || "geral") === "divisor");
        const bandeirasEl = document.getElementById("capaBandeirasTop");
        if (bandeirasEl) {
            bandeirasEl.style.display = slide.capaBandeiras ? "flex" : "none";
        }
    }

    // --- TEMPLATE 2: MÓDULOS E PILARES ---
    function renderMpOdsBadges(slide) {
        const banner = document.getElementById("mpOdsBanner");
        const row = document.getElementById("mpOdsBadgesRow");
        if (!row) return;

        const nums = (slide.ods && Array.isArray(slide.odsNums) && slide.odsNums.filter(Boolean).length > 0)
            ? slide.odsNums.filter(Boolean)
            : [];

        if (banner) banner.style.display = nums.length > 0 ? "flex" : "none";
        if (nums.length === 0) {
            row.innerHTML = "";
            return;
        }

        let html = `
            <div style="width: 2.5cqw; height: 2.5cqw; background: #00689D; color: #fff; border-radius: 0.3cqw; display: flex; flex-direction: column; align-items: center; justify-content: center; font-size: 0.42cqw; font-weight: 900; line-height: 1.05; padding: 0.2cqw; text-align: center; margin-right: 2px; flex-shrink: 0;">
                <span>OBJETIVOS</span>
                <span style="font-size: 0.34cqw;">ONU BR</span>
            </div>
        `;
        nums.forEach(num => {
            const opt = ODS_OPTIONS[num] || { num, label: `ODS ${num}`, color: "#00689D" };
            html += `
                <div class="ods-official-tile" style="width: 2.5cqw; height: 2.5cqw; background: ${opt.color};" title="ODS ${opt.num} — ${escapeHtml(opt.label)}">
                    <img src="/static/img/ods/${opt.num}.svg" alt="ODS ${opt.num}" onerror="this.remove(); this.parentElement.innerHTML='<span style=&quot;font-size:0.95cqw;font-weight:900;color:#fff;&quot;>${opt.num}</span>';">
                </div>
            `;
        });
        row.innerHTML = html;
    }

    function renderSlideModulosPilares(slide) {
        if (!layoutModulosPilares) return;
        const mpViewLinhaTempo = document.getElementById("mpViewLinhaTempo");
        const mpViewCards = document.getElementById("mpViewCards");

        const estilo = slide.mp_estilo || "linha_tempo";
        const bgHex = slide.corFundo || "#ffffff";
        const isDarkBg = isDarkHexPublic(bgHex);
        const qtdItens = Math.min(Math.max(parseInt(slide.mp_qtd_itens, 10) || 3, 1), 5);

        if (activeSlideSurface) {
            activeSlideSurface.style.background = bgHex;
        }
        if (mpViewLinhaTempo && mpViewCards) {
            mpViewLinhaTempo.style.background = bgHex;
            mpViewCards.style.background = bgHex;
            mpViewLinhaTempo.style.display = estilo === "linha_tempo" ? "flex" : "none";
            mpViewCards.style.display = estilo === "linha_tempo" ? "none" : "flex";
        }

        const bgWrap = document.getElementById("mpBgImageWrapper");
        const bgImg = document.getElementById("mpBgImage");
        const bgOverlay = document.getElementById("mpBgOverlay");
        const imgSrc = slide.mp_imagem || slide.mp_bg_image || "";
        if (bgWrap && bgImg) {
            if (imgSrc) {
                bgWrap.style.display = "block";
                bgImg.src = imgSrc;
                bgImg.style.opacity = isDarkBg ? "0.48" : "0.22";
                if (bgOverlay) {
                    const fadeDir = (slide.posImagem === "middle-right") ? "to left" : "to right";
                    bgOverlay.style.background = isDarkBg
                        ? `linear-gradient(${fadeDir}, rgba(8, 16, 38, 0.15) 0%, rgba(8, 16, 38, 0.65) 62%, ${bgHex} 100%)`
                        : `linear-gradient(${fadeDir}, rgba(255, 255, 255, 0.20) 0%, rgba(255, 255, 255, 0.78) 65%, ${bgHex} 100%)`;
                }
            } else {
                bgWrap.style.display = "none";
            }
        }

        const previewMpFonte = document.getElementById("previewMpFonte");
        if (previewMpFonte) {
            previewMpFonte.textContent = (slide.mp_fonte !== undefined && slide.mp_fonte !== null) ? slide.mp_fonte : "Fonte: Prefeitura Municipal de Barueri";
            previewMpFonte.style.color = isDarkBg ? "rgba(255,255,255,0.62)" : "#64748b";
        }
        const mpOdsBannerTitle = document.getElementById("mpOdsBannerTitle");
        if (mpOdsBannerTitle) {
            mpOdsBannerTitle.style.color = isDarkBg ? "rgba(255,255,255,0.82)" : "#475569";
        }

        // Linha do tempo (1 a 5 pontos)
        const mpTimelineLine = document.getElementById("mpTimelineLine");
        if (mpTimelineLine) {
            mpTimelineLine.style.display = qtdItens > 1 ? "block" : "none";
            mpTimelineLine.style.borderTop = isDarkBg ? "1.5px dashed rgba(255, 255, 255, 0.45)" : "2px dashed #cbd5e1";
        }
        const mpTimelineItemsRow = document.getElementById("mpTimelineItemsRow");
        if (mpTimelineItemsRow) {
            const icones = Array.isArray(slide.mp_icones) && slide.mp_icones.length >= 5
                ? slide.mp_icones
                : ["bi-person-fill", "bi-globe2", "bi-currency-dollar", "bi-heart-fill", "bi-award-fill"];
            const circleBg = isDarkBg ? "#ffffff" : "#eff6ff";
            const circleColor = isDarkBg ? "#0a1330" : "#0052ff";
            const circleBorder = isDarkBg ? "2px solid rgba(255,255,255,0.9)" : "2px solid #0052ff";
            const titleColor = isDarkBg ? "#ffffff" : "#0f2454";
            const valColor = isDarkBg ? "rgba(255, 255, 255, 0.85)" : "#475569";

            let html = "";
            for (let i = 1; i <= qtdItens; i++) {
                const titulo = slide[`pilar_${i}_titulo`] || `Ponto ${i}`;
                const valor = slide[`pilar_${i}_texto`] || `Descrição do ponto ${i}`;
                const icon = slide[`pilar_${i}_icone`] || icones[i - 1] || "bi-star-fill";
                html += `
                    <div class="mp-timeline-item" style="display: flex; flex-direction: column; align-items: center; text-align: center; flex: 1; max-width: ${qtdItens === 1 ? "48%" : (qtdItens === 2 ? "40%" : "none")}; min-width: 0;">
                        <div class="mp-timeline-circle" style="width: 3.6cqw; height: 3.6cqw; border-radius: 50%; background: ${circleBg}; color: ${circleColor}; border: ${circleBorder}; display: flex; align-items: center; justify-content: center; font-size: 1.55cqw; box-shadow: 0 4px 12px rgba(15, 23, 42, 0.12); margin-bottom: 0.8cqw;">
                            <i class="bi ${escapeHtml(icon)}"></i>
                        </div>
                        <div class="mp-item-title" style="font-size: 1.15cqw; font-weight: 700; color: ${titleColor}; line-height: 1.25; margin-bottom: 0.3cqw; white-space: normal; word-break: break-word;">${escapeHtml(titulo)}</div>
                        <div class="mp-item-value" style="font-size: 1.02cqw; font-weight: 500; color: ${valColor}; line-height: 1.3; white-space: normal; word-break: break-word;">${escapeHtml(valor)}</div>
                    </div>
                `;
            }
            mpTimelineItemsRow.innerHTML = html;
        }

        // Cards (1 a 5 cards)
        const grid = document.getElementById("mpCardsGrid") || layoutModulosPilares.querySelector(".mp-grid");
        if (grid) {
            const cols = qtdItens <= 3 ? qtdItens : (qtdItens === 4 ? 2 : 3);
            grid.style.gridTemplateColumns = `repeat(${cols}, 1fr)`;
            const cardBg = isDarkBg ? "rgba(255, 255, 255, 0.08)" : "rgba(255, 255, 255, 0.96)";
            const cardBorder = isDarkBg ? "1.5px solid rgba(255, 255, 255, 0.16)" : "1.5px solid #e2e8f0";
            const titleColor = isDarkBg ? "#ffffff" : "#0f172a";
            const textColor = isDarkBg ? "rgba(255, 255, 255, 0.82)" : "#475569";
            let cardsHtml = "";
            for (let i = 1; i <= qtdItens; i++) {
                const tit = slide[`pilar_${i}_titulo`] || `Ponto ${i}`;
                const txt = slide[`pilar_${i}_texto`] || `Descrição do ponto ${i}`;
                cardsHtml += `
                    <div class="mp-card" style="background: ${cardBg}; border: ${cardBorder}; border-radius: 1.2cqw; padding: 1.4cqw; display: flex; flex-direction: column; box-shadow: 0 4px 12px rgba(15, 23, 42, 0.04);">
                        <div class="mp-badge" style="width: 2.5cqw; height: 2.5cqw; border-radius: 0.75cqw; background: #eff6ff; color: #0052ff; display: flex; align-items: center; justify-content: center; font-weight: 800; font-size: 1.2cqw; margin-bottom: 0.9cqw; border: 1px solid #bfdbfe;">${i}</div>
                        <h3 class="preview-pilar-${i}-titulo" style="font-size: 1.3cqw; font-weight: 700; color: ${titleColor}; margin: 0 0 0.5cqw 0; line-height: 1.25;">${escapeHtml(tit)}</h3>
                        <p class="preview-pilar-${i}-texto" style="font-size: 1.0cqw; color: ${textColor}; line-height: 1.4; margin: 0; flex: 1; word-break: break-word;">${escapeHtml(txt)}</p>
                    </div>
                `;
            }
            grid.innerHTML = cardsHtml;
        }

        renderMpOdsBadges(slide);
    }

    // --- TEMPLATE 3: INDICADORES (IDÊNTICO AO EDITOR) ---
    function renderSlideIndicadores(slide) {
        const gridPreview = document.getElementById("indGridPreview");
        if (!gridPreview) return;

        const items = Array.isArray(slide.indicadores) ? slide.indicadores : [];
        gridPreview.innerHTML = items.map(ind => `
            <div class="ind-card">
                <i class="bi ${escapeHtml(ind.icone || "bi-cpu")} ind-icon" style="color: ${escapeHtml(ind.cor || "#0052ff")};"></i>
                <div class="ind-info">
                    <h3>${escapeHtml(ind.valor || "")}</h3>
                    <span>${escapeHtml(ind.nome || "")}</span>
                </div>
            </div>
        `).join("");

        const previewIndFonte = document.getElementById("previewIndFonte");
        const previewIndFonteTexto = document.getElementById("previewIndFonteTexto");
        const fonteTxt = (slide.indFonte || "").trim();
        if (previewIndFonte && previewIndFonteTexto) {
            if (fonteTxt) {
                previewIndFonteTexto.textContent = fonteTxt;
                previewIndFonte.style.display = "flex";
            } else {
                previewIndFonte.style.display = "none";
            }
        }
    }

    // --- TEMPLATE 4: GRÁFICO (CHART.JS — IDÊNTICO AO EDITOR) ---
    function renderSlideChart(slide) {
        const canvas = document.getElementById("slideChart");
        if (!canvas) return;

        if (slideChartInstance) {
            slideChartInstance.destroy();
            slideChartInstance = null;
        }

        const previewChartNota = document.getElementById("previewChartNota");
        const notaTxt = (slide.chartNota || "").trim();
        if (previewChartNota) {
            if (notaTxt) {
                previewChartNota.textContent = notaTxt;
                previewChartNota.style.display = "block";
            } else {
                previewChartNota.style.display = "none";
            }
        }

        let labels = [];
        let valores = [];
        let corPrincipal = "#0052ff";
        let nomeMetrica = "Métrica Municipal";
        let unidadeMedida = "";

        if ((slide.chartFonte || "manual") === "manual") {
            const dadosManuais = (slide.chartDadosManuais && Array.isArray(slide.chartDadosManuais.itens) && slide.chartDadosManuais.itens.length > 0)
                ? slide.chartDadosManuais
                : {
                    serie: "Evolução Anual",
                    itens: [
                        { label: "2021", valor: 65 },
                        { label: "2022", valor: 78 },
                        { label: "2023", valor: 90 },
                        { label: "2024", valor: 98 }
                    ]
                };
            nomeMetrica = dadosManuais.serie || "Série Manual";
            labels = dadosManuais.itens.map(item => String(item.label || "Item"));
            valores = dadosManuais.itens.map(item => {
                const n = parseFloat(String(item.valor).replace(",", "."));
                return isNaN(n) ? 0 : n;
            });
            corPrincipal = "#0d6efd";
        } else {
            const idInd = parseInt(slide.chartIndicador) || 1;
            const ind = catalogoIndicadores.find(i => i.id === idInd || i.id_padrao === idInd) || catalogoIndicadores[0] || {
                nome: "Métrica Municipal",
                cor: "#0052ff",
                valor: "100"
            };
            if (ind && Array.isArray(ind.historico) && ind.historico.length > 0) {
                labels = ind.historico.map(h => String(h.periodo || ""));
                valores = ind.historico.map(h => typeof h.valor === "number" ? h.valor : parseFloat(h.valor) || 0);
            } else {
                labels = ["2020", "2021", "2022", "2023", "2024"];
                const baseVal = parseFloat(String(ind.valor || "100").replace(/[^0-9.]/g, "")) || 100;
                valores = [
                    Math.round(baseVal * 0.70 * 10) / 10,
                    Math.round(baseVal * 0.80 * 10) / 10,
                    Math.round(baseVal * 0.88 * 10) / 10,
                    Math.round(baseVal * 0.94 * 10) / 10,
                    baseVal
                ];
            }
            corPrincipal = ind.cor || "#0052ff";
            nomeMetrica = ind.nome_metrica || ind.nome || "Métrica Municipal";
            unidadeMedida = ind.unidade_medida || "";
        }

        const corDefault = (slide.chartFonte || "manual") === "manual" ? "#0d6efd" : corPrincipal;
        corPrincipal = slide.chartCor || corDefault;

        const chartBoxTitle = document.querySelector(".gra-main-chart h4");
        if (chartBoxTitle) chartBoxTitle.textContent = nomeMetrica;

        const type = slide.chartType || "line";
        let data, options;

        if (type === "line" || type === "bar") {
            data = {
                labels: labels,
                datasets: [{
                    label: nomeMetrica,
                    data: valores,
                    borderColor: corPrincipal,
                    backgroundColor: type === "line" ? corPrincipal + "25" : corPrincipal,
                    pointBackgroundColor: corPrincipal,
                    borderWidth: type === "line" ? 3 : 0,
                    tension: 0.35,
                    fill: type === "line",
                    borderRadius: type === "bar" ? 5 : 0
                }]
            };
            options = {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: { display: false },
                    tooltip: {
                        callbacks: {
                            label: function (context) {
                                return ` ${nomeMetrica}: ${context.parsed.y} ${unidadeMedida}`.trim();
                            }
                        }
                    }
                },
                scales: {
                    y: { beginAtZero: false, grid: { color: "#f1f5f9" }, border: { display: false } },
                    x: { grid: { display: false }, border: { display: false } }
                }
            };
        } else {
            const coresPie = slide.chartCor
                ? [corPrincipal, corPrincipal + "cc", corPrincipal + "99", corPrincipal + "66", corPrincipal + "44"]
                : ["#0052ff", "#10b981", "#f59e0b", "#8b5cf6", "#ef4444", "#06b6d4"];
            data = {
                labels: labels.slice(-5),
                datasets: [{
                    data: valores.slice(-5),
                    backgroundColor: coresPie.slice(0, Math.min(valores.length, 5)),
                    borderWidth: 2,
                    borderColor: "#ffffff"
                }]
            };
            options = {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: { position: "bottom", labels: { boxWidth: 10, font: { size: 10 } } }
                }
            };
        }

        slideChartInstance = new Chart(canvas, { type, data, options });
    }

    // --- TEMPLATE 5: IMAGEM + TEXTO (SUPORTA IMAGEM OU VÍDEO + RAIO DE BORDA) ---
    function renderSlideImagemTexto(slide) {
        const previewImg = document.getElementById("previewImgTexto") || (layoutImgTexto ? layoutImgTexto.querySelector(".it-img") : null);
        const itVideoWrapper = document.getElementById("itVideoWrapper");
        const itLeft = layoutImgTexto ? layoutImgTexto.querySelector(".it-left") : null;
        if (itLeft) {
            itLeft.style.borderRadius = slide.itImgRadius || "8px";
        }

        const isVideo = (slide.itMidiaTipo === "video");
        if (isVideo && itVideoWrapper) {
            if (previewImg) previewImg.style.display = "none";
            itVideoWrapper.style.display = "flex";
            const url = (slide.itVideoUrl || "").trim();
            if (!url) {
                itVideoWrapper.innerHTML = `
                    <div style="display:flex; flex-direction:column; align-items:center; justify-content:center; gap:0.8cqw; color:#94a3b8; text-align:center; padding:1.6cqw; width:100%; height:100%;">
                        <i class="bi bi-camera-video" style="font-size:3.2cqw; color:#38bdf8;"></i>
                        <span style="font-size:1.15cqw; font-weight:700; color:#e2e8f0;">Vídeo não informado</span>
                    </div>
                `;
                return;
            }
            const ytMatch = url.match(/(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|shorts\/|watch\?v=|watch\?.+&v=))([\w-]{11})/i);
            if (ytMatch) {
                const vidId = ytMatch[1];
                itVideoWrapper.innerHTML = `
                    <iframe src="https://www.youtube.com/embed/${vidId}?autoplay=0&controls=1&rel=0&modestbranding=1"
                        style="width: 100%; height: 100%; border: none; display: block;"
                        referrerpolicy="strict-origin-when-cross-origin"
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                        allowfullscreen>
                    </iframe>
                `;
                return;
            }
            const vmMatch = url.match(/vimeo\.com\/(?:channels\/(?:\w+\/)?|groups\/([^\/]*)\/videos\/|album\/(\d+)\/video\/|)(\d+)(?:$|\/|\?)/i);
            if (vmMatch) {
                const vidId = vmMatch[3];
                itVideoWrapper.innerHTML = `
                    <iframe src="https://player.vimeo.com/video/${vidId}?autoplay=0&controls=1"
                        style="width: 100%; height: 100%; border: none; display: block;"
                        referrerpolicy="strict-origin-when-cross-origin"
                        allow="autoplay; fullscreen; picture-in-picture"
                        allowfullscreen>
                    </iframe>
                `;
                return;
            }
            itVideoWrapper.innerHTML = `
                <video src="${escapeHtml(url)}" controls playsinline
                    style="width: 100%; height: 100%; object-fit: cover; display: block;">
                </video>
            `;
        } else {
            if (itVideoWrapper) {
                itVideoWrapper.innerHTML = "";
                itVideoWrapper.style.display = "none";
            }
            if (previewImg) {
                previewImg.style.display = "block";
                previewImg.src = slide.imgTexto || "https://images.unsplash.com/photo-1506744038136-46273834b3fb";
            }
        }
    }

    // --- TEMPLATE 6: MAPA (INTERATIVO LEAFLET OU INFOGRÁFICO ESTÁTICO) ---
    function renderSlideMap(slide) {
        const container = document.getElementById("slideMapContainer");
        if (!container) return;

        const infoWrap = document.getElementById("mapaInfograficoWrap");
        const infoImg = document.getElementById("mapaInfograficoImg");
        const infoPlaceholder = document.getElementById("mapaInfograficoPlaceholder");
        const cardPontosMap = document.getElementById("mapaPontosInteresseCard");
        const scaleBadge = activeSlideSurface ? activeSlideSurface.querySelector(".mapa-scale-badge") : null;

        if (slide.mapaModo === "imagem") {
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

        if (infoWrap) infoWrap.style.display = "none";
        container.style.display = "block";
        if (scaleBadge) scaleBadge.style.display = "flex";

        if (typeof L === "undefined") return;

        if (slideMapInstance) {
            try { slideMapInstance.remove(); } catch (e) {}
            slideMapInstance = null;
            slideMapMarkers = [];
        }

        const isBrasil = (slide.mapaTipo === "brasil");
        const tagHeader = document.getElementById("mapaRegiaoTag");
        if (tagHeader) tagHeader.textContent = isBrasil ? "República Federativa do Brasil" : "Município de Barueri";
        const badgeInferior = document.getElementById("mapaRegiaoBadgeInferior");
        if (badgeInferior) badgeInferior.textContent = isBrasil ? "Brasil • Nacional" : "Barueri • SP";

        const barueriBounds = [[-23.565, -46.985], [-23.455, -46.775]];
        const barueriCenter = [-23.5080, -46.8760];
        const brasilBounds = [[-34.5, -74.5], [5.5, -34.0]];
        const brasilCenter = [-14.235, -51.925];

        slideMapInstance = L.map("slideMapContainer", {
            center: isBrasil ? brasilCenter : barueriCenter,
            zoom: isBrasil ? 4 : 13,
            minZoom: isBrasil ? 4 : 12,
            maxZoom: isBrasil ? 8 : 16,
            maxBounds: isBrasil ? brasilBounds : barueriBounds,
            maxBoundsViscosity: 1.0,
            zoomControl: false,
            attributionControl: false
        });

        L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
            attribution: "&copy; OpenStreetMap contributors",
            maxZoom: 19
        }).addTo(slideMapInstance);

        L.control.zoom({ position: "bottomright" }).addTo(slideMapInstance);

        const geojsonUrl = isBrasil ? "/static/data/brasil.geojson" : "/static/data/barueri.geojson";
        fetch(geojsonUrl)
            .then(res => res.json())
            .then(geoData => {
                if (!slideMapInstance) return;
                const mundo = [[-90, -180], [-90, 180], [90, 180], [90, -180], [-90, -180]];
                const polyHoles = [];
                if (geoData.features && geoData.features.length > 0) {
                    geoData.features.forEach(feat => {
                        const geom = feat.geometry;
                        if (geom.type === "Polygon") {
                            polyHoles.push(geom.coordinates[0].map(pt => [pt[1], pt[0]]));
                        } else if (geom.type === "MultiPolygon") {
                            geom.coordinates.forEach(poly => {
                                polyHoles.push(poly[0].map(pt => [pt[1], pt[0]]));
                            });
                        }
                    });
                }
                polyHoles.forEach(hole => {
                    L.polygon([mundo, hole], {
                        color: "none",
                        fillColor: "#ffffff",
                        fillOpacity: 0.82,
                        interactive: false
                    }).addTo(slideMapInstance);
                });
                L.geoJSON(geoData, {
                    style: { color: "#0052ff", weight: 3, opacity: 1, fillColor: "#38bdf8", fillOpacity: 0.16 },
                    interactive: false
                }).addTo(slideMapInstance);
            })
            .catch(() => {});

        const pins = Array.isArray(slide.mapaPins) ? slide.mapaPins : [];
        slideMapMarkers = [];
        const pinColors = {
            grafico: { bg: "#0052ff", icon: "bi-bar-chart-fill" },
            imagem: { bg: "#059669", icon: "bi-image-fill" },
            texto: { bg: "#7c3aed", icon: "bi-geo-alt-fill" }
        };

        pins.forEach(pin => {
            if (!pin.lat || !pin.lng) return;
            const col = pinColors[pin.tipoPopup] || pinColors.texto;
            const pinIcon = L.divIcon({
                className: "map-pin-div-wrapper",
                html: `
                    <div class="map-pin-badge" style="border-color: ${col.bg};" title="${escapeHtml(pin.localNome || "")}">
                        <div class="map-pin-icon-circle" style="background: ${col.bg};">
                            <i class="bi ${col.icon}"></i>
                        </div>
                        <span class="map-pin-text">${escapeHtml(pin.localNome || "")}</span>
                    </div>
                `,
                iconSize: [120, 32],
                iconAnchor: [20, 16],
                popupAnchor: [0, -18]
            });

            const marker = L.marker([pin.lat, pin.lng], { icon: pinIcon }).addTo(slideMapInstance);
            marker._pinId = pin.id;

            if (pin.tipoPopup === "grafico") {
                const chartCanvasId = "popupChart_" + pin.id + "_" + Date.now();
                marker.bindPopup(`
                    <div class="popup-box-inner">
                        <div class="popup-box-header">
                            <i class="bi bi-bar-chart-fill text-primary" style="font-size:1.05rem;"></i>
                            <h5>${escapeHtml(pin.popupTitulo || pin.localNome || "")}</h5>
                        </div>
                        <div class="popup-box-body">
                            <div class="popup-chart-container"><canvas id="${chartCanvasId}"></canvas></div>
                        </div>
                    </div>
                `);
                marker.on("popupopen", () => {
                    setTimeout(() => {
                        const canvas = document.getElementById(chartCanvasId);
                        if (!canvas) return;
                        const ctype = pin.chartType || "bar";
                        const indKey = pin.chartIndicador || "1";
                        let pLabels = ["2020", "2021", "2022", "2023", "2024", "2025"];
                        let pData = [65, 72, 80, 85, 92, 98];
                        let pColor = "#0052ff";
                        let pNome = pin.localNome || "Métrica";
                        const dbInd = catalogoIndicadores.find(x => String(x.id) === String(indKey) || String(x.id_padrao) === String(indKey));
                        if (dbInd) {
                            pNome = dbInd.nome_metrica || dbInd.nome || pNome;
                            pColor = dbInd.cor || pColor;
                            if (Array.isArray(dbInd.historico) && dbInd.historico.length) {
                                pLabels = dbInd.historico.map(h => String(h.periodo || ""));
                                pData = dbInd.historico.map(h => parseFloat(h.valor) || 0);
                            }
                        } else if (POPUP_CHART_INDICADORES[indKey]) {
                            pNome = POPUP_CHART_INDICADORES[indKey].label;
                            pColor = POPUP_CHART_INDICADORES[indKey].color;
                            pData = POPUP_CHART_INDICADORES[indKey].data;
                        }
                        new Chart(canvas.getContext("2d"), {
                            type: ctype,
                            data: {
                                labels: pLabels,
                                datasets: [{
                                    label: pNome,
                                    data: pData,
                                    backgroundColor: ctype === "pie" ? ["#3b82f6", "#10b981", "#f59e0b", "#ef4444", "#8b5cf6", "#ec4899"] : pColor + "cc",
                                    borderColor: pColor,
                                    borderWidth: 1.5,
                                    borderRadius: ctype === "bar" ? 4 : 0,
                                    fill: (ctype === "line")
                                }]
                            },
                            options: {
                                responsive: true,
                                maintainAspectRatio: false,
                                plugins: { legend: { display: (ctype === "pie"), position: "bottom", labels: { boxWidth: 8, font: { size: 9 } } } },
                                scales: ctype === "pie" ? {} : {
                                    x: { grid: { display: false }, ticks: { font: { size: 8 } } },
                                    y: { grid: { color: "#f1f5f9" }, ticks: { font: { size: 8 } } }
                                }
                            }
                        });
                    }, 80);
                });
            } else if (pin.tipoPopup === "imagem") {
                const imgUrl = pin.popupImagem || "https://images.unsplash.com/photo-1506744038136-46273834b3fb";
                marker.bindPopup(`
                    <div class="popup-box-inner" style="padding: 10px;">
                        <div class="popup-box-header" style="margin-bottom: 6px;">
                            <i class="bi bi-image text-success" style="font-size:1.05rem;"></i>
                            <h5>${escapeHtml(pin.popupTitulo || pin.localNome || "")}</h5>
                        </div>
                        <div class="popup-box-body">
                            <img src="${escapeHtml(imgUrl)}" style="width: 100%; height: 130px; object-fit: cover; border-radius: 8px; display: block; border: 1px solid #e2e8f0;">
                        </div>
                    </div>
                `);
            } else {
                marker.bindPopup(`
                    <div class="popup-box-inner">
                        <div class="popup-box-header">
                            <i class="bi bi-geo-alt-fill text-danger" style="font-size:1.05rem;"></i>
                            <h5>${escapeHtml(pin.popupTitulo || pin.localNome || "")}</h5>
                        </div>
                        <div class="popup-box-body">
                            <p>${escapeHtml(pin.popupTexto || "Nenhuma descrição detalhada informada para esta região.")}</p>
                        </div>
                    </div>
                `);
            }
            slideMapMarkers.push(marker);
        });

        const listaPontos = document.getElementById("mapaPontosInteresseLista");
        if (cardPontosMap && listaPontos) {
            if (pins.length > 0) {
                cardPontosMap.style.display = "block";
                listaPontos.innerHTML = pins.map(p => {
                    const col = pinColors[p.tipoPopup] || pinColors.texto;
                    return `
                        <div class="ponto-legenda-item" data-pin-id="${p.id}" style="display:flex; align-items:center; gap:0.6cqw; cursor:pointer; padding:0.25cqw 0.4cqw; border-radius:0.4cqw;" title="Centralizar no mapa">
                            <div style="width:1.6cqw; height:1.6cqw; min-width:1.6cqw; border-radius:50%; background:${col.bg}; color:#fff; display:flex; align-items:center; justify-content:center; font-size:0.85cqw;">
                                <i class="bi ${col.icon}"></i>
                            </div>
                            <span style="font-size:1.05cqw; font-weight:700; color:#334155; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${escapeHtml(p.localNome || "")}</span>
                        </div>
                    `;
                }).join("");
                listaPontos.querySelectorAll(".ponto-legenda-item").forEach(item => {
                    item.addEventListener("click", () => {
                        const pid = item.getAttribute("data-pin-id");
                        const marker = slideMapMarkers.find(m => String(m._pinId) === String(pid));
                        if (marker) {
                            slideMapInstance.panTo(marker.getLatLng(), { animate: true, duration: 0.5 });
                            setTimeout(() => marker.openPopup(), 400);
                        }
                    });
                });
            } else {
                cardPontosMap.style.display = "none";
                listaPontos.innerHTML = "";
            }
        }

        setTimeout(() => { if (slideMapInstance) slideMapInstance.invalidateSize(); }, 220);
    }

    // --- TEMPLATE 7: PRÊMIOS E MARCOS (IDÊNTICO AO EDITOR) ---
    function renderSlidePremiosMarcos(slide) {
        const grid = document.getElementById("premiosGridPreview");
        if (!grid) return;

        const banner = document.getElementById("premiosHeaderBanner");
        const shade = document.getElementById("premiosHeaderShade");
        if (banner) {
            if (slide.premiosHeaderImg) {
                banner.style.backgroundImage = `url("${slide.premiosHeaderImg}")`;
                if (shade) shade.style.display = "block";
            } else if (slide.premiosHeaderCor) {
                banner.style.backgroundImage = `linear-gradient(120deg, ${slide.premiosHeaderCor} 0%, ${slide.premiosHeaderCor}d9 100%)`;
                if (shade) shade.style.display = "none";
            } else {
                banner.style.backgroundImage = "linear-gradient(120deg, #0b1f4d 0%, #2e2a72 62%, #0b4a7a 100%)";
                if (shade) shade.style.display = "none";
            }
        }

        const defaultPremios = [
            { nome: "Ranking Smart Cities 2025", categoria: "1º Lugar • Governança & Tecnologia", entidade: "Urban Systems / Necta", ano: "2025", icone: "bi-trophy-fill", cor: "#d97706" },
            { nome: "Prêmio GFHS — Cidades Sustentáveis", categoria: "Reconhecimento Internacional", entidade: "Global Forum on Human Settlements (ONU)", ano: "2024", icone: "bi-globe-americas", cor: "#0052ff" },
            { nome: "Prêmio InovaCidade", categoria: "Inovação & Transformação Digital", entidade: "Smart City Business America", ano: "2024", icone: "bi-award-fill", cor: "#10b981" },
            { nome: "Barueri Sem Papel — Governo Digital", categoria: "Eficiência & Desburocratização", entidade: "CIT Barueri / Rede Cidade Digital", ano: "2025", icone: "bi-patch-check-fill", cor: "#7c3aed" },
            { nome: "Prêmio TOP 100 Open Cities", categoria: "4º Lugar no Ranking", entidade: "100 Open Startups", ano: "2024", icone: "bi-star-fill", cor: "#06b6d4" },
            { nome: "Prêmio Brasil Digital", categoria: "Transformação Digital", entidade: "Referência Nacional em GovTech", ano: "2024", icone: "bi-lightbulb-fill", cor: "#ef4444" }
        ];

        const lista = Array.isArray(slide.premiosMarcos) && slide.premiosMarcos.length > 0 ? slide.premiosMarcos : defaultPremios;
        const qtd = lista.length;
        const compacto = qtd === 3 || qtd >= 5;
        grid.style.gridTemplateColumns = qtd === 1 ? "minmax(0, 60%)" : (compacto ? "repeat(3, minmax(0, 1fr))" : "repeat(2, minmax(0, 1fr))");

        const iconSize = qtd <= 2 ? 5.6 : (compacto ? 4.3 : 5.2);
        const iconFont = qtd <= 2 ? 2.6 : (compacto ? 1.95 : 2.4);
        const imgMaxH = qtd <= 2 ? 9.5 : (compacto ? 6.6 : 7.8);
        const imgMaxW = qtd <= 2 ? "12cqw" : (compacto ? "calc(100% - 3.8cqw)" : "9.5cqw");
        const padCard = qtd <= 2 ? "1.4cqw 1.6cqw" : (compacto ? "0.95cqw 1.15cqw" : "1.15cqw 1.35cqw");
        const titSize = qtd <= 2 ? 1.55 : (compacto ? 1.15 : 1.38);
        const catSize = qtd <= 2 ? 1.0 : (compacto ? 0.8 : 0.92);
        const entSize = qtd <= 2 ? 0.95 : (compacto ? 0.76 : 0.86);
        const anoSize = qtd <= 2 ? 0.9 : (compacto ? 0.75 : 0.84);

        grid.innerHTML = lista.map((p, idx) => {
            const cor = p.cor || ["#d97706", "#0052ff", "#10b981", "#7c3aed", "#06b6d4", "#ef4444"][idx % 6];
            const icone = p.icone || ["bi-trophy-fill", "bi-globe-americas", "bi-award-fill", "bi-patch-check-fill", "bi-star-fill", "bi-lightbulb-fill"][idx % 6];
            const mediaHtml = p.imagem
                ? `<div style="max-width: ${imgMaxW}; max-height: ${imgMaxH}cqw; flex-shrink: 0; display: flex; align-items: center; justify-content: flex-start;">
                        <img src="${p.imagem}" alt="" style="width: auto; height: auto; max-width: 100%; max-height: ${imgMaxH}cqw; object-fit: contain; border-radius: 0.65cqw; display: block;">
                   </div>`
                : `<div style="width: ${iconSize}cqw; height: ${iconSize}cqw; border-radius: 50%; background: ${cor}18; color: ${cor}; border: 0.18cqw solid ${cor}40; display: flex; align-items: center; justify-content: center; font-size: ${iconFont}cqw; flex-shrink: 0;">
                        <i class="bi ${icone}"></i>
                   </div>`;
            return `
                <div style="position: relative; background: #ffffff; border: 1px solid #e2e8f0; border-left: 0.48cqw solid ${cor}; border-radius: 1cqw; padding: ${padCard}; box-shadow: 0 0.35cqw 1cqw rgba(15, 23, 42, 0.07); display: flex; flex-direction: ${compacto ? "column" : "row"}; align-items: ${compacto ? "flex-start" : "center"}; gap: ${compacto ? "0.75cqw" : "1.2cqw"}; min-width: 0; height: 100%;">
                    ${mediaHtml}
                    <div style="min-width: 0; flex: 1; padding-right: ${compacto ? "0" : "3.8cqw"}; width: 100%;">
                        <div style="font-size: ${titSize}cqw; font-weight: 800; color: #0f172a; line-height: 1.2; margin-bottom: 0.22cqw; overflow-wrap: break-word;">${escapeHtml(p.nome || p.titulo || "Nome do Prêmio")}</div>
                        <div style="font-size: ${catSize}cqw; font-weight: 700; color: ${cor}; line-height: 1.25; margin-bottom: 0.18cqw; overflow-wrap: break-word;">${escapeHtml(p.categoria || "Categoria")}</div>
                        <div style="font-size: ${entSize}cqw; font-weight: 500; color: #64748b; line-height: 1.25; overflow-wrap: break-word;">${escapeHtml(p.entidade || p.orgao || "Entidade Concedente")}</div>
                    </div>
                    <span style="position: absolute; top: 0.65cqw; right: 0.8cqw; background: #0b1f4d; color: #ffffff; font-size: ${anoSize}cqw; font-weight: 800; padding: 0.2cqw 0.65cqw; border-radius: 999px;">${escapeHtml(p.ano || "2025")}</span>
                </div>
            `;
        }).join("");
    }

    // --- TEMPLATE 8: APRESENTADOR / AUTORIDADE (IDÊNTICO AO EDITOR v9.3+) ---
    function splitConquistaInfo(rawStr) {
        const str = (rawStr && String(rawStr).trim()) ? String(rawStr).trim() : "";
        if (!str) return ["", ""];
        if (str.includes("|")) {
            const parts = str.split("|");
            return [parts[0].trim(), parts.slice(1).join("|").trim()];
        }
        return [str, ""];
    }

    function renderSlideApresentador(slide) {
        const previewApresFoto = document.getElementById("previewApresFoto");
        const previewApresFotoPlaceholder = document.getElementById("previewApresFotoPlaceholder");
        const previewApresConquistasGrid = document.getElementById("previewApresConquistasGrid");

        const temFoto = Boolean((slide.apresFoto || "").trim());
        if (previewApresFoto) {
            previewApresFoto.src = temFoto ? slide.apresFoto : "";
            previewApresFoto.style.display = temFoto ? "block" : "none";
        }
        if (previewApresFotoPlaceholder) {
            previewApresFotoPlaceholder.style.display = temFoto ? "none" : "flex";
        }

        if (previewApresConquistasGrid) {
            const lista = Array.isArray(slide.apresConquistas) && slide.apresConquistas.length
                ? slide.apresConquistas.slice(0, 6)
                : ["", "", "", ""];
            const qtd = lista.length;
            const cols = qtd === 1 ? "minmax(0, 70%)" : (qtd === 3 || qtd >= 5) ? "repeat(3, minmax(0, 1fr))" : "repeat(2, minmax(0, 1fr))";
            const compacto = qtd === 3 || qtd >= 5;
            const titSize = compacto ? 1.25 : 1.52;
            const subSize = compacto ? 0.78 : 0.88;
            const padCard = compacto ? "0.75cqw 0.8cqw" : "0.9cqw 1.1cqw";
            const barW = compacto ? 3.2 : 4.4;

            previewApresConquistasGrid.style.gridTemplateColumns = cols;
            previewApresConquistasGrid.style.justifyContent = "center";
            previewApresConquistasGrid.innerHTML = lista.map((raw, i) => {
                const [tit, sub] = splitConquistaInfo(raw);
                return `
                    <div style="background: rgba(248, 250, 252, 0.94); border: 1px solid #e2e8f0; border-radius: 0.9cqw; padding: ${padCard}; display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; min-width: 0;">
                        <div style="font-size: ${titSize}cqw; font-weight: 800; color: #38b6d8; line-height: 1.15; margin-bottom: 0.3cqw; opacity: ${tit ? "1" : "0.38"}; overflow-wrap: break-word; width: 100%;">${escapeHtml(tit || `Informação ${i + 1}`)}</div>
                        <div style="display: flex; align-items: center; justify-content: center; gap: 0.45cqw; width: 100%;">
                            <span style="width: ${barW}cqw; height: 0.48cqw; background: #2e2a72; border-radius: 2px; display: inline-block; flex-shrink: 0;"></span>
                            <span style="font-size: ${subSize}cqw; font-weight: 700; color: #38b6d8; line-height: 1.15; opacity: ${sub ? "1" : "0.38"}; overflow-wrap: break-word;">${escapeHtml(sub || "Descrição")}</span>
                        </div>
                    </div>
                `;
            }).join("");
        }
    }

    // --- TEMPLATE 9: ENCERRAMENTO ---
    function renderSlideEncerramento(slide) {
        const email = document.getElementById("previewEncEmail");
        if (email) email.textContent = slide.encEmail || "contato@barueri.sp.gov.br";
        const tel = document.getElementById("previewEncTelefone");
        if (tel) tel.textContent = slide.encTelefone || "(11) 4199-8000";
        const site = document.getElementById("previewEncSite");
        if (site) site.textContent = slide.encSite || "www.barueri.sp.gov.br";

        const speakerBlock = document.getElementById("previewEncSpeaker");
        const nomeEl = document.getElementById("previewEncNome");
        const cargoEl = document.getElementById("previewEncCargo");
        const nome = (slide.encNome || "").trim();
        const cargo = (slide.encCargo || "").trim();
        if (nomeEl) nomeEl.textContent = nome;
        if (cargoEl) cargoEl.textContent = cargo;
        if (speakerBlock) speakerBlock.style.display = (nome || cargo) ? "flex" : "none";
    }

    // --- TEMPLATE 10: VÍDEO FULL BLEED OU SMARTPHONE 9:16 ---
    function renderSlideVideo(slide) {
        const container = document.getElementById("videoPlayerWrapper");
        const placeholder = document.getElementById("videoEmptyPlaceholder");
        if (!container || !placeholder) return;

        if (layoutVideo) {
            layoutVideo.classList.toggle("video-mode-smartphone", slide.videoLayout === "smartphone");
        }

        const url = (slide.videoUrl || "").trim();
        if (!url) {
            placeholder.style.display = "flex";
            container.style.display = "none";
            container.innerHTML = "";
            return;
        }

        placeholder.style.display = "none";
        container.style.display = "block";

        const ytMatch = url.match(/(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|shorts\/|watch\?v=|watch\?.+&v=))([\w-]{11})/i);
        if (ytMatch) {
            const vidId = ytMatch[1];
            container.innerHTML = `
                <iframe src="https://www.youtube.com/embed/${vidId}?autoplay=1&mute=1&loop=1&playlist=${vidId}&controls=1&rel=0&modestbranding=1"
                    style="width: 100%; height: 100%; border: none; display: block;"
                    referrerpolicy="strict-origin-when-cross-origin"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                    allowfullscreen>
                </iframe>
            `;
            return;
        }

        const vmMatch = url.match(/vimeo\.com\/(?:channels\/(?:\w+\/)?|groups\/([^\/]*)\/videos\/|album\/(\d+)\/video\/|)(\d+)(?:$|\/|\?)/i);
        if (vmMatch) {
            const vidId = vmMatch[3];
            container.innerHTML = `
                <iframe src="https://player.vimeo.com/video/${vidId}?autoplay=1&muted=1&loop=1&controls=1"
                    style="width: 100%; height: 100%; border: none; display: block;"
                    referrerpolicy="strict-origin-when-cross-origin"
                    allow="autoplay; fullscreen; picture-in-picture"
                    allowfullscreen>
                </iframe>
            `;
            return;
        }

        container.innerHTML = `
            <video src="${escapeHtml(url)}" autoplay muted loop controls playsinline
                style="width: 100%; height: 100%; object-fit: cover; display: block;">
            </video>
        `;
    }

    // --- LOGOS DINÂMICAS COM ESCALA ADAPTATIVA (IDÊNTICO A buildLogosHtml) ---
    function buildPublicLogosHtml(slide) {
        const logos = Array.isArray(slide.logos) ? slide.logos : ["barueri"];
        if (logos.length === 0) return "";

        const forceLightCard = (slide.template === "video");
        const hasBg = !forceLightCard && (!!(slide.bgGeral || slide.bgCapa) || isDarkHexPublic(slide.corFundo));
        const textColor = hasBg ? "#ffffff" : "#0f172a";
        const barueriColor = hasBg ? "#ffffff" : "#0284c7";

        const activeCount = logos.filter(l => l !== "custom" || !!slide.customLogoImg).length;
        const scaleMap = { 1: 0.90, 2: 0.78, 3: 0.66, 4: 0.56 };
        const f = activeCount <= 4 ? (scaleMap[activeCount] || 0.90) : 0.48;
        const sz = (base) => `${(base * f).toFixed(2)}cqw`;

        let html = `<div class="slide-logos-row" data-logo-count="${activeCount}" style="display:flex; align-items:center; gap:${sz(1.6)}; flex-wrap:nowrap; white-space:nowrap;">`;

        if (logos.includes("barueri")) {
            html += `
            <div style="display:flex; align-items:center; gap:${sz(0.7)}; flex-shrink:0;">
                <img src="/static/img/logo-barueri.jpeg" style="width:${sz(3.6)}; height:${sz(3.6)}; object-fit:contain; border-radius:0.4cqw;">
                <div style="display:flex; flex-direction:column; line-height:1.05;">
                    <span style="font-size:${sz(1.05)}; font-weight:600; color:${textColor}; text-transform:uppercase; letter-spacing:0.02em;">Prefeitura de</span>
                    <span style="font-size:${sz(1.85)}; font-weight:800; color:${barueriColor}; text-transform:uppercase;">Barueri</span>
                </div>
            </div>`;
        }
        if (logos.includes("sit")) {
            html += `
            <div style="display:flex; flex-direction:column; line-height:1.05; text-align:right; flex-shrink:0;">
                <span style="font-size:${sz(0.95)}; font-weight:700; color:${textColor}; opacity:0.9;">SECRETARIA DE</span>
                <span style="font-size:${sz(1.25)}; font-weight:900; color:${textColor};">INOVAÇÃO E</span>
                <span style="font-size:${sz(1.1)}; font-weight:800; color:${textColor};">TECNOLOGIA</span>
            </div>`;
        }
        if (logos.includes("inovacao")) {
            html += `
            <div style="display:flex; align-items:center; gap:${sz(0.45)}; flex-shrink:0;">
                <i class="bi bi-cpu" style="font-size:${sz(2.5)}; color:${textColor};"></i>
                <div style="display:flex; flex-direction:column; line-height:1.02;">
                    <span style="font-size:${sz(1.55)}; font-weight:900; color:${textColor};">INOVAÇÃO</span>
                    <span style="font-size:${sz(0.92)}; font-weight:600; color:${textColor}; letter-spacing:0.06em;">BARUERI</span>
                </div>
            </div>`;
        }
        if (logos.includes("tv")) {
            html += `
            <div style="display:flex; align-items:center; gap:${sz(0.45)}; flex-shrink:0;">
                <i class="bi bi-play-btn" style="font-size:${sz(2.5)}; color:${textColor};"></i>
                <span style="font-size:${sz(1.45)}; font-weight:900; color:${textColor}; line-height:1;">TV INOVAÇÃO</span>
            </div>`;
        }
        if (logos.includes("onu")) {
            html += `
            <div style="display:flex; align-items:center; gap:${sz(0.45)}; flex-shrink:0;">
                <i class="bi bi-globe-americas" style="font-size:${sz(2.5)}; color:${textColor};"></i>
                <div style="display:flex; flex-direction:column; line-height:1.05;">
                    <span style="font-size:${sz(0.9)}; font-weight:600; color:${textColor};">Projetos alinhados</span>
                    <span style="font-size:${sz(1.45)}; font-weight:900; color:${textColor};">ONU BR</span>
                </div>
            </div>`;
        }
        if (logos.includes("custom") && slide.customLogoImg) {
            html += `
            <div style="display:flex; align-items:center; flex-shrink:0;">
                <img src="${slide.customLogoImg}" style="height:${sz(3.4)}; max-width:${sz(11)}; object-fit:contain;">
            </div>`;
        }

        html += `</div>`;
        return html;
    }

    // --- SLOTS GLOBAIS: LOGOS, ODS OFICIAIS & QR CODE (IDÊNTICO A updateSlotsVisibility) ---
    function renderSlideSlots(slide) {
        if (!activeSlideSurface) return;
        const tpl = slide.template || "capa";

        // 1. Logos
        const logosHtml = buildPublicLogosHtml(slide);
        activeSlideSurface.querySelectorAll(".slide-top-brand, .mp-logos-container").forEach(el => {
            if (!logosHtml) {
                el.style.display = "none";
                el.innerHTML = "";
            } else {
                el.style.display = "flex";
                el.innerHTML = logosHtml;
            }
        });

        // 2. ODS Oficiais (mesmo ID #global-ods-top-right e mesma grade do editor)
        const nums = (slide.odsNums || []).filter(v => v !== "");
        const hasOds = slide.ods && nums.length > 0;
        let odsHtml = "";
        if (hasOds) {
            const cols = nums.length <= 5 ? nums.length : Math.min(Math.ceil(nums.length / 2), 9);
            const tileSize = nums.length <= 4 ? "4.1cqw" : (nums.length <= 8 ? "3.3cqw" : "2.65cqw");
            const tileGap = nums.length <= 8 ? "0.45cqw" : "0.3cqw";
            odsHtml = `<div style="display: grid; grid-template-columns: repeat(${cols}, auto); gap: ${tileGap}; z-index: 1000; align-items: center;">`;
            nums.forEach(num => {
                const opt = ODS_OPTIONS[num] || { num, label: `ODS ${num}`, color: "#00689D" };
                odsHtml += `
                <div class="ods-official-tile" style="background-color: ${opt.color}; width: ${tileSize}; height: ${tileSize};" title="ODS ${opt.num} — ${escapeHtml(opt.label)}">
                    <img src="/static/img/ods/${opt.num}.svg" alt="ODS ${opt.num}" onerror="this.remove(); this.parentElement.innerHTML='<span style=&quot;font-size:1.5cqw;font-weight:900;color:#fff;&quot;>${opt.num}</span>';">
                </div>`;
            });
            odsHtml += `</div>`;
        }

        if (slotODS) { slotODS.style.display = "none"; slotODS.innerHTML = ""; }
        if (slotQRCode) { slotQRCode.style.display = "none"; }

        let odsContainer = document.getElementById("global-ods-top-right");
        if (!odsContainer) {
            odsContainer = document.createElement("div");
            odsContainer.id = "global-ods-top-right";
            odsContainer.style.cssText = "position: absolute; top: 2.2cqw; right: 2.5cqw; z-index: 1000;";
            activeSlideSurface.appendChild(odsContainer);
        }
        const isMpLinhaTempo = (tpl === "modulos_pilares" && (slide.mp_estilo || "linha_tempo") === "linha_tempo");
        if (tpl === "modulos_pilares") {
            renderMpOdsBadges(slide);
        }
        odsContainer.innerHTML = isMpLinhaTempo ? "" : odsHtml;
        odsContainer.style.display = (isMpLinhaTempo || !odsHtml) ? "none" : "block";

        // 3. QR Code (idêntico ao editor em todos os templates)
        let qrHtml = "";
        if (slide.qr) {
            const link = (slide.qrLink && slide.qrLink.trim() !== "") ? slide.qrLink.trim() : window.location.href;
            const qrInner = `<img src="https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=${encodeURIComponent(link)}" style="width:100%; height:100%; object-fit:contain;">`;
            qrHtml = `
            <div style="display: flex; align-items: center; justify-content: center; width: 5.2cqw; height: 5.2cqw; background: #ffffff; border: 0.2cqw solid #cbd5e1; border-radius: 0.6cqw; padding: 0.3cqw; overflow: hidden; flex-shrink: 0; z-index: 1000; box-shadow: 0 0.3cqw 0.8cqw rgba(0,0,0,0.1);">
                ${qrInner}
            </div>`;
        }
        const combinedHtml = `<div style="display: flex; gap: 1.5cqw; align-items: flex-end;">${qrHtml}</div>`;

        const globalContainer = activeSlideSurface.querySelector(".global-slots-container");
        const itOdsSlot = activeSlideSurface.querySelector(".it-ods-slot");
        const itQrSlot = activeSlideSurface.querySelector(".it-qr-slot");
        const indContent = activeSlideSurface.querySelector(".ind-content-wrapper");

        if (globalContainer) globalContainer.innerHTML = "";
        if (itOdsSlot) itOdsSlot.innerHTML = "";
        if (itQrSlot) itQrSlot.innerHTML = "";
        const oldInd = document.getElementById("dyn-ind-slots");
        if (oldInd) oldInd.remove();

        if (tpl === "capa" || tpl === "grafico" || tpl === "encerramento" || tpl === "apresentador" || tpl === "premios_marcos" || tpl === "video") {
            if (globalContainer) globalContainer.innerHTML = combinedHtml;
        } else if (tpl === "imagem_texto") {
            if (itQrSlot) itQrSlot.innerHTML = qrHtml;
        } else if (tpl === "indicadores") {
            if (indContent) {
                const w = document.createElement("div");
                w.id = "dyn-ind-slots";
                w.style.cssText = "position: absolute; bottom: 1.5cqw; right: 1.5cqw; z-index: 1000;";
                w.innerHTML = combinedHtml;
                indContent.appendChild(w);
            }
        }
    }

    // --- MOTOR DE POSICIONAMENTO EM GRID (100% IDÊNTICO A criar-apresentacao.js) ---
    const VALID_GRID_9 = [
        "top-left", "top-center", "top-right",
        "middle-left", "middle-center", "middle-right",
        "bottom-left", "bottom-center", "bottom-right"
    ];
    const VALID_CORNERS_4 = ["top-left", "top-right", "bottom-left", "bottom-right"];
    const TOP_ROW_ONLY = ["top-left", "top-center", "top-right"];
    const LEFT_RIGHT_ONLY = ["middle-left", "middle-right"];
    const TOP_AND_MIDDLE = ["top-left", "top-center", "top-right", "middle-left", "middle-center", "middle-right"];

    function getTemplateGridRules(tpl, slide) {
        const isMpLinha = (tpl === "modulos_pilares" && (!slide || (slide.mp_estilo || "linha_tempo") === "linha_tempo"));
        const rulesMap = {
            capa: { mode: "nine-grid", posTitulo: VALID_GRID_9, posTexto: VALID_GRID_9, posImagem: [], posLogos: VALID_CORNERS_4, posOds: VALID_CORNERS_4, defaultLogos: "top-left", defaultOds: "top-right" },
            grafico: { mode: "header-align", posTitulo: TOP_ROW_ONLY, posTexto: TOP_ROW_ONLY, posImagem: [], posLogos: VALID_CORNERS_4, posOds: VALID_CORNERS_4, defaultLogos: "top-left", defaultOds: "top-right" },
            indicadores: { mode: "header-align", posTitulo: TOP_ROW_ONLY, posTexto: TOP_ROW_ONLY, posImagem: [], posLogos: VALID_CORNERS_4, posOds: VALID_CORNERS_4, defaultLogos: "top-left", defaultOds: "top-right" },
            modulos_pilares: {
                mode: "header-align",
                posTitulo: TOP_ROW_ONLY,
                posTexto: TOP_ROW_ONLY,
                posImagem: isMpLinha ? LEFT_RIGHT_ONLY : [],
                posLogos: isMpLinha ? ["top-left", "top-right"] : VALID_CORNERS_4,
                posOds: isMpLinha ? ["bottom-left", "bottom-right"] : VALID_CORNERS_4,
                defaultLogos: isMpLinha ? "top-right" : "top-left",
                defaultOds: isMpLinha ? "bottom-right" : "top-right"
            },
            imagem_texto: { mode: "column-split", posTitulo: TOP_ROW_ONLY, posTexto: TOP_ROW_ONLY, posImagem: LEFT_RIGHT_ONLY, posLogos: VALID_CORNERS_4, posOds: VALID_CORNERS_4, defaultLogos: "top-left", defaultOds: "top-right" },
            apresentador: { mode: "column-split", posTitulo: TOP_ROW_ONLY, posTexto: TOP_ROW_ONLY, posImagem: LEFT_RIGHT_ONLY, posLogos: VALID_CORNERS_4, posOds: VALID_CORNERS_4, defaultLogos: "top-left", defaultOds: "top-right" },
            premios_marcos: { mode: "header-align", posTitulo: TOP_ROW_ONLY, posTexto: TOP_ROW_ONLY, posImagem: [], posLogos: VALID_CORNERS_4, posOds: VALID_CORNERS_4, defaultLogos: "top-left", defaultOds: "top-right" },
            mapa: { mode: "header-align", posTitulo: TOP_ROW_ONLY, posTexto: TOP_ROW_ONLY, posImagem: [], posLogos: VALID_CORNERS_4, posOds: VALID_CORNERS_4, defaultLogos: "top-left", defaultOds: "top-right" },
            encerramento: { mode: "nine-grid", posTitulo: TOP_AND_MIDDLE, posTexto: TOP_AND_MIDDLE, posImagem: [], posLogos: ["top-left", "top-right"], posOds: VALID_CORNERS_4, defaultLogos: "top-left", defaultOds: "top-right" },
            video: { mode: "nine-grid", posTitulo: VALID_GRID_9, posTexto: [], posImagem: [], posLogos: VALID_CORNERS_4, posOds: VALID_CORNERS_4, defaultLogos: "bottom-right", defaultOds: "top-right" }
        };
        return rulesMap[tpl] || rulesMap.capa;
    }

    function resetGridInlineStyles(el) {
        if (!el) return;
        el.classList.remove("grid-positioned-el", "grid-positioned-image");
        ["position", "top", "bottom", "left", "right", "transform", "text-align", "max-width", "width", "height", "z-index", "background", "padding", "border-radius", "box-shadow", "backdrop-filter"].forEach(p => el.style.removeProperty(p));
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
        let tx = "0", ty = "0";

        if (col === "left") {
            el.style.setProperty("left", "4cqw", "important");
            el.style.setProperty("right", "auto", "important");
            if (!isImage) { el.style.setProperty("text-align", "left", "important"); el.style.setProperty("max-width", "60%", "important"); }
        } else if (col === "center") {
            el.style.setProperty("left", "50%", "important");
            el.style.setProperty("right", "auto", "important");
            tx = "-50%";
            if (!isImage) { el.style.setProperty("text-align", "center", "important"); el.style.setProperty("max-width", "76%", "important"); }
        } else if (col === "right") {
            el.style.setProperty("right", "4cqw", "important");
            el.style.setProperty("left", "auto", "important");
            if (!isImage) { el.style.setProperty("text-align", "right", "important"); el.style.setProperty("max-width", "60%", "important"); }
        }

        if (isImage) {
            el.style.setProperty("width", opts.width || "38%", "important");
            el.style.setProperty("height", opts.height || "44%", "important");
            if (row === "top") { el.style.setProperty("top", "7.5cqw", "important"); el.style.setProperty("bottom", "auto", "important"); }
            else if (row === "middle") { el.style.setProperty("top", "50%", "important"); el.style.setProperty("bottom", "auto", "important"); ty = "-50%"; }
            else if (row === "bottom") { el.style.setProperty("bottom", "5cqw", "important"); el.style.setProperty("top", "auto", "important"); }
        } else {
            if (row === "top") {
                el.style.setProperty("top", (sameCell && isTexto) ? "15.5cqw" : "7.5cqw", "important");
                el.style.setProperty("bottom", "auto", "important");
            } else if (row === "middle") {
                el.style.setProperty("top", sameCell ? (isTitulo ? "43%" : "56%") : "50%", "important");
                el.style.setProperty("bottom", "auto", "important");
                ty = "-50%";
            } else if (row === "bottom") {
                el.style.setProperty("bottom", (sameCell && isTitulo) ? "14cqw" : "5.5cqw", "important");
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
        el.style.setProperty("transform", (tx !== "0" || ty !== "0") ? `translate(${tx}, ${ty})` : "none", "important");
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

    function applySlideGridPositions(slide) {
        const surface = activeSlideSurface;
        if (!surface || !slide) return;

        const tpl = slide.template || "capa";
        const rules = getTemplateGridRules(tpl, slide);

        const posTitulo = rules.posTitulo.includes(slide.posTitulo) ? slide.posTitulo : "";
        const posTexto = rules.posTexto.includes(slide.posTexto) ? slide.posTexto : "";
        const posImagem = rules.posImagem.includes(slide.posImagem) ? slide.posImagem : "";
        const posLogos = rules.posLogos.includes(slide.posLogos) ? slide.posLogos : rules.defaultLogos;
        const posOds = rules.posOds.includes(slide.posOds) ? slide.posOds : rules.defaultOds;

        const isAbsoluteNineGrid = (rules.mode === "nine-grid");
        if (posTitulo && isAbsoluteNineGrid) surface.setAttribute("data-has-pos-titulo", "1");
        else surface.removeAttribute("data-has-pos-titulo");
        if (posTexto && isAbsoluteNineGrid) surface.setAttribute("data-has-pos-texto", "1");
        else surface.removeAttribute("data-has-pos-texto");
        if (posImagem && isAbsoluteNineGrid) surface.setAttribute("data-has-pos-imagem", "1");
        else surface.removeAttribute("data-has-pos-imagem");

        const isMpLinhaTempo = (tpl === "modulos_pilares" && (slide.mp_estilo || "linha_tempo") === "linha_tempo");
        const effectivePosLogos = (isMpLinhaTempo && !rules.posLogos.includes(slide.posLogos)) ? "top-right" : posLogos;

        if (effectivePosLogos) {
            surface.setAttribute("data-has-pos-logos", "1");
            surface.setAttribute("data-pos-logos", effectivePosLogos);
        } else {
            surface.removeAttribute("data-has-pos-logos");
            surface.removeAttribute("data-pos-logos");
        }

        surface.querySelectorAll(".preview-titulo, .preview-subtitulo").forEach(el => {
            resetGridInlineStyles(el);
            el.style.removeProperty("align-self");
            el.style.removeProperty("margin-left");
            el.style.removeProperty("margin-right");
        });

        const itWrapper = surface.querySelector(".layout-imagem-texto .it-content-wrapper");
        const itLeft = surface.querySelector(".layout-imagem-texto .it-left");
        const apresRow = surface.querySelector(".layout-apresentador .apres-content-row");
        const apresLeftCol = surface.querySelector(".layout-apresentador .apres-left-col");
        const mpBgWrap = surface.querySelector(".mp-bg-image-wrapper");
        const mpTopRow = surface.querySelector(".mp-top-bar-row");
        const mpFooterRow = surface.querySelector(".mp-footer-row");

        resetGridInlineStyles(itLeft);
        resetGridInlineStyles(apresLeftCol);
        if (itWrapper) itWrapper.style.removeProperty("flex-direction");
        if (apresRow) apresRow.style.removeProperty("flex-direction");
        if (mpTopRow) mpTopRow.style.removeProperty("flex-direction");
        if (mpFooterRow) mpFooterRow.style.removeProperty("flex-direction");

        if (mpBgWrap) {
            mpBgWrap.style.top = "0";
            mpBgWrap.style.bottom = "0";
            mpBgWrap.style.width = "38%";
            mpBgWrap.style.height = "auto";
            mpBgWrap.style.transform = "none";
            mpBgWrap.style.left = (posImagem === "middle-right") ? "auto" : "0";
            mpBgWrap.style.right = (posImagem === "middle-right") ? "0" : "auto";
        }

        const layout = getActiveLayoutContainer(surface, tpl, slide) || surface;
        if (rules.mode === "header-align" || rules.mode === "column-split") {
            if (posTitulo) layout.querySelectorAll(".preview-titulo").forEach(el => applyHeaderAlignToText(el, posTitulo));
            if (posTexto) layout.querySelectorAll(".preview-subtitulo").forEach(el => applyHeaderAlignToText(el, posTexto));
            if (isMpLinhaTempo && mpTopRow && effectivePosLogos === "top-left") mpTopRow.style.flexDirection = "row-reverse";
            if (isMpLinhaTempo && mpFooterRow && posOds === "bottom-left") mpFooterRow.style.flexDirection = "row-reverse";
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

        if (posImagem && tpl !== "video") {
            if (tpl === "imagem_texto" && itWrapper) {
                itWrapper.style.flexDirection = (posImagem === "middle-right") ? "row-reverse" : "row";
            } else if (tpl === "apresentador" && apresRow) {
                apresRow.style.direction = (posImagem === "middle-right") ? "rtl" : "ltr";
                Array.from(apresRow.children).forEach(ch => { ch.style.direction = "ltr"; });
            } else if (tpl === "modulos_pilares" && mpBgWrap) {
                const mpBgOverlay = document.getElementById("mpBgOverlay");
                const bgHex = slide.corFundo || "#ffffff";
                const isDarkBg = isDarkHexPublic(bgHex);
                if (mpBgOverlay) {
                    const fadeDir = (posImagem === "middle-right") ? "to left" : "to right";
                    mpBgOverlay.style.background = isDarkBg
                        ? `linear-gradient(${fadeDir}, rgba(8, 16, 38, 0.15) 0%, rgba(8, 16, 38, 0.65) 62%, ${bgHex} 100%)`
                        : `linear-gradient(${fadeDir}, rgba(255, 255, 255, 0.20) 0%, rgba(255, 255, 255, 0.78) 65%, ${bgHex} 100%)`;
                }
            }
        }

        const odsContainer = document.getElementById("global-ods-top-right");
        if (odsContainer) {
            const hasLogos = Array.isArray(slide.logos) && slide.logos.length > 0;
            const effectiveLogosCorner = effectivePosLogos || rules.defaultLogos;
            const collidesWithLogos = hasLogos && (posOds === effectiveLogosCorner);
            const vOffset = collidesWithLogos ? "8.2cqw" : "2.2cqw";

            odsContainer.style.top = "auto";
            odsContainer.style.bottom = "auto";
            odsContainer.style.left = "auto";
            odsContainer.style.right = "auto";
            odsContainer.style.removeProperty("transform");
            odsContainer.style.removeProperty("transform-origin");

            if (posOds === "top-left") { odsContainer.style.top = vOffset; odsContainer.style.left = "2.5cqw"; }
            else if (posOds === "top-right") { odsContainer.style.top = vOffset; odsContainer.style.right = "2.5cqw"; }
            else if (posOds === "bottom-left") { odsContainer.style.bottom = vOffset; odsContainer.style.left = "2.5cqw"; }
            else if (posOds === "bottom-right") { odsContainer.style.bottom = vOffset; odsContainer.style.right = "2.5cqw"; }
        }

        requestAnimationFrame(() => resolvePublicSlideCollisions(surface, slide));
    }

    // --- MOTOR ANTI-SOBREPOSIÇÃO + GARANTIA GEOMÉTRICA SEM CORTES DE BORDA ---
    function clampElementsInsideSurface(surface) {
        if (!surface) return;
        const sRect = surface.getBoundingClientRect();
        if (sRect.width < 40 || sRect.height < 40) return;

        const pad = 10;
        const floatingIds = [
            surface.querySelector("#global-ods-top-right"),
            surface.querySelector(".global-slots-container"),
            ...Array.from(surface.querySelectorAll(".slide-top-brand"))
        ].filter(Boolean);

        floatingIds.forEach(el => {
            const st = window.getComputedStyle(el);
            if (st.display === "none" || st.visibility === "hidden") return;
            const r = el.getBoundingClientRect();
            if (r.width <= 1 || r.height <= 1) return;

            if (r.bottom > sRect.bottom - pad) {
                el.setAttribute("data-ao-adjusted", "1");
                el.style.setProperty("top", "auto", "important");
                el.style.setProperty("bottom", `${pad}px`, "important");
            }
            if (r.top < sRect.top + pad) {
                el.setAttribute("data-ao-adjusted", "1");
                el.style.setProperty("bottom", "auto", "important");
                el.style.setProperty("top", `${pad}px`, "important");
            }
            if (r.right > sRect.right - pad) {
                el.setAttribute("data-ao-adjusted", "1");
                el.style.setProperty("left", "auto", "important");
                el.style.setProperty("right", `${pad}px`, "important");
            }
            if (r.left < sRect.left + pad) {
                el.setAttribute("data-ao-adjusted", "1");
                el.style.setProperty("right", "auto", "important");
                el.style.setProperty("left", `${pad}px`, "important");
            }
        });
    }

    function resolvePublicSlideCollisions(surface, slide) {
        if (!surface || !slide) return;
        const tpl = slide.template || "capa";

        const sRect = surface.getBoundingClientRect();
        if (sRect.width < 40 || sRect.height < 40) return;

        if (tpl === "video") {
            clampElementsInsideSurface(surface);
            return;
        }

        const isVis = (el) => {
            if (!el) return false;
            const st = window.getComputedStyle(el);
            if (st.display === "none" || st.visibility === "hidden" || parseFloat(st.opacity) === 0) return false;
            const r = el.getBoundingClientRect();
            return r.width > 1 && r.height > 1;
        };
        const overlaps = (a, b, pad = 6) => {
            if (!a || !b || a.width <= 1 || a.height <= 1 || b.width <= 1 || b.height <= 1) return false;
            return !(a.right + pad <= b.left || a.left >= b.right + pad || a.bottom + pad <= b.top || a.top >= b.bottom + pad);
        };
        const setCorner = (el, corner, v = "2cqw", h = "2.5cqw") => {
            el.style.setProperty("position", "absolute", "important");
            el.style.setProperty("top", corner.startsWith("top-") ? v : "auto", "important");
            el.style.setProperty("bottom", corner.startsWith("bottom-") ? v : "auto", "important");
            el.style.setProperty("left", corner.endsWith("-left") ? h : "auto", "important");
            el.style.setProperty("right", corner.endsWith("-right") ? h : "auto", "important");
            el.style.setProperty("transform-origin", corner.replace("-", " "), "important");
        };

        const layout = getActiveLayoutContainer(surface, tpl, slide) || surface;

        surface.querySelectorAll("[data-ao-adjusted='1']").forEach(el => {
            el.removeAttribute("data-ao-adjusted");
            el.style.removeProperty("margin-top");
            el.style.removeProperty("margin-bottom");
            if (el.classList.contains("slide-top-brand")) {
                ["transform", "transform-origin", "position", "top", "bottom", "left", "right"].forEach(p => el.style.removeProperty(p));
            }
            if (el.id === "global-ods-top-right") {
                el.style.removeProperty("transform");
                el.style.removeProperty("transform-origin");
            }
        });

        const logosEl = layout.querySelector(".slide-top-brand");
        const titleEl = layout.querySelector(".preview-titulo");
        const subtitleEl = layout.querySelector(".preview-subtitulo");
        const odsEl = document.getElementById("global-ods-top-right");
        const qrEl = surface.querySelector(".global-slots-container");

        if (isVis(logosEl) && surface.getAttribute("data-has-pos-logos") === "1") {
            const logoPos = surface.getAttribute("data-pos-logos") || "top-left";
            const lr = logosEl.getBoundingClientRect();
            const safeCqw = Math.max(5.8, Math.min(13.5, (lr.height / sRect.width) * 100 + 3.4));
            if (logoPos.startsWith("top-")) surface.style.setProperty("--logo-safe-top", `${safeCqw.toFixed(2)}cqw`);
            else surface.style.setProperty("--logo-safe-bottom", `${safeCqw.toFixed(2)}cqw`);
        } else {
            surface.style.removeProperty("--logo-safe-top");
            surface.style.removeProperty("--logo-safe-bottom");
        }

        if (isVis(logosEl) && (isVis(titleEl) || isVis(subtitleEl))) {
            let lRect = logosEl.getBoundingClientRect();
            const tRect = isVis(titleEl) ? titleEl.getBoundingClientRect() : null;
            const subRect = isVis(subtitleEl) ? subtitleEl.getBoundingClientRect() : null;
            const hits = () => (tRect && overlaps(lRect, tRect, 6)) || (subRect && overlaps(lRect, subRect, 6));

            if (hits()) {
                logosEl.setAttribute("data-ao-adjusted", "1");
                const cur = surface.getAttribute("data-pos-logos") || "top-right";
                for (const sc of [0.85, 0.74, 0.64]) {
                    logosEl.style.setProperty("transform-origin", cur.replace("-", " "), "important");
                    logosEl.style.setProperty("transform", `scale(${sc})`, "important");
                    lRect = logosEl.getBoundingClientRect();
                    if (!hits()) break;
                }
                if (hits()) {
                    for (const c of ["top-right", "bottom-right", "bottom-left", "top-left"].filter(x => x !== cur)) {
                        setCorner(logosEl, c);
                        logosEl.style.setProperty("transform", "scale(0.82)", "important");
                        lRect = logosEl.getBoundingClientRect();
                        if (!hits()) break;
                    }
                }
            }
        }

        if (isVis(titleEl) && isVis(subtitleEl)) {
            const tRect = titleEl.getBoundingClientRect();
            const subRect = subtitleEl.getBoundingClientRect();
            if (overlaps(tRect, subRect, 4)) {
                subtitleEl.setAttribute("data-ao-adjusted", "1");
                const shift = Math.ceil(tRect.bottom + 10 - subRect.top);
                if (window.getComputedStyle(subtitleEl).position === "absolute") {
                    const clamped = Math.min(sRect.height - subRect.height - 8, (subRect.top - sRect.top) + shift);
                    subtitleEl.style.setProperty("top", `${Math.max(8, clamped)}px`, "important");
                    subtitleEl.style.setProperty("bottom", "auto", "important");
                } else {
                    subtitleEl.style.setProperty("margin-top", `${Math.max(8, shift)}px`, "important");
                }
            }
        }

        if (isVis(odsEl)) {
            const blockers = [logosEl, titleEl, subtitleEl, qrEl].filter(isVis);
            const odsHits = () => blockers.some(b => overlaps(odsEl.getBoundingClientRect(), b.getBoundingClientRect(), 5));
            if (odsHits()) {
                odsEl.setAttribute("data-ao-adjusted", "1");
                let moved = false;
                for (const c of ["bottom-right", "top-right", "bottom-left", "top-left"]) {
                    setCorner(odsEl, c, "2.2cqw", "2.5cqw");
                    if (!odsHits()) { moved = true; break; }
                }
                if (!moved) {
                    setCorner(odsEl, "bottom-right", "1.8cqw", "2.2cqw");
                    odsEl.style.setProperty("transform", "scale(0.75)", "important");
                }
            }
        }

        clampElementsInsideSurface(surface);
    }

    // --- TELA CHEIA NATIVA (F11 AUTOMÁTICO) ---
    const isInsideOverlayIframe = (window.self !== window.top);
    let awaitingFirstFullscreenGesture = false;

    function isCurrentlyFullscreen() {
        return Boolean(
            document.fullscreenElement ||
            document.webkitFullscreenElement ||
            (window.innerHeight >= window.screen.height - 4 && window.innerWidth >= window.screen.width - 4)
        );
    }

    async function requestNativeFullscreen() {
        const target = previewModal || document.documentElement;
        try {
            if (!document.fullscreenElement && !document.webkitFullscreenElement) {
                if (target.requestFullscreen) {
                    await target.requestFullscreen();
                } else if (target.webkitRequestFullscreen) {
                    await target.webkitRequestFullscreen();
                } else if (document.documentElement.requestFullscreen) {
                    await document.documentElement.requestFullscreen();
                }
            }
            awaitingFirstFullscreenGesture = false;
            return true;
        } catch (err) {
            return false;
        }
    }

    async function toggleFullscreen() {
        try {
            if (!document.fullscreenElement && !document.webkitFullscreenElement) {
                await requestNativeFullscreen();
            } else if (document.exitFullscreen) {
                await document.exitFullscreen();
            } else if (document.webkitExitFullscreen) {
                await document.webkitExitFullscreen();
            }
        } catch (e) {}
    }

    // Ao abrir por link direto no navegador, tenta entrar em F11 imediatamente;
    // se o navegador exigir 1 interação por segurança, ativa o F11 no primeiro clique/tecla sem pular o Slide 1.
    if (!isInsideOverlayIframe && !isCurrentlyFullscreen()) {
        requestNativeFullscreen().then(ok => {
            if (!ok && !isCurrentlyFullscreen()) {
                awaitingFirstFullscreenGesture = true;
            }
        });
    }

    // --- NAVEGAÇÃO ENTRE OS SLIDES ---
    function navegarSlidePreview(direcao) {
        const novoIndex = currentIndex + direcao;
        if (novoIndex >= 0 && novoIndex < slides.length) {
            currentIndex = novoIndex;
            renderActiveSlide();
        }
    }

    document.addEventListener("keydown", (e) => {
        if (e.key === "Escape" && isInsideOverlayIframe) {
            e.preventDefault();
            try { window.parent.postMessage({ type: "cb-exit-presentation" }, "*"); } catch (_) {}
            return;
        }
        if (awaitingFirstFullscreenGesture && !isCurrentlyFullscreen() && e.key !== "Escape") {
            requestNativeFullscreen();
        }
        if (e.key === "ArrowRight" || e.key === " " || e.key === "PageDown" || e.key === "Enter" || e.key === "ArrowDown") {
            e.preventDefault();
            navegarSlidePreview(1);
        } else if (e.key === "ArrowLeft" || e.key === "PageUp" || e.key === "Backspace" || e.key === "ArrowUp") {
            e.preventDefault();
            navegarSlidePreview(-1);
        } else if (e.key === "Home") {
            e.preventDefault();
            currentIndex = 0;
            renderActiveSlide();
        } else if (e.key === "End") {
            e.preventDefault();
            currentIndex = slides.length - 1;
            renderActiveSlide();
        } else if (e.key === "f" || e.key === "F" || e.key === "F11") {
            e.preventDefault();
            toggleFullscreen();
        }
    });

    if (previewModal) {
        previewModal.addEventListener("click", async (e) => {
            if (e.target.closest("#slideMapContainer, .leaflet-container, #mapaPontosInteresseCard, #slideVideoContainer, #itVideoWrapper, video, iframe, button, a, input, select, textarea")) {
                return;
            }
            // Se aberto via link direto frio, o 1º clique entra em F11 sem pular o primeiro slide
            if (awaitingFirstFullscreenGesture && !isCurrentlyFullscreen()) {
                awaitingFirstFullscreenGesture = false;
                await requestNativeFullscreen();
                return;
            }
            const clickX = e.clientX;
            if (clickX < window.innerWidth * 0.25) {
                navegarSlidePreview(-1);
            } else {
                navegarSlidePreview(1);
            }
        });
    }

    let touchStartX = 0;
    let touchStartY = 0;
    document.addEventListener("touchstart", (e) => {
        if (e.touches.length === 1) {
            touchStartX = e.touches[0].clientX;
            touchStartY = e.touches[0].clientY;
        }
    }, { passive: true });

    document.addEventListener("touchend", (e) => {
        if (e.changedTouches.length === 1) {
            const diffX = e.changedTouches[0].clientX - touchStartX;
            const diffY = e.changedTouches[0].clientY - touchStartY;
            if (Math.abs(diffX) > 50 && Math.abs(diffX) > Math.abs(diffY)) {
                navegarSlidePreview(diffX < 0 ? 1 : -1);
            }
        }
    }, { passive: true });

    const refreshAfterResize = () => {
        const curSlide = slides[currentIndex];
        if (!curSlide) return;
        if (curSlide.template === "mapa" && slideMapInstance) {
            slideMapInstance.invalidateSize();
        } else if (curSlide.template === "grafico" && slideChartInstance) {
            slideChartInstance.resize();
        }
        applySlideGridPositions(curSlide);
    };

    window.addEventListener("resize", refreshAfterResize);
    document.addEventListener("fullscreenchange", () => setTimeout(refreshAfterResize, 150));
    document.addEventListener("webkitfullscreenchange", () => setTimeout(refreshAfterResize, 150));

    // Inicialização
    renderActiveSlide();
});
