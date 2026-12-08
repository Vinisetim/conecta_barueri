// ============================================================================
// CONECTA BARUERI — SISTEMA GLOBAL DRY DE DIÁLOGOS E TOASTS INSTITUCIONAIS
// Substitui alert(), confirm() e prompt() nativos do navegador em toda a app.
// ============================================================================

(function () {
    if (window.__cbDialogsReady) return;
    window.__cbDialogsReady = true;

    const ICONES_TIPO = {
        info: "bi-info-circle-fill",
        success: "bi-check-circle-fill",
        warning: "bi-exclamation-triangle-fill",
        error: "bi-x-octagon-fill",
        danger: "bi-exclamation-octagon-fill"
    };

    const TITULOS_PADRAO = {
        info: "Aviso Institucional",
        success: "Operação Concluída",
        warning: "Atenção",
        error: "Não foi possível concluir",
        danger: "Confirmar Ação"
    };

    function escapeHtml(str) {
        return String(str || "")
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;");
    }

    function garantirToastStack() {
        let stack = document.getElementById("cbToastStack");
        if (!stack) {
            stack = document.createElement("div");
            stack.id = "cbToastStack";
            stack.className = "cb-toast-stack";
            stack.setAttribute("aria-live", "polite");
            document.body.appendChild(stack);
        }
        return stack;
    }

    function cbToast(mensagem, tipo = "success", duracao = 3600) {
        const stack = garantirToastStack();
        const item = document.createElement("div");
        const t = ICONES_TIPO[tipo] ? tipo : "info";
        item.className = `cb-toast-item ${t}`;
        item.innerHTML = `
            <i class="bi ${ICONES_TIPO[t]}" style="font-size:1.1rem; flex-shrink:0; margin-top:1px;"></i>
            <span style="flex:1; line-height:1.4;">${escapeHtml(mensagem)}</span>
        `;
        stack.appendChild(item);
        requestAnimationFrame(() => item.classList.add("show"));
        setTimeout(() => {
            item.classList.remove("show");
            setTimeout(() => item.remove(), 250);
        }, duracao);
    }

    function criarModalBase({ titulo, mensagem, tipo = "info", botoes = [], inputConfig = null }) {
        return new Promise(resolve => {
            const overlay = document.createElement("div");
            overlay.className = "cb-dialog-overlay";
            overlay.setAttribute("role", "dialog");
            overlay.setAttribute("aria-modal", "true");

            const icone = ICONES_TIPO[tipo] || ICONES_TIPO.info;
            const inputHtml = inputConfig
                ? `<input type="text" class="cb-dialog-input" id="cbDialogInput" value="${escapeHtml(inputConfig.valor || "")}" ${inputConfig.readonly ? "readonly" : ""}>`
                : "";

            overlay.innerHTML = `
                <div class="cb-dialog-box">
                    <div class="cb-dialog-header">
                        <span class="cb-dialog-icon ${escapeHtml(tipo)}">
                            <i class="bi ${icone}"></i>
                        </span>
                        <h3 class="cb-dialog-title">${escapeHtml(titulo || TITULOS_PADRAO[tipo] || "Aviso")}</h3>
                    </div>
                    <div class="cb-dialog-body">
                        <div>${escapeHtml(mensagem)}</div>
                        ${inputHtml}
                    </div>
                    <div class="cb-dialog-footer" id="cbDialogFooter"></div>
                </div>
            `;

            const footer = overlay.querySelector("#cbDialogFooter");
            const inputEl = overlay.querySelector("#cbDialogInput");

            let resolvido = false;
            function fechar(resultado) {
                if (resolvido) return;
                resolvido = true;
                document.removeEventListener("keydown", onKeyDown);
                overlay.classList.remove("open");
                setTimeout(() => overlay.remove(), 180);
                resolve(resultado);
            }

            function onKeyDown(e) {
                if (e.key === "Escape") {
                    const cancelBtn = botoes.find(b => b.ehCancelamento);
                    fechar(cancelBtn ? cancelBtn.valor : null);
                } else if (e.key === "Enter" && inputEl) {
                    const okBtn = botoes.find(b => b.ehPrincipal);
                    if (okBtn) fechar(okBtn.obterValor ? okBtn.obterValor(inputEl) : inputEl.value);
                }
            }

            botoes.forEach(cfg => {
                const btn = document.createElement("button");
                btn.type = "button";
                btn.className = `cb-dialog-btn ${cfg.classe || "primary"}`;
                btn.innerHTML = cfg.icone ? `<i class="bi ${cfg.icone}"></i> ${escapeHtml(cfg.texto)}` : escapeHtml(cfg.texto);
                btn.addEventListener("click", () => {
                    if (cfg.onClick) {
                        cfg.onClick(inputEl, fechar);
                    } else {
                        fechar(cfg.obterValor ? cfg.obterValor(inputEl) : cfg.valor);
                    }
                });
                footer.appendChild(btn);
            });

            overlay.addEventListener("click", e => {
                if (e.target === overlay) {
                    const cancelBtn = botoes.find(b => b.ehCancelamento);
                    fechar(cancelBtn ? cancelBtn.valor : false);
                }
            });

            document.body.appendChild(overlay);
            document.addEventListener("keydown", onKeyDown);
            requestAnimationFrame(() => {
                overlay.classList.add("open");
                if (inputEl) {
                    inputEl.focus();
                    inputEl.select();
                } else {
                    const primaryBtn = footer.querySelector(".cb-dialog-btn.primary, .cb-dialog-btn.danger");
                    if (primaryBtn) primaryBtn.focus();
                }
            });
        });
    }

    function cbAlert(mensagem, opcoes = {}) {
        const tipo = opcoes.tipo || "info";
        return criarModalBase({
            titulo: opcoes.titulo || TITULOS_PADRAO[tipo] || "Aviso",
            mensagem,
            tipo,
            botoes: [
                { texto: opcoes.textoOk || "Entendi", classe: "primary", valor: true, ehCancelamento: true, ehPrincipal: true }
            ]
        });
    }

    function cbConfirm(mensagem, opcoes = {}) {
        const perigoso = Boolean(opcoes.perigoso);
        return criarModalBase({
            titulo: opcoes.titulo || (perigoso ? "Confirmar Exclusão" : "Confirmar Ação"),
            mensagem,
            tipo: perigoso ? "danger" : (opcoes.tipo || "warning"),
            botoes: [
                { texto: opcoes.textoCancelar || "Cancelar", classe: "secondary", valor: false, ehCancelamento: true },
                {
                    texto: opcoes.textoConfirmar || (perigoso ? "Excluir" : "Confirmar"),
                    classe: perigoso ? "danger" : "primary",
                    icone: perigoso ? "bi-trash" : "bi-check-lg",
                    valor: true,
                    ehPrincipal: true
                }
            ]
        });
    }

    function cbPrompt(mensagem, valorPadrao = "", opcoes = {}) {
        const botoes = [
            { texto: opcoes.textoCancelar || "Fechar", classe: "secondary", valor: null, ehCancelamento: true }
        ];
        if (opcoes.copiar) {
            botoes.push({
                texto: "Copiar Link",
                classe: "primary",
                icone: "bi-clipboard",
                ehPrincipal: true,
                onClick: (inputEl, fechar) => {
                    if (inputEl) {
                        inputEl.select();
                        if (navigator.clipboard && navigator.clipboard.writeText) {
                            navigator.clipboard.writeText(inputEl.value).catch(() => document.execCommand("copy"));
                        } else {
                            document.execCommand("copy");
                        }
                    }
                    cbToast("Link copiado para a área de transferência!", "success");
                    fechar(inputEl ? inputEl.value : valorPadrao);
                }
            });
        } else {
            botoes.push({
                texto: opcoes.textoConfirmar || "Confirmar",
                classe: "primary",
                ehPrincipal: true,
                obterValor: inputEl => (inputEl ? inputEl.value : valorPadrao)
            });
        }

        return criarModalBase({
            titulo: opcoes.titulo || "Informação",
            mensagem,
            tipo: opcoes.tipo || "info",
            inputConfig: { valor: valorPadrao, readonly: Boolean(opcoes.readonly) },
            botoes
        });
    }

    async function cbCopiarLink(event, url) {
        if (event) {
            event.preventDefault();
            event.stopPropagation();
        }
        try {
            if (navigator.clipboard && navigator.clipboard.writeText) {
                await navigator.clipboard.writeText(url);
                cbToast("Link público copiado! Qualquer pessoa pode visualizar em tela cheia sem login.", "success");
                return;
            }
        } catch (_err) {
            // Fallback estilizado abaixo
        }
        await cbPrompt(
            "Copie o link público abaixo para compartilhar a apresentação sem necessidade de login:",
            url,
            { titulo: "Compartilhar Apresentação", readonly: true, copiar: true }
        );
    }

    window.cbToast = cbToast;
    window.cbAlert = cbAlert;
    window.cbConfirm = cbConfirm;
    window.cbPrompt = cbPrompt;
    window.cbCopiarLink = cbCopiarLink;
})();
