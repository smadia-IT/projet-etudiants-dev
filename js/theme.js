// ============================================
// THÈME : SOMBRE (par défaut), CLAIR ou AUTO (suit le téléphone)
// Le choix se fait dans Paramètres → Apparence et reste sur l'appareil.
// Valeurs gardées dans localStorage « theme » : "sombre", "clair" ou "auto".
// ============================================
(function () {
    "use strict";

    const COULEURS = { sombre: "#161D29", clair: "#F3F5F8" };

    function choixEnregistre() {
        let choix = null;
        try { choix = localStorage.getItem("theme"); } catch (e) { /* stockage bloqué */ }
        return (choix === "clair" || choix === "auto") ? choix : "sombre";
    }

    function themeEffectif(choix) {
        if (choix === "auto") {
            const sombreSysteme = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
            return sombreSysteme ? "sombre" : "clair";
        }
        return choix;
    }

    function appliquer(choix) {
        const theme = themeEffectif(choix);
        document.body.classList.toggle("dark", theme === "sombre");
        const meta = document.querySelector('meta[name="theme-color"]');
        if (meta) meta.setAttribute("content", COULEURS[theme]);
    }

    // Utilisé par la page Paramètres
    window.themeChoisi = choixEnregistre;
    window.definirTheme = function (choix) {
        if (choix !== "sombre" && choix !== "clair" && choix !== "auto") return;
        try { localStorage.setItem("theme", choix); } catch (e) { /* ignore */ }
        appliquer(choix);
    };

    appliquer(choixEnregistre());

    // En mode auto, on suit le téléphone s'il change de thème
    if (window.matchMedia) {
        const suivi = window.matchMedia("(prefers-color-scheme: dark)");
        const surChangement = function () { if (choixEnregistre() === "auto") appliquer("auto"); };
        if (suivi.addEventListener) suivi.addEventListener("change", surChangement);
        else if (suivi.addListener) suivi.addListener(surChangement);
    }
})();
