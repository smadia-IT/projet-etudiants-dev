// ============================================
// THÈME CLAIR / SOMBRE
// Sans choix de l'utilisateur, on suit le réglage de son téléphone ou ordinateur.
// ============================================
(function () {
    "use strict";

    function themeInitial() {
        let choix = null;
        try { choix = localStorage.getItem("theme"); } catch (e) { /* stockage bloqué */ }
        if (choix === "sombre" || choix === "clair") return choix;
        const sombreSysteme = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
        return sombreSysteme ? "sombre" : "clair";
    }

    function appliquer(theme) {
        document.body.classList.toggle("dark", theme === "sombre");
        const meta = document.querySelector('meta[name="theme-color"]');
        if (meta) meta.setAttribute("content", theme === "sombre" ? "#12161c" : "#f5f6f8");
    }

    appliquer(themeInitial());

    document.addEventListener("DOMContentLoaded", function () {
        const btn = document.getElementById("btn-theme");
        if (!btn) return;

        function majIcone() {
            const sombre = document.body.classList.contains("dark");
            btn.textContent = "";
            const i = document.createElement("i");
            i.className = "ico ico-" + (sombre ? "soleil" : "lune");
            i.setAttribute("aria-hidden", "true");
            btn.appendChild(i);
            btn.setAttribute("aria-label", sombre ? "Passer au thème clair" : "Passer au thème sombre");
            btn.title = sombre ? "Thème clair" : "Thème sombre";
        }
        majIcone();

        btn.addEventListener("click", function () {
            const sombre = !document.body.classList.contains("dark");
            appliquer(sombre ? "sombre" : "clair");
            try { localStorage.setItem("theme", sombre ? "sombre" : "clair"); } catch (e) { /* ignore */ }
            majIcone();
        });
    });
})();
