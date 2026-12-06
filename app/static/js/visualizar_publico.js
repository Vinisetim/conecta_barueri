/**
 * Conecta Barueri - Modo Apresentação Público (Link de Compartilhamento)
 * Fidelidade visual e técnica absoluta com o editor original do site.
 * Suporta tela cheia proporcional 16:9, OpenStreetMap (sem requisição de API key),
 * Chart.js, GeoJSON de Barueri e Brasil, ODS e QR Code.
 */

document.addEventListener("DOMContentLoaded", () => {
    // --- DADOS DOS SLIDES E IDENTIDADE VISUAL VINDOS DO SERVIDOR ---
    const slides = Array.isArray(window.SLIDES_DADOS) ? window.SLIDES_DADOS : [];
    const identidadeVisual = window.IDENTIDADE_VISUAL || { ods: [], logos: [], cores: [], fontes: [] };
    let currentIndex = 0;

    function obterOdsPublic(num) {
        const nStr = String(num || "").trim();
        const found = (identidadeVisual.ods || []).find(o => String(o.numero) === nStr);
        return {
            num: nStr,
            color: (found && found.cor_hex) ? found.cor_hex : "#00689D",
            icone_url: (found && found.icone_url) ? found.icone_url.trim() : `/static/img/ods/${nStr}.svg`
        };
    }

    function obterLogoPublic(codigo) {
        return (identidadeVisual.logos || []).find(l => String(l.codigo) === String(codigo)) || null;
    }

    function obterFamiliaFontePublic(nomeFonte, padrao = "'Inter', sans-serif") {
        if (!nomeFonte) return padrao;
        const found = (identidadeVisual.fontes || []).find(
            f => String(f.nome || "").toLowerCase() === String(nomeFonte).toLowerCase()
        );
        return found ? found.familia_css : `'${nomeFonte}', sans-serif`;
    }

    function normalizarTextoConquistaPublic(valor) {
        if (valor === null || valor === undefined) return "";
        if (typeof valor === "object") {
            const d = String(valor.destaque || valor.titulo || "").trim();
            const r = String(valor.rotulo || valor.subtitulo || valor.texto || "").trim();
            if (d && r) return `${d} | ${r}`;
            return d || r || "";
        }
        return String(valor).trim();
    }

    function separarConquistaPublic(texto) {
        const clean = normalizarTextoConquistaPublic(texto);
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

    // Se não houver slides salvos, criar slide de capa padrão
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
    const previewContainer = document.getElementById("previewContainer");
    const activeSlideSurface = document.getElementById("activeSlideSurface");

    // Layouts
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

    // Slots
    const slotODS = document.getElementById("slotODS");
    const slotQRCode = document.getElementById("slotQRCode");
    const qrCodeImg = document.getElementById("qrCodeImg");
    const qrCodePlaceholder = document.getElementById("qrCodePlaceholder");

    // Instâncias de Mapa e Gráfico
    let slideMapInstance = null;
    let slideMapMarkers = [];
    let slideChartInstance = null;

    // --- CATÁLOGOS E DADOS DE FALLBACK ---
    const MAPA_LOCAIS_CATALOGO = {
        barueri: [
            { id: "alphaville", nome: "Alphaville", lat: -23.4927, lng: -46.8508 },
            { id: "centro", nome: "Centro", lat: -23.5044, lng: -46.8756 },
            { id: "engenho_novo", nome: "Engenho Novo", lat: -23.5123, lng: -46.8934 },
            { id: "parque_camargos", nome: "Parque dos Camargos", lat: -23.5189, lng: -46.8834 },
            { id: "jardim_silveira", nome: "Jardim Silveira", lat: -23.5234, lng: -46.8889 },
            { id: "jardim_belval", nome: "Jardim Belval", lat: -23.5134, lng: -46.8845 },
            { id: "tambore", nome: "Tamboré", lat: -23.4889, lng: -46.8423 },
            { id: "cruz_preta", nome: "Cruz Preta", lat: -23.4956, lng: -46.8823 },
            { id: "aldeia_barueri", nome: "Aldeia de Barueri", lat: -23.5012, lng: -46.8645 },
            { id: "vale_sol", nome: "Vale do Sol", lat: -23.5312, lng: -46.8978 }
        ],
        brasil: [
            { id: "brasilia", nome: "Brasília (DF)", lat: -15.793889, lng: -47.882778 },
            { id: "sao_paulo", nome: "São Paulo (SP)", lat: -23.55052, lng: -46.633308 },
            { id: "rio_de_janeiro", nome: "Rio de Janeiro (RJ)", lat: -22.906847, lng: -43.172896 },
            { id: "salvador", nome: "Salvador (BA)", lat: -12.9777, lng: -38.5016 },
            { id: "curitiba", nome: "Curitiba (PR)", lat: -25.4284, lng: -49.2733 }
        ]
    };

    const INDICADORES_FALLBACK = [
        { id: 1, id_padrao: 1, nome: "Processos 100% Digitais (Barueri Sem Papel)", valor: "98.4 %", icone: "bi-cpu", cor: "#0052ff", historico: [{ periodo: "2020", valor: 34.0 }, { periodo: "2021", valor: 61.5 }, { periodo: "2022", valor: 82.0 }, { periodo: "2023", valor: 94.2 }, { periodo: "2024", valor: 98.4 }] },
        { id: 2, id_padrao: 2, nome: "Pontos de Conexão Wi-Fi Gratuita nos Bairros", valor: "185 pontos", icone: "bi-wifi", cor: "#10b981", historico: [{ periodo: "2020", valor: 45 }, { periodo: "2021", valor: 80 }, { periodo: "2022", valor: 120 }, { periodo: "2023", valor: 160 }, { periodo: "2024", valor: 185 }] },
        { id: 3, id_padrao: 3, nome: "Consultas Médicas Realizadas na Rede Básica", valor: "2.45 milhões", icone: "bi-heart-pulse", cor: "#3b82f6", historico: [{ periodo: "2020", valor: 1.8 }, { periodo: "2021", valor: 1.95 }, { periodo: "2022", valor: 2.15 }, { periodo: "2023", valor: 2.38 }, { periodo: "2024", valor: 2.45 }] },
        { id: 4, id_padrao: 4, nome: "Índice de Cobertura Vacinal Pediátrica", valor: "96.8 %", icone: "bi-shield-check", cor: "#a855f7", historico: [{ periodo: "2020", valor: 88.5 }, { periodo: "2021", valor: 91.2 }, { periodo: "2022", valor: 93.7 }, { periodo: "2023", valor: 95.4 }, { periodo: "2024", valor: 96.8 }] }
    ];

    let catalogoIndicadores = INDICADORES_FALLBACK;
    // Tenta carregar indicadores reais do banco em segundo plano
    fetch("/api/indicadores")
        .then(res => res.json())
        .then(data => {
            const lista = Array.isArray(data) ? data : (Array.isArray(data?.indicadores) ? data.indicadores : []);
            if (lista.length > 0) {
                catalogoIndicadores = lista;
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

    // --- RENDERIZADOR DO SLIDE ATIVO ---
    function renderActiveSlide() {
        if (!activeSlideSurface || slides.length === 0) return;

        const slide = slides[currentIndex] || slides[0];
        const tpl = slide.template || "capa";

        // 1. Atualizar Classe da Superfície do Slide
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

        // 3. Cor/Imagem de fundo da superfície em camada dedicada (#slideBgLayer) + Filtro de Contraste/Blur
        const slideBgLayer = document.getElementById("slideBgLayer");
        const bgImgUrl = slide.bgGeral || slide.bgCapa || "";
        const filtroFundo = slide.filtroFundo || "nenhum";
        activeSlideSurface.dataset.filtroFundo = filtroFundo;
        activeSlideSurface.style.backgroundImage = "";

        if (tpl === "modulos_pilares" && (slide.mp_estilo || "linha_tempo") === "linha_tempo") {
            activeSlideSurface.style.background = slide.corFundo || "#ffffff";
            if (slideBgLayer) { slideBgLayer.style.backgroundImage = ""; slideBgLayer.style.opacity = "0"; }
        } else if (tpl === "video") {
            activeSlideSurface.style.background = "#000000";
            if (slideBgLayer) { slideBgLayer.style.backgroundImage = ""; slideBgLayer.style.opacity = "0"; }
        } else if (bgImgUrl) {
            activeSlideSurface.style.background = slide.corFundo || "#ffffff";
            if (slideBgLayer) {
                slideBgLayer.style.backgroundImage = `url('${bgImgUrl}')`;
                slideBgLayer.style.opacity = "1";
            } else {
                activeSlideSurface.style.backgroundImage = `url('${bgImgUrl}')`;
                activeSlideSurface.style.backgroundSize = "cover";
                activeSlideSurface.style.backgroundPosition = "center";
            }
        } else {
            activeSlideSurface.style.background = slide.corFundo || "#ffffff";
            if (slideBgLayer) { slideBgLayer.style.backgroundImage = ""; slideBgLayer.style.opacity = "0"; }
        }

        const isDarkSurface = isDarkHexPublic(slide.corFundo) || (!!bgImgUrl && filtroFundo !== "nenhum" && filtroFundo !== "borrar") || filtroFundo === "escurecer_75" || filtroFundo === "escurecer_50" || filtroFundo === "escurecer_borrar";
        activeSlideSurface.classList.toggle("is-dark-bg", isDarkSurface);

        // 5. Exibir o layout ativo e renderizar o conteúdo específico
        let currentLayout = null;
        if (tpl === "capa") {
            if (layoutCapa) {
                layoutCapa.style.display = "flex";
                currentLayout = layoutCapa;
                renderSlideCapa(slide);
            }
        } else if (tpl === "modulos_pilares") {
            if (layoutModulosPilares) {
                layoutModulosPilares.style.display = "flex";
                currentLayout = layoutModulosPilares;
                renderSlideModulosPilares(slide);
            }
        } else if (tpl === "indicadores") {
            if (layoutIndicadores) {
                layoutIndicadores.style.display = "flex";
                currentLayout = layoutIndicadores;
                renderSlideIndicadores(slide);
            }
        } else if (tpl === "grafico") {
            if (layoutGrafico) {
                layoutGrafico.style.display = "flex";
                currentLayout = layoutGrafico;
                renderSlideChart(slide);
            }
        } else if (tpl === "imagem_texto") {
            if (layoutImgTexto) {
                layoutImgTexto.style.display = "flex";
                currentLayout = layoutImgTexto;
                renderSlideImagemTexto(slide);
            }
        } else if (tpl === "mapa") {
            if (layoutMapa) {
                layoutMapa.style.display = "flex";
                currentLayout = layoutMapa;
                renderSlideMap(slide);
            }
        } else if (tpl === "premios_marcos") {
            if (layoutPremiosMarcos) {
                layoutPremiosMarcos.style.display = "flex";
                currentLayout = layoutPremiosMarcos;
                renderSlidePremiosMarcos(slide);
            }
        } else if (tpl === "apresentador") {
            if (layoutApresentador) {
                layoutApresentador.style.display = "flex";
                currentLayout = layoutApresentador;
                renderSlideApresentador(slide);
            }
        } else if (tpl === "encerramento") {
            if (layoutEncerramento) {
                layoutEncerramento.style.display = "flex";
                currentLayout = layoutEncerramento;
                renderSlideEncerramento(slide);
            }
        } else if (tpl === "video") {
            if (layoutVideo) {
                layoutVideo.style.display = "block";
                currentLayout = layoutVideo;
                renderSlideVideo(slide);
            }
        }

        // 6. Atualizar Textos Gerais (Título e Subtítulo)
        const videoTitleOverlay = document.getElementById("videoTitleOverlay");
        const rawTitulo = (slide.titulo || "").trim();
        if (videoTitleOverlay) {
            videoTitleOverlay.style.display = (tpl === "video" && rawTitulo) ? "flex" : "none";
        }
        if (currentLayout) {
            const alinhamento = slide.alinhamentoTexto || "";
            const isDivisorCapa = (tpl === "capa" && slide.capaTipo === "divisor");
            const famTitulo = obterFamiliaFontePublic(slide.fonteTitulo || "Montserrat", "'Montserrat', sans-serif");
            const famSubtitulo = obterFamiliaFontePublic(slide.fonteSubtitulo || "Inter", "'Inter', sans-serif");
            const titulos = currentLayout.querySelectorAll(".preview-titulo, .slide-title-preview");
            titulos.forEach(el => {
                el.style.setProperty("font-family", famTitulo, "important");
                if (el.classList.contains("video-title-text")) {
                    el.textContent = rawTitulo;
                    const isDarkDefault = !slide.corTitulo || ["#0f172a", "#0f2454"].includes(String(slide.corTitulo).toLowerCase());
                    el.style.setProperty("color", isDarkDefault ? "#ffffff" : slide.corTitulo, "important");
                    if (slide.tamanhoTitulo) el.style.setProperty("font-size", `${Math.max(parseFloat(slide.tamanhoTitulo) || 4.8, 2.2)}cqw`, "important");
                } else {
                    if (tpl === "modulos_pilares" && slide.mp_estilo === "linha_tempo") {
                        el.textContent = slide.titulo || "Módulos e Pilares";
                    } else {
                        el.textContent = slide.titulo || "";
                    }
                    const isPrem = (tpl === "premios_marcos");
                    const corTit = (isPrem && (!slide.corTitulo || slide.corTitulo === "#0f172a")) ? "#ffffff" : slide.corTitulo;
                    const tamTit = (isPrem && (!slide.tamanhoTitulo || Number(slide.tamanhoTitulo) === 4.0)) ? 3.4 : slide.tamanhoTitulo;
                    if (corTit) el.style.setProperty("color", corTit, "important");
                    if (tamTit) el.style.setProperty("font-size", `${tamTit}cqw`, "important");
                    el.style.textAlign = (alinhamento && !isDivisorCapa) ? alinhamento : "";
                }
            });

            const subtitulos = currentLayout.querySelectorAll(".preview-subtitulo, .slide-subtitle-preview");
            subtitulos.forEach(el => {
                el.style.setProperty("font-family", famSubtitulo, "important");
                el.textContent = slide.subtitulo || "";
                const isPrem = (tpl === "premios_marcos");
                const corSub = (isPrem && (!slide.corSubtitulo || slide.corSubtitulo === "#64748b")) ? "#cbd5e1" : slide.corSubtitulo;
                const tamSub = (isPrem && (!slide.tamanhoSubtitulo || Number(slide.tamanhoSubtitulo) === 1.8)) ? 1.25 : slide.tamanhoSubtitulo;
                if (corSub) el.style.setProperty("color", corSub, "important");
                if (tamSub) el.style.setProperty("font-size", `${tamSub}cqw`, "important");
                el.style.textAlign = (alinhamento && !isDivisorCapa) ? alinhamento : "";
            });
        }

        // 7. Atualizar Slots Globais (ODS & QR Code)
        renderSlideSlots(slide);

        // 8. Aplicar Posicionamento em Grid (9 posições p/ conteúdo, 4 cantos p/ Logos & ODS)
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

    // --- TEMPLATE 2: MÓDULOS E PILARES ---
    function renderSlideModulosPilares(slide) {
        if (!layoutModulosPilares) return;
        const mpViewLinhaTempo = document.getElementById("mpViewLinhaTempo");
        const mpViewCards = document.getElementById("mpViewCards");

        const estilo = slide.mp_estilo || "linha_tempo";
        const bgHex = slide.corFundo || "#ffffff";
        const isDarkBg = isDarkHexPublic(bgHex);
        const qtdItens = Math.min(Math.max(parseInt(slide.mp_qtd_itens, 10) || 3, 1), 5);

        if (estilo === "linha_tempo") {
            if (mpViewLinhaTempo) {
                mpViewLinhaTempo.style.display = "flex";
                mpViewLinhaTempo.style.background = bgHex;
            }
            if (mpViewCards) mpViewCards.style.display = "none";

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

            const previewMpTitulo = layoutModulosPilares.querySelector(".preview-mp-titulo");
            if (previewMpTitulo) previewMpTitulo.textContent = slide.titulo || "Módulos e Pilares";

            const previewMpSubtitulo = layoutModulosPilares.querySelector(".preview-mp-subtitulo");
            if (previewMpSubtitulo) {
                previewMpSubtitulo.textContent = slide.subtitulo || "Principais pontos, indicadores e diretrizes estratégicas do projeto.";
            }

            // Timeline items (1 a 5)
            const mpTimelineLine = document.getElementById("mpTimelineLine");
            if (mpTimelineLine) {
                mpTimelineLine.style.display = qtdItens > 1 ? "block" : "none";
                mpTimelineLine.style.borderTop = isDarkBg ? "1.5px dashed rgba(255,255,255,0.45)" : "2px dashed #cbd5e1";
            }

            const mpTimelineItemsRow = document.getElementById("mpTimelineItemsRow");
            if (mpTimelineItemsRow) {
                const defaultIcons = Array.isArray(slide.mp_icones) && slide.mp_icones.length >= 5
                    ? slide.mp_icones
                    : ["bi-person-fill", "bi-globe2", "bi-currency-dollar", "bi-heart-fill", "bi-award-fill"];
                const circleBg = isDarkBg ? "#ffffff" : "#eff6ff";
                const circleColor = isDarkBg ? "#081026" : "#0052ff";
                const circleBorder = isDarkBg ? "2px solid rgba(255,255,255,0.9)" : "2px solid #0052ff";
                const titleColor = isDarkBg ? "#ffffff" : "#0f2454";
                const valColor = isDarkBg ? "rgba(255,255,255,0.85)" : "#475569";

                let itemsHtml = "";
                for (let i = 1; i <= qtdItens; i++) {
                    const iconClass = slide[`pilar_${i}_icone`] || defaultIcons[i - 1] || "bi-star-fill";
                    const itemTitle = slide[`pilar_${i}_titulo`] || `Ponto ${i}`;
                    const itemText = slide[`pilar_${i}_texto`] || `Descrição do ponto ${i}`;

                    itemsHtml += `
                        <div class="mp-timeline-item" style="display: flex; flex-direction: column; align-items: center; text-align: center; flex: 1; max-width: ${qtdItens === 1 ? '48%' : (qtdItens === 2 ? '40%' : 'none')}; min-width: 0;">
                            <div class="mp-timeline-circle" style="width: 3.6cqw; height: 3.6cqw; border-radius: 50%; background: ${circleBg}; color: ${circleColor}; display: flex; align-items: center; justify-content: center; font-size: 1.55cqw; margin-bottom: 0.8cqw; box-shadow: 0 4px 12px rgba(15,23,42,0.12); border: ${circleBorder};">
                                <i class="bi ${escapeHtml(iconClass)}"></i>
                            </div>
                            <strong style="font-size: 1.15cqw; color: ${titleColor}; font-weight: 700; line-height: 1.25; margin-bottom: 0.3cqw; word-break: break-word;">${escapeHtml(itemTitle)}</strong>
                            <span style="font-size: 0.98cqw; color: ${valColor}; line-height: 1.3; word-break: break-word;">${escapeHtml(itemText)}</span>
                        </div>
                    `;
                }
                mpTimelineItemsRow.innerHTML = itemsHtml;
            }

            const previewMpFonte = document.getElementById("previewMpFonte");
            if (previewMpFonte) {
                previewMpFonte.textContent = slide.mp_fonte || slide.mp_fontes || "Fonte: Prefeitura Municipal de Barueri";
                previewMpFonte.style.color = isDarkBg ? "rgba(255,255,255,0.62)" : "#64748b";
            }

            const mpOdsBanner = document.getElementById("mpOdsBanner");
            const mpOdsBannerTitle = document.getElementById("mpOdsBannerTitle");
            if (mpOdsBannerTitle) mpOdsBannerTitle.style.color = isDarkBg ? "rgba(255,255,255,0.82)" : "#475569";
            const mpOdsBadgesRow = document.getElementById("mpOdsBadgesRow");
            if (mpOdsBadgesRow) {
                const odsKits = (slide.ods && Array.isArray(slide.odsNums) && slide.odsNums.filter(Boolean).length > 0)
                    ? slide.odsNums.filter(Boolean)
                    : [];
                if (mpOdsBanner) mpOdsBanner.style.display = odsKits.length > 0 ? "flex" : "none";
                mpOdsBadgesRow.innerHTML = odsKits.map(n => {
                    const o = obterOdsPublic(n);
                    const fb = `/static/img/ods/${o.num}.svg`;
                    return `
                    <div class="ods-official-tile" style="width: 2.5cqw; height: 2.5cqw; background: ${o.color};">
                        <img src="${escapeHtml(o.icone_url)}" alt="ODS ${o.num}" onerror="if(!this.dataset.fb){this.dataset.fb='1';this.src='${fb}';}else{this.remove(); this.parentElement.innerHTML='<span style=&quot;font-size:0.85cqw;font-weight:900;color:#fff;&quot;>${o.num}</span>';}">
                    </div>`;
                }).join("");
            }
        } else {
            // MODO CARDS (1 a 5 Cards dinâmicos)
            if (mpViewLinhaTempo) mpViewLinhaTempo.style.display = "none";
            if (mpViewCards) {
                mpViewCards.style.display = "flex";
                mpViewCards.style.background = bgHex;
            }
            const grid = layoutModulosPilares.querySelector(".mp-grid");
            if (grid) {
                const cols = qtdItens <= 3 ? qtdItens : (qtdItens === 4 ? 2 : 3);
                grid.style.gridTemplateColumns = `repeat(${cols}, 1fr)`;
                const cardBg = isDarkBg ? "rgba(255,255,255,0.08)" : "rgba(255,255,255,0.96)";
                const cardBorder = isDarkBg ? "1.5px solid rgba(255,255,255,0.16)" : "1.5px solid #e2e8f0";
                const titleColor = isDarkBg ? "#ffffff" : "#0f172a";
                const textColor = isDarkBg ? "rgba(255,255,255,0.82)" : "#475569";
                let cardsHtml = "";
                for (let i = 1; i <= qtdItens; i++) {
                    const tit = slide[`pilar_${i}_titulo`] || `Ponto ${i}`;
                    const txt = slide[`pilar_${i}_texto`] || `Descrição do ponto ${i}`;
                    cardsHtml += `
                        <div class="mp-card" style="background:${cardBg}; border:${cardBorder}; border-radius:1.2cqw; padding:1.4cqw; display:flex; flex-direction:column;">
                            <div class="mp-badge" style="width:2.5cqw; height:2.5cqw; border-radius:0.75cqw; background:#eff6ff; color:#0052ff; display:flex; align-items:center; justify-content:center; font-weight:800; font-size:1.2cqw; margin-bottom:0.9cqw; border:1px solid #bfdbfe;">${i}</div>
                            <h3 style="font-size:1.3cqw; font-weight:700; color:${titleColor}; margin:0 0 0.5cqw 0;">${escapeHtml(tit)}</h3>
                            <p style="font-size:1.0cqw; color:${textColor}; line-height:1.4; margin:0; flex:1; word-break:break-word;">${escapeHtml(txt)}</p>
                        </div>
                    `;
                }
                grid.innerHTML = cardsHtml;
            }
        }
    }

    // --- TEMPLATE 3: INDICADORES ---
    function renderSlideIndicadores(slide) {
        const gridPreview = document.getElementById("indGridPreview");
        if (!gridPreview) return;

        let items = Array.isArray(slide.indicadores) && slide.indicadores.length > 0
            ? slide.indicadores
            : catalogoIndicadores.slice(0, 4);

        gridPreview.innerHTML = items.map(ind => `
            <div class="ind-card" style="display: flex; align-items: center; gap: 1.5cqw; background: #ffffff; border: 1.5px solid #e2e8f0; border-radius: 1.4cqw; padding: 1.8cqw 2.2cqw; box-shadow: 0 4px 14px rgba(15, 23, 42, 0.04);">
                <div style="width: 4cqw; height: 4cqw; border-radius: 1cqw; background: #eff6ff; display: flex; align-items: center; justify-content: center; font-size: 2cqw; color: ${ind.cor || '#0052ff'}; flex-shrink: 0; border: 1px solid #bfdbfe;">
                    <i class="bi ${ind.icone || 'bi-cpu'}"></i>
                </div>
                <div class="ind-info" style="display: flex; flex-direction: column; min-width: 0;">
                    <h3 style="font-size: 2.8cqw; font-weight: 800; color: #0f172a; margin: 0; line-height: 1.1;">${escapeHtml(ind.valor || '')}</h3>
                    <span style="font-size: 1.05cqw; font-weight: 700; color: #64748b; text-transform: uppercase; letter-spacing: 0.04em; margin-top: 0.4cqw; line-height: 1.3;">${escapeHtml(ind.nome || '')}</span>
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

    // --- TEMPLATE 4: GRÁFICO (CHART.JS) ---
    function renderSlideChart(slide) {
        const canvas = document.getElementById("slideChart") || document.getElementById("slideChartCanvas");
        if (!canvas) return;

        if (slideChartInstance) {
            slideChartInstance.destroy();
            slideChartInstance = null;
        }

        const previewPeriodo = document.getElementById("previewPeriodo");
        if (previewPeriodo) {
            previewPeriodo.textContent = slide.periodo || "Últimos 12 meses";
        }

        const previewNota = document.getElementById("previewChartNota");
        const notaTxt = (slide.chartNota || "").trim();
        if (previewNota) {
            if (notaTxt) {
                previewNota.textContent = notaTxt;
                previewNota.style.display = "block";
            } else {
                previewNota.style.display = "none";
            }
        }

        let labels = [];
        let valores = [];
        let corPrincipal = slide.chartCor || "#0052ff";
        let nomeMetrica = "Métrica Municipal";

        if (slide.chartFonte === "manual" && slide.chartDadosManuais && Array.isArray(slide.chartDadosManuais.itens) && slide.chartDadosManuais.itens.length > 0) {
            nomeMetrica = slide.chartDadosManuais.serie || "Série Manual";
            labels = slide.chartDadosManuais.itens.map(item => String(item.label || "Item"));
            valores = slide.chartDadosManuais.itens.map(item => {
                const n = parseFloat(String(item.valor).replace(",", "."));
                return isNaN(n) ? 0 : n;
            });
            corPrincipal = slide.chartCor || "#0d6efd";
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

            corPrincipal = slide.chartCor || ind.cor || "#0052ff";
            nomeMetrica = ind.nome || ind.nome_metrica || "Métrica Municipal";
        }
        const serieTitleEl = document.getElementById("previewChartSerieTitle");
        if (serieTitleEl) serieTitleEl.textContent = nomeMetrica;
        const chartType = slide.chartType || "line";

        slideChartInstance = new Chart(canvas.getContext("2d"), {
            type: chartType,
            data: {
                labels: labels,
                datasets: [{
                    label: nomeMetrica,
                    data: valores,
                    borderColor: corPrincipal,
                    backgroundColor: chartType === "pie"
                        ? ["#0052ff", "#10b981", "#f59e0b", "#ef4444", "#8b5cf6"]
                        : (chartType === "line" ? "rgba(0, 82, 255, 0.12)" : corPrincipal + "cc"),
                    borderWidth: 3,
                    borderRadius: chartType === "bar" ? 8 : 0,
                    fill: (chartType === "line"),
                    tension: 0.35,
                    pointBackgroundColor: corPrincipal,
                    pointBorderColor: "#ffffff",
                    pointBorderWidth: 2,
                    pointRadius: 6,
                    pointHoverRadius: 8
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                layout: {
                    padding: { bottom: 14, left: 6, right: 6 }
                },
                plugins: {
                    legend: {
                        display: (chartType === "pie"),
                        position: "bottom"
                    },
                    tooltip: {
                        padding: 12,
                        cornerRadius: 8
                    }
                },
                scales: chartType === "pie" ? {} : {
                    x: {
                        grid: { display: false },
                        ticks: { font: { size: 12, family: "Inter" }, color: "#64748b" }
                    },
                    y: {
                        grid: { color: "#f1f5f9" },
                        ticks: { font: { size: 12, family: "Inter" }, color: "#64748b" }
                    }
                }
            }
        });
    }

    // --- TEMPLATE 5: IMAGEM + TEXTO (SUPORTA IMAGEM OU VÍDEO NO MESMO LAYOUT) ---
    function renderSlideImagemTexto(slide) {
        const previewImg = document.getElementById("previewImgTexto") || (layoutImgTexto ? layoutImgTexto.querySelector(".it-img") : null);
        const itLeft = layoutImgTexto ? layoutImgTexto.querySelector(".it-left") : null;
        if (itLeft) itLeft.style.borderRadius = slide.itImgRadius || "8px";
        const itVideoWrapper = document.getElementById("itVideoWrapper");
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
                previewImg.src = slide.imgTexto || "https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=1000&q=80";
            }
        }
    }

    // --- TEMPLATE 6: MAPA INTERATIVO OU INFOGRÁFICO OFICIAL (PDF) ---
    function renderSlideMap(slide) {
        const container = document.getElementById("slideMapContainer");
        if (!container) return;

        const infoWrap = document.getElementById("mapaInfograficoWrap");
        const infoImg = document.getElementById("mapaInfograficoImg");
        const infoPlaceholder = document.getElementById("mapaInfograficoPlaceholder");
        const cardPontosMap = document.getElementById("mapaPontosInteresseCard");
        const scaleBadge = document.querySelector(".mapa-scale-badge");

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

        // Bounding box e limites rígidos
        const barueriBounds = [[-23.565, -46.985], [-23.455, -46.775]];
        const barueriCenter = [-23.5080, -46.8760];

        const brasilBounds = [[-34.5, -74.5], [5.5, -34.0]];
        const brasilCenter = [-14.235, -51.925];

        const currentBounds = isBrasil ? brasilBounds : barueriBounds;
        const centerCoord = isBrasil ? brasilCenter : barueriCenter;
        const zoomLevel = isBrasil ? 4 : 13;
        const minZ = isBrasil ? 4 : 12;
        const maxZ = isBrasil ? 8 : 16;

        slideMapInstance = L.map("slideMapContainer", {
            center: centerCoord,
            zoom: zoomLevel,
            minZoom: minZ,
            maxZoom: maxZ,
            maxBounds: currentBounds,
            maxBoundsViscosity: 1.0,
            zoomControl: false,
            attributionControl: false
        });

        // TILE LAYER PADRÃO DO OPENSTREETMAP (TOTALMENTE LIVRE, ZERO API KEY / ZERO WATERMARK)
        L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
            attribution: "&copy; OpenStreetMap contributors",
            maxZoom: 19
        }).addTo(slideMapInstance);

        L.control.zoom({ position: "bottomright" }).addTo(slideMapInstance);

        // GeoJSON com borda azul e máscara
        const geojsonUrl = isBrasil ? "/static/data/brasil.geojson" : "/static/data/barueri.geojson";

        fetch(geojsonUrl)
            .then(res => res.json())
            .then(geoData => {
                if (!slideMapInstance) return;

                const mundo = [[-90, -180], [-90, 180], [90, 180], [90, -180], [-90, -180]];
                let polyHoles = [];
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

                if (polyHoles.length > 0) {
                    polyHoles.forEach(hole => {
                        L.polygon([mundo, hole], {
                            color: "none",
                            fillColor: "#ffffff",
                            fillOpacity: 0.82,
                            interactive: false
                        }).addTo(slideMapInstance);
                    });
                }

                L.geoJSON(geoData, {
                    style: {
                        color: "#0052ff",
                        weight: 3,
                        opacity: 1,
                        fillColor: "#38bdf8",
                        fillOpacity: 0.16
                    },
                    interactive: false
                }).addTo(slideMapInstance);
            })
            .catch(err => console.warn("GeoJSON info:", err));

        // Renderização dos Pins e Popups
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
                    <div class="map-pin-badge" style="border-color: ${col.bg};" title="${escapeHtml(pin.localNome || '')}">
                        <div class="map-pin-icon-circle" style="background: ${col.bg};">
                            <i class="bi ${col.icon}"></i>
                        </div>
                        <span class="map-pin-text">${escapeHtml(pin.localNome || '')}</span>
                    </div>
                `,
                iconSize: [120, 32],
                iconAnchor: [20, 16],
                popupAnchor: [0, -18]
            });

            const marker = L.marker([pin.lat, pin.lng], { icon: pinIcon }).addTo(slideMapInstance);
            marker._pinId = pin.id;

            let popupContent = "";
            if (pin.tipoPopup === "grafico") {
                const chartCanvasId = "popupChart_" + pin.id + "_" + Date.now();
                popupContent = `
                    <div class="popup-box-inner">
                        <div class="popup-box-header">
                            <i class="bi bi-bar-chart-fill text-primary" style="font-size:1.05rem;"></i>
                            <h5>${escapeHtml(pin.popupTitulo || pin.localNome || '')}</h5>
                        </div>
                        <div class="popup-box-body">
                            <div class="popup-chart-container">
                                <canvas id="${chartCanvasId}"></canvas>
                            </div>
                        </div>
                    </div>
                `;
                marker.bindPopup(popupContent);

                marker.on("popupopen", () => {
                    setTimeout(() => {
                        const canvas = document.getElementById(chartCanvasId);
                        if (!canvas) return;

                        new Chart(canvas.getContext("2d"), {
                            type: pin.chartType || "bar",
                            data: {
                                labels: ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun"],
                                datasets: [{
                                    label: pin.localNome || "Métrica",
                                    data: [1200, 1400, 1650, 1500, 1800, 2100],
                                    backgroundColor: "#0052ffcc",
                                    borderColor: "#0052ff",
                                    borderWidth: 1.5,
                                    borderRadius: 4
                                }]
                            },
                            options: {
                                responsive: true,
                                maintainAspectRatio: false,
                                plugins: { legend: { display: false } },
                                scales: {
                                    x: { grid: { display: false }, ticks: { font: { size: 8 } } },
                                    y: { grid: { color: "#f1f5f9" }, ticks: { font: { size: 8 } } }
                                }
                            }
                        });
                    }, 80);
                });
            } else if (pin.tipoPopup === "imagem") {
                const imgUrl = pin.popupImagem || "https://images.unsplash.com/photo-1506744038136-46273834b3fb";
                popupContent = `
                    <div class="popup-box-inner" style="padding: 10px;">
                        <div class="popup-box-header" style="margin-bottom: 6px;">
                            <i class="bi bi-image text-success" style="font-size:1.05rem;"></i>
                            <h5>${escapeHtml(pin.popupTitulo || pin.localNome || '')}</h5>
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
                            <h5>${escapeHtml(pin.popupTitulo || pin.localNome || '')}</h5>
                        </div>
                        <div class="popup-box-body">
                            <p>${escapeHtml(pin.popupTexto || 'Nenhuma descrição detalhada informada para esta região.')}</p>
                        </div>
                    </div>
                `;
                marker.bindPopup(popupContent);
            }

            slideMapMarkers.push(marker);
        });

        // Legenda de pontos de interesse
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
                            <span style="font-size:1.05cqw; font-weight:700; color:#334155; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${escapeHtml(p.localNome || '')}</span>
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
                cardPontos.style.display = "none";
                listaPontos.innerHTML = "";
            }
        }

        setTimeout(() => {
            if (slideMapInstance) slideMapInstance.invalidateSize();
        }, 220);
    }

    // --- TEMPLATE 7: PRÊMIOS E MARCOS ---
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
            { nome: "1º Lugar Connected Smart Cities", categoria: "Cidades Inteligentes", entidade: "Urban Systems", ano: "2025", icone: "bi-trophy-fill", cor: "#d97706" },
            { nome: "Prêmio GFHS — ONU", categoria: "Sustentabilidade Global", entidade: "Global Forum on Human Settlements", ano: "2024", icone: "bi-globe-americas", cor: "#0052ff" },
            { nome: "Prêmio InovaCidade", categoria: "Governo Digital", entidade: "Smart City Business", ano: "2024", icone: "bi-award-fill", cor: "#10b981" },
            { nome: "Barueri Sem Papel", categoria: "Transformação Digital", entidade: "SIT Barueri", ano: "2025", icone: "bi-patch-check-fill", cor: "#7c3aed" }
        ];

        const premios = Array.isArray(slide.premiosMarcos) && slide.premiosMarcos.length > 0
            ? slide.premiosMarcos
            : defaultPremios;

        const qtd = premios.length;
        const compacto = qtd === 3 || qtd >= 5;
        grid.style.gridTemplateColumns = qtd === 1 ? "minmax(0, 60%)" : (compacto ? "repeat(3, minmax(0, 1fr))" : "repeat(2, minmax(0, 1fr))");

        const iconSize = qtd <= 2 ? 5.6 : (compacto ? 4.3 : 5.2);
        const iconFont = qtd <= 2 ? 2.6 : (compacto ? 1.95 : 2.4);
        const padCard = qtd <= 2 ? "1.4cqw 1.6cqw" : (compacto ? "1.0cqw 1.15cqw" : "1.15cqw 1.35cqw");
        const titSize = qtd <= 2 ? 1.55 : (compacto ? 1.18 : 1.38);
        const catSize = qtd <= 2 ? 1.0 : (compacto ? 0.82 : 0.92);
        const entSize = qtd <= 2 ? 0.95 : (compacto ? 0.78 : 0.86);
        const anoSize = qtd <= 2 ? 0.9 : (compacto ? 0.76 : 0.84);

        grid.innerHTML = premios.map((p, idx) => {
            const cor = p.cor || ["#d97706", "#0052ff", "#10b981", "#7c3aed", "#06b6d4", "#ef4444"][idx % 6];
            const icone = p.icone || ["bi-trophy-fill", "bi-globe-americas", "bi-award-fill", "bi-patch-check-fill", "bi-star-fill", "bi-lightbulb-fill"][idx % 6];
            const nome = p.nome || p.titulo || "Nome do Prêmio";
            const categoria = p.categoria || "Reconhecimento";
            const entidade = p.entidade || p.orgao || "Barueri";
            return `
                <div style="position: relative; background: #ffffff; border: 1px solid #e2e8f0; border-left: 0.48cqw solid ${cor}; border-radius: 1cqw; padding: ${padCard}; box-shadow: 0 0.35cqw 1cqw rgba(15, 23, 42, 0.07); display: flex; flex-direction: ${compacto ? 'column' : 'row'}; align-items: ${compacto ? 'flex-start' : 'center'}; gap: ${compacto ? '0.85cqw' : '1.2cqw'}; min-width: 0; height: 100%;">
                    <div style="width: ${iconSize}cqw; height: ${iconSize}cqw; border-radius: ${p.imagem ? '0.85cqw' : '50%'}; background: ${p.imagem ? '#ffffff' : cor + '18'}; color: ${cor}; border: 0.18cqw solid ${cor}40; display: flex; align-items: center; justify-content: center; font-size: ${iconFont}cqw; flex-shrink: 0; overflow: hidden;">
                        ${p.imagem ? `<img src="${p.imagem}" alt="" style="width: 100%; height: 100%; object-fit: contain; display: block;">` : `<i class="bi ${icone}"></i>`}
                    </div>
                    <div style="min-width: 0; flex: 1; padding-right: ${compacto ? '0' : '3.8cqw'}; width: 100%;">
                        <div style="font-size: ${titSize}cqw; font-weight: 800; color: #0f172a; line-height: 1.2; margin-bottom: 0.25cqw; overflow-wrap: break-word;">${escapeHtml(nome)}</div>
                        <div style="font-size: ${catSize}cqw; font-weight: 700; color: ${cor}; line-height: 1.25; margin-bottom: 0.2cqw; overflow-wrap: break-word;">${escapeHtml(categoria)}</div>
                        <div style="font-size: ${entSize}cqw; font-weight: 500; color: #64748b; line-height: 1.25; overflow-wrap: break-word;">${escapeHtml(entidade)}</div>
                    </div>
                    <span style="position: absolute; top: 0.65cqw; right: 0.8cqw; background: #0b1f4d; color: #ffffff; font-size: ${anoSize}cqw; font-weight: 800; padding: 0.2cqw 0.65cqw; border-radius: 999px;">${escapeHtml(p.ano || "2025")}</span>
                </div>
            `;
        }).join("");
    }

    // --- TEMPLATE 8: APRESENTADOR / AUTORIDADE ---
    function renderSlideApresentador(slide) {
        const previewApresFoto = document.getElementById("previewApresFoto");
        if (previewApresFoto) {
            previewApresFoto.src = slide.apresFoto || "https://images.unsplash.com/photo-1560250097-0b93528c311a?auto=format&fit=crop&w=800&q=80";
        }
        const previewApresCargoBadge = document.getElementById("previewApresCargoBadge");
        if (previewApresCargoBadge) {
            previewApresCargoBadge.textContent = slide.apresCargo || "Secretário Municipal";
        }
        const previewApresSecretariaBadge = document.getElementById("previewApresSecretariaBadge");
        if (previewApresSecretariaBadge) {
            previewApresSecretariaBadge.textContent = slide.apresSecretaria || "Secretaria de Inovação e Tecnologia (SIT)";
        }
        const previewApresTagKicker = document.getElementById("previewApresTagKicker");
        if (previewApresTagKicker) {
            previewApresTagKicker.textContent = slide.apresTag || "Perfil de Autoridade • Conheça";
        }

        // Conquistas no estilo editorial limpo (apresentador.jpeg)
        const conqs = Array.isArray(slide.apresConquistas) ? slide.apresConquistas : [];
        const defaults = ["+27 anos na política", "Criador do Barueri sem Papel", "+20 prêmios", "1º Secretário do Metaverso"];
        [0, 1, 2, 3].forEach(i => {
            const raw = conqs[i] !== undefined ? conqs[i] : (slide[`apresConq${i + 1}`] || defaults[i]);
            const sep = separarConquistaPublic(raw);
            const headEl = document.getElementById(`previewApresConq${i + 1}Head`);
            const subEl = document.getElementById(`previewApresConq${i + 1}`);
            const itemWrap = headEl ? headEl.closest(".apres-milestone-item") : null;
            if (itemWrap) itemWrap.style.display = String(raw || "").trim() ? "flex" : "none";
            if (headEl) headEl.textContent = sep.head;
            if (subEl) subEl.textContent = sep.sub;
        });
    }

    // --- TEMPLATE 9: ENCERRAMENTO ---
    function renderSlideEncerramento(slide) {
        const emailVal = (slide.encEmail !== undefined ? slide.encEmail : "contato@barueri.sp.gov.br").trim();
        const telVal = (slide.encTelefone !== undefined ? slide.encTelefone : "(11) 4199-8000").trim();
        const siteVal = (slide.encSite !== undefined ? slide.encSite : "www.barueri.sp.gov.br").trim();
        const corContatos = slide.encContatoCor || "#0C2E4E";
        const mostrarIcones = (slide.encMostrarIcones !== undefined) ? !!slide.encMostrarIcones : true;

        const email = document.getElementById("previewEncEmail");
        if (email) email.textContent = emailVal;
        const tel = document.getElementById("previewEncTelefone");
        if (tel) tel.textContent = telVal;
        const site = document.getElementById("previewEncSite");
        if (site) site.textContent = siteVal;

        const lineTel = document.getElementById("lineEncTelefone");
        const lineEmail = document.getElementById("lineEncEmail");
        const lineSite = document.getElementById("lineEncSite");
        if (lineTel) lineTel.style.display = telVal ? "inline-flex" : "none";
        if (lineEmail) lineEmail.style.display = emailVal ? "inline-flex" : "none";
        if (lineSite) lineSite.style.display = siteVal ? "inline-flex" : "none";

        const speakerBlock = document.getElementById("previewEncSpeaker");
        const nomeEl = document.getElementById("previewEncNome");
        const cargoEl = document.getElementById("previewEncCargo");
        const nome = (slide.encNome || "").trim();
        const cargo = (slide.encCargo || "").trim();
        if (nomeEl) { nomeEl.textContent = nome; nomeEl.style.color = corContatos; }
        if (cargoEl) { cargoEl.textContent = cargo; cargoEl.style.color = corContatos; }
        if (speakerBlock) speakerBlock.style.display = (nome || cargo) ? "flex" : "none";

        const linesWrap = document.getElementById("previewEncContactLines");
        if (linesWrap) {
            linesWrap.style.setProperty("--enc-contact-color", corContatos);
            linesWrap.classList.toggle("hide-icons", !mostrarIcones);
        }
    }

    // --- TEMPLATE 10: VÍDEO FULL BLEED OU SMARTPHONE VERTICAL 9:16 ---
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

        // Parse YouTube (watch, youtu.be, embed, shorts)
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

        // Parse Vimeo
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

        // Vídeo direto (MP4, WebM)
        container.innerHTML = `
            <video src="${escapeHtml(url)}" autoplay muted loop controls
                style="width: 100%; height: 100%; object-fit: cover; display: block;">
            </video>
        `;
    }

    // --- LOGOS DINÂMICAS COM ESCALA ADAPTATIVA ---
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

        logos.forEach(cod => {
            if (cod === "custom") return;
            const cat = obterLogoPublic(cod);
            const imgCadastrada = cat && cat.imagem_url ? cat.imagem_url.trim() : "";

            if (cod === "barueri") {
                const srcBarueri = imgCadastrada || "/static/img/logo-barueri.jpeg";
                html += `
                <div style="display:flex; align-items:center; gap:${sz(0.7)}; flex-shrink:0;">
                    <img src="${escapeHtml(srcBarueri)}" style="width:${sz(3.6)}; height:${sz(3.6)}; object-fit:contain; border-radius:0.4cqw;">
                    <div style="display:flex; flex-direction:column; line-height:1.05;">
                        <span style="font-size:${sz(1.05)}; font-weight:600; color:${textColor}; text-transform:uppercase; letter-spacing:0.02em;">Prefeitura de</span>
                        <span style="font-size:${sz(1.85)}; font-weight:800; color:${barueriColor}; text-transform:uppercase;">Barueri</span>
                    </div>
                </div>`;
            } else if (imgCadastrada) {
                html += `
                <div style="display:flex; align-items:center; flex-shrink:0;">
                    <img src="${escapeHtml(imgCadastrada)}" alt="${escapeHtml(cat.nome || cod)}" style="height:${sz(3.5)}; max-width:${sz(11.5)}; object-fit:contain; border-radius:0.35cqw;">
                </div>`;
            } else if (cod === "sit") {
                html += `
                <div style="display:flex; flex-direction:column; line-height:1.05; text-align:right; flex-shrink:0;">
                    <span style="font-size:${sz(0.95)}; font-weight:700; color:${textColor}; opacity:0.9;">SECRETARIA DE</span>
                    <span style="font-size:${sz(1.25)}; font-weight:900; color:${textColor};">INOVAÇÃO E</span>
                    <span style="font-size:${sz(1.1)}; font-weight:800; color:${textColor};">TECNOLOGIA</span>
                </div>`;
            } else if (cod === "inovacao") {
                html += `
                <div style="display:flex; align-items:center; gap:${sz(0.45)}; flex-shrink:0;">
                    <i class="bi bi-cpu" style="font-size:${sz(2.5)}; color:${textColor};"></i>
                    <div style="display:flex; flex-direction:column; line-height:1.02;">
                        <span style="font-size:${sz(1.55)}; font-weight:900; color:${textColor};">INOVAÇÃO</span>
                        <span style="font-size:${sz(0.92)}; font-weight:600; color:${textColor}; letter-spacing:0.06em;">BARUERI</span>
                    </div>
                </div>`;
            } else if (cod === "tv") {
                html += `
                <div style="display:flex; align-items:center; gap:${sz(0.45)}; flex-shrink:0;">
                    <i class="bi bi-play-btn" style="font-size:${sz(2.5)}; color:${textColor};"></i>
                    <span style="font-size:${sz(1.45)}; font-weight:900; color:${textColor}; line-height:1;">TV INOVAÇÃO</span>
                </div>`;
            } else if (cod === "onu") {
                html += `
                <div style="display:flex; align-items:center; gap:${sz(0.45)}; flex-shrink:0;">
                    <i class="bi bi-globe-americas" style="font-size:${sz(2.5)}; color:${textColor};"></i>
                    <div style="display:flex; flex-direction:column; line-height:1.05;">
                        <span style="font-size:${sz(0.9)}; font-weight:600; color:${textColor};">Projetos alinhados</span>
                        <span style="font-size:${sz(1.45)}; font-weight:900; color:${textColor};">ONU BR</span>
                    </div>
                </div>`;
            } else if (cat) {
                html += `
                <div style="display:flex; align-items:center; gap:${sz(0.45)}; flex-shrink:0;">
                    <i class="bi ${escapeHtml(cat.icone || "bi-patch-check-fill")}" style="font-size:${sz(2.2)}; color:${textColor};"></i>
                    <span style="font-size:${sz(1.2)}; font-weight:800; color:${textColor}; line-height:1;">${escapeHtml(cat.nome)}</span>
                </div>`;
            }
        });
        if (logos.includes("custom") && slide.customLogoImg) {
            html += `
            <div style="display:flex; align-items:center; flex-shrink:0;">
                <img src="${slide.customLogoImg}" style="height:${sz(3.4)}; max-width:${sz(11)}; object-fit:contain;">
            </div>`;
        }

        html += `</div>`;
        return html;
    }

    // --- SLOTS GLOBAIS: LOGOS, ODS OFICIAIS & QR CODE ---
    function renderSlideSlots(slide) {
        // Atualiza logos em todos os templates (incluindo Vídeo e Módulos/Pilares)
        if (activeSlideSurface) {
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
        }

        // ODS (posicionado dinamicamente em um dos 4 cantos com imagens oficiais SVG da ONU Brasil)
        let odsCornerContainer = document.getElementById("publicOdsCorner");
        if (!odsCornerContainer && activeSlideSurface) {
            odsCornerContainer = document.createElement("div");
            odsCornerContainer.id = "publicOdsCorner";
            odsCornerContainer.style.cssText = "position: absolute; top: 2.2cqw; right: 2.5cqw; z-index: 1000;";
            activeSlideSurface.appendChild(odsCornerContainer);
        }
        if (slotODS) {
            slotODS.style.display = "none";
            slotODS.innerHTML = "";
        }
        if (odsCornerContainer) {
            const tplAtual = slide.template || "capa";
            const isMpLinha = (tplAtual === "modulos_pilares" && (slide.mp_estilo || "linha_tempo") === "linha_tempo");
            const nums = Array.isArray(slide.odsNums) ? slide.odsNums.filter(Boolean) : [];
            if (slide.ods && nums.length > 0 && !isMpLinha) {
                const cols = nums.length <= 5 ? nums.length : Math.min(Math.ceil(nums.length / 2), 9);
                const tileSize = nums.length <= 4 ? "4.1cqw" : (nums.length <= 8 ? "3.3cqw" : "2.65cqw");
                const tileGap = nums.length <= 8 ? "0.45cqw" : "0.3cqw";
                odsCornerContainer.style.display = "block";
                odsCornerContainer.innerHTML = `<div style="display: grid; grid-template-columns: repeat(${cols}, auto); gap: ${tileGap}; align-items: center;">` +
                    nums.map(num => {
                        const o = obterOdsPublic(num);
                        const fb = `/static/img/ods/${o.num}.svg`;
                        return `
                        <div class="ods-official-tile" style="width: ${tileSize}; height: ${tileSize}; background: ${o.color};">
                            <img src="${escapeHtml(o.icone_url)}" alt="ODS ${o.num}" onerror="if(!this.dataset.fb){this.dataset.fb='1';this.src='${fb}';}else{this.remove(); this.parentElement.innerHTML='<span style=&quot;font-size:1.4cqw;font-weight:900;color:#fff;&quot;>${o.num}</span>';}">
                        </div>`;
                    }).join("") + `</div>`;
            } else {
                odsCornerContainer.style.display = "none";
                odsCornerContainer.innerHTML = "";
            }
        }

        // QR Code
        if (slotQRCode) {
            if (slide.qr) {
                slotQRCode.style.display = "flex";
                const link = slide.qrLink || window.location.href;
                if (typeof QRCode !== "undefined" && qrCodePlaceholder) {
                    qrCodePlaceholder.style.display = "none";
                    if (qrCodeImg) {
                        qrCodeImg.style.display = "none";
                        // Limpa qrcode anterior
                        const prevCanvases = slotQRCode.querySelectorAll("canvas, img:not(#qrCodeImg)");
                        prevCanvases.forEach(el => el.remove());
                        new QRCode(slotQRCode.querySelector(".qr-code-box"), {
                            text: link,
                            width: 64,
                            height: 64,
                            colorDark: "#0f172a",
                            colorLight: "#ffffff",
                            correctLevel: QRCode.CorrectLevel.M
                        });
                    }
                }
            } else {
                slotQRCode.style.display = "none";
            }
        }
    }

    // --- MOTOR DE POSICIONAMENTO EM GRID (9 POSIÇÕES CONTEÚDO / 4 CANTOS LOGOS & ODS) ---
    const VALID_GRID_9 = [
        "top-left", "top-center", "top-right",
        "middle-left", "middle-center", "middle-right",
        "bottom-left", "bottom-center", "bottom-right"
    ];
    const VALID_CORNERS_4 = ["top-left", "top-right", "bottom-left", "bottom-right"];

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

        if (isImage) {
            el.style.setProperty("width", opts.width || "38%", "important");
            el.style.setProperty("height", opts.height || "44%", "important");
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

        el.style.setProperty("transform", (tx !== "0" || ty !== "0") ? `translate(${tx}, ${ty})` : "none", "important");
    }

    function applySlideGridPositions(slide) {
        if (!activeSlideSurface || !slide) return;
        const tpl = slide.template || "capa";
        const posTitulo = VALID_GRID_9.includes(slide.posTitulo) ? slide.posTitulo : "";
        const posTexto = VALID_GRID_9.includes(slide.posTexto) ? slide.posTexto : "";
        const posImagem = VALID_GRID_9.includes(slide.posImagem) ? slide.posImagem : "";
        const posLogos = VALID_CORNERS_4.includes(slide.posLogos) ? slide.posLogos : "";
        const posOds = VALID_CORNERS_4.includes(slide.posOds) ? slide.posOds : "top-right";

        const headerAlignTpls = ["grafico", "indicadores", "modulos_pilares", "premios_marcos", "mapa"];
        const columnSplitTpls = ["imagem_texto", "apresentador"];
        const isHeaderOrCol = headerAlignTpls.includes(tpl) || columnSplitTpls.includes(tpl);

        const topRowOnly = ["top-left", "top-center", "top-right"];
        const leftRightOnly = ["middle-left", "middle-right"];
        const safePosTitulo = isHeaderOrCol
            ? (topRowOnly.includes(posTitulo) ? posTitulo : "")
            : posTitulo;
        const safePosTexto = isHeaderOrCol
            ? (topRowOnly.includes(posTexto) ? posTexto : "")
            : posTexto;
        const safePosImagem = (columnSplitTpls.includes(tpl) || tpl === "modulos_pilares")
            ? (leftRightOnly.includes(posImagem) ? posImagem : "")
            : "";

        if (safePosTitulo && !isHeaderOrCol) activeSlideSurface.setAttribute("data-has-pos-titulo", "1");
        else activeSlideSurface.removeAttribute("data-has-pos-titulo");

        if (safePosTexto && !isHeaderOrCol) activeSlideSurface.setAttribute("data-has-pos-texto", "1");
        else activeSlideSurface.removeAttribute("data-has-pos-texto");

        if (safePosImagem && !isHeaderOrCol) activeSlideSurface.setAttribute("data-has-pos-imagem", "1");
        else activeSlideSurface.removeAttribute("data-has-pos-imagem");

        const isMpLinhaTempo = (tpl === "modulos_pilares" && (slide.mp_estilo || "linha_tempo") === "linha_tempo");
        const effectivePosLogos = (isMpLinhaTempo && (!posLogos || posLogos === "top-left"))
            ? "top-right"
            : (posLogos || (tpl === "video" ? "bottom-right" : ""));

        if (effectivePosLogos) {
            activeSlideSurface.setAttribute("data-has-pos-logos", "1");
            activeSlideSurface.setAttribute("data-pos-logos", effectivePosLogos);
        } else {
            activeSlideSurface.removeAttribute("data-has-pos-logos");
            activeSlideSurface.removeAttribute("data-pos-logos");
        }

        activeSlideSurface.querySelectorAll(".preview-titulo, .preview-subtitulo").forEach(el => {
            resetGridInlineStyles(el);
            el.style.removeProperty("align-self");
            el.style.removeProperty("margin-left");
            el.style.removeProperty("margin-right");
        });
        const itWrapper = activeSlideSurface.querySelector(".layout-imagem-texto .it-content-wrapper");
        const itLeft = activeSlideSurface.querySelector(".layout-imagem-texto .it-left");
        const apresLeftCol = activeSlideSurface.querySelector(".layout-apresentador .apres-left-col");
        const mpBgWrap = activeSlideSurface.querySelector(".mp-bg-image-wrapper");
        resetGridInlineStyles(itLeft);
        resetGridInlineStyles(apresLeftCol);
        if (itWrapper) itWrapper.style.removeProperty("flex-direction");

        if (mpBgWrap) {
            mpBgWrap.style.top = "0";
            mpBgWrap.style.bottom = "0";
            mpBgWrap.style.width = "38%";
            mpBgWrap.style.height = "auto";
            mpBgWrap.style.transform = "none";
            mpBgWrap.style.left = (safePosImagem === "middle-right") ? "auto" : "0";
            mpBgWrap.style.right = (safePosImagem === "middle-right") ? "0" : "auto";
        }

        if (isHeaderOrCol) {
            const applyAlign = (el, p) => {
                const col = p.split("-")[1] || "left";
                el.style.setProperty("text-align", col, "important");
                el.style.setProperty("width", "100%", "important");
                el.style.setProperty("align-self", col === "center" ? "center" : (col === "right" ? "flex-end" : "flex-start"), "important");
            };
            if (safePosTitulo) activeSlideSurface.querySelectorAll(".preview-titulo").forEach(el => applyAlign(el, safePosTitulo));
            if (safePosTexto) activeSlideSurface.querySelectorAll(".preview-subtitulo").forEach(el => applyAlign(el, safePosTexto));
        } else {
            const sameCell = !!(safePosTitulo && safePosTexto && safePosTitulo === safePosTexto);
            const isMapa = (tpl === "mapa");

            if (safePosTitulo) {
                const targetTitulos = (tpl === "video")
                    ? activeSlideSurface.querySelectorAll(".layout-video .video-title-text")
                    : activeSlideSurface.querySelectorAll(".preview-titulo");
                targetTitulos.forEach(el => {
                    applyNineGridToElement(el, safePosTitulo, { sameCell, isTitulo: true, isMapa });
                    if (tpl === "video") {
                        el.style.setProperty("z-index", "26", "important");
                        el.style.setProperty("pointer-events", "none", "important");
                    }
                });
            }
            if (safePosTexto && tpl !== "video") {
                activeSlideSurface.querySelectorAll(".preview-subtitulo").forEach(el => {
                    applyNineGridToElement(el, safePosTexto, { sameCell, isTexto: true, isMapa });
                });
            }
        }

        if (safePosImagem && tpl !== "video") {
            if (tpl === "imagem_texto" && itWrapper) {
                itWrapper.style.flexDirection = (safePosImagem === "middle-right") ? "row-reverse" : "row";
            } else if (tpl === "apresentador" && apresLeftCol && apresLeftCol.parentElement) {
                apresLeftCol.parentElement.style.flexDirection = (safePosImagem === "middle-right") ? "row-reverse" : "row";
            }
        }

        const odsCorner = document.getElementById("publicOdsCorner");
        if (odsCorner) {
            const hasLogos = Array.isArray(slide.logos) && slide.logos.length > 0;
            const effectiveLogosCorner = effectivePosLogos || (tpl === "mapa" || isMpLinhaTempo ? "top-right" : "top-left");
            const collidesWithLogos = hasLogos && (posOds === effectiveLogosCorner);
            const vOffset = collidesWithLogos ? "8.2cqw" : "2.2cqw";

            odsCorner.style.top = "auto";
            odsCorner.style.bottom = "auto";
            odsCorner.style.left = "auto";
            odsCorner.style.right = "auto";
            odsCorner.style.removeProperty("transform");
            odsCorner.style.removeProperty("transform-origin");

            if (posOds === "top-left") { odsCorner.style.top = vOffset; odsCorner.style.left = "2.5cqw"; }
            else if (posOds === "top-right") { odsCorner.style.top = vOffset; odsCorner.style.right = "2.5cqw"; }
            else if (posOds === "bottom-left") { odsCorner.style.bottom = vOffset; odsCorner.style.left = "2.5cqw"; }
            else if (posOds === "bottom-right") { odsCorner.style.bottom = vOffset; odsCorner.style.right = "2.5cqw"; }
        }

        // Executa proteção anti-sobreposição no modo apresentação pública
        requestAnimationFrame(() => resolvePublicSlideCollisions(activeSlideSurface, slide));
    }

    function resolvePublicSlideCollisions(surface, slide) {
        if (!surface || !slide) return;
        const tpl = slide.template || "capa";
        if (tpl === "video") return;

        const sRect = surface.getBoundingClientRect();
        if (sRect.width < 40 || sRect.height < 40) return;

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

        const layoutSelector = tpl === "modulos_pilares"
            ? ((slide.mp_estilo || "linha_tempo") === "cards" ? ".mp-view-cards" : ".mp-view-linha-tempo")
            : ({
                capa: ".layout-capa", imagem_texto: ".layout-imagem-texto", indicadores: ".layout-indicadores",
                grafico: ".layout-grafico", mapa: ".layout-mapa", encerramento: ".layout-encerramento",
                apresentador: ".layout-apresentador", premios_marcos: ".layout-premios-marcos"
            }[tpl] || null);
        const layout = (layoutSelector && surface.querySelector(layoutSelector)) || surface;

        surface.querySelectorAll("[data-ao-adjusted='1']").forEach(el => {
            el.removeAttribute("data-ao-adjusted");
            el.style.removeProperty("margin-top");
            if (el.classList.contains("slide-top-brand")) {
                el.style.removeProperty("transform");
                el.style.removeProperty("transform-origin");
                el.style.removeProperty("position");
                el.style.removeProperty("top");
                el.style.removeProperty("bottom");
                el.style.removeProperty("left");
                el.style.removeProperty("right");
            }
        });

        const logosEl = layout.querySelector(".slide-top-brand");
        const titleEl = layout.querySelector(".preview-titulo");
        const subtitleEl = layout.querySelector(".preview-subtitulo");
        const odsEl = document.getElementById("publicOdsCorner");
        const qrEl = surface.querySelector(".global-slots-container");

        if (isVis(logosEl) && surface.getAttribute("data-has-pos-logos") === "1") {
            const logoPos = surface.getAttribute("data-pos-logos") || "top-left";
            const lr = logosEl.getBoundingClientRect();
            const safeCqw = Math.max(5.8, Math.min(13.5, (lr.height / sRect.width) * 100 + 3.4));
            if (logoPos.startsWith("top-")) surface.style.setProperty("--logo-safe-top", `${safeCqw.toFixed(2)}cqw`);
            else surface.style.setProperty("--logo-safe-bottom", `${safeCqw.toFixed(2)}cqw`);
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
    }

    // --- NAVEGAÇÃO ENTRE OS SLIDES ---
    function navegarSlidePreview(direcao) {
        const novoIndex = currentIndex + direcao;
        if (novoIndex >= 0 && novoIndex < slides.length) {
            currentIndex = novoIndex;
            renderActiveSlide();
        }
    }

    // --- CONTROLE DE TELA CHEIA (FULLSCREEN) ---
    async function toggleFullscreen() {
        try {
            if (!document.fullscreenElement && !document.webkitFullscreenElement) {
                if (document.documentElement.requestFullscreen) {
                    await document.documentElement.requestFullscreen();
                } else if (document.documentElement.webkitRequestFullscreen) {
                    await document.documentElement.webkitRequestFullscreen();
                }
            } else {
                if (document.exitFullscreen) {
                    await document.exitFullscreen();
                } else if (document.webkitExitFullscreen) {
                    await document.webkitExitFullscreen();
                }
            }
        } catch (e) {
            console.warn("Fullscreen toggle:", e);
        }
    }

    // --- EVENT LISTENERS (NAVEGAÇÃO SEM BARRA/BOTÕES) ---
    // Teclado: Setas, Espaço, PageUp/Down, Enter, Backspace, Home/End, F (fullscreen)
    document.addEventListener("keydown", (e) => {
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
        } else if (e.key === "f" || e.key === "F") {
            e.preventDefault();
            toggleFullscreen();
        }
    });

    // Navegação por clique (esquerda 25% = anterior, restante = próximo)
    if (previewModal) {
        previewModal.addEventListener("click", (e) => {
            if (e.target.closest("#slideMapContainer, .leaflet-container, #mapaCalloutLayer, .map-callout-card, #mapaPontosInteresseCard, #slideVideoContainer, #itVideoWrapper, video, iframe, button, a, input, select, textarea")) {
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
    }

    // Touch Swipe para dispositivos móveis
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
                if (diffX < 0) {
                    navegarSlidePreview(1); // Swipe esquerda -> próximo
                } else {
                    navegarSlidePreview(-1); // Swipe direita -> anterior
                }
            }
        }
    }, { passive: true });

    // Ajuste em resize de tela
    window.addEventListener("resize", () => {
        const curSlide = slides[currentIndex];
        if (curSlide && curSlide.template === "mapa" && slideMapInstance) {
            slideMapInstance.invalidateSize();
        } else if (curSlide && curSlide.template === "grafico" && slideChartInstance) {
            slideChartInstance.resize();
        }
    });

    const onFullscreenChange = () => {
        setTimeout(() => {
            const curSlide = slides[currentIndex];
            if (curSlide && curSlide.template === "mapa" && slideMapInstance) {
                slideMapInstance.invalidateSize();
            } else if (curSlide && curSlide.template === "grafico" && slideChartInstance) {
                slideChartInstance.resize();
            }
        }, 150);
    };
    document.addEventListener("fullscreenchange", onFullscreenChange);
    document.addEventListener("webkitfullscreenchange", onFullscreenChange);

    // Inicialização
    renderActiveSlide();
});
