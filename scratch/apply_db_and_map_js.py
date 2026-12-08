# -*- coding: utf-8 -*-
import sys
import os

target_path = os.path.join("app", "static", "js", "criar-apresentacao.js")
with open(target_path, "r", encoding="utf-8") as f:
    js = f.read()

print("Original length:", len(js))

# 1. Update ODS_OPTIONS to let
js = js.replace("const ODS_OPTIONS = {", "let ODS_OPTIONS = {", 1)

# 2. Update btnAddPin to support btnAddPinMapa
js = js.replace(
    'const btnAddPin = document.getElementById("btnAddPin");',
    'const btnAddPin = document.getElementById("btnAddPinMapa") || document.getElementById("btnAddPin");',
    1
)

# 3. Replace renderChart(slide) with dynamic database series support
render_chart_old = """    function renderChart(slide) {
        if (slideChartInstance) {
            slideChartInstance.destroy();
        }

        document.querySelectorAll(".btn-chart-type").forEach(btn => {
            if (btn.dataset.type === slide.chartType) {
                btn.classList.add("active");
            } else {
                btn.classList.remove("active");
            }
        });

        const selectChartIndicador = document.getElementById("selectChartIndicador");
        if(selectChartIndicador) selectChartIndicador.value = slide.chartIndicador || 1;

        const selectPeriodo = document.getElementById("selectPeriodo");
        if(selectPeriodo) selectPeriodo.value = slide.periodo || "Últimos 12 meses";

        const previewPeriodo = document.getElementById("previewPeriodo");
        if(previewPeriodo) previewPeriodo.textContent = slide.periodo || "Últimos 12 meses";

        const ctx = document.getElementById('slideChart');
        if(!ctx) return;

        let type = slide.chartType || "line";
        let data, options;

        const idInd = slide.chartIndicador || 1;
        const ind = INDICADORES_PREDEFINIDOS.find(i => i.id_padrao === idInd) || INDICADORES_PREDEFINIDOS[0];
        const baseVal = parseFloat(ind.valor.replace('.', ''));

        if (type === "line" || type === "bar") {
            data = {
                labels: ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun'],
                datasets: [{
                    label: ind.nome,
                    data: [
                        Math.round(baseVal * 0.75), 
                        Math.round(baseVal * 0.82), 
                        Math.round(baseVal * 0.90), 
                        Math.round(baseVal * 0.85), 
                        Math.round(baseVal * 0.95), 
                        baseVal
                    ],
                    borderColor: ind.cor,
                    backgroundColor: type === "line" ? ind.cor + '33' : ind.cor,
                    borderWidth: type === "line" ? 3 : 0,
                    tension: 0.4,
                    fill: type === "line",
                    borderRadius: type === "bar" ? 4 : 0
                }]
            };
            options = {
                responsive: true,
                maintainAspectRatio: false,
                plugins: { legend: { display: false } },
                scales: {
                    y: { beginAtZero: true, grid: { color: '#f1f5f9' }, border: { display: false } },
                    x: { grid: { display: false }, border: { display: false } }
                }
            };
        } else if (type === "pie") {
            data = {
                labels: ['Região Norte', 'Região Sul', 'Região Centro'],
                datasets: [{
                    data: [45, 35, 20],
                    backgroundColor: [ind.cor, ind.cor + '99', ind.cor + '44'],
                    borderWidth: 0
                }]
            };
            options = {
                responsive: true,
                maintainAspectRatio: false,
                plugins: { legend: { position: 'bottom' } }
            };
        }

        slideChartInstance = new Chart(ctx.getContext('2d'), {
            type: type,
            data: data,
            options: options
        });
    }"""

render_chart_new = """    function renderChart(slide) {
        if (slideChartInstance) {
            slideChartInstance.destroy();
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

        let type = slide.chartType || "line";
        let data, options;

        const idInd = parseInt(slide.chartIndicador) || 1;
        const ind = (INDICADORES_PREDEFINIDOS && INDICADORES_PREDEFINIDOS.find(i => i.id === idInd || i.id_padrao === idInd)) || (INDICADORES_PREDEFINIDOS && INDICADORES_PREDEFINIDOS[0]) || { nome: "Métrica", cor: "#0052ff", valor: "100" };

        let labels = [];
        let valores = [];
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

        const corPrincipal = ind.cor || '#0052ff';
        const nomeMetrica = ind.nome_metrica || ind.nome || 'Métrica Municipal';

        if (type === "line" || type === "bar") {
            data = {
                labels: labels,
                datasets: [{
                    label: nomeMetrica,
                    data: valores,
                    borderColor: corPrincipal,
                    backgroundColor: type === "line" ? corPrincipal + '25' : corPrincipal,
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
                            label: function(context) {
                                return ` ${nomeMetrica}: ${context.parsed.y} ${ind.unidade_medida || ''}`.trim();
                            }
                        }
                    }
                },
                scales: {
                    y: { beginAtZero: false, grid: { color: '#f1f5f9' }, border: { display: false } },
                    x: { grid: { display: false }, border: { display: false } }
                }
            };
        } else if (type === "pie") {
            const coresPie = ['#0052ff', '#10b981', '#f59e0b', '#8b5cf6', '#ef4444', '#06b6d4'];
            data = {
                labels: labels.slice(-5),
                datasets: [{
                    data: valores.slice(-5),
                    backgroundColor: coresPie.slice(0, Math.min(valores.length, 5)),
                    borderWidth: 2,
                    borderColor: '#ffffff'
                }]
            };
            options = {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: { position: 'bottom', labels: { boxWidth: 10, font: { size: 10 } } }
                }
            };
        }

        slideChartInstance = new Chart(ctx.getContext('2d'), {
            type: type,
            data: data,
            options: options
        });
    }"""

if render_chart_old in js:
    js = js.replace(render_chart_old, render_chart_new, 1)
    print("Replaced renderChart successfully")
else:
    print("WARNING: render_chart_old exact block not found, searching with normalized whitespace")
    # Search and replace function renderChart
    import re
    m = re.search(r'function renderChart\(slide\) \{[\s\S]*?slideChartInstance = new Chart\(ctx\.getContext\(\'2d\'\), \{[\s\S]*?\}\);[\s\S]*?\}', js)
    if m:
        js = js[:m.start()] + render_chart_new.strip() + js[m.end():]
        print("Replaced renderChart via regex!")
    else:
        print("ERROR: could not find renderChart!")

# 4. Replace INDICADORES_PREDEFINIDOS and btnAddIndicador
ind_old_pattern = """    const INDICADORES_PREDEFINIDOS = [
        { id_padrao: 1, nome: "Saúde", valor: "3.237", icone: "bi-heart-pulse", cor: "#3b82f6" },
        { id_padrao: 2, nome: "Segurança", valor: "3.847", icone: "bi-shield-check", cor: "#a855f7" },
        { id_padrao: 3, nome: "Educação", valor: "3.755", icone: "bi-book", cor: "#f59e0b" },
        { id_padrao: 4, nome: "Mobilidade", valor: "4.687", icone: "bi-car-front", cor: "#10b981" },
        { id_padrao: 5, nome: "Meio Ambiente", valor: "1.240", icone: "bi-tree", cor: "#84cc16" },
        { id_padrao: 6, nome: "Economia", valor: "8.921", icone: "bi-graph-up-arrow", cor: "#ef4444" }
    ];"""

ind_new_code = """    // --- INDICADORES OFICIAIS DO BANCO DE DADOS (apresentacao.indicador) ---
    let INDICADORES_PREDEFINIDOS = [
        { id: 1, id_padrao: 1, secretaria: "Inovação e Tecnologia (CIT)", nome: "Processos 100% Digitais (Barueri Sem Papel)", nome_metrica: "Processos 100% Digitais (Barueri Sem Papel)", valor: "98.4 %", valor_numerico: 98.4, unidade_medida: "%", icone: "bi-cpu", cor: "#0052ff", historico: [{"periodo": "2020", "valor": 34.0}, {"periodo": "2021", "valor": 61.5}, {"periodo": "2022", "valor": 82.0}, {"periodo": "2023", "valor": 94.2}, {"periodo": "2024", "valor": 98.4}] },
        { id: 2, id_padrao: 2, secretaria: "Inovação e Tecnologia (CIT)", nome: "Pontos de Conexão Wi-Fi Gratuita nos Bairros", nome_metrica: "Pontos de Conexão Wi-Fi Gratuita nos Bairros", valor: "185 pontos", valor_numerico: 185, unidade_medida: "pontos", icone: "bi-wifi", cor: "#10b981", historico: [{"periodo": "2020", "valor": 45}, {"periodo": "2021", "valor": 80}, {"periodo": "2022", "valor": 120}, {"periodo": "2023", "valor": 160}, {"periodo": "2024", "valor": 185}] },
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
    }"""

if ind_old_pattern in js:
    js = js.replace(ind_old_pattern, ind_new_code, 1)
    print("Replaced INDICADORES_PREDEFINIDOS successfully")
else:
    print("WARNING: ind_old_pattern not found, attempting regex replacement")
    import re
    m2 = re.search(r'const INDICADORES_PREDEFINIDOS = \[\s*\{ id_padrao: 1[\s\S]*?\];', js)
    if m2:
        js = js[:m2.start()] + ind_new_code.strip() + js[m2.end():]
        print("Replaced INDICADORES_PREDEFINIDOS via regex!")
    else:
        print("ERROR: could not find INDICADORES_PREDEFINIDOS!")

# Update btnAddIndicador to look up by i.id === val || i.id_padrao === val
btn_add_ind_old = """            const selectInd = document.getElementById("selectIndicadorNovo");
            const val = parseInt(selectInd.value);
            const template = INDICADORES_PREDEFINIDOS.find(i => i.id_padrao === val);"""

btn_add_ind_new = """            const selectInd = document.getElementById("selectIndicadorNovo");
            const val = parseInt(selectInd.value);
            const template = INDICADORES_PREDEFINIDOS.find(i => i.id === val || i.id_padrao === val);"""

js = js.replace(btn_add_ind_old, btn_add_ind_new, 1)

btn_add_ind_chk_old = """                    if (slide.indicadores.some(i => i.id_padrao === val)) {"""
btn_add_ind_chk_new = """                    if (slide.indicadores.some(i => i.id_padrao === val || i.id === val)) {"""
js = js.replace(btn_add_ind_chk_old, btn_add_ind_chk_new, 1)

# Now, inject the complete Map Engine implementation and bottom initializations
map_and_bottom_code = """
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
        const zoomLevel = isBrasil ? 4 : 13;
        const minZ = isBrasil ? 4 : 12;
        const maxZ = isBrasil ? 8 : 16;

        slideMapInstance = L.map('slideMapContainer', {
            center: centerCoord,
            zoom: zoomLevel,
            minZoom: minZ,
            maxZoom: maxZ,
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

                L.geoJSON(geoData, {
                    style: {
                        color: '#0052ff',
                        weight: 3,
                        opacity: 1,
                        fillColor: '#38bdf8',
                        fillOpacity: 0.16
                    },
                    interactive: false
                }).addTo(slideMapInstance);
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

            const pinIcon = L.divIcon({
                className: 'map-pin-div-wrapper',
                html: `
                    <div class="map-pin-badge" style="border-color: ${col.bg};" title="${escapeHtml(pin.localNome)}">
                        <div class="map-pin-icon-circle" style="background: ${col.bg};">
                            <i class="bi ${col.icon}"></i>
                        </div>
                        <span class="map-pin-text">${escapeHtml(pin.localNome)}</span>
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
                            <h5>${escapeHtml(pin.popupTitulo || pin.localNome)}</h5>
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
                            <span style="font-size:1.05cqw; font-weight:700; color:#334155; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${escapeHtml(p.localNome)}</span>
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
                alert("Você só pode adicionar no máximo 5 pins no mapa.");
                return;
            }

            const regiao = slide.mapaTipo || "barueri";
            const catalog = MAPA_LOCAIS_CATALOGO[regiao] || MAPA_LOCAIS_CATALOGO.barueri;
            const localId = selectPinLocal ? selectPinLocal.value : "";
            const localObj = catalog.find(item => item.id === localId) || catalog[0];

            if (!localObj) {
                alert("Selecione um local válido.");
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

    window.removerPinDoMapa = removerPinDoMapa;
    window.focarPinNoMapa = focarPinNoMapa;

    // --- INICIALIZAÇÃO DE DADOS DINÂMICOS DO BANCO ---
    popularSelectsIndicadores();
    carregarIndicadoresDoBanco();
    carregarOdsDoBanco();

    renderThumbnails();
    renderActiveSlide();
});
"""

# Replace the closing of DOMContentLoaded
last_brace_idx = js.rfind("});")
if last_brace_idx != -1:
    js = js[:last_brace_idx] + map_and_bottom_code
    print("Injected map and bottom code at position", last_brace_idx)
else:
    print("ERROR: could not find closing });")

with open(target_path, "w", encoding="utf-8") as f:
    f.write(js)

print("Updated file written. New length:", len(js))
