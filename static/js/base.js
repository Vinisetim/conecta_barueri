document.addEventListener("DOMContentLoaded", function () {
    const sidebar = document.getElementById("sidebar");
    const sidebarToggle = document.getElementById("sidebarToggle");

    if (sidebar && sidebarToggle) {
        sidebarToggle.addEventListener("click", function () {
            sidebar.classList.toggle("collapsed");
        });
    }

    const currentPath = window.location.pathname;
    const sidebarLinks = document.querySelectorAll(".menu-link, .submenu-link");

    sidebarLinks.forEach(function (link) {
        const href = link.getAttribute("href");

        if (href && href !== "#" && href === currentPath) {
            link.classList.add("active");

            const adminParent = document.querySelector(".admin-parent");
            if (currentPath.startsWith("/admin") && adminParent) {
                adminParent.classList.add("active-parent");
            }
        }
    });

    // Toggle do submenu admin
    const adminToggle = document.getElementById("adminToggle");
    const adminSubmenu = document.getElementById("adminSubmenu");
    const adminChevron = document.getElementById("adminChevron");

    if (adminToggle) {
        // Abre automaticamente se estiver em rota /admin
        if (currentPath.startsWith("/admin") && adminSubmenu && adminChevron) {
            adminSubmenu.classList.add("open");
            adminChevron.classList.add("rotated");
            adminToggle.classList.add("active-parent");
        }

        adminToggle.addEventListener("click", function () {
            if (adminSubmenu) adminSubmenu.classList.toggle("open");
            if (adminChevron) adminChevron.classList.toggle("rotated");
        });
    }

    // =========================================================================
    // PLAYER GLOBAL DE APRESENTAÇÃO EM TELA CHEIA NATIVA (F11 IMEDIATO EM 1 CLIQUE)
    // Garante que "Visualizar" na tela de Projetos e "Apresentar" em Apresentações
    // abram exatamente igual ao "Visualizar" do Editor (100% tela cheia F11).
    // =========================================================================
    function fecharApresentacaoFullscreenGlobal() {
        const overlay = document.getElementById("cbGlobalPresentationOverlay");
        if (!overlay) return;
        overlay.dataset.closing = "1";
        if (document.fullscreenElement || document.webkitFullscreenElement) {
            try {
                if (document.exitFullscreen) document.exitFullscreen().catch(() => {});
                else if (document.webkitExitFullscreen) document.webkitExitFullscreen();
            } catch (_) {}
        }
        overlay.remove();
        document.body.style.removeProperty("overflow");
    }

    window.cbAbrirApresentacaoFullscreen = function (url) {
        if (!url) return;
        fecharApresentacaoFullscreenGlobal();

        const overlay = document.createElement("div");
        overlay.id = "cbGlobalPresentationOverlay";
        overlay.style.cssText = "position:fixed;inset:0;width:100vw;height:100vh;height:100dvh;background:#000000;z-index:2147483647;margin:0;padding:0;overflow:hidden;display:flex;";

        const iframe = document.createElement("iframe");
        iframe.src = url;
        iframe.setAttribute("allow", "fullscreen; autoplay; clipboard-write");
        iframe.setAttribute("allowfullscreen", "true");
        iframe.style.cssText = "width:100%;height:100%;border:0;margin:0;padding:0;display:block;background:#000000;flex:1;";

        iframe.addEventListener("load", function () {
            try {
                iframe.focus();
                if (iframe.contentWindow) iframe.contentWindow.focus();
            } catch (_) {}
        });

        overlay.appendChild(iframe);
        document.body.appendChild(overlay);
        document.body.style.overflow = "hidden";

        // Solicita Tela Cheia nativa (F11) sincronamente dentro do gesto de clique do usuário
        let enteredNativeFs = false;
        try {
            const req = overlay.requestFullscreen || overlay.webkitRequestFullscreen || overlay.msRequestFullscreen;
            if (req) {
                const p = req.call(overlay);
                if (p && typeof p.then === "function") {
                    p.then(() => { enteredNativeFs = true; }).catch(() => {});
                } else {
                    enteredNativeFs = true;
                }
            }
        } catch (_) {}

        const onFsChange = function () {
            const isFs = Boolean(document.fullscreenElement || document.webkitFullscreenElement);
            if (isFs) {
                enteredNativeFs = true;
                try {
                    iframe.focus();
                    if (iframe.contentWindow) iframe.contentWindow.focus();
                } catch (_) {}
            } else if (enteredNativeFs) {
                document.removeEventListener("fullscreenchange", onFsChange);
                document.removeEventListener("webkitfullscreenchange", onFsChange);
                fecharApresentacaoFullscreenGlobal();
            }
        };
        document.addEventListener("fullscreenchange", onFsChange);
        document.addEventListener("webkitfullscreenchange", onFsChange);
    };

    window.addEventListener("message", function (e) {
        if (e && e.data && e.data.type === "cb-exit-presentation") {
            fecharApresentacaoFullscreenGlobal();
        }
    });

    document.addEventListener("keydown", function (e) {
        if (e.key === "Escape" && document.getElementById("cbGlobalPresentationOverlay")) {
            fecharApresentacaoFullscreenGlobal();
        }
    });

    document.addEventListener("click", function (e) {
        if (e.defaultPrevented || e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
        const link = e.target.closest("a[href]");
        if (!link) return;
        let parsed;
        try {
            parsed = new URL(link.href, window.location.origin);
        } catch (_) {
            return;
        }
        if (parsed.origin !== window.location.origin) return;
        const p = parsed.pathname;
        const isPresentationRoute =
            /^\/projetos\/\d+\/visualizar\/?$/.test(p) ||
            /^\/apresentacao\/visualizar\/\d+\/?$/.test(p) ||
            /^\/p\/\d+\/?$/.test(p) ||
            /^\/apresentar\/\d+\/?$/.test(p);

        if (isPresentationRoute) {
            e.preventDefault();
            window.cbAbrirApresentacaoFullscreen(parsed.href);
        }
    });
});
