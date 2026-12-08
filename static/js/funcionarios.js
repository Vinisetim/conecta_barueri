// ========================================
// GESTÃO DE USUÁRIOS E PAGINAÇÃO (MÁX. 5 POR ABA)
// ========================================

let usuarios = Array.isArray(window.USUARIOS_DB)
    ? window.USUARIOS_DB
    : [];

const equipesDisponiveis = Array.isArray(window.EQUIPES_DISPONIVEIS)
    ? window.EQUIPES_DISPONIVEIS
    : [];

const ITENS_POR_PAGINA = 5;
let paginaAtual = 1;

function escapeHtmlUser(str) {
    return String(str || "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;");
}

function obterClassePerfil(perfil) {
    switch (perfil) {
        case "Administrador":
            return "perfil-admin";
        case "Editor":
            return "perfil-editor";
        default:
            return "perfil-visualizador";
    }
}

function obterClasseStatus(status) {
    return status === "Ativo"
        ? "status-ativo"
        : "status-inativo";
}

function obterIniciais(nome) {
    if (!nome || !nome.trim()) return "US";
    const semParenteses = nome.replace(/\([^)]*\)/g, " ");
    const extrairPalavras = (txt) => (txt.match(/\p{L}+/gu) || []);
    let palavras = extrairPalavras(semParenteses);
    if (!palavras.length) {
        palavras = extrairPalavras(nome);
    }
    if (!palavras.length) return "US";
    const partes = palavras.filter(p => !["de", "da", "do", "dos", "das", "e"].includes(p.toLowerCase()));
    const lista = partes.length ? partes : palavras;
    if (lista.length >= 2) {
        return (lista[0][0] + lista[lista.length - 1][0]).toUpperCase();
    }
    return lista[0].slice(0, 2).toUpperCase();
}

function renderizarBadgesEquipes(usuario) {
    const lista = Array.isArray(usuario.equipes) ? usuario.equipes : [];
    if (!lista.length) {
        return `<span style="color:#94a3b8; font-size:0.85rem;">Sem equipe</span>`;
    }
    return lista
        .map(eq => `<span class="user-equipe-badge">${escapeHtmlUser(eq.nome)}</span>`)
        .join("");
}

function irParaPagina(novaPagina) {
    paginaAtual = novaPagina;
    renderizarTabela();
}

function renderizarPaginacao(totalItens) {
    const paginacaoContainer = document.getElementById("paginacaoUsuarios");
    if (!paginacaoContainer) return;

    const totalPaginas = Math.max(1, Math.ceil(totalItens / ITENS_POR_PAGINA));
    if (paginaAtual > totalPaginas) paginaAtual = totalPaginas;
    if (paginaAtual < 1) paginaAtual = 1;

    let htmlPaginas = "";

    if (totalPaginas > 1 && paginaAtual > 1) {
        htmlPaginas += `
            <a href="#" onclick="irParaPagina(${paginaAtual - 1}); return false;" title="Página anterior">
                <i class="bi bi-chevron-left"></i>
            </a>
        `;
    }

    for (let p = 1; p <= totalPaginas; p++) {
        const classeAtiva = p === paginaAtual ? "active" : "";
        htmlPaginas += `
            <a href="#" class="${classeAtiva}" onclick="irParaPagina(${p}); return false;">
                ${p}
            </a>
        `;
    }

    if (totalPaginas > 1 && paginaAtual < totalPaginas) {
        htmlPaginas += `
            <a href="#" onclick="irParaPagina(${paginaAtual + 1}); return false;" title="Próxima página">
                <i class="bi bi-chevron-right"></i>
            </a>
        `;
    }

    paginacaoContainer.innerHTML = htmlPaginas;
}

function renderizarTabela() {
    const tbody = document.getElementById("usuariosBody");
    if (!tbody) return;

    const inputPesquisa = document.getElementById("pesquisaUsuario");
    const selectPerfil = document.getElementById("filtroPerfil");
    const selectStatus = document.getElementById("filtroStatus");
    const contadorEl = document.getElementById("contadorUsuarios");

    const pesquisa = (inputPesquisa ? inputPesquisa.value : "").toLowerCase().trim();
    const perfil = selectPerfil ? selectPerfil.value : "Todos os perfis";
    const status = selectStatus ? selectStatus.value : "Todos os status";

    tbody.innerHTML = "";

    const usuariosFiltrados = usuarios.filter(usuario => {
        const nomeStr = (usuario.nome || "").toLowerCase();
        const emailStr = (usuario.email || "").toLowerCase();
        const equipeStr = (usuario.equipe || "").toLowerCase();

        const pesquisaOk = !pesquisa || nomeStr.includes(pesquisa) || emailStr.includes(pesquisa) || equipeStr.includes(pesquisa);
        const perfilOk = perfil === "Todos os perfis" || usuario.perfil === perfil;
        const statusOk = status === "Todos os status" || usuario.status === status;

        return pesquisaOk && perfilOk && statusOk;
    });

    const totalPaginas = Math.max(1, Math.ceil(usuariosFiltrados.length / ITENS_POR_PAGINA));
    if (paginaAtual > totalPaginas) paginaAtual = totalPaginas;
    if (paginaAtual < 1) paginaAtual = 1;

    const inicio = (paginaAtual - 1) * ITENS_POR_PAGINA;
    const fim = inicio + ITENS_POR_PAGINA;
    const usuariosPagina = usuariosFiltrados.slice(inicio, fim);

    if (contadorEl) {
        contadorEl.textContent = `${usuariosFiltrados.length} usuário(s) cadastrado(s)`;
    }

    renderizarPaginacao(usuariosFiltrados.length);

    if (usuariosPagina.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="6">Nenhum usuário encontrado para os filtros selecionados.</td>
            </tr>
        `;
        return;
    }

    usuariosPagina.forEach(usuario => {
        const iniciais = usuario.iniciais || obterIniciais(usuario.nome);

        tbody.innerHTML += `
            <tr>
                <td>
                    <div class="func-user-cell">
                        <span class="func-user-avatar">${escapeHtmlUser(iniciais)}</span>
                        <strong>${escapeHtmlUser(usuario.nome)}</strong>
                    </div>
                </td>

                <td>${escapeHtmlUser(usuario.email)}</td>

                <td>
                    <span class="funcionarios-badge ${obterClassePerfil(usuario.perfil)}">
                        ${escapeHtmlUser(usuario.perfil)}
                    </span>
                </td>

                <td>${renderizarBadgesEquipes(usuario)}</td>

                <td>
                    <span class="funcionarios-badge ${obterClasseStatus(usuario.status)}">
                        ${escapeHtmlUser(usuario.status)}
                    </span>
                </td>

                <td>
                    <button
                        class="func-btn-edit"
                        type="button"
                        onclick="editarUsuario(${usuario.id})"
                        title="Editar usuário"
                    >
                        <i class="bi bi-pencil"></i>
                    </button>

                    <button
                        class="func-btn-delete"
                        type="button"
                        onclick="excluirUsuario(${usuario.id})"
                        title="Excluir usuário"
                    >
                        <i class="bi bi-trash"></i>
                    </button>
                </td>
            </tr>
        `;
    });
}

// ========================================
// MODAL DE ADICIONAR / EDITAR USUÁRIO
// ========================================

const modalOverlay = document.getElementById("modalUsuario");
const formUsuario = document.getElementById("formUsuario");
const modalTitulo = document.getElementById("modalUsuarioTitulo");
const inputId = document.getElementById("userId");
const inputNome = document.getElementById("userNome");
const inputEmail = document.getElementById("userEmail");
const inputSenha = document.getElementById("userSenha");
const labelSenha = document.getElementById("labelUserSenha");
const selectModalPerfil = document.getElementById("userPerfil");
const selectModalStatus = document.getElementById("userStatus");
const equipesChecklist = document.getElementById("userEquipesChecklist");
const btnSalvarModal = document.getElementById("btnSalvarModalUser");

function renderizarChecklistEquipes(equipeIdsSelecionados = []) {
    if (!equipesChecklist) return;
    if (!equipesDisponiveis.length) {
        equipesChecklist.innerHTML = `<span style="color:#64748b; font-size:0.84rem;">Nenhuma equipe cadastrada ainda. Crie em Administração &gt; Equipes.</span>`;
        return;
    }
    const setIds = new Set(equipeIdsSelecionados.map(Number));
    equipesChecklist.innerHTML = equipesDisponiveis.map(eq => `
        <label>
            <input type="checkbox" class="chk-user-equipe" value="${eq.id}" ${setIds.has(Number(eq.id)) ? "checked" : ""}>
            <span>${escapeHtmlUser(eq.nome)}</span>
        </label>
    `).join("");
}

function abrirModalNovoUsuario() {
    if (!modalOverlay) return;
    modalTitulo.textContent = "Novo Usuário";
    inputId.value = "";
    inputNome.value = "";
    inputEmail.value = "";
    inputSenha.value = "";
    inputSenha.required = true;
    inputSenha.placeholder = "Digite a senha de acesso";
    if (labelSenha) labelSenha.textContent = "Senha de acesso *";
    selectModalPerfil.value = "Editor";
    selectModalStatus.value = "Ativo";
    renderizarChecklistEquipes([]);
    modalOverlay.classList.add("open");
    inputNome.focus();
}

function fecharModalUsuario() {
    if (!modalOverlay) return;
    modalOverlay.classList.remove("open");
}

function editarUsuario(id) {
    const usuario = usuarios.find(u => Number(u.id) === Number(id));
    if (!usuario || !modalOverlay) return;

    modalTitulo.textContent = "Editar Usuário";
    inputId.value = usuario.id;
    inputNome.value = usuario.nome || "";
    inputEmail.value = usuario.email || "";
    inputSenha.value = "";
    inputSenha.required = false;
    inputSenha.placeholder = "Deixe em branco para manter a senha atual";
    if (labelSenha) labelSenha.textContent = "Nova senha (opcional)";
    selectModalPerfil.value = usuario.perfil === "Administrador" ? "Administrador" : "Editor";
    selectModalStatus.value = usuario.status === "Inativo" ? "Inativo" : "Ativo";
    renderizarChecklistEquipes(usuario.equipe_ids || []);

    modalOverlay.classList.add("open");
    inputNome.focus();
}

async function salvarUsuarioNoBanco(event) {
    event.preventDefault();

    const id = inputId.value.trim();
    const equipe_ids = Array.from(document.querySelectorAll(".chk-user-equipe:checked"))
        .map(el => Number(el.value));

    const payload = {
        nome: inputNome.value.trim(),
        email: inputEmail.value.trim(),
        senha: inputSenha.value.trim(),
        perfil: selectModalPerfil.value,
        status: selectModalStatus.value,
        equipe_ids
    };

    if (!payload.nome || !payload.email) {
        await window.cbAlert("Preencha o nome e o e-mail do usuário.", { tipo: "warning" });
        return;
    }

    const url = id ? `/admin/usuario/editar/${id}` : "/admin/usuario/criar";

    if (btnSalvarModal) {
        btnSalvarModal.disabled = true;
        btnSalvarModal.textContent = "Salvando...";
    }

    try {
        const resposta = await fetch(url, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload)
        });

        const dados = await resposta.json();

        if (!resposta.ok || dados.status !== "sucesso") {
            await window.cbAlert(dados.mensagem || "Não foi possível salvar o usuário.", { tipo: "error" });
            return;
        }

        if (id) {
            const idx = usuarios.findIndex(u => Number(u.id) === Number(id));
            if (idx !== -1 && dados.usuario) {
                usuarios[idx] = dados.usuario;
            }
        } else if (dados.usuario) {
            usuarios.push(dados.usuario);
            paginaAtual = Math.ceil(usuarios.length / ITENS_POR_PAGINA);
        }

        fecharModalUsuario();
        renderizarTabela();
        window.cbToast(dados.mensagem || "Usuário salvo com sucesso!", "success");
    } catch (erro) {
        console.error("Erro ao salvar usuário:", erro);
        await window.cbAlert("Erro de comunicação ao tentar salvar.", { tipo: "error" });
    } finally {
        if (btnSalvarModal) {
            btnSalvarModal.disabled = false;
            btnSalvarModal.textContent = "Salvar";
        }
    }
}

async function excluirUsuario(id) {
    const usuario = usuarios.find(u => Number(u.id) === Number(id));
    const nomeExibicao = usuario ? usuario.nome : `#${id}`;

    const confirmar = await window.cbConfirm(
        `Deseja realmente excluir o usuário "${nomeExibicao}"?\nEsta ação remove fisicamente o usuário e suas pastas privadas do banco de dados.`,
        { titulo: "Excluir Usuário", textoConfirmar: "Excluir Usuário", perigoso: true }
    );
    if (!confirmar) return;

    try {
        const resposta = await fetch(`/admin/usuario/excluir/${id}`, {
            method: "POST",
            headers: { "Content-Type": "application/json" }
        });

        const dados = await resposta.json();

        if (!resposta.ok || dados.status !== "sucesso") {
            await window.cbAlert(dados.mensagem || "Não foi possível excluir o usuário.", { tipo: "error" });
            return;
        }

        usuarios = usuarios.filter(u => Number(u.id) !== Number(id));
        renderizarTabela();
        window.cbToast(dados.mensagem || "Usuário excluído com sucesso!", "success");
    } catch (erro) {
        console.error("Erro ao excluir usuário:", erro);
        await window.cbAlert("Erro de comunicação ao tentar excluir.", { tipo: "error" });
    }
}

window.editarUsuario = editarUsuario;
window.excluirUsuario = excluirUsuario;
window.irParaPagina = irParaPagina;

document.getElementById("btnAdicionar")?.addEventListener("click", abrirModalNovoUsuario);
document.getElementById("btnFecharModalUser")?.addEventListener("click", fecharModalUsuario);
document.getElementById("btnCancelarModalUser")?.addEventListener("click", fecharModalUsuario);

modalOverlay?.addEventListener("click", e => {
    if (e.target === modalOverlay) fecharModalUsuario();
});

formUsuario?.addEventListener("submit", salvarUsuarioNoBanco);

document.getElementById("pesquisaUsuario")?.addEventListener("keyup", () => {
    paginaAtual = 1;
    renderizarTabela();
});
document.getElementById("filtroPerfil")?.addEventListener("change", () => {
    paginaAtual = 1;
    renderizarTabela();
});
document.getElementById("filtroStatus")?.addEventListener("change", () => {
    paginaAtual = 1;
    renderizarTabela();
});

renderizarTabela();
