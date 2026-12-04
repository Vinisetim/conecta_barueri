// ============================================================================
// GESTÃO DE EQUIPES (ADMIN) — 100% INTEGRADO AO POSTGRESQL VIA API FLASK
// Zero dependência de localStorage ou dados fictícios.
// ============================================================================

document.addEventListener("DOMContentLoaded", () => {
    const usuariosBanco = Array.isArray(window.USUARIOS_BANCO) ? window.USUARIOS_BANCO : [];
    let equipes = Array.isArray(window.EQUIPES_BANCO) ? window.EQUIPES_BANCO : [];
    let equipeAtualId = null;

    const listView = document.getElementById("equipesListView");
    const detalheView = document.getElementById("equipeDetalheView");
    const projectsGrid = document.getElementById("projectsGrid");

    const modalEquipe = document.getElementById("modalNovaEquipe");
    const modalEquipeTitulo = document.getElementById("modalEquipeTitulo");
    const inputEquipeId = document.getElementById("inputEquipeId");
    const inputNomeEquipe = document.getElementById("inputNomeEquipe");
    const inputSecretariaEquipe = document.getElementById("inputSecretariaEquipe");
    const inputDescricaoEquipe = document.getElementById("inputDescricaoEquipe");
    const inputCorEquipe = document.getElementById("inputCorEquipe");
    const grupoMembrosIniciais = document.getElementById("grupoMembrosIniciais");
    const listaCheckMembros = document.getElementById("listaCheckMembrosNovaEquipe");
    const btnSaveEquipe = document.getElementById("btnSaveEquipe");

    const modalMembro = document.getElementById("modalAdicionarMembro");
    const selectUsuarioBanco = document.getElementById("selectUsuarioBanco");
    const selectFuncaoMembro = document.getElementById("selectFuncaoMembro");
    const btnSalvarNovoMembro = document.getElementById("btnSalvarNovoMembro");

    function escapeHtml(str) {
        return String(str || "")
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;");
    }

    function gerarSigla(nome) {
        const partes = (nome || "EQ").trim().split(/\s+/).filter(Boolean);
        if (partes.length >= 2) return (partes[0][0] + partes[1][0]).toUpperCase();
        return (nome || "EQ").slice(0, 2).toUpperCase();
    }

    function renderizarGridEquipes() {
        if (!projectsGrid) return;
        if (!equipes.length) {
            projectsGrid.innerHTML = `
                <div style="grid-column: 1 / -1; text-align:center; padding: 48px 20px; border: 1px dashed #cbd5e1; border-radius: 14px; background: #fff;">
                    <i class="bi bi-diagram-3" style="font-size: 2.8rem; color: #94a3b8; display:block; margin-bottom:10px;"></i>
                    <h4 style="margin:0 0 6px; color:#07194f;">Nenhuma equipe cadastrada</h4>
                    <p style="margin:0; color:#64748b;">Clique em "Nova equipe" para organizar os usuários por secretaria ou diretoria.</p>
                </div>
            `;
            return;
        }

        projectsGrid.innerHTML = equipes.map(eq => {
            const coverHtml = eq.capa_url
                ? `<div class="project-image" style="background-image:url('${escapeHtml(eq.capa_url)}'); background-size:cover; background-position:center; height:116px;"></div>`
                : `<div class="eq-cover-solid" style="background:linear-gradient(135deg, ${escapeHtml(eq.cor || '#0052ff')} 0%, #0c2e4e 140%);"><i class="bi bi-diagram-3-fill"></i></div>`;

            return `
                <article class="project-card" data-equipe-id="${eq.id}" style="cursor:pointer;">
                    ${coverHtml}
                    <div class="project-content" style="padding:18px;">
                        <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; margin-bottom:8px;">
                            <span class="eq-pill">
                                <i class="bi bi-people-fill"></i> ${eq.total_membros} membro(s)
                            </span>
                            <div class="eq-card-actions" onclick="event.stopPropagation()">
                                <button type="button" class="eq-icon-btn btn-edit-eq" data-id="${eq.id}" title="Editar equipe">
                                    <i class="bi bi-pencil"></i>
                                </button>
                                <button type="button" class="eq-icon-btn danger btn-del-eq" data-id="${eq.id}" title="Excluir equipe">
                                    <i class="bi bi-trash"></i>
                                </button>
                            </div>
                        </div>

                        <h3 style="margin:0 0 4px; font-size:1.12rem; color:#07194f; font-weight:700;">${escapeHtml(eq.nome)}</h3>
                        <div style="font-size:0.82rem; color:#64748b; margin-bottom:8px;">
                            <i class="bi bi-building me-1"></i>${escapeHtml(eq.secretaria)}
                        </div>
                        <p style="margin:0 0 12px; font-size:0.86rem; color:#475467; line-height:1.4;">
                            ${escapeHtml(eq.descricao || 'Equipe institucional vinculada ao Conecta Barueri.')}
                        </p>

                        <div style="display:flex; justify-content:space-between; align-items:center; padding-top:10px; border-top:1px solid #edf1f7;">
                            <small style="color:#64748b;">Criada em ${escapeHtml(eq.criado_em)}</small>
                            <span style="color:#0052ff; font-size:0.84rem; font-weight:700;">Gerenciar <i class="bi bi-arrow-right"></i></span>
                        </div>
                    </div>
                </article>
            `;
        }).join("");

        projectsGrid.querySelectorAll(".project-card").forEach(card => {
            card.addEventListener("click", () => {
                abrirDetalhesEquipe(Number(card.dataset.equipeId));
            });
        });
        projectsGrid.querySelectorAll(".btn-edit-eq").forEach(btn => {
            btn.addEventListener("click", () => abrirModalEditarEquipe(Number(btn.dataset.id)));
        });
        projectsGrid.querySelectorAll(".btn-del-eq").forEach(btn => {
            btn.addEventListener("click", () => excluirEquipe(Number(btn.dataset.id)));
        });
    }

    function abrirDetalhesEquipe(id) {
        const eq = equipes.find(e => Number(e.id) === Number(id));
        if (!eq) return;
        equipeAtualId = eq.id;

        if (listView) listView.style.display = "none";
        if (detalheView) {
            detalheView.classList.add("active");
            detalheView.style.display = "block";
        }

        const cover = document.getElementById("detalheEquipeCover");
        if (cover) {
            cover.style.background = eq.capa_url
                ? `url('${eq.capa_url}') center/cover no-repeat`
                : `linear-gradient(135deg, ${eq.cor || "#0052ff"} 0%, #0c2e4e 140%)`;
        }
        document.getElementById("detalheEquipeAvatar").textContent = gerarSigla(eq.nome);
        document.getElementById("detalheEquipeNome").textContent = eq.nome;
        document.getElementById("detalheEquipeSecretaria").textContent = eq.secretaria || "Prefeitura de Barueri";
        document.getElementById("detalheEquipeData").textContent = `Criada em ${eq.criado_em}`;
        document.getElementById("detalheEquipeQtdMembros").textContent = `${eq.total_membros} membro(s)`;

        const inputBusca = document.getElementById("pesquisaMembroEquipe");
        if (inputBusca) inputBusca.value = "";
        renderizarTabelaMembros(eq);
    }

    function renderizarTabelaMembros(eq) {
        const tbody = document.getElementById("tabelaMembrosEquipeBody");
        if (!tbody) return;
        const termo = (document.getElementById("pesquisaMembroEquipe")?.value || "").trim().toLowerCase();
        const membros = (eq.membros || []).filter(m =>
            !termo ||
            (m.nome || "").toLowerCase().includes(termo) ||
            (m.email || "").toLowerCase().includes(termo)
        );

        if (!membros.length) {
            tbody.innerHTML = `<tr><td colspan="5" style="text-align:center; padding:24px; color:#64748b;">Nenhum membro vinculado a esta equipe.</td></tr>`;
            return;
        }

        tbody.innerHTML = membros.map(m => `
            <tr>
                <td>
                    <div style="display:flex; align-items:center; gap:10px;">
                        <span style="width:34px; height:34px; border-radius:50%; background:#eaf2ff; color:#0052ff; font-weight:700; display:inline-flex; align-items:center; justify-content:center; font-size:0.82rem;">
                            ${escapeHtml(m.iniciais)}
                        </span>
                        <strong>${escapeHtml(m.nome)}</strong>
                    </div>
                </td>
                <td>${escapeHtml(m.email)}</td>
                <td><span class="eq-pill">${escapeHtml(m.funcao)}</span></td>
                <td>
                    <span style="display:inline-block; padding:4px 10px; border-radius:999px; font-size:0.78rem; font-weight:700; ${m.status === 'Ativo' ? 'background:#dcfce7; color:#15803d;' : 'background:#fee2e2; color:#b91c1c;'}">
                        ${escapeHtml(m.status)}
                    </span>
                </td>
                <td>
                    <button type="button" class="eq-icon-btn danger" title="Remover membro da equipe" onclick="window.__removerMembroEquipe(${eq.id}, ${m.id}, '${escapeHtml(m.nome)}')">
                        <i class="bi bi-person-dash"></i>
                    </button>
                </td>
            </tr>
        `).join("");
    }

    function popularCheckboxesMembros() {
        if (!listaCheckMembros) return;
        if (!usuariosBanco.length) {
            listaCheckMembros.innerHTML = `<p style="color:#64748b; font-size:0.85rem; margin:0;">Nenhum usuário disponível.</p>`;
            return;
        }
        listaCheckMembros.innerHTML = usuariosBanco.map(u => `
            <label style="display:flex; align-items:center; gap:8px; padding:6px 8px; border-radius:8px; cursor:pointer;">
                <input type="checkbox" class="chk-membro-inicial" value="${u.id}">
                <span><strong>${escapeHtml(u.nome)}</strong> <small style="color:#64748b;">(${escapeHtml(u.email)})</small></span>
            </label>
        `).join("");
    }

    function abrirModalNovaEquipe() {
        modalEquipeTitulo.textContent = "Nova Equipe";
        inputEquipeId.value = "";
        inputNomeEquipe.value = "";
        inputSecretariaEquipe.value = "Secretaria de Inovação e Tecnologia (CIT)";
        inputDescricaoEquipe.value = "";
        inputCorEquipe.value = "#0052ff";
        if (grupoMembrosIniciais) grupoMembrosIniciais.style.display = "block";
        popularCheckboxesMembros();
        modalEquipe.classList.add("open");
        inputNomeEquipe.focus();
    }

    function abrirModalEditarEquipe(id) {
        const eq = equipes.find(e => Number(e.id) === Number(id));
        if (!eq) return;
        modalEquipeTitulo.textContent = "Editar Equipe";
        inputEquipeId.value = eq.id;
        inputNomeEquipe.value = eq.nome || "";
        inputSecretariaEquipe.value = eq.secretaria || "";
        inputDescricaoEquipe.value = eq.descricao || "";
        inputCorEquipe.value = eq.cor || "#0052ff";
        if (grupoMembrosIniciais) grupoMembrosIniciais.style.display = "none";
        modalEquipe.classList.add("open");
        inputNomeEquipe.focus();
    }

    function fecharModalEquipe() {
        modalEquipe?.classList.remove("open");
    }

    async function salvarEquipe() {
        const id = inputEquipeId.value.trim();
        const nome = inputNomeEquipe.value.trim();
        const secretaria = inputSecretariaEquipe.value.trim();
        const descricao = inputDescricaoEquipe.value.trim();
        const cor = inputCorEquipe.value || "#0052ff";

        if (!nome) {
            await window.cbAlert("Informe o nome da equipe.", { tipo: "warning" });
            return;
        }

        const membros_ids = Array.from(document.querySelectorAll(".chk-membro-inicial:checked"))
            .map(el => Number(el.value));

        const url = id ? `/admin/api/equipes/${id}/editar` : "/admin/api/equipes";
        btnSaveEquipe.disabled = true;
        btnSaveEquipe.textContent = "Salvando...";

        try {
            const resp = await fetch(url, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ nome, secretaria, descricao, cor, membros_ids })
            });
            const data = await resp.json();
            if (!resp.ok || data.status !== "sucesso") {
                await window.cbAlert(data.mensagem || "Não foi possível salvar a equipe.", { tipo: "error" });
                return;
            }
            if (id) {
                const idx = equipes.findIndex(e => Number(e.id) === Number(id));
                if (idx !== -1 && data.equipe) equipes[idx] = data.equipe;
            } else if (data.equipe) {
                equipes.push(data.equipe);
                equipes.sort((a, b) => a.nome.localeCompare(b.nome));
            }
            fecharModalEquipe();
            renderizarGridEquipes();
            window.cbToast(data.mensagem || "Equipe salva com sucesso!", "success");
        } catch (err) {
            console.error(err);
            await window.cbAlert("Erro de comunicação ao salvar equipe.", { tipo: "error" });
        } finally {
            btnSaveEquipe.disabled = false;
            btnSaveEquipe.textContent = "Salvar Equipe";
        }
    }

    async function excluirEquipe(id) {
        const eq = equipes.find(e => Number(e.id) === Number(id));
        if (!eq) return;
        const confirmado = await window.cbConfirm(
            `Deseja realmente excluir a equipe "${eq.nome}"?\nOs usuários não serão excluídos, apenas desvinculados.`,
            { titulo: "Excluir Equipe", textoConfirmar: "Excluir Equipe", perigoso: true }
        );
        if (!confirmado) {
            return;
        }
        try {
            const resp = await fetch(`/admin/api/equipes/${id}/excluir`, { method: "POST" });
            const data = await resp.json();
            if (!resp.ok || data.status !== "sucesso") {
                await window.cbAlert(data.mensagem || "Erro ao excluir equipe.", { tipo: "error" });
                return;
            }
            equipes = equipes.filter(e => Number(e.id) !== Number(id));
            renderizarGridEquipes();
            window.cbToast(data.mensagem || "Equipe excluída com sucesso!", "success");
        } catch (err) {
            console.error(err);
            await window.cbAlert("Erro de comunicação ao excluir equipe.", { tipo: "error" });
        }
    }

    function abrirModalAdicionarMembro() {
        if (!equipeAtualId) return;
        const eq = equipes.find(e => Number(e.id) === Number(equipeAtualId));
        const idsJaNaEquipe = new Set((eq?.membros || []).map(m => Number(m.id)));

        selectUsuarioBanco.innerHTML = `<option value="">-- Escolha um usuário --</option>` +
            usuariosBanco.map(u => {
                const jaEsta = idsJaNaEquipe.has(Number(u.id));
                return `<option value="${u.id}">${escapeHtml(u.nome)} (${escapeHtml(u.email)})${jaEsta ? ' [Já vinculado - atualizar função]' : ''}</option>`;
            }).join("");

        selectFuncaoMembro.value = "Editor";
        modalMembro.classList.add("open");
    }

    function fecharModalMembro() {
        modalMembro?.classList.remove("open");
    }

    async function salvarNovoMembro() {
        if (!equipeAtualId) return;
        const usuario_id = Number(selectUsuarioBanco.value);
        const funcao = selectFuncaoMembro.value || "Editor";
        if (!usuario_id) {
            await window.cbAlert("Selecione um usuário cadastrado.", { tipo: "warning" });
            return;
        }
        btnSalvarNovoMembro.disabled = true;
        btnSalvarNovoMembro.textContent = "Adicionando...";
        try {
            const resp = await fetch(`/admin/api/equipes/${equipeAtualId}/membros`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ usuario_id, funcao })
            });
            const data = await resp.json();
            if (!resp.ok || data.status !== "sucesso") {
                await window.cbAlert(data.mensagem || "Erro ao adicionar membro.", { tipo: "error" });
                return;
            }
            const idx = equipes.findIndex(e => Number(e.id) === Number(equipeAtualId));
            if (idx !== -1 && data.equipe) {
                equipes[idx] = data.equipe;
                abrirDetalhesEquipe(equipeAtualId);
                renderizarGridEquipes();
            }
            fecharModalMembro();
            window.cbToast(data.mensagem || "Membro vinculado à equipe!", "success");
        } catch (err) {
            console.error(err);
            await window.cbAlert("Erro de comunicação ao vincular membro.", { tipo: "error" });
        } finally {
            btnSalvarNovoMembro.disabled = false;
            btnSalvarNovoMembro.textContent = "Adicionar à Equipe";
        }
    }

    window.__removerMembroEquipe = async function (equipeId, usuarioId, nomeUsuario) {
        const ok = await window.cbConfirm(
            `Deseja remover "${nomeUsuario}" desta equipe?`,
            { titulo: "Remover Membro", textoConfirmar: "Remover", perigoso: true }
        );
        if (!ok) return;
        try {
            const resp = await fetch(`/admin/api/equipes/${equipeId}/membros/${usuarioId}/remover`, { method: "POST" });
            const data = await resp.json();
            if (!resp.ok || data.status !== "sucesso") {
                await window.cbAlert(data.mensagem || "Erro ao remover membro.", { tipo: "error" });
                return;
            }
            const idx = equipes.findIndex(e => Number(e.id) === Number(equipeId));
            if (idx !== -1 && data.equipe) {
                equipes[idx] = data.equipe;
                abrirDetalhesEquipe(equipeId);
                renderizarGridEquipes();
            }
            window.cbToast(data.mensagem || "Membro removido da equipe.", "success");
        } catch (err) {
            console.error(err);
            await window.cbAlert("Erro de comunicação ao remover membro.", { tipo: "error" });
        }
    };

    document.getElementById("btnNovaEquipe")?.addEventListener("click", abrirModalNovaEquipe);
    document.getElementById("btnCloseModal")?.addEventListener("click", fecharModalEquipe);
    document.getElementById("btnCancelModal")?.addEventListener("click", fecharModalEquipe);
    btnSaveEquipe?.addEventListener("click", salvarEquipe);

    document.getElementById("btnVoltarEquipes")?.addEventListener("click", () => {
        if (detalheView) {
            detalheView.classList.remove("active");
            detalheView.style.display = "none";
        }
        if (listView) listView.style.display = "block";
        equipeAtualId = null;
    });

    document.getElementById("btnAbrirModalMembro")?.addEventListener("click", abrirModalAdicionarMembro);
    document.getElementById("btnCloseModalMembro")?.addEventListener("click", fecharModalMembro);
    document.getElementById("btnCancelModalMembro")?.addEventListener("click", fecharModalMembro);
    btnSalvarNovoMembro?.addEventListener("click", salvarNovoMembro);

    document.getElementById("pesquisaMembroEquipe")?.addEventListener("input", () => {
        const eq = equipes.find(e => Number(e.id) === Number(equipeAtualId));
        if (eq) renderizarTabelaMembros(eq);
    });

    modalEquipe?.addEventListener("click", e => { if (e.target === modalEquipe) fecharModalEquipe(); });
    modalMembro?.addEventListener("click", e => { if (e.target === modalMembro) fecharModalMembro(); });

    renderizarGridEquipes();
});
