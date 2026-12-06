/**
 * Conecta Barueri - Modo Apresentação Público (Link de Compartilhamento)
 * Fidelidade visual e técnica absoluta com o editor original do site.
 * Suporta tela cheia proporcional 16:9, OpenStreetMap (sem requisição de API key),
 * Chart.js, GeoJSON de Barueri e Brasil, ODS e QR Code.
 */

document.addEventListener("DOMContentLoaded", () => {
    // --- DADOS DOS SLIDES E IDENTIDADE VISUAL VINDOS DO SERVIDOR ---
    const slides = Array.isArray(window.SLIDES_DADOS) ? window.SLIDES_DADOS : [];
    const identidadeVisual = window.IDENTIDADE_VISUAL || { ods: [], logos: [], cores: [], fontes: [], icones: [] };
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
        const videoLayoutAtual = (slide.videoLayout === "smartphone" || slide.videoModo === "smartphone")
            ? "smartphone"
            : (slide.videoLayout === "rodape_branco" ? "rodape_branco" : "fullscreen");
        const isVideoPhone = (tpl === "video" && videoLayoutAtual === "smartphone");
        const useDefaultPhoneBg = isVideoPhone && !bgImgUrl && (!slide.corFundo || slide.corFundo.toLowerCase() === "#ffffff");

        activeSlideSurface.dataset.filtroFundo = filtroFundo;
        activeSlideSurface.style.backgroundImage = "";

        if (tpl === "video" && !isVideoPhone) {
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

        const isDarkSurface = (tpl === "video" && (!isVideoPhone || useDefaultPhoneBg))
            ? true
            : isDarkBgSurface(slide.corFundo, bgImgUrl, filtroFundo);
        activeSlideSurface.classList.toggle("is-dark-bg", isDarkSurface);
        activeSlideSurface.classList.toggle("is-light-video-surface", tpl === "video" && !isDarkSurface);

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
        const rawSubtitulo = (slide.subtitulo || "").trim();
        if (videoTitleOverlay) {
            videoTitleOverlay.style.display = (tpl === "video" && rawTitulo) ? "flex" : "none";
        }
        if (currentLayout) {
            const alinhamento = slide.alinhamentoTexto || "";
            const isDivisorCapa = (tpl === "capa" && slide.capaTipo === "divisor");
            if (tpl === "grafico") {
                const isCenteredGra = !rawSubtitulo && !slide.posTitulo && (!alinhamento || alinhamento === "center");
                currentLayout.classList.toggle("gra-title-centered", isCenteredGra);
            }
            const rawPrefixo = (slide.apresPrefixo || "").trim();
            const premiosBanner = document.getElementById("premiosHeaderBanner");
            if (premiosBanner) {
                premiosBanner.classList.toggle("premios-no-subtitulo", !rawSubtitulo);
            }

            const famTitulo = obterFamiliaFontePublic(slide.fonteTitulo || "Montserrat", "'Montserrat', sans-serif");
            const famSubtitulo = obterFamiliaFontePublic(slide.fonteSubtitulo || "Inter", "'Inter', sans-serif");
            const titulos = currentLayout.querySelectorAll(".preview-titulo, .slide-title-preview");
            titulos.forEach(el => {
                el.style.setProperty("font-family", famTitulo, "important");
                if (el.classList.contains("video-title-text")) {
                    el.textContent = rawTitulo;
                    el.style.display = rawTitulo ? "" : "none";
                    const isDarkDefault = !slide.corTitulo || ["#0f172a", "#0f2454"].includes(String(slide.corTitulo).toLowerCase());
                    el.style.setProperty("color", isDarkDefault ? (isDarkSurface ? "#ffffff" : "#0f2454") : slide.corTitulo, "important");
                    if (slide.tamanhoTitulo) el.style.setProperty("font-size", `${Math.max(parseFloat(slide.tamanhoTitulo) || 4.8, 2.2)}cqw`, "important");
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
                        const isPrem = (tpl === "premios_marcos");
                        const isMapa = (tpl === "mapa");
                        const isItTopo = (tpl === "imagem_texto" && slide.itLayout !== "lado");
                        const isDefaultDarkTit = !slide.corTitulo || ["#0f172a", "#0f2454"].includes(String(slide.corTitulo).toLowerCase());
                        let corTit = slide.corTitulo;
                        if (isPrem && isDefaultDarkTit) {
                            const isHeaderDark = !!(slide.premiosHeaderImg) || !slide.premiosHeaderCor || isDarkHexPublic(slide.premiosHeaderCor);
                            corTit = isHeaderDark ? "#ffffff" : "#0f2454";
                        } else if (isMapa && isDefaultDarkTit) {
                            const isHeaderDark = !!(slide.mapaHeaderImg) || (!!slide.mapaHeaderCor && isDarkHexPublic(slide.mapaHeaderCor));
                            corTit = isHeaderDark ? "#ffffff" : "#0f2454";
                        } else if (isItTopo && isDefaultDarkTit) {
                            const effLogos = VALID_CORNERS_4.includes(slide.posLogos) ? slide.posLogos : "top-right";
                            const titleOnRight = (effLogos === "top-left");
                            const lateralOnRight = (slide.posImagem === "middle-right");
                            const titleOverLateral = (titleOnRight === lateralOnRight);
                            const hasDarkLateral = titleOverLateral && (!!slide.itFaixaImg || (!!slide.itFaixaCor && isDarkHexPublic(slide.itFaixaCor)));
                            if (hasDarkLateral || isDarkSurface) corTit = "#ffffff";
                        }
                        const tamTit = (isPrem && (!slide.tamanhoTitulo || Number(slide.tamanhoTitulo) === 4.0))
                            ? 3.1
                            : ((isItTopo && (!slide.tamanhoTitulo || Number(slide.tamanhoTitulo) === 4.0)) ? 2.8 : slide.tamanhoTitulo);
                        if (isApresTitle) {
                            const nomeEl = el.querySelector("#previewApresNome");
                            if (isDefaultDarkTit && rawPrefixo) {
                                el.style.setProperty("color", isDarkSurface ? "#e2e8f0" : "#71717a", "important");
                                if (nomeEl) nomeEl.style.setProperty("color", isDarkSurface ? "#38bdf8" : "#2cb5e8", "important");
                            } else {
                                if (corTit) el.style.setProperty("color", corTit, "important");
                                if (nomeEl) {
                                    if (!isDefaultDarkTit && corTit) nomeEl.style.setProperty("color", corTit, "important");
                                    else nomeEl.style.removeProperty("color");
                                }
                            }
                        } else {
                            if (corTit) el.style.setProperty("color", corTit, "important");
                        }
                        if (tamTit) el.style.setProperty("font-size", `${tamTit}cqw`, "important");
                        if (tpl === "grafico" && !rawSubtitulo && !slide.posTitulo && (!alinhamento || alinhamento === "center")) {
                            el.style.textAlign = "center";
                        } else {
                            el.style.textAlign = (alinhamento && !isDivisorCapa) ? alinhamento : "";
                        }
                    }
                }
            });

            const subtitulos = currentLayout.querySelectorAll(".preview-subtitulo, .slide-subtitle-preview");
            subtitulos.forEach(el => {
                el.style.setProperty("font-family", famSubtitulo, "important");
                if (!rawSubtitulo) {
                    el.textContent = "";
                    el.style.display = "none";
                } else {
                    el.style.display = "";
                    el.textContent = slide.subtitulo;
                    const isPrem = (tpl === "premios_marcos");
                    const isMapa = (tpl === "mapa");
                    const isDefaultSub = !slide.corSubtitulo || ["#64748b", "#475569"].includes(String(slide.corSubtitulo).toLowerCase());
                    let corSub = slide.corSubtitulo;
                    if (isPrem && isDefaultSub) {
                        const isHeaderDark = !!(slide.premiosHeaderImg) || !slide.premiosHeaderCor || isDarkHexPublic(slide.premiosHeaderCor);
                        corSub = isHeaderDark ? "#cbd5e1" : "#475569";
                    } else if (isMapa && isDefaultSub) {
                        const isHeaderDark = !!(slide.mapaHeaderImg) || (!!slide.mapaHeaderCor && isDarkHexPublic(slide.mapaHeaderCor));
                        corSub = isHeaderDark ? "#e2e8f0" : "#64748b";
                    }
                    const tamSub = (isPrem && (!slide.tamanhoSubtitulo || Number(slide.tamanhoSubtitulo) === 1.8)) ? 1.15 : slide.tamanhoSubtitulo;
                    if (corSub) el.style.setProperty("color", corSub, "important");
                    if (tamSub) el.style.setProperty("font-size", `${tamSub}cqw`, "important");
                    el.style.textAlign = (alinhamento && !isDivisorCapa) ? alinhamento : "";
                }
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
        const isDivisor = ((slide.capaTipo || "geral") === "divisor");
        layoutCapa.classList.toggle("capa-modo-divisor", isDivisor);
        const bandeirasEl = document.getElementById("capaBandeirasTop");
        if (bandeirasEl) {
            bandeirasEl.style.display = slide.capaBandeiras ? "flex" : "none";
        }
        const kickerTxt = (slide.capaKicker || "").trim();
        const destaqueTxt = (slide.capaDestaque || "").trim();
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

    function isLightFilter(filtro) {
        return filtro === "clarear_50" || filtro === "clarear_75";
    }

    function isDarkFilter(filtro) {
        return filtro === "escurecer_25" || filtro === "escurecer_50" || filtro === "escurecer_75" || filtro === "escurecer_borrar" || filtro === "escurecer";
    }

    function isDarkBgSurface(corFundo, bgUrl, filtro) {
        if (isLightFilter(filtro)) return false;
        return isDarkHexPublic(corFundo) || (!!bgUrl && filtro !== "nenhum" && filtro !== "borrar") || isDarkFilter(filtro);
    }

    // --- TEMPLATE 2: MÓDULOS E PILARES ---
    function renderSlideModulosPilares(slide) {
        if (!layoutModulosPilares) return;
        const mpViewLinhaTempo = document.getElementById("mpViewLinhaTempo");
        const mpViewCards = document.getElementById("mpViewCards");

        const estilo = "linha_tempo";
        const bgHex = slide.corFundo || "#ffffff";
        const bodyBgImg = slide.bgGeral || slide.bgCapa || "";
        const filtro = slide.filtroFundo || "nenhum";
        const isDarkBg = isDarkBgSurface(bgHex, bodyBgImg, filtro);
        const useTransparentBody = !!bodyBgImg || isLightFilter(filtro);
        const qtdItens = Math.min(Math.max(parseInt(slide.mp_qtd_itens, 10) || 3, 1), 5);

        if (estilo === "linha_tempo") {
            if (mpViewLinhaTempo) {
                mpViewLinhaTempo.style.display = "flex";
                mpViewLinhaTempo.style.background = useTransparentBody ? "transparent" : bgHex;
            }
            if (mpViewCards) mpViewCards.style.display = "none";

            const bgWrap = document.getElementById("mpBgImageWrapper");
            const bgImg = document.getElementById("mpBgImage");
            const bgOverlay = document.getElementById("mpBgOverlay");
            const imgSrc = slide.mp_imagem || slide.mp_bg_image || "";
            const isNitida = !!slide.mpFaixaNitida;
            if (bgWrap && bgImg) {
                const fadeDir = (slide.posImagem === "middle-right") ? "to left" : "to right";
                const edgeColor = useTransparentBody ? "transparent" : bgHex;
                bgWrap.classList.toggle("mp-faixa-nitida", isNitida);
                bgWrap.style.width = isNitida ? "36%" : "38%";
                if (imgSrc) {
                    bgWrap.style.display = "block";
                    bgWrap.style.background = slide.mpLateralCor || "transparent";
                    bgImg.src = imgSrc;
                    bgImg.style.display = "block";
                    if (isNitida) {
                        bgImg.style.opacity = "0.92";
                        if (bgOverlay) {
                            bgOverlay.style.background = isDarkBg
                                ? "rgba(8, 28, 58, 0.34)"
                                : "rgba(255, 255, 255, 0.24)";
                        }
                    } else {
                        bgImg.style.opacity = isDarkBg ? "0.48" : "0.28";
                        if (bgOverlay) {
                            bgOverlay.style.background = isDarkBg
                                ? `linear-gradient(${fadeDir}, rgba(8, 16, 38, 0.12) 0%, rgba(8, 16, 38, 0.58) 65%, ${edgeColor} 100%)`
                                : `linear-gradient(${fadeDir}, rgba(255, 255, 255, 0.16) 0%, rgba(255, 255, 255, 0.72) 68%, ${edgeColor} 100%)`;
                        }
                    }
                } else if (slide.mpLateralCor) {
                    bgWrap.style.display = "block";
                    bgWrap.style.background = slide.mpLateralCor;
                    bgImg.src = "";
                    bgImg.style.display = "none";
                    if (bgOverlay) {
                        bgOverlay.style.background = isNitida
                            ? "none"
                            : `linear-gradient(${fadeDir}, rgba(0,0,0,0) 0%, rgba(0,0,0,0) 76%, ${edgeColor} 100%)`;
                    }
                } else {
                    bgWrap.style.display = "none";
                    bgWrap.style.background = "transparent";
                }
            }

            const previewMpTitulo = layoutModulosPilares.querySelector(".preview-mp-titulo");
            if (previewMpTitulo) previewMpTitulo.textContent = slide.titulo || "";

            const previewMpSubtitulo = layoutModulosPilares.querySelector(".preview-mp-subtitulo");
            if (previewMpSubtitulo) {
                previewMpSubtitulo.textContent = slide.subtitulo || "";
            }

            // Timeline items (1 a 5)
            const mpTimelineLine = document.getElementById("mpTimelineLine");
            const lineColor = isDarkBg ? "rgba(255, 255, 255, 0.75)" : "#94a3b8";
            const lineSpanMap = { 2: "20%", 3: "11%", 4: "6%", 5: "3.2cqw" };
            const sideInset = lineSpanMap[qtdItens] || "6cqw";
            if (mpTimelineLine) {
                mpTimelineLine.style.display = qtdItens > 1 ? "block" : "none";
                mpTimelineLine.style.top = "2.2cqw";
                mpTimelineLine.style.left = sideInset;
                mpTimelineLine.style.right = sideInset;
                mpTimelineLine.style.borderTop = isDarkBg ? "1.5px dashed rgba(255,255,255,0.55)" : "2px dashed #cbd5e1";
                mpTimelineLine.style.setProperty("--mp-line-color", lineColor);
            }

            const mpTimelineItemsRow = document.getElementById("mpTimelineItemsRow");
            if (mpTimelineItemsRow) {
                mpTimelineItemsRow.style.gap = qtdItens === 2 ? "3.5cqw" : (qtdItens === 5 ? "1.05cqw" : "1.6cqw");
                const defaultIcons = Array.isArray(slide.mp_icones) && slide.mp_icones.length >= 5
                    ? slide.mp_icones
                    : ["bi-person-fill", "bi-globe2", "bi-currency-dollar", "bi-heart-fill", "bi-award-fill"];
                const circleBg = isDarkBg ? "#ffffff" : "#eff6ff";
                const circleColor = isDarkBg ? "#0b082e" : "#0052ff";
                const circleBorder = isDarkBg ? "2px solid #ffffff" : "2px solid #0052ff";
                const titleColor = isDarkBg ? "#ffffff" : "#0f2454";
                const valColor = isDarkBg ? "rgba(255,255,255,0.85)" : "#475569";
                const itemMaxWidth = qtdItens === 1 ? "52%" : (qtdItens === 2 ? "34%" : "none");

                let itemsHtml = "";
                for (let i = 1; i <= qtdItens; i++) {
                    const iconClass = slide[`pilar_${i}_icone`] || defaultIcons[i - 1] || "bi-star-fill";
                    const itemTitle = slide[`pilar_${i}_titulo`] || `Ponto ${i}`;
                    const itemText = slide[`pilar_${i}_texto`] || `Descrição do ponto ${i}`;

                    itemsHtml += `
                        <div class="mp-timeline-item" style="display: flex; flex-direction: column; align-items: center; text-align: center; flex: 1; max-width: ${itemMaxWidth}; min-width: 0;">
                            <div class="mp-timeline-circle" style="width: 4.4cqw; height: 4.4cqw; border-radius: 50%; background: ${circleBg}; color: ${circleColor}; display: flex; align-items: center; justify-content: center; font-size: 1.9cqw; margin-bottom: 0.85cqw; box-shadow: 0 4px 14px rgba(15,23,42,0.18); border: ${circleBorder};">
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
                const odsKits = (slide.ods && Array.isArray(slide.odsNums))
                    ? [...new Set(slide.odsNums.map(v => String(v || "").trim()).filter(Boolean))]
                    : [];
                if (mpOdsBanner) mpOdsBanner.style.display = odsKits.length > 0 ? "flex" : "none";
                const isCompactOds = odsKits.length >= 8;
                mpOdsBadgesRow.classList.toggle("ods-grid-compact", isCompactOds);
                if (isCompactOds) {
                    const cols = Math.min(Math.ceil(odsKits.length / 2), 9);
                    mpOdsBadgesRow.style.gridTemplateColumns = `repeat(${cols}, auto)`;
                } else {
                    mpOdsBadgesRow.style.gridTemplateColumns = "";
                }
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

    // --- TEMPLATE 3: INDICADORES (Padrão Editorial Limpo — sem cards/caixas) ---
    function renderSlideIndicadores(slide) {
        const gridPreview = document.getElementById("indGridPreview");
        if (!gridPreview) return;

        let items = Array.isArray(slide.indicadores) && slide.indicadores.length > 0
            ? slide.indicadores
            : catalogoIndicadores.slice(0, 4);

        const mostrarIcones = (slide.indMostrarIcones !== false && slide.indMostrarIcones !== "false");
        gridPreview.classList.toggle("hide-ind-icons", !mostrarIcones);
        gridPreview.dataset.indCount = String(items.length);
        gridPreview.classList.toggle("ind-grid-compact-few", items.length >= 1 && items.length <= 2);

        gridPreview.innerHTML = items.map(ind => {
            const cor = ind.cor || "#0052FF";
            const imgUrl = (ind.imagem || "").trim();
            const iconHtml = imgUrl
                ? `<img src="${escapeHtml(imgUrl)}" alt="${escapeHtml(ind.nome || 'Ícone')}" class="ind-icon-img">`
                : `<i class="bi ${escapeHtml(ind.icone || 'bi-graph-up-arrow')} ind-icon" style="color: ${escapeHtml(cor)};"></i>`;
            return `
            <div class="ind-card" style="--ind-accent: ${escapeHtml(cor)};">
                ${iconHtml}
                <div class="ind-info">
                    <h3>${escapeHtml(ind.valor || '')}</h3>
                    <div class="ind-metric-rule"></div>
                    <span>${escapeHtml(ind.nome || '')}</span>
                </div>
            </div>`;
        }).join("");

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
    const CHART_PALETA_SIT = ["#86ad44", "#e59a1a", "#c0392b", "#1e78b4", "#0e9f87", "#233645", "#0052ff", "#39afd3", "#7c3aed", "#f59e0b"];

    function formatarValorChartLabelPublic(rawVal, unit) {
        const num = Number(rawVal);
        if (!isFinite(num)) return "";
        const formatted = Number.isInteger(num)
            ? num.toLocaleString("pt-BR")
            : num.toLocaleString("pt-BR", { minimumFractionDigits: 0, maximumFractionDigits: 2 });
        const u = String(unit || "").trim();
        return u ? `${formatted} ${u}` : formatted;
    }

    function cbParseColorLuminancePublic(colorStr) {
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

    function cbChooseChartLabelColorPublic(candidateColor, isDarkBg) {
        const lum = cbParseColorLuminancePublic(candidateColor);
        const fallback = isDarkBg ? "#f8fafc" : "#0f172a";
        if (lum === null) return fallback;
        const bgLum = isDarkBg ? 0.06 : 0.96;
        const contrast = (Math.max(lum, bgLum) + 0.05) / (Math.min(lum, bgLum) + 0.05);
        return contrast >= 2.8 ? candidateColor : fallback;
    }

    const cbValueLabelsPluginPublic = {
        id: "cbValueLabels",
        afterDatasetsDraw(chart, args, pluginOptions) {
            if (!pluginOptions || pluginOptions.enabled === false) return;
            const ctx = chart.ctx;
            const isDarkBg = Boolean(pluginOptions.isDarkBg);
            const unit = String(pluginOptions.unit || "").trim();
            const isMulticor = Boolean(pluginOptions.multicor);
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
                    const labelTxt = formatarValorChartLabelPublic(rawVal, unit);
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
                        const sliceLum = cbParseColorLuminancePublic(candidateColor);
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
                        ctx.fillStyle = isMulticor ? cbChooseChartLabelColorPublic(candidateColor, isDarkBg) : (isDarkBg ? "#f8fafc" : "#0f172a");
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
                        ctx.fillStyle = isMulticor ? cbChooseChartLabelColorPublic(candidateColor, isDarkBg) : (isDarkBg ? "#f8fafc" : "#0f172a");
                        ctx.fillText(labelTxt, xPos, yPos);
                    } else {
                        const yPos = Math.max(fontSize + 4, el.y - 10);
                        ctx.textAlign = "center";
                        ctx.textBaseline = "bottom";
                        ctx.lineJoin = "round";
                        ctx.lineWidth = 3.5;
                        ctx.strokeStyle = haloStroke;
                        ctx.strokeText(labelTxt, xPos, yPos);
                        ctx.fillStyle = isMulticor ? cbChooseChartLabelColorPublic(candidateColor, isDarkBg) : (isDarkBg ? "#f8fafc" : "#0f172a");
                        ctx.fillText(labelTxt, xPos, yPos);
                    }
                });
            });

            ctx.restore();
        }
    };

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
        let unidadeMedida = "";

        if ((slide.chartFonte || "manual") === "manual" && slide.chartDadosManuais && Array.isArray(slide.chartDadosManuais.itens) && slide.chartDadosManuais.itens.length > 0) {
            nomeMetrica = slide.chartDadosManuais.serie || "Série Manual";
            labels = slide.chartDadosManuais.itens.map(item => String(item.label || "Item"));
            valores = slide.chartDadosManuais.itens.map(item => {
                const n = parseFloat(String(item.valor).replace(",", "."));
                return isNaN(n) ? 0 : n;
            });
            corPrincipal = slide.chartCor || "#0d6efd";
        } else if ((slide.chartFonte || "manual") === "manual") {
            nomeMetrica = "Total de atendimentos";
            labels = ["Jan", "Fev", "Mar", "Abr", "Mai"];
            valores = [120, 165, 190, 240, 310];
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
            unidadeMedida = ind.unidade_medida || "";
        }
        const serieTitleEl = document.getElementById("previewChartSerieTitle");
        if (serieTitleEl) serieTitleEl.textContent = nomeMetrica;
        const chartType = (slide.chartType === "bar" || slide.chartType === "pie") ? "bar" : "line";

        const mostrarValores = (slide.chartMostrarValores !== false && slide.chartMostrarValores !== "false");
        const isMulticor = (slide.chartMulticor === true || slide.chartMulticor === "true");
        const unitFinal = String((slide.chartFonte || "manual") === "manual" ? (slide.chartUnidade || "") : (slide.chartUnidade || unidadeMedida || "")).trim();
        const isDarkBg = isDarkBgSurface(slide.corFundo, slide.bgGeral || slide.bgCapa, slide.filtroFundo || "nenhum");
        const tickColor = isDarkBg ? "#cbd5e1" : "#64748b";
        const gridColor = isDarkBg ? "rgba(255, 255, 255, 0.12)" : "#f1f5f9";
        const barColors = isMulticor ? valores.map((_, i) => CHART_PALETA_SIT[i % CHART_PALETA_SIT.length]) : corPrincipal;

        slideChartInstance = new Chart(canvas.getContext("2d"), {
            type: chartType,
            data: {
                labels: labels,
                datasets: [{
                    label: nomeMetrica,
                    data: valores,
                    borderColor: chartType === "bar" && isMulticor ? barColors : corPrincipal,
                    backgroundColor: chartType === "line" ? (corPrincipal + "25") : barColors,
                    borderWidth: chartType === "line" ? 3 : 0,
                    borderRadius: chartType === "bar" ? 5 : 0,
                    fill: (chartType === "line"),
                    tension: 0.35,
                    pointBackgroundColor: chartType === "line" && isMulticor ? barColors : corPrincipal,
                    pointBorderColor: "#ffffff",
                    pointBorderWidth: 2,
                    pointRadius: chartType === "line" ? 6 : 0,
                    pointHoverRadius: 8
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                layout: {
                    padding: { top: 28, bottom: 14, left: 6, right: 16 }
                },
                plugins: {
                    legend: {
                        display: false
                    },
                    tooltip: {
                        padding: 12,
                        cornerRadius: 8,
                        callbacks: {
                            label: function(context) {
                                return ` ${nomeMetrica}: ${formatarValorChartLabelPublic(context.parsed.y, unitFinal)}`.trim();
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
                    x: {
                        grid: { display: false },
                        border: { display: false },
                        ticks: { font: { size: 12, family: "Inter" }, color: tickColor }
                    },
                    y: {
                        beginAtZero: false,
                        grid: { color: gridColor },
                        border: { display: false },
                        ticks: { font: { size: 12, family: "Inter" }, color: tickColor }
                    }
                }
            },
            plugins: [cbValueLabelsPluginPublic]
        });
    }

    function hexToRgbaPublic(hex, alpha = 0.72) {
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

    // --- TEMPLATE 5: IMAGEM + TEXTO (SUPORTA IMAGEM OU VÍDEO NO MESMO LAYOUT) ---
    function renderSlideImagemTexto(slide) {
        const itLayout = (slide.itLayout === "lado") ? "lado" : "topo";
        if (layoutImgTexto) {
            layoutImgTexto.classList.toggle("it-layout-topo", itLayout === "topo");
            layoutImgTexto.classList.toggle("it-layout-lado", itLayout === "lado");
            layoutImgTexto.classList.toggle("it-media-right", slide.posImagem === "middle-right");
        }
        const topHost = document.getElementById("itTopTitleHost");
        const sideHost = document.getElementById("itSideTitleHost");
        const mainTitle = document.getElementById("itMainTitle");
        if (mainTitle && topHost && sideHost) {
            const targetHost = (itLayout === "topo") ? topHost : sideHost;
            if (mainTitle.parentElement !== targetHost) {
                targetHost.appendChild(mainTitle);
            }
        }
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
                    bgZoneOverlay.style.background = faixaCor ? hexToRgbaPublic(faixaCor, 0.72) : "rgba(12, 46, 78, 0.58)";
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

        // Faixa superior do Mapa (cor ou imagem independente, oculta quando mapaTelaCheia === true)
        const layoutMapaEl = document.querySelector(".layout-mapa");
        const mapaBanner = document.getElementById("mapaHeaderBanner");
        const mapaShade = document.getElementById("mapaHeaderShade");
        const isTelaCheia = (slide.mapaTelaCheia === true || slide.mapaTelaCheia === "true");
        if (layoutMapaEl) layoutMapaEl.classList.toggle("mapa-tela-cheia", isTelaCheia);
        if (mapaBanner) {
            mapaBanner.style.display = isTelaCheia ? "none" : "flex";
            if (!isTelaCheia) {
                let isHeaderDark = false;
                if (slide.mapaHeaderImg) {
                    mapaBanner.style.background = "";
                    mapaBanner.style.backgroundImage = `url("${slide.mapaHeaderImg}")`;
                    mapaBanner.style.backgroundSize = "cover";
                    mapaBanner.style.backgroundPosition = "center";
                    if (mapaShade) mapaShade.style.display = "block";
                    isHeaderDark = true;
                } else if (slide.mapaHeaderCor) {
                    mapaBanner.style.backgroundImage = "none";
                    mapaBanner.style.background = slide.mapaHeaderCor;
                    if (mapaShade) mapaShade.style.display = "none";
                    isHeaderDark = isDarkHexPublic(slide.mapaHeaderCor);
                } else {
                    mapaBanner.style.background = "linear-gradient(180deg, #ffffff 0%, #f8fafd 100%)";
                    if (mapaShade) mapaShade.style.display = "none";
                    isHeaderDark = false;
                }
                mapaBanner.classList.toggle("is-header-dark", isHeaderDark);
                mapaBanner.classList.toggle("is-header-light", !isHeaderDark);
            }
        }

        // Modo único: Infográfico / Imagem Oficial Estática (100% fiel em PDF)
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
        const zoomLevel = isBrasil ? 4 : 12;
        const minZ = isBrasil ? 3 : 11;
        const maxZ = isBrasil ? 8 : 16;

        slideMapInstance = L.map("slideMapContainer", {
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

                const geoLayer = L.geoJSON(geoData, {
                    filter: (feat) => feat && feat.geometry && feat.geometry.type !== "Point",
                    style: {
                        color: "#0052ff",
                        weight: 3,
                        opacity: 1,
                        fillColor: "#38bdf8",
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
            const nomePin = pin.localNome || pin.nome || pin.titulo || pin.label || "Ponto";
            const textoPin = pin.popupTexto || pin.desc || pin.descricao || "Nenhuma descrição detalhada informada para esta região.";

            const pinIcon = L.divIcon({
                className: "map-pin-div-wrapper",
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
                            <span style="font-size:1.05cqw; font-weight:700; color:#334155; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${escapeHtml(p.localNome || p.nome || p.titulo || p.label || "Ponto")}</span>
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

    // --- TEMPLATE 7: PRÊMIOS E MARCOS (Editorial Limpo + Grids + Fundo por Zona) ---
    function renderSlidePremiosMarcos(slide) {
        const grid = document.getElementById("premiosGridPreview");
        if (!grid) return;

        const banner = document.getElementById("premiosHeaderBanner");
        const shade = document.getElementById("premiosHeaderShade");
        const layoutEl = document.getElementById("layoutPremiosMarcos") || document.querySelector(".layout-premios-marcos");
        if (banner) {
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
                isHeaderDark = isDarkHexPublic(slide.premiosHeaderCor);
            } else {
                banner.style.background = "";
                banner.style.backgroundImage = "linear-gradient(120deg, #0b1f4d 0%, #2e2a72 62%, #0b4a7a 100%)";
                if (shade) shade.style.display = "none";
                isHeaderDark = true;
            }
            banner.classList.toggle("is-header-dark", isHeaderDark);
            banner.classList.toggle("is-header-light", !isHeaderDark);
        }

        if (layoutEl) {
            const bgUrl = slide.bgGeral || slide.bgCapa || "";
            const filtro = slide.filtroFundo || "nenhum";
            const isBodyDark = isDarkBgSurface(slide.corFundo, bgUrl, filtro);
            layoutEl.classList.toggle("is-body-dark", isBodyDark);
        }

        const defaultPremios = [
            { nome: "1º Lugar Connected Smart Cities", categoria: "Cidades Inteligentes", entidade: "Urban Systems", ano: "2025", icone: "bi-trophy-fill", cor: "#d97706" },
            { nome: "Prêmio GFHS — ONU", categoria: "Sustentabilidade Global", entidade: "Global Forum on Human Settlements", ano: "2024", icone: "bi-globe-americas", cor: "#0052ff" },
            { nome: "Prêmio InovaCidade", categoria: "Governo Digital", entidade: "Smart City Business", ano: "2024", icone: "bi-award-fill", cor: "#10b981" },
            { nome: "Barueri Sem Papel", categoria: "Transformação Digital", entidade: "SIT Barueri", ano: "2025", icone: "bi-patch-check-fill", cor: "#7c3aed" }
        ];

        const premios = (Array.isArray(slide.premiosMarcos) && slide.premiosMarcos.length > 0
            ? slide.premiosMarcos
            : defaultPremios).slice(0, 20);

        const validGrids = ["2x2", "3x2", "4x2", "5x3", "5x4"];
        const gridMode = validGrids.includes(String(slide.premiosGrid || "")) ? String(slide.premiosGrid) : "3x2";
        if (layoutEl) {
            layoutEl.classList.toggle("premios-dense-5x4", gridMode === "5x4");
        }
        grid.className = `premios-editorial-grid premios-grid-${gridMode}`;
        grid.style.gridTemplateColumns = "";

        const defaultColors = ["#d97706", "#0052ff", "#10b981", "#7c3aed", "#06b6d4", "#ef4444"];
        const defaultIcons = ["bi-trophy-fill", "bi-globe-americas", "bi-award-fill", "bi-patch-check-fill", "bi-star-fill", "bi-lightbulb-fill"];

        grid.innerHTML = premios.map((p, idx) => {
            const cor = p.cor || defaultColors[idx % defaultColors.length];
            const icone = p.icone || defaultIcons[idx % defaultIcons.length];
            const imgUrl = (p.imagem || "").trim();
            const nome = (p.nome || p.titulo || "Nome do Prêmio").trim();
            const ano = (p.ano || "").trim();
            const categoria = (p.categoria || "").trim();
            const entidade = (p.entidade || p.orgao || "").trim();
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

        // Conquistas dinâmicas 2 a 6 no estilo editorial limpo (apresentador.jpeg)
        const conqsGrid = document.getElementById("previewApresConquistasGrid");
        if (conqsGrid) {
            const defaults = ["+27 anos | Na política", "Criador do Barueri sem Papel", "+20 prêmios | Reconhecimentos", "1º Secretário | do Metaverso"];
            const rawList = Array.isArray(slide.apresConquistas) && slide.apresConquistas.length > 0
                ? slide.apresConquistas
                : defaults;
            const items = rawList
                .map(raw => normalizarTextoConquistaPublic(raw))
                .slice(0, 6)
                .filter(v => v.trim() !== "");

            conqsGrid.dataset.count = String(items.length);
            conqsGrid.classList.toggle("apres-milestones-dense", items.length >= 5);
            conqsGrid.innerHTML = items.map((val, idx) => {
                const sep = separarConquistaPublic(val);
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

    // --- TEMPLATE 10: VÍDEO FULL BLEED, SMARTPHONE 9:16 OU COM RODAPÉ INSTITUCIONAL ---
    function renderSlideVideo(slide) {
        const container = document.getElementById("videoPlayerWrapper");
        if (!container) return;

        const layout = (slide.videoLayout === "smartphone" || slide.videoModo === "smartphone")
            ? "smartphone"
            : (slide.videoLayout === "rodape_branco" ? "rodape_branco" : "fullscreen");
        const isPhone = (layout === "smartphone");
        const isRodape = (layout === "rodape_branco");
        const bgUrl = slide.bgGeral || slide.bgCapa || "";
        const useDefaultPhoneBg = isPhone && !bgUrl && (!slide.corFundo || slide.corFundo.toLowerCase() === "#ffffff");

        if (layoutVideo) {
            layoutVideo.classList.toggle("video-mode-smartphone", isPhone);
            layoutVideo.classList.toggle("video-mode-rodape", isRodape);
            layoutVideo.classList.toggle("video-phone-default-bg", useDefaultPhoneBg);
        }

        const url = (slide.videoUrl || "").trim();
        const ytMatch = url.match(/(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|shorts\/|watch\?v=|watch\?.+&v=))([\w-]{11})/i);
        const vmMatch = url.match(/vimeo\.com\/(?:channels\/(?:\w+\/)?|groups\/([^\/]*)\/videos\/|album\/(\d+)\/video\/|)(\d+)(?:$|\/|\?)/i);
        const isDirectValid = /^(https?:\/\/|\/|blob:|data:video\/)/i.test(url);

        const placeholder = document.getElementById("videoEmptyPlaceholder");
        if (!placeholder) return;

        if (!url || (!ytMatch && !vmMatch && !isDirectValid)) {
            if (layoutVideo) layoutVideo.classList.add("is-video-empty");
            placeholder.style.display = "flex";
            container.style.display = "none";
            container.innerHTML = "";
            return;
        }

        if (layoutVideo) layoutVideo.classList.remove("is-video-empty");
        placeholder.style.display = "none";
        container.style.display = "block";

        // Parse YouTube (watch, youtu.be, embed, shorts)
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
            <video src="${escapeHtml(url)}" autoplay muted loop controls playsinline
                style="width: 100%; height: 100%; object-fit: cover; display: block;">
            </video>
        `;
        const vEl = container.querySelector("video");
        if (vEl) {
            vEl.addEventListener("error", () => {
                if (layoutVideo) layoutVideo.classList.add("is-video-empty");
                placeholder.style.display = "flex";
                container.style.display = "none";
                container.innerHTML = "";
            });
        }
    }

    // --- LOGOS DINÂMICAS COM ESCALA ADAPTATIVA ---
    function buildPublicLogosHtml(slide, logosOverride = null) {
        const logos = Array.isArray(logosOverride) ? logosOverride : (Array.isArray(slide.logos) ? slide.logos : ["barueri"]);
        if (logos.length === 0) return "";

        const forceLightCard = (slide.template === "video");
        const posLogosEfetivo = slide.posLogos || (slide.template === "video" ? "bottom-right" : (slide.template === "encerramento" ? "bottom-center" : (slide.template === "imagem_texto" && slide.itLayout !== "lado" ? "top-right" : "top-left")));
        const logosNoTopo = posLogosEfetivo.startsWith("top-");
        const filtro = slide.filtroFundo || "nenhum";
        let hasBg = false;
        if (!forceLightCard) {
            if (slide.template === "premios_marcos" && logosNoTopo) {
                hasBg = !!(slide.premiosHeaderImg) || !slide.premiosHeaderCor || isDarkHexPublic(slide.premiosHeaderCor);
            } else if (slide.template === "mapa" && logosNoTopo) {
                hasBg = !!(slide.mapaHeaderImg) || (!!slide.mapaHeaderCor && isDarkHexPublic(slide.mapaHeaderCor));
            } else if (slide.template === "imagem_texto" && slide.itLayout !== "lado" && logosNoTopo && ((posLogosEfetivo === "top-left" && slide.posImagem !== "middle-right") || (posLogosEfetivo === "top-right" && slide.posImagem === "middle-right"))) {
                hasBg = !!(slide.itFaixaImg) || (!!slide.itFaixaCor && isDarkHexPublic(slide.itFaixaCor)) || isDarkBgSurface(slide.corFundo, slide.bgGeral || slide.bgCapa, filtro);
            } else if (isLightFilter(filtro)) {
                hasBg = false;
            } else {
                hasBg = !!(slide.bgGeral || slide.bgCapa) || isDarkHexPublic(slide.corFundo) || isDarkFilter(filtro);
            }
        }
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
        // Atualiza logos em todos os templates (incluindo Vídeo, Módulos/Pilares, Capa Divisor Split & Encerramento Rodapé)
        if (activeSlideSurface) {
            const tplAtual = slide.template || "capa";
            const logosHtml = buildPublicLogosHtml(slide);
            const capaRightBrand = document.getElementById("capaDivisorLogosRight");
            const encFooterLogos = document.getElementById("encFooterLogos");
            const isDivisorSplit = (tplAtual === "capa" && (slide.capaTipo || "geral") === "divisor");

            let splitLeftHtml = logosHtml;
            let splitRightHtml = "";
            let hasCapaSplit = false;
            if (isDivisorSplit) {
                const activeLogos = (Array.isArray(slide.logos) ? slide.logos : ["barueri"]).filter(l => l !== "custom" || !!slide.customLogoImg);
                let leftList = activeLogos.filter(l => l === "barueri" || l === "sit");
                let rightList = activeLogos.filter(l => l !== "barueri" && l !== "sit");
                if (leftList.length === 0 && activeLogos.length >= 2) {
                    leftList = [activeLogos[0]];
                    rightList = activeLogos.slice(1);
                }
                if (leftList.length > 0 && rightList.length > 0) {
                    splitLeftHtml = buildPublicLogosHtml(slide, leftList);
                    splitRightHtml = buildPublicLogosHtml(slide, rightList);
                    hasCapaSplit = true;
                }
            }
            if (layoutCapa) {
                if (hasCapaSplit) layoutCapa.dataset.splitLogos = "1";
                else delete layoutCapa.dataset.splitLogos;
            }
            if (hasCapaSplit) activeSlideSurface.dataset.capaSplitLogos = "1";
            else delete activeSlideSurface.dataset.capaSplitLogos;
            if (capaRightBrand) {
                if (hasCapaSplit && splitRightHtml) {
                    capaRightBrand.innerHTML = splitRightHtml;
                    capaRightBrand.style.display = "flex";
                } else {
                    capaRightBrand.innerHTML = "";
                    capaRightBrand.style.display = "none";
                }
            }

            const encPosLogos = VALID_CORNERS_4.includes(slide.posLogos) ? slide.posLogos : "bottom-center";
            const useEncFooterLogos = (tplAtual === "encerramento" && encPosLogos.startsWith("bottom-"));
            if (layoutEncerramento) {
                if (useEncFooterLogos) layoutEncerramento.dataset.encLogosFooter = "1";
                else delete layoutEncerramento.dataset.encLogosFooter;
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

            const isVideoRodape = (tplAtual === "video" && slide.videoLayout === "rodape_branco");

            activeSlideSurface.querySelectorAll(".slide-top-brand, .mp-logos-container").forEach(el => {
                if (useEncFooterLogos && layoutEncerramento && layoutEncerramento.contains(el)) {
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
                if (!htmlForSlot) {
                    el.style.display = "none";
                    el.innerHTML = "";
                } else {
                    el.style.display = "flex";
                    el.innerHTML = htmlForSlot;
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
        const tplAtualSlot = slide.template || "capa";
        const isMpLinha = (tplAtualSlot === "modulos_pilares");
        const isVideoRodape = (tplAtualSlot === "video" && slide.videoLayout === "rodape_branco");
        const nums = Array.isArray(slide.odsNums)
            ? [...new Set(slide.odsNums.map(v => String(v || "").trim()).filter(Boolean))]
            : [];
        let odsHtml = "";
        if (slide.ods && nums.length > 0) {
            const isCompactOds = nums.length >= 8;
            const cols = isCompactOds ? Math.min(Math.ceil(nums.length / 2), 9) : Math.min(nums.length, 7);
            const tileSize = nums.length <= 4 ? "4.1cqw" : (nums.length < 8 ? "3.3cqw" : "2.35cqw");
            const tileGap = isCompactOds ? "0.25cqw" : "0.45cqw";
            odsHtml = `<div class="${isCompactOds ? 'ods-grid-compact' : ''}" style="display: grid; grid-template-columns: repeat(${cols}, auto); gap: ${tileGap}; align-items: center;">` +
                nums.map(num => {
                    const o = obterOdsPublic(num);
                    const fb = `/static/img/ods/${o.num}.svg`;
                    return `
                    <div class="ods-official-tile" style="width: ${tileSize}; height: ${tileSize}; background: ${o.color};">
                        <img src="${escapeHtml(o.icone_url)}" alt="ODS ${o.num}" onerror="if(!this.dataset.fb){this.dataset.fb='1';this.src='${fb}';}else{this.remove(); this.parentElement.innerHTML='<span style=&quot;font-size:1.4cqw;font-weight:900;color:#fff;&quot;>${o.num}</span>';}">
                    </div>`;
                }).join("") + `</div>`;
        }

        const videoFooterBar = document.getElementById("videoFooterBar");
        const videoFooterLogos = document.getElementById("videoFooterLogos");
        const videoFooterOds = document.getElementById("videoFooterOds");
        if (videoFooterBar && videoFooterLogos && videoFooterOds) {
            if (isVideoRodape) {
                videoFooterBar.style.display = "flex";
                videoFooterLogos.innerHTML = buildPublicLogosHtml(slide) || "";
                videoFooterOds.innerHTML = odsHtml || "";
            } else {
                videoFooterBar.style.display = "none";
                videoFooterLogos.innerHTML = "";
                videoFooterOds.innerHTML = "";
            }
        }

        if (odsCornerContainer) {
            const suppressCornerOds = isMpLinha || isVideoRodape;
            if (odsHtml && !suppressCornerOds) {
                odsCornerContainer.style.display = "block";
                odsCornerContainer.innerHTML = odsHtml;
            } else {
                odsCornerContainer.style.display = "none";
                odsCornerContainer.innerHTML = "";
            }
        }

        // QR Code + Legenda / CTA opcional à esquerda
        if (slotQRCode) {
            if (slide.qr) {
                slotQRCode.style.display = "flex";
                const qrBox = slotQRCode.querySelector(".qr-code-box");
                const qrTextoClean = (slide.qrTexto || "").trim();
                let captionEl = slotQRCode.querySelector(".qr-caption-text");
                if (qrTextoClean) {
                    if (!captionEl) {
                        captionEl = document.createElement("span");
                        captionEl.className = "qr-caption-text";
                        slotQRCode.insertBefore(captionEl, qrBox || null);
                    }
                    captionEl.textContent = qrTextoClean;
                    captionEl.style.display = "";
                } else if (captionEl) {
                    captionEl.remove();
                }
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
        const isItTopo = (tpl === "imagem_texto" && slide.itLayout !== "lado");
        const posTitulo = VALID_GRID_9.includes(slide.posTitulo) ? slide.posTitulo : "";
        const posTexto = VALID_GRID_9.includes(slide.posTexto) ? slide.posTexto : "";
        const posImagem = VALID_GRID_9.includes(slide.posImagem) ? slide.posImagem : "";
        const posLogos = VALID_CORNERS_4.includes(slide.posLogos) ? slide.posLogos : "";
        const posOds = VALID_CORNERS_4.includes(slide.posOds) ? slide.posOds : (isItTopo ? "bottom-right" : "top-right");
        const defaultQrTpl = (tpl === "apresentador") ? "top-right" : "bottom-right";
        const posQr = VALID_CORNERS_4.includes(slide.posQr) ? slide.posQr : defaultQrTpl;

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

        const isMpLinhaTempo = (tpl === "modulos_pilares");
        const defaultLogosTpl = (tpl === "video")
            ? "bottom-right"
            : (tpl === "encerramento" ? "bottom-center" : (isItTopo ? "top-right" : (isMpLinhaTempo ? "top-right" : "")));
        const effectivePosLogos = (isMpLinhaTempo && (!posLogos || posLogos === "top-left"))
            ? "top-right"
            : (posLogos || defaultLogosTpl);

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
        const apresRow = activeSlideSurface.querySelector(".layout-apresentador .apres-editorial-grid, .layout-apresentador .apres-content-row");
        const apresLeftCol = activeSlideSurface.querySelector(".layout-apresentador .apres-photo-col, .layout-apresentador .apres-left-col");
        const mpBgWrap = activeSlideSurface.querySelector(".mp-bg-image-wrapper");
        resetGridInlineStyles(itLeft);
        resetGridInlineStyles(apresLeftCol);
        if (itWrapper) itWrapper.style.removeProperty("flex-direction");
        if (apresRow) apresRow.style.removeProperty("flex-direction");

        if (mpBgWrap) {
            mpBgWrap.style.top = "0";
            mpBgWrap.style.bottom = "0";
            mpBgWrap.style.width = (tpl === "modulos_pilares" && slide.mpFaixaNitida) ? "36%" : "38%";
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
            if (safePosTitulo) activeSlideSurface.querySelectorAll(".preview-titulo").forEach(el => {
                applyAlign(el, safePosTitulo);
                if (isItTopo && el.id === "itMainTitle") {
                    el.style.removeProperty("width");
                }
            });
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
                if (layoutImgTexto) layoutImgTexto.classList.toggle("it-media-right", safePosImagem === "middle-right");
            } else if (tpl === "apresentador" && apresLeftCol && apresLeftCol.parentElement) {
                apresLeftCol.parentElement.style.flexDirection = (safePosImagem === "middle-right") ? "row-reverse" : "row";
            }
        }

        const odsAtivo = Boolean(slide.ods && Array.isArray(slide.odsNums) && slide.odsNums.length > 0);
        activeSlideSurface.dataset.hasOds = odsAtivo ? "1" : "0";
        activeSlideSurface.dataset.posOds = posOds;

        const odsCorner = document.getElementById("publicOdsCorner");
        if (odsCorner) {
            const hasLogos = Array.isArray(slide.logos) && slide.logos.length > 0;
            const effectiveLogosCorner = effectivePosLogos || (tpl === "mapa" || isMpLinhaTempo ? "top-right" : "top-left");
            const collidesWithLogos = hasLogos && (posOds === effectiveLogosCorner);
            const encBottomClearOds = (tpl === "encerramento" && posOds.startsWith("bottom-")) ? "9.5cqw" : null;
            const vOffset = encBottomClearOds || (collidesWithLogos ? "8.2cqw" : "2.2cqw");

            odsCorner.style.top = "auto";
            odsCorner.style.bottom = "auto";
            odsCorner.style.left = "auto";
            odsCorner.style.right = "auto";
            odsCorner.style.marginLeft = "0";
            odsCorner.style.marginRight = "0";
            odsCorner.style.width = "auto";
            odsCorner.style.removeProperty("transform");
            odsCorner.style.removeProperty("transform-origin");

            if (posOds === "top-left") { odsCorner.style.top = vOffset; odsCorner.style.left = "2.5cqw"; }
            else if (posOds === "top-center") { odsCorner.style.top = vOffset; odsCorner.style.left = "0"; odsCorner.style.right = "0"; odsCorner.style.width = "fit-content"; odsCorner.style.marginLeft = "auto"; odsCorner.style.marginRight = "auto"; }
            else if (posOds === "top-right") { odsCorner.style.top = vOffset; odsCorner.style.right = "2.5cqw"; }
            else if (posOds === "bottom-left") { odsCorner.style.bottom = vOffset; odsCorner.style.left = "2.5cqw"; }
            else if (posOds === "bottom-center") { odsCorner.style.bottom = vOffset; odsCorner.style.left = "0"; odsCorner.style.right = "0"; odsCorner.style.width = "fit-content"; odsCorner.style.marginLeft = "auto"; odsCorner.style.marginRight = "auto"; }
            else if (posOds === "bottom-right") { odsCorner.style.bottom = vOffset; odsCorner.style.right = "2.5cqw"; }
        }

        // Posição do QR Code (6 posições: Topo e Rodapé)
        const qrContainer = activeSlideSurface.querySelector(".global-slots-container");
        activeSlideSurface.dataset.hasQr = slide.qr ? "1" : "0";
        activeSlideSurface.dataset.posQr = posQr;
        if (qrContainer) {
            const hasLogos = Array.isArray(slide.logos) && slide.logos.length > 0;
            const isVideoRodapeQr = (tpl === "video" && slide.videoLayout === "rodape_branco");
            const effectiveLogosCorner = effectivePosLogos || (tpl === "mapa" || isMpLinhaTempo ? "top-right" : "top-left");
            const collidesLogos = hasLogos && !isVideoRodapeQr && (posQr === effectiveLogosCorner);
            const collidesOds = odsAtivo && !isMpLinhaTempo && !isVideoRodapeQr && (posQr === posOds);
            const encBottomClearQr = (tpl === "encerramento" && posQr.startsWith("bottom-"))
                ? "9.5cqw"
                : ((isVideoRodapeQr && posQr.startsWith("bottom-")) ? "8.8cqw" : null);
            const qrVOffset = encBottomClearQr || ((collidesLogos && collidesOds) ? "13.5cqw" : ((collidesLogos || collidesOds) ? "7.8cqw" : "2.2cqw"));

            qrContainer.style.top = "auto";
            qrContainer.style.bottom = "auto";
            qrContainer.style.left = "auto";
            qrContainer.style.right = "auto";
            qrContainer.style.marginLeft = "0";
            qrContainer.style.marginRight = "0";
            qrContainer.style.width = "auto";

            if (posQr === "top-left") { qrContainer.style.top = qrVOffset; qrContainer.style.left = "2.5cqw"; }
            else if (posQr === "top-center") { qrContainer.style.top = qrVOffset; qrContainer.style.left = "0"; qrContainer.style.right = "0"; qrContainer.style.width = "fit-content"; qrContainer.style.marginLeft = "auto"; qrContainer.style.marginRight = "auto"; }
            else if (posQr === "top-right") { qrContainer.style.top = qrVOffset; qrContainer.style.right = "2.5cqw"; }
            else if (posQr === "bottom-left") { qrContainer.style.bottom = qrVOffset; qrContainer.style.left = "2.5cqw"; }
            else if (posQr === "bottom-center") { qrContainer.style.bottom = qrVOffset; qrContainer.style.left = "0"; qrContainer.style.right = "0"; qrContainer.style.width = "fit-content"; qrContainer.style.marginLeft = "auto"; qrContainer.style.marginRight = "auto"; }
            else { qrContainer.style.bottom = qrVOffset; qrContainer.style.right = "2.5cqw"; }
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
            ? ".mp-view-linha-tempo"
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

        const logosEl = (tpl === "encerramento" && layout.dataset && layout.dataset.encLogosFooter === "1")
            ? document.getElementById("encFooterLogos")
            : layout.querySelector(".slide-top-brand");
        const titleEl = layout.querySelector(".preview-titulo");
        const subtitleEl = layout.querySelector(".preview-subtitulo");
        const odsEl = document.getElementById("publicOdsCorner");
        const qrEl = surface.querySelector(".global-slots-container");

        const skipLogoCollisionShift = (
            (tpl === "capa" && surface.dataset.capaSplitLogos === "1") ||
            (tpl === "imagem_texto" && slide.itLayout !== "lado" && ["top-left", "top-right"].includes(surface.getAttribute("data-pos-logos") || "top-right")) ||
            (tpl === "encerramento" && layout.dataset && layout.dataset.encLogosFooter === "1")
        );

        if (isVis(logosEl) && !skipLogoCollisionShift && surface.getAttribute("data-has-pos-logos") === "1") {
            const logoPos = surface.getAttribute("data-pos-logos") || "top-left";
            const lr = logosEl.getBoundingClientRect();
            const safeCqw = Math.max(5.8, Math.min(13.5, (lr.height / sRect.width) * 100 + 3.4));
            if (logoPos.startsWith("top-")) surface.style.setProperty("--logo-safe-top", `${safeCqw.toFixed(2)}cqw`);
            else surface.style.setProperty("--logo-safe-bottom", `${safeCqw.toFixed(2)}cqw`);
        }

        if (isVis(logosEl) && !skipLogoCollisionShift && (isVis(titleEl) || isVis(subtitleEl))) {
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
