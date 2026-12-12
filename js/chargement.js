// ============================================
// ÉCRAN DE CHARGEMENT
// Logo + nom + fine barre. Les couleurs viennent de css/design.css.
// ============================================

(function () {
    const overlay = document.createElement("div");
    overlay.id = "chargement-overlay";
    overlay.innerHTML = `
        <div class="chargement-contenu">
            <div class="chargement-logo" aria-hidden="true">
                <span class="logo-marque"><i class="ico ico-terminal"></i></span>
            </div>
            <div class="chargement-texte">Étudiants IT</div>
            <div class="chargement-barre">
                <div class="chargement-barre-remplie"></div>
            </div>
        </div>
    `;

    function ajouter() {
        if (!overlay.isConnected && document.body) document.body.prepend(overlay);
    }

    if (document.body) {
        ajouter();
    } else {
        document.addEventListener("DOMContentLoaded", ajouter);
    }

    // Retirer l'écran quand tout est chargé
    window.addEventListener("load", function () {
        setTimeout(function () {
            overlay.classList.add("chargement-fin");
            setTimeout(function () { overlay.remove(); }, 400);
        }, 300);
    });
})();
