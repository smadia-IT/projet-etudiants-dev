// ============================================
// BARRE DU BAS (téléphone)
// Accueil · Dictionnaire · Quiz · Messages · Plus
// La liste des liens vient de js/navigation.js
// ============================================
(function () {
    "use strict";
    if (window.__appNavChargee) return;
    window.__appNavChargee = true;

    const N = window.NAVIGATION;
    if (!N) return;

    function creerOnglet(href, icone, label, actif) {
        const lien = document.createElement("a");
        lien.href = href;
        lien.className = "app-nav-item" + (actif ? " actif" : "");
        if (actif) lien.setAttribute("aria-current", "page");

        const pastille = document.createElement("span");
        pastille.className = "app-nav-pastille";
        pastille.appendChild(N.creerIcone(icone, "app-nav-icone"));
        lien.appendChild(pastille);

        const texte = document.createElement("span");
        texte.className = "app-nav-texte";
        texte.textContent = label;
        lien.appendChild(texte);
        return lien;
    }

    function creerNavBas() {
        const nav = document.createElement("nav");
        nav.className = "app-nav-bas";
        nav.setAttribute("aria-label", "Navigation principale");

        N.principal.forEach(function (o) {
            nav.appendChild(creerOnglet(o.href, o.icone, o.label, o.href === N.pageActive));
        });
        nav.appendChild(creerOnglet("plus.html", "grille", "Plus", N.dansPlus));

        document.body.appendChild(nav);
    }

    // ----- Pastille de messages non lus sur l'onglet Messages -----
    async function majBadgeMessages() {
        const token = localStorage.getItem("token");
        const onglet = document.querySelector('.app-nav-bas a[href="messages.html"] .app-nav-pastille');
        if (!token || !onglet || typeof API_URL === "undefined") return;

        try {
            const reponse = await fetch(`${API_URL}/messages/non-lus/count`, {
                headers: { "Authorization": `Bearer ${token}` }
            });
            const data = await reponse.json();
            if (!data.success) return;

            let badge = onglet.querySelector(".app-nav-badge");
            if (data.count > 0) {
                if (!badge) {
                    badge = document.createElement("span");
                    badge.className = "app-nav-badge";
                    onglet.appendChild(badge);
                }
                badge.textContent = data.count > 9 ? "9+" : data.count;
            } else if (badge) {
                badge.remove();
            }
        } catch (erreur) {
            // Hors ligne ou serveur indisponible : on ignore
        }
    }

    function init() {
        creerNavBas();
        majBadgeMessages();
        setInterval(majBadgeMessages, 15000);
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", init);
    } else {
        init();
    }
})();
