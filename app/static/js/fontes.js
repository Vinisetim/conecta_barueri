// ============================================================================
// FONTES DE DADOS E GOVERNANÇA — 4 ABAS (ODS, LOGOS/SELOS, PADRÕES VISUAIS, SIT)
// Zero localStorage, zero diálogos nativos, 100% conectado ao PostgreSQL.
// ============================================================================

document.addEventListener("DOMContentLoaded", () => {
    const tabBtns = document.querySelectorAll(".gov-tab-btn");
    const tabPanels = document.querySelectorAll(".gov-tab-panel");
    const btnSincronizar = document.getElementById("btnSincronizarSitAgora");
    const feedbackEl = document.getElementById("sitSyncFeedback");
    const ultimaExecEl = document.getElementById("sitUltimaExecucao");
    const historicoBody = document.getElementById("historicoSitBody");

    function escapeHtml(str) {
        return String(str || "")
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;");
    }

    function ativarAba(tabId) {
        tabBtns.forEach(btn => btn.classList.toggle("active", btn.dataset.tab === tabId));
        tabPanels.forEach(panel => panel.classList.toggle("active", panel.id === tabId));
    }

    tabBtns.forEach(btn => {
        btn.addEventListener("click", () => {
            const tabId = btn.dataset.tab;
            if (tabId) {
                ativarAba(tabId);
                window.history.replaceState(null, "", `#${tabId}`);
            }
        });
    });

    if (window.location.hash) {
        const hashId = window.location.hash.replace("#", "");
        if (document.getElementById(hashId)) ativarAba(hashId);
    }

    // Fechar modais genéricos
    const modalOds = document.getElementById("modalEditarOdsImg");
    const modalLogo = document.getElementById("modalLogoInst");
    document.querySelectorAll(".btn-close-gov-modal").forEach(btn => {
        btn.addEventListener("click", () => {
            if (modalOds) modalOds.style.display = "none";
            if (modalLogo) modalLogo.style.display = "none";
        });
    });

    // =========================================================================
    // 1. EDIÇÃO DE URL DA IMAGEM DAS ODS
    // =========================================================================
    const editOdsId = document.getElementById("editOdsId");
    const editOdsUrlInput = document.getElementById("editOdsUrlInput");
    const editOdsPreviewBox = document.getElementById("editOdsPreviewBox");
    const editOdsPreviewImg = document.getElementById("editOdsPreviewImg");
    const modalOdsTitulo = document.getElementById("modalOdsTitulo");

    function atualizarPreviewOdsModal(url) {
        const clean = (url || "").trim();
        if (clean && editOdsPreviewBox && editOdsPreviewImg) {
            editOdsPreviewImg.src = clean;
            editOdsPreviewBox.style.display = "block";
        } else if (editOdsPreviewBox) {
            editOdsPreviewBox.style.display = "none";
        }
    }

    editOdsUrlInput?.addEventListener("input", (e) => atualizarPreviewOdsModal(e.target.value));

    document.getElementById("odsCardsGrid")?.addEventListener("click", (e) => {
        const btn = e.target.closest(".btn-editar-ods-img");
        if (!btn) return;
        const odsId = btn.dataset.odsId;
        const num = btn.dataset.odsNum;
        const titulo = btn.dataset.odsTitulo || "";
        const urlAtual = btn.dataset.odsUrl || "";

        if (editOdsId) editOdsId.value = odsId;
        if (editOdsUrlInput) editOdsUrlInput.value = urlAtual;
        if (modalOdsTitulo) modalOdsTitulo.textContent = `Imagem da ODS ${num} — ${titulo}`;
        atualizarPreviewOdsModal(urlAtual);
        if (modalOds) modalOds.style.display = "flex";
    });

    document.getElementById("btnSalvarOdsUrl")?.addEventListener("click", async () => {
        const id = editOdsId?.value;
        const iconeUrl = (editOdsUrlInput?.value || "").trim();
        if (!id) return;

        try {
            const resp = await fetch(`/admin/api/ods/${id}/imagem`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ icone_url: iconeUrl })
            });
            const data = await resp.json();
            if (!resp.ok || data.status !== "sucesso") {
                window.cbToast?.(data.mensagem || "Erro ao salvar imagem da ODS.", "error");
                return;
            }
            const imgEl = document.getElementById(`odsThumbImg_${id}`);
            if (imgEl) {
                if (iconeUrl) {
                    imgEl.src = iconeUrl;
                    imgEl.style.display = "block";
                } else {
                    imgEl.style.display = "none";
                }
            }
            const btnRef = document.querySelector(`.btn-editar-ods-img[data-ods-id="${id}"]`);
            if (btnRef) btnRef.dataset.odsUrl = iconeUrl;

            if (modalOds) modalOds.style.display = "none";
            window.cbToast?.(data.mensagem || "Imagem da ODS atualizada!", "success");
        } catch (err) {
            window.cbToast?.("Erro de comunicação ao salvar imagem da ODS.", "error");
        }
    });

    // =========================================================================
    // 2. LOGOS E SELOS INSTITUCIONAIS (CRIAR, EDITAR URL, EXCLUIR)
    // =========================================================================
    const editLogoId = document.getElementById("editLogoId");
    const editLogoNome = document.getElementById("editLogoNome");
    const editLogoCategoria = document.getElementById("editLogoCategoria");
    const editLogoUrl = document.getElementById("editLogoUrl");
    const editLogoUso = document.getElementById("editLogoUso");
    const modalLogoTitulo = document.getElementById("modalLogoTitulo");
    const logosGrid = document.getElementById("logosCardsGrid");

    function atualizarContadorLogos() {
        const el = document.getElementById("countLogosTab");
        if (el && logosGrid) el.textContent = logosGrid.querySelectorAll(".logo-card").length;
    }

    function criarCardLogoHtml(logo) {
        const preview = logo.imagem_url
            ? `<img src="${escapeHtml(logo.imagem_url)}" alt="${escapeHtml(logo.nome)}" onerror="this.style.display='none'">`
            : `<i class="bi ${escapeHtml(logo.icone || "bi-patch-check-fill")}"></i>`;
        return `
            <article class="logo-card" data-logo-id="${logo.id}">
                <div class="logo-preview-box" style="background: ${escapeHtml(logo.cor || "#0C2E4E")};" id="logoPreviewBox_${logo.id}">
                    ${preview}
                </div>
                <div style="flex: 1; min-width: 0;">
                    <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; margin-bottom:4px;">
                        <span style="font-size:0.74rem; font-weight:700; color:#0052ff; text-transform:uppercase;">${escapeHtml(logo.categoria)}</span>
                        <span class="sit-status-badge ok"><i class="bi bi-check-circle-fill"></i> Ativo</span>
                    </div>
                    <h3 style="margin:0 0 6px; font-size:0.98rem; color:#07194f; font-weight:700;">${escapeHtml(logo.nome)}</h3>
                    <p style="margin:0 0 10px; font-size:0.82rem; color:#64748b; line-height:1.4;">${escapeHtml(logo.uso)}</p>
                    <div style="display:flex; gap:6px; flex-wrap:wrap;">
                        <button type="button" class="gov-card-action-btn btn-editar-logo"
                            data-logo-id="${logo.id}"
                            data-logo-nome="${escapeHtml(logo.nome)}"
                            data-logo-categoria="${escapeHtml(logo.categoria)}"
                            data-logo-uso="${escapeHtml(logo.uso)}"
                            data-logo-url="${escapeHtml(logo.imagem_url || "")}">
                            <i class="bi bi-link-45deg"></i> Editar URL
                        </button>
                        <button type="button" class="gov-card-action-btn danger btn-excluir-logo"
                            data-logo-id="${logo.id}"
                            data-logo-nome="${escapeHtml(logo.nome)}">
                            <i class="bi bi-trash"></i> Excluir
                        </button>
                    </div>
                </div>
            </article>
        `;
    }

    document.getElementById("btnNovoLogoInst")?.addEventListener("click", () => {
        if (editLogoId) editLogoId.value = "";
        if (editLogoNome) editLogoNome.value = "";
        if (editLogoCategoria) editLogoCategoria.value = "Selo Institucional";
        if (editLogoUrl) editLogoUrl.value = "";
        if (editLogoUso) editLogoUso.value = "";
        if (modalLogoTitulo) modalLogoTitulo.textContent = "Novo Logo / Selo Institucional";
        if (modalLogo) modalLogo.style.display = "flex";
    });

    logosGrid?.addEventListener("click", async (e) => {
        const btnEdit = e.target.closest(".btn-editar-logo");
        if (btnEdit) {
            if (editLogoId) editLogoId.value = btnEdit.dataset.logoId || "";
            if (editLogoNome) editLogoNome.value = btnEdit.dataset.logoNome || "";
            if (editLogoCategoria) editLogoCategoria.value = btnEdit.dataset.logoCategoria || "";
            if (editLogoUrl) editLogoUrl.value = btnEdit.dataset.logoUrl || "";
            if (editLogoUso) editLogoUso.value = btnEdit.dataset.logoUso || "";
            if (modalLogoTitulo) modalLogoTitulo.textContent = `Editar Logo — ${btnEdit.dataset.logoNome || ""}`;
            if (modalLogo) modalLogo.style.display = "flex";
            return;
        }

        const btnDel = e.target.closest(".btn-excluir-logo");
        if (btnDel) {
            const id = btnDel.dataset.logoId;
            const nome = btnDel.dataset.logoNome || "este logo";
            const ok = await window.cbConfirm(`Deseja remover "${nome}" do catálogo de logos e selos?`, {
                titulo: "Excluir Logo / Selo",
                confirmarTexto: "Excluir",
                tipo: "danger"
            });
            if (!ok) return;

            try {
                const resp = await fetch(`/admin/api/logos/${id}/excluir`, { method: "POST" });
                const data = await resp.json();
                if (!resp.ok || data.status !== "sucesso") {
                    window.cbToast?.(data.mensagem || "Erro ao remover logo.", "error");
                    return;
                }
                logosGrid.querySelector(`.logo-card[data-logo-id="${id}"]`)?.remove();
                atualizarContadorLogos();
                window.cbToast?.(data.mensagem || "Logo removido!", "success");
            } catch (err) {
                window.cbToast?.("Erro de comunicação ao excluir logo.", "error");
            }
        }
    });

    document.getElementById("btnSalvarLogoInst")?.addEventListener("click", async () => {
        const id = (editLogoId?.value || "").trim();
        const payload = {
            nome: (editLogoNome?.value || "").trim(),
            categoria: (editLogoCategoria?.value || "").trim(),
            imagem_url: (editLogoUrl?.value || "").trim(),
            uso: (editLogoUso?.value || "").trim()
        };

        if (!payload.nome) {
            window.cbToast?.("Informe o nome do logo ou selo.", "warning");
            return;
        }

        const url = id ? `/admin/api/logos/${id}/editar` : "/admin/api/logos";
        try {
            const resp = await fetch(url, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload)
            });
            const data = await resp.json();
            if (!resp.ok || data.status !== "sucesso") {
                window.cbToast?.(data.mensagem || "Erro ao salvar logo.", "error");
                return;
            }
            const logo = data.logo;
            const existente = logosGrid?.querySelector(`.logo-card[data-logo-id="${logo.id}"]`);
            if (existente) {
                existente.outerHTML = criarCardLogoHtml(logo);
            } else if (logosGrid) {
                logosGrid.insertAdjacentHTML("beforeend", criarCardLogoHtml(logo));
            }
            atualizarContadorLogos();
            if (modalLogo) modalLogo.style.display = "none";
            window.cbToast?.(data.mensagem || "Logo salvo!", "success");
        } catch (err) {
            window.cbToast?.("Erro de comunicação ao salvar logo.", "error");
        }
    });

    // =========================================================================
    // 3. PADRÕES VISUAIS — CORES OFICIAIS & TIPOGRAFIA POR URL
    // =========================================================================
    const listaCores = document.getElementById("listaCoresPadrao");
    const formCor = document.getElementById("formAdicionarCorPadrao");

    formCor?.addEventListener("submit", async (e) => {
        e.preventDefault();
        const nome = (document.getElementById("inputNovaCorNome")?.value || "").trim();
        const hexValor = (document.getElementById("inputNovaCorHex")?.value || "").trim();
        if (!nome || !hexValor) return;

        try {
            const resp = await fetch("/admin/api/padroes/cores", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ nome, hex_valor: hexValor })
            });
            const data = await resp.json();
            if (!resp.ok || data.status !== "sucesso") {
                window.cbToast?.(data.mensagem || "Erro ao adicionar cor.", "error");
                return;
            }
            const c = data.cor;
            listaCores?.insertAdjacentHTML("beforeend", `
                <div class="cor-padrao-chip" data-cor-id="${c.id}">
                    <div style="display:flex; align-items:center; gap:10px; min-width:0;">
                        <span class="cor-padrao-dot" style="background: ${escapeHtml(c.hex_valor)};"></span>
                        <div style="min-width:0;">
                            <div style="font-size:0.84rem; font-weight:700; color:#0C2E4E; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${escapeHtml(c.nome)}</div>
                            <small style="font-size:0.74rem; color:#64748b; font-family:monospace;">${escapeHtml(c.hex_valor)}</small>
                        </div>
                    </div>
                    <button type="button" class="gov-card-action-btn danger btn-remover-cor" data-cor-id="${c.id}" data-cor-nome="${escapeHtml(c.nome)}" title="Remover cor" style="padding:4px 7px;">
                        <i class="bi bi-x-lg"></i>
                    </button>
                </div>
            `);
            document.getElementById("inputNovaCorNome").value = "";
            window.cbToast?.(data.mensagem || "Cor adicionada!", "success");
        } catch (err) {
            window.cbToast?.("Erro de comunicação ao adicionar cor.", "error");
        }
    });

    listaCores?.addEventListener("click", async (e) => {
        const btn = e.target.closest(".btn-remover-cor");
        if (!btn) return;
        const id = btn.dataset.corId;
        const nome = btn.dataset.corNome || "esta cor";
        const ok = await window.cbConfirm(`Remover "${nome}" da paleta padrão do sistema?`, {
            titulo: "Remover Cor Padrão",
            confirmarTexto: "Remover",
            tipo: "danger"
        });
        if (!ok) return;

        try {
            const resp = await fetch(`/admin/api/padroes/cores/${id}/excluir`, { method: "POST" });
            const data = await resp.json();
            if (!resp.ok || data.status !== "sucesso") {
                window.cbToast?.(data.mensagem || "Erro ao remover cor.", "error");
                return;
            }
            listaCores.querySelector(`.cor-padrao-chip[data-cor-id="${id}"]`)?.remove();
            window.cbToast?.(data.mensagem || "Cor removida!", "success");
        } catch (err) {
            window.cbToast?.("Erro de comunicação ao remover cor.", "error");
        }
    });

    const listaFontes = document.getElementById("listaFontesPadrao");
    const formFonte = document.getElementById("formAdicionarFontePadrao");

    formFonte?.addEventListener("submit", async (e) => {
        e.preventDefault();
        const nome = (document.getElementById("inputNovaFonteNome")?.value || "").trim();
        const urlStylesheet = (document.getElementById("inputNovaFonteUrl")?.value || "").trim();
        if (!nome) return;

        try {
            const resp = await fetch("/admin/api/padroes/fontes", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ nome, url_stylesheet: urlStylesheet })
            });
            const data = await resp.json();
            if (!resp.ok || data.status !== "sucesso") {
                window.cbToast?.(data.mensagem || "Erro ao adicionar fonte.", "error");
                return;
            }
            const f = data.fonte;
            if (f.url_stylesheet) {
                const lnk = document.createElement("link");
                lnk.rel = "stylesheet";
                lnk.href = f.url_stylesheet;
                document.head.appendChild(lnk);
            }
            listaFontes?.insertAdjacentHTML("beforeend", `
                <div class="fonte-padrao-item" data-fonte-id="${f.id}">
                    <div style="min-width:0; flex:1;">
                        <div style="font-family: ${escapeHtml(f.familia_css)}; font-size:1.05rem; font-weight:700; color:#0C2E4E;">
                            ${escapeHtml(f.nome)} <span style="font-weight:400; font-size:0.82rem; color:#64748b;">— Aa Bb Cc 123</span>
                        </div>
                        <div style="font-size:0.74rem; color:#64748b; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; max-width:100%;" title="${escapeHtml(f.url_stylesheet)}">
                            ${escapeHtml(f.url_stylesheet || "Fonte padrão do sistema")}
                        </div>
                    </div>
                    <button type="button" class="gov-card-action-btn danger btn-remover-fonte" data-fonte-id="${f.id}" data-fonte-nome="${escapeHtml(f.nome)}" title="Remover fonte">
                        <i class="bi bi-trash"></i>
                    </button>
                </div>
            `);
            document.getElementById("inputNovaFonteNome").value = "";
            document.getElementById("inputNovaFonteUrl").value = "";
            window.cbToast?.(data.mensagem || "Fonte adicionada!", "success");
        } catch (err) {
            window.cbToast?.("Erro de comunicação ao adicionar fonte.", "error");
        }
    });

    listaFontes?.addEventListener("click", async (e) => {
        const btn = e.target.closest(".btn-remover-fonte");
        if (!btn) return;
        const id = btn.dataset.fonteId;
        const nome = btn.dataset.fonteNome || "esta fonte";
        const ok = await window.cbConfirm(`Remover "${nome}" das fontes padrão do sistema?`, {
            titulo: "Remover Tipografia",
            confirmarTexto: "Remover",
            tipo: "danger"
        });
        if (!ok) return;

        try {
            const resp = await fetch(`/admin/api/padroes/fontes/${id}/excluir`, { method: "POST" });
            const data = await resp.json();
            if (!resp.ok || data.status !== "sucesso") {
                window.cbToast?.(data.mensagem || "Erro ao remover fonte.", "error");
                return;
            }
            listaFontes.querySelector(`.fonte-padrao-item[data-fonte-id="${id}"]`)?.remove();
            window.cbToast?.(data.mensagem || "Fonte removida!", "success");
        } catch (err) {
            window.cbToast?.("Erro de comunicação ao remover fonte.", "error");
        }
    });

    // =========================================================================
    // 4. SINCRONIZAÇÃO PORTAL SIT
    // =========================================================================
    btnSincronizar?.addEventListener("click", async () => {
        ativarAba("tab-automacao");
        btnSincronizar.disabled = true;
        const originalHtml = btnSincronizar.innerHTML;
        btnSincronizar.innerHTML = `<i class="bi bi-hourglass-split"></i> Sincronizando...`;

        try {
            const resp = await fetch("/admin/api/sit/sincronizar", {
                method: "POST",
                headers: { "Content-Type": "application/json" }
            });
            const data = await resp.json();

            if (!resp.ok || data.status !== "sucesso") {
                if (feedbackEl) {
                    feedbackEl.style.display = "block";
                    feedbackEl.style.background = "#fee2e2";
                    feedbackEl.style.color = "#b91c1c";
                    feedbackEl.textContent = data.mensagem || "Falha ao sincronizar a automação do Portal SIT.";
                }
                return;
            }

            if (feedbackEl) {
                feedbackEl.style.display = "block";
                feedbackEl.style.background = "#dcfce7";
                feedbackEl.style.color = "#15803d";
                feedbackEl.textContent = data.mensagem;
            }

            if (data.log) {
                if (ultimaExecEl) ultimaExecEl.textContent = data.log.executado_em;
                if (historicoBody) {
                    const badgeClass = data.log.status === "sucesso" ? "ok" : (data.log.status === "parcial" ? "warn" : "err");
                    const badgeText = data.log.status === "sucesso" ? "Sucesso" : (data.log.status === "parcial" ? "Parcial" : "Erro");
                    const novaLinha = `
                        <tr>
                            <td><strong>${escapeHtml(data.log.executado_em)}</strong></td>
                            <td>Acionamento Manual (Admin)</td>
                            <td><span class="sit-status-badge ${badgeClass}">${badgeText}</span></td>
                            <td>${data.log.projetos_processados} proj. / ${data.log.slides_gerados} slides</td>
                            <td>${Number(data.log.duracao_segundos || 0).toFixed(2)} s</td>
                            <td style="max-width:360px; font-size:0.84rem; color:#475467;">${escapeHtml(data.log.mensagem)}</td>
                        </tr>
                    `;
                    historicoBody.insertAdjacentHTML("afterbegin", novaLinha);
                }
            }
        } catch (err) {
            console.error("Erro na sincronização SIT:", err);
            if (feedbackEl) {
                feedbackEl.style.display = "block";
                feedbackEl.style.background = "#fee2e2";
                feedbackEl.style.color = "#b91c1c";
                feedbackEl.textContent = "Erro de comunicação com o servidor ao acionar a sincronização.";
            }
        } finally {
            btnSincronizar.disabled = false;
            btnSincronizar.innerHTML = originalHtml;
        }
    });

    // =========================================================================
    // 4. BIBLIOTECA DE ÍCONES E SELOS (CRUD EM apresentacao.icone_padrao)
    // =========================================================================
    const iconesGrid = document.getElementById("iconesGrid");
    const countIconesTab = document.getElementById("countIconesTab");
    const modalIcone = document.getElementById("modalIconePadrao");
    const modalIconeTitulo = document.getElementById("modalIconeTitulo");
    const editIconeId = document.getElementById("editIconeId");
    const editIconeNome = document.getElementById("editIconeNome");
    const editIconeCategoria = document.getElementById("editIconeCategoria");
    const editIconeCor = document.getElementById("editIconeCor");
    const editIconeUrl = document.getElementById("editIconeUrl");
    const editIconeClasse = document.getElementById("editIconeClasse");

    function atualizarContadorIcones() {
        if (countIconesTab && iconesGrid) {
            countIconesTab.textContent = String(iconesGrid.querySelectorAll(".icone-card").length);
        }
    }

    function criarCardIconeHtml(ic) {
        const previewHtml = ic.imagem_url
            ? `<img src="${escapeHtml(ic.imagem_url)}" alt="${escapeHtml(ic.nome)}" style="max-height:56px; max-width:90%; object-fit:contain;">`
            : `<i class="bi ${escapeHtml(ic.classe_css || 'bi-award-fill')}" style="font-size:2.1rem; color:${escapeHtml(ic.cor || '#0C2E4E')};"></i>`;
        const sub = ic.imagem_url ? ic.imagem_url : `Ícone vetorial: ${ic.classe_css || ''}`;
        return `
            <article class="logo-card icone-card" data-icone-id="${ic.id}">
                <div class="logo-preview-box" style="background:#f8fafc; min-height:76px;">${previewHtml}</div>
                <div style="display:flex; justify-content:space-between; align-items:center; gap:8px;">
                    <strong style="font-size:0.92rem; color:#0C2E4E;">${escapeHtml(ic.nome)}</strong>
                    <span style="font-size:0.7rem; font-weight:700; color:#475569; background:#f1f5f9; padding:2px 8px; border-radius:999px;">${escapeHtml(ic.categoria || 'Prêmios e Selos')}</span>
                </div>
                <div style="font-size:0.74rem; color:#64748b; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;" title="${escapeHtml(sub)}">${escapeHtml(sub)}</div>
                <div style="display:flex; gap:8px; margin-top:auto;">
                    <button type="button" class="gov-card-action-btn btn-editar-icone"
                        data-icone-id="${ic.id}"
                        data-icone-nome="${escapeHtml(ic.nome)}"
                        data-icone-categoria="${escapeHtml(ic.categoria || 'Prêmios e Selos')}"
                        data-icone-classe="${escapeHtml(ic.classe_css || '')}"
                        data-icone-url="${escapeHtml(ic.imagem_url || '')}"
                        data-icone-cor="${escapeHtml(ic.cor || '#0C2E4E')}"
                        style="flex:1; justify-content:center;">
                        <i class="bi bi-pencil-square"></i> Editar
                    </button>
                    <button type="button" class="gov-card-action-btn danger btn-excluir-icone" data-icone-id="${ic.id}" data-icone-nome="${escapeHtml(ic.nome)}" title="Excluir ícone">
                        <i class="bi bi-trash"></i>
                    </button>
                </div>
            </article>
        `;
    }

    document.getElementById("btnNovoIconePadrao")?.addEventListener("click", () => {
        if (modalIconeTitulo) modalIconeTitulo.textContent = "Novo Ícone / Selo";
        if (editIconeId) editIconeId.value = "";
        if (editIconeNome) editIconeNome.value = "";
        if (editIconeCategoria) editIconeCategoria.value = "Prêmios e Selos";
        if (editIconeCor) editIconeCor.value = "#0C2E4E";
        if (editIconeUrl) editIconeUrl.value = "";
        if (editIconeClasse) editIconeClasse.value = "";
        if (modalIcone) modalIcone.style.display = "flex";
    });

    iconesGrid?.addEventListener("click", async (e) => {
        const btnEdit = e.target.closest(".btn-editar-icone");
        if (btnEdit) {
            if (modalIconeTitulo) modalIconeTitulo.textContent = "Editar Ícone / Selo";
            if (editIconeId) editIconeId.value = btnEdit.dataset.iconeId || "";
            if (editIconeNome) editIconeNome.value = btnEdit.dataset.iconeNome || "";
            if (editIconeCategoria) editIconeCategoria.value = btnEdit.dataset.iconeCategoria || "Prêmios e Selos";
            if (editIconeCor) editIconeCor.value = btnEdit.dataset.iconeCor || "#0C2E4E";
            if (editIconeUrl) editIconeUrl.value = btnEdit.dataset.iconeUrl || "";
            if (editIconeClasse) editIconeClasse.value = btnEdit.dataset.iconeClasse || "";
            if (modalIcone) modalIcone.style.display = "flex";
            return;
        }

        const btnDel = e.target.closest(".btn-excluir-icone");
        if (btnDel) {
            const id = btnDel.dataset.iconeId;
            const nome = btnDel.dataset.iconeNome || "ícone";
            const ok = window.cbConfirm
                ? await window.cbConfirm(`Excluir permanentemente o ícone "${nome}" da biblioteca do sistema?`, { titulo: "Excluir Ícone", textoConfirmar: "Excluir", perigoso: true })
                : false;
            if (!ok) return;
            try {
                const resp = await fetch(`/admin/api/icones/${id}/excluir`, { method: "DELETE" });
                const data = await resp.json();
                if (!resp.ok || data.status !== "sucesso") {
                    window.cbToast?.(data.mensagem || "Erro ao excluir ícone.", "error");
                    return;
                }
                iconesGrid.querySelector(`.icone-card[data-icone-id="${id}"]`)?.remove();
                atualizarContadorIcones();
                window.cbToast?.(data.mensagem || "Ícone excluído!", "success");
            } catch (err) {
                window.cbToast?.("Erro de comunicação ao excluir ícone.", "error");
            }
        }
    });

    document.getElementById("btnSalvarIconePadrao")?.addEventListener("click", async () => {
        const id = (editIconeId?.value || "").trim();
        const payload = {
            nome: (editIconeNome?.value || "").trim(),
            categoria: (editIconeCategoria?.value || "Prêmios e Selos").trim(),
            cor: (editIconeCor?.value || "#0C2E4E").trim(),
            imagem_url: (editIconeUrl?.value || "").trim(),
            classe_css: (editIconeClasse?.value || "").trim()
        };
        if (!payload.nome) {
            window.cbToast?.("Informe o nome do ícone.", "warning");
            return;
        }
        if (!payload.imagem_url && !payload.classe_css) {
            window.cbToast?.("Informe a URL da imagem ou uma classe Bootstrap Icon (ex: bi-trophy-fill).", "warning");
            return;
        }
        const url = id ? `/admin/api/icones/${id}/editar` : "/admin/api/icones";
        try {
            const resp = await fetch(url, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload)
            });
            const data = await resp.json();
            if (!resp.ok || data.status !== "sucesso") {
                window.cbToast?.(data.mensagem || "Erro ao salvar ícone.", "error");
                return;
            }
            const ic = data.icone;
            const existente = iconesGrid?.querySelector(`.icone-card[data-icone-id="${ic.id}"]`);
            if (existente) {
                existente.outerHTML = criarCardIconeHtml(ic);
            } else if (iconesGrid) {
                iconesGrid.insertAdjacentHTML("beforeend", criarCardIconeHtml(ic));
            }
            atualizarContadorIcones();
            if (modalIcone) modalIcone.style.display = "none";
            window.cbToast?.(data.mensagem || "Ícone salvo!", "success");
        } catch (err) {
            window.cbToast?.("Erro de comunicação ao salvar ícone.", "error");
        }
    });
});
