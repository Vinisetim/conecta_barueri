// ============================================================================
// FONTES DE DADOS E GOVERNANÇA — 3 ABAS INSTITUCIONAIS (ODS, LOGOS E SIT)
// Zero localStorage, 100% conectado ao backend Flask / PostgreSQL.
// ============================================================================

document.addEventListener("DOMContentLoaded", () => {
    const tabBtns = document.querySelectorAll(".gov-tab-btn");
    const tabPanels = document.querySelectorAll(".gov-tab-panel");
    const btnSincronizar = document.getElementById("btnSincronizarSitAgora");
    const feedbackEl = document.getElementById("sitSyncFeedback");
    const ultimaExecEl = document.getElementById("sitUltimaExecucao");
    const historicoBody = document.getElementById("historicoSitBody");

    function ativarAba(tabId) {
        tabBtns.forEach(btn => {
            btn.classList.toggle("active", btn.dataset.tab === tabId);
        });
        tabPanels.forEach(panel => {
            panel.classList.toggle("active", panel.id === tabId);
        });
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

    // Permite abrir diretamente em #tab-automacao, #tab-logos ou #tab-ods
    if (window.location.hash) {
        const hashId = window.location.hash.replace("#", "");
        if (document.getElementById(hashId)) {
            ativarAba(hashId);
        }
    }

    function escapeHtmlSit(str) {
        return String(str || "")
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;");
    }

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
                            <td><strong>${escapeHtmlSit(data.log.executado_em)}</strong></td>
                            <td>Acionamento Manual (Admin)</td>
                            <td><span class="sit-status-badge ${badgeClass}">${badgeText}</span></td>
                            <td>${data.log.projetos_processados} proj. / ${data.log.slides_gerados} slides</td>
                            <td>${Number(data.log.duracao_segundos || 0).toFixed(2)} s</td>
                            <td style="max-width:360px; font-size:0.84rem; color:#475467;">${escapeHtmlSit(data.log.mensagem)}</td>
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
});
