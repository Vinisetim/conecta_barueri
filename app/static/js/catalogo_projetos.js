// ============================================================================
// VITRINE / CATÁLOGO DE PROJETOS DO CIT (COM CAPA DO PORTAL + KIT DE 3 SLIDES)
// ============================================================================

document.addEventListener("DOMContentLoaded", () => {
    let payload = { projetos: [], ods: [] };
    try {
        const raw = document.getElementById("dadosCatalogoProjetosCit")?.textContent;
        if (raw) payload = JSON.parse(raw);
    } catch (e) {
        console.error("Erro ao ler catálogo de projetos:", e);
    }

    const todosProjetos = Array.isArray(payload.projetos) ? payload.projetos : [];
    const odsLista = Array.isArray(payload.ods) ? payload.ods : [];
    const isAdmin = Boolean(payload.isAdmin);
    const odsMap = {};
    odsLista.forEach(o => { odsMap[Number(o.numero)] = o; });

    const ITENS_POR_PAGINA = 12;
    let paginaAtual = 1;

    const gridEl = document.getElementById("citProjectsGrid");
    const searchInput = document.getElementById("citSearchInput");
    const secretariaFilter = document.getElementById("citSecretariaFilter");
    const odsFilter = document.getElementById("citOdsFilter");
    const counterInfo = document.getElementById("citCounterInfo");
    const paginationBtns = document.getElementById("citPaginationBtns");
    const gridBtn = document.getElementById("citGridBtn");
    const listBtn = document.getElementById("citListBtn");

    const modalOverlay = document.getElementById("modalPreviewKitProjeto");
    const modalFoto = document.getElementById("modalKitFoto");
    const modalSec = document.getElementById("modalKitSecretaria");
    const modalTitulo = document.getElementById("modalKitTitulo");
    const modalResumo = document.getElementById("modalKitResumo");
    const modalOds = document.getElementById("modalKitOds");
    const modalSlideCount = document.getElementById("modalKitSlideCount");
    const modalSlidesContainer = document.getElementById("modalKitSlidesContainer");
    const modalBtnEditar = document.getElementById("modalKitBtnEditar");
    const modalBtnVisualizar = document.getElementById("modalKitBtnVisualizar");

    function escapeHtml(str) {
        return String(str || "")
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;");
    }

    function renderOdsBadges(odsArr, limite = 5) {
        if (!Array.isArray(odsArr) || !odsArr.length) {
            return `<span style="font-size:0.75rem; color:#94a3b8;">Sem ODS vinculado</span>`;
        }
        const visiveis = odsArr.slice(0, limite);
        let html = visiveis.map(num => {
            const info = odsMap[Number(num)];
            const cor = info?.cor_hex || "#039967";
            const titulo = info ? `ODS ${num}: ${info.titulo}` : `ODS ${num}`;
            return `<span class="cit-ods-chip" style="background:${escapeHtml(cor)};" title="${escapeHtml(titulo)}">ODS ${escapeHtml(num)}</span>`;
        }).join("");
        if (odsArr.length > limite) {
            html += `<span class="cit-ods-chip" style="background:#64748b;">+${odsArr.length - limite}</span>`;
        }
        return html;
    }

    function obterFiltrados() {
        const termo = (searchInput?.value || "").trim().toLowerCase();
        const sec = (secretariaFilter?.value || "").trim().toLowerCase();
        const odsNum = odsFilter?.value ? Number(odsFilter.value) : null;

        return todosProjetos.filter(p => {
            if (termo) {
                const match =
                    (p.nome || "").toLowerCase().includes(termo) ||
                    (p.resumo || "").toLowerCase().includes(termo) ||
                    (p.secretaria || "").toLowerCase().includes(termo);
                if (!match) return false;
            }
            if (sec && (p.secretaria || "").toLowerCase() !== sec) {
                return false;
            }
            if (odsNum) {
                const arr = Array.isArray(p.ods_vinculados) ? p.ods_vinculados.map(Number) : [];
                if (!arr.includes(odsNum)) return false;
            }
            return true;
        });
    }

    function renderizarPaginacao(total) {
        if (!paginationBtns) return;
        const totalPaginas = Math.max(1, Math.ceil(total / ITENS_POR_PAGINA));
        if (paginaAtual > totalPaginas) paginaAtual = totalPaginas;

        let html = "";
        if (paginaAtual > 1) {
            html += `<button type="button" class="cit-page-btn" data-page="${paginaAtual - 1}"><i class="bi bi-chevron-left"></i></button>`;
        }

        const start = Math.max(1, paginaAtual - 2);
        const end = Math.min(totalPaginas, paginaAtual + 2);
        if (start > 1) {
            html += `<button type="button" class="cit-page-btn" data-page="1">1</button>`;
            if (start > 2) html += `<span style="padding:0 4px; color:#94a3b8;">...</span>`;
        }
        for (let i = start; i <= end; i++) {
            html += `<button type="button" class="cit-page-btn ${i === paginaAtual ? 'active' : ''}" data-page="${i}">${i}</button>`;
        }
        if (end < totalPaginas) {
            if (end < totalPaginas - 1) html += `<span style="padding:0 4px; color:#94a3b8;">...</span>`;
            html += `<button type="button" class="cit-page-btn" data-page="${totalPaginas}">${totalPaginas}</button>`;
        }

        if (paginaAtual < totalPaginas) {
            html += `<button type="button" class="cit-page-btn" data-page="${paginaAtual + 1}"><i class="bi bi-chevron-right"></i></button>`;
        }

        paginationBtns.innerHTML = html;
        paginationBtns.querySelectorAll(".cit-page-btn").forEach(btn => {
            btn.addEventListener("click", () => {
                paginaAtual = Number(btn.dataset.page);
                renderizarCatalogo();
                window.scrollTo({ top: 0, behavior: "smooth" });
            });
        });
    }

    function renderizarCatalogo() {
        if (!gridEl) return;
        const filtrados = obterFiltrados();
        const total = filtrados.length;
        const totalPaginas = Math.max(1, Math.ceil(total / ITENS_POR_PAGINA));
        if (paginaAtual > totalPaginas) paginaAtual = 1;

        const inicio = (paginaAtual - 1) * ITENS_POR_PAGINA;
        const fim = Math.min(total, inicio + ITENS_POR_PAGINA);
        const paginaItens = filtrados.slice(inicio, fim);

        if (counterInfo) {
            counterInfo.textContent = total
                ? `Exibindo ${inicio + 1}–${fim} de ${total} projeto(s) oficiais da SIT`
                : `Nenhum projeto encontrado para os filtros aplicados.`;
        }

        renderizarPaginacao(total);

        if (!paginaItens.length) {
            gridEl.innerHTML = `
                <div style="grid-column:1 / -1; text-align:center; padding:56px 24px; background:#fff; border-radius:16px; border:1px dashed #cbd5e1;">
                    <i class="bi bi-search" style="font-size:2.8rem; color:#94a3b8; display:block; margin-bottom:12px;"></i>
                    <h4 style="margin:0 0 6px; color:#07194f;">Nenhum projeto encontrado</h4>
                    <p style="margin:0; color:#64748b;">Tente limpar a busca ou escolher outra secretaria / ODS.</p>
                </div>
            `;
            return;
        }

        gridEl.innerHTML = paginaItens.map(p => {
            const qtdSlides = Number(p.total_slides || 0);
            const fotoUrl = (p.foto_url || "").trim();
            const imgTag = fotoUrl
                ? `<img src="${escapeHtml(fotoUrl)}" alt="${escapeHtml(p.nome)}" class="cit-cover-img" loading="lazy" onerror="this.style.display='none'; this.nextElementSibling.style.display='flex';">`
                : "";
            const fallbackStyle = fotoUrl ? "" : "style='display:flex;'";

            return `
                <article class="ap-card-item cit-project-card">
                    <div class="cit-cover-wrap" onclick="window.__abrirPreviewKit(${p.id})" style="cursor:pointer;" title="Clique para ver a prévia dos slides deste projeto">
                        ${imgTag}
                        <div class="cit-cover-fallback" ${fallbackStyle}>
                            <i class="bi bi-building-check"></i>
                            <span style="font-size:0.8rem; font-weight:700;">Portal SIT • Barueri</span>
                        </div>
                        <div class="cit-cover-scrim"></div>
                        <div class="cit-cover-badges-top">
                            <span class="cit-badge-slides">
                                <i class="bi bi-layers-fill"></i> ${qtdSlides} ${qtdSlides === 1 ? 'slide' : 'slides'}
                            </span>
                            <span class="cit-badge-status" title="${escapeHtml(p.status_operacional)}">
                                ${escapeHtml(p.status_operacional || 'Em Operação')}
                            </span>
                        </div>
                        <div class="cit-cover-sec-bottom">
                            <i class="bi bi-building"></i>
                            <span style="overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">${escapeHtml(p.secretaria)}</span>
                        </div>
                    </div>

                    <div class="card-body-ap">
                        <h5 class="card-title" style="margin-bottom:6px;">${escapeHtml(p.nome)}</h5>
                        <p class="cit-card-resumo">${escapeHtml(p.resumo || 'Iniciativa institucional oficial do Portal SIT da Prefeitura de Barueri.')}</p>
                        <div class="cit-ods-row">${renderOdsBadges(p.ods_vinculados)}</div>

                        <div class="card-footer-ap" style="display:flex; gap:6px; margin-top:auto;">
                            ${isAdmin
                                ? `<a href="/projetos/${p.id}/editar" class="btn-card-action" style="background:#0052ff; color:#fff; border:none; flex:1;" title="Editar os slides mestres oficiais deste projeto">
                                     <i class="bi bi-pencil-square"></i> Editar Slides
                                   </a>`
                                : `<button type="button" class="btn-card-action" onclick="window.__usarKitProjeto(${p.id}, '${escapeHtml(p.nome)}')" style="background:#0052ff; color:#fff; border:none; flex:1;" title="Clonar os 3 slides deste projeto para uma nova apresentação sua">
                                     <i class="bi bi-copy"></i> Usar Kit
                                   </button>`
                            }
                            <button type="button" class="btn-card-action secondary" onclick="window.__abrirPreviewKit(${p.id})" style="flex:0 0 auto; padding:8px 12px;" title="Prévia do Kit e Metadados">
                                <i class="bi bi-eye"></i> Prévia
                            </button>
                            <a href="/projetos/${p.id}/visualizar" target="_blank" class="btn-card-action" style="background:#10b981; color:#fff; border:none; flex:0 0 auto; padding:8px 12px;" title="Apresentar Kit em Tela Cheia">
                                <i class="bi bi-play-fill"></i>
                            </a>
                        </div>
                    </div>
                </article>
            `;
        }).join("");
    }

    window.__abrirPreviewKit = async function (projetoId) {
        const proj = todosProjetos.find(p => Number(p.id) === Number(projetoId));
        if (!proj || !modalOverlay) return;

        modalTitulo.textContent = proj.nome;
        modalSec.textContent = proj.secretaria || "Secretaria de Inovação e Tecnologia (SIT)";
        modalResumo.textContent = proj.resumo || "Iniciativa oficial do Portal SIT da Prefeitura de Barueri.";
        modalOds.innerHTML = renderOdsBadges(proj.ods_vinculados, 10);
        modalSlideCount.textContent = `${proj.total_slides || 0} slide(s) no kit`;
        if (modalBtnEditar) modalBtnEditar.href = `/projetos/${proj.id}/editar`;
        modalBtnVisualizar.href = `/projetos/${proj.id}/visualizar`;
        const modalBtnUsar = document.getElementById("modalKitBtnUsar");
        if (modalBtnUsar) {
            modalBtnUsar.onclick = () => window.__usarKitProjeto(proj.id, proj.nome);
        }

        if (modalFoto) {
            modalFoto.style.display = proj.foto_url ? "block" : "none";
            modalFoto.src = proj.foto_url || "";
            modalFoto.onerror = () => { modalFoto.style.display = "none"; };
        }

        modalSlidesContainer.innerHTML = `<div style="grid-column:1 / -1; text-align:center; padding:24px; color:#64748b;"><i class="bi bi-hourglass-split"></i> Carregando slides do kit...</div>`;
        modalOverlay.classList.add("open");

        try {
            const resp = await fetch(`/api/projetos-cit/${proj.id}/slides`);
            const data = await resp.json();
            if (!resp.ok || data.status !== "sucesso") {
                modalSlidesContainer.innerHTML = `<div style="color:#b91c1c;">Não foi possível carregar os slides deste kit.</div>`;
                return;
            }
            const slides = data.slides || [];
            modalSlideCount.textContent = `${slides.length} ${isAdmin ? 'slide(s) editáveis' : 'slide(s) no kit'}`;
            modalSlidesContainer.innerHTML = slides.map((s, idx) => {
                let detalhe = s.subtitulo || "";
                if (!detalhe && s.template === "modulos_pilares") {
                    detalhe = [s.pilar_1_titulo, s.pilar_2_titulo, s.pilar_3_titulo].filter(Boolean).join(" • ");
                } else if (!detalhe && s.template === "indicadores" && Array.isArray(s.indicadores)) {
                    detalhe = s.indicadores.slice(0, 3).map(i => `${i.valor} ${i.nome}`.trim()).join(" • ");
                }
                return `
                    <div class="cit-kit-slide-mini">
                        <div style="display:flex; justify-content:space-between; align-items:center;">
                            <span style="font-size:0.72rem; font-weight:800; color:#0052ff; text-transform:uppercase;">Slide ${idx + 1}</span>
                            <span style="font-size:0.72rem; font-weight:700; color:#475467; background:#e2e8f0; padding:2px 8px; border-radius:999px;">
                                ${escapeHtml(s.template_nome || s.template)}
                            </span>
                        </div>
                        <strong style="font-size:0.92rem; color:#07194f;">${escapeHtml(s.titulo || proj.nome)}</strong>
                        <p style="margin:0; font-size:0.8rem; color:#64748b; line-height:1.4;">${escapeHtml(detalhe || 'Slide pré-formatado pronto para edição.')}</p>
                    </div>
                `;
            }).join("");
        } catch (err) {
            console.error(err);
            modalSlidesContainer.innerHTML = `<div style="color:#b91c1c;">Erro de comunicação ao buscar slides do kit.</div>`;
        }
    };

    window.__usarKitProjeto = async function (projetoId, projetoNome) {
        const ok = await window.cbConfirm(
            `Deseja criar uma nova apresentação pessoal preenchida com os slides oficiais de "${projetoNome}"?`,
            { titulo: "Usar Kit do Projeto", textoConfirmar: "Criar e Abrir Editor" }
        );
        if (!ok) return;
        try {
            const resp = await fetch(`/projetos/${projetoId}/usar-kit`, {
                method: "POST",
                headers: { "Content-Type": "application/json" }
            });
            const data = await resp.json();
            if (resp.ok && data.status === "sucesso" && data.editor_url) {
                window.cbToast(data.mensagem || "Apresentação criada! Abrindo editor...", "success");
                window.location.href = data.editor_url;
            } else {
                await window.cbAlert(data.mensagem || "Não foi possível criar a apresentação a partir do kit.", { tipo: "error" });
            }
        } catch (err) {
            console.error(err);
            await window.cbAlert("Erro de comunicação ao clonar kit do projeto.", { tipo: "error" });
        }
    };

    function fecharModalKit() {
        modalOverlay?.classList.remove("open");
    }

    document.getElementById("btnFecharModalKit")?.addEventListener("click", fecharModalKit);
    document.getElementById("btnFecharModalKitRodape")?.addEventListener("click", fecharModalKit);
    modalOverlay?.addEventListener("click", e => { if (e.target === modalOverlay) fecharModalKit(); });

    searchInput?.addEventListener("input", () => { paginaAtual = 1; renderizarCatalogo(); });
    secretariaFilter?.addEventListener("change", () => { paginaAtual = 1; renderizarCatalogo(); });
    odsFilter?.addEventListener("change", () => { paginaAtual = 1; renderizarCatalogo(); });

    gridBtn?.addEventListener("click", () => {
        gridEl?.classList.remove("list-view");
        gridBtn.classList.add("active");
        listBtn?.classList.remove("active");
    });
    listBtn?.addEventListener("click", () => {
        gridEl?.classList.add("list-view");
        listBtn.classList.add("active");
        gridBtn?.classList.remove("active");
    });

    // Botão Sincronizar com o Portal SIT (Admin)
    const btnSync = document.getElementById("btnSincronizarPortalCit");
    const syncAlert = document.getElementById("citSyncAlert");
    btnSync?.addEventListener("click", async () => {
        btnSync.disabled = true;
        const origHtml = btnSync.innerHTML;
        btnSync.innerHTML = `<i class="bi bi-hourglass-split"></i> <span>Sincronizando...</span>`;
        try {
            const resp = await fetch("/api/projetos/sincronizar-portal", { method: "POST" });
            const data = await resp.json();
            if (syncAlert) {
                syncAlert.style.display = "block";
                if (resp.ok && data.status === "sucesso") {
                    syncAlert.style.background = "#dcfce7";
                    syncAlert.style.color = "#15803d";
                    syncAlert.textContent = data.mensagem;
                    const totEl = document.getElementById("citTotalProjetos");
                    const slEl = document.getElementById("citTotalSlides");
                    const dtEl = document.getElementById("citUltimaSync");
                    if (totEl && data.total_projetos != null) totEl.textContent = data.total_projetos;
                    if (slEl && data.total_slides_kits != null) slEl.textContent = data.total_slides_kits;
                    if (dtEl && data.executado_em) dtEl.textContent = data.executado_em;
                } else {
                    syncAlert.style.background = "#fee2e2";
                    syncAlert.style.color = "#b91c1c";
                    syncAlert.textContent = data.mensagem || "Erro ao sincronizar catálogo.";
                }
            }
        } catch (err) {
            console.error(err);
            if (syncAlert) {
                syncAlert.style.display = "block";
                syncAlert.style.background = "#fee2e2";
                syncAlert.style.color = "#b91c1c";
                syncAlert.textContent = "Erro de comunicação ao sincronizar com o portal.";
            }
        } finally {
            btnSync.disabled = false;
            btnSync.innerHTML = origHtml;
        }
    });

    renderizarCatalogo();
});
