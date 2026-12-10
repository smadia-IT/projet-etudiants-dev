// ============================================
// NAVIGATION D'APPLICATION (mobile)
// Barre du bas + menu latéral « Plus »
// ============================================
(function () {
    if (window.__appNavChargee) return;
    window.__appNavChargee = true;

    const PAGE = window.location.pathname.split("/").pop() || "index.html";

    const ONGLETS = [
        { href: "index.html", icone: "🏠", label: "Accueil" },
        { href: "dictionnaire.html", icone: "📖", label: "Dictionnaire" },
        { href: "quiz.html", icone: "🎮", label: "Quiz" },
        { href: "messages.html", icone: "💬", label: "Messages" }
    ];

    const MENU = [
        {
            titre: "Apprendre",
            liens: [
                { href: "cours.html", icone: "🎓", label: "Cours" },
                { href: "documents.html", icone: "📄", label: "Documents" }
            ]
        },
        {
            titre: "Mon espace",
            liens: [
                { href: "profil.html", icone: "👤", label: "Mon profil" },
                { href: "parametres.html", icone: "⚙️", label: "Paramètres" },
                { href: "badges.html", icone: "🏆", label: "Badges" },
                { href: "revision.html", icone: "📚", label: "Révision" }
            ]
        },
        {
            titre: "Communauté",
            liens: [
                { href: "amis.html", icone: "👥", label: "Amis" },
                { href: "forum.html", icone: "📝", label: "Forum" }
            ]
        },
        {
            titre: "Outils",
            liens: [
                { href: "chat.html", icone: "🤖", label: "Assistant IA" }
            ]
        }
    ];

    const estPageDuMenu = MENU.some(s => s.liens.some(l => l.href === PAGE));
    let overlay = null;
    let tiroir = null;

    function estActif(href) {
        return href === PAGE;
    }

    function lireUtilisateur() {
        try {
            return JSON.parse(localStorage.getItem("user") || "null");
        } catch (erreur) {
            return null;
        }
    }

    // ----- Barre du bas -----
    function creerNavBas() {
        const nav = document.createElement("nav");
        nav.className = "app-nav-bas";
        nav.setAttribute("aria-label", "Navigation principale");

        ONGLETS.forEach(function (onglet) {
            const lien = document.createElement("a");
            lien.href = onglet.href;
            lien.className = "app-nav-item" + (estActif(onglet.href) ? " actif" : "");
            lien.innerHTML = `<span class="app-nav-icone">${onglet.icone}</span><span>${onglet.label}</span>`;
            nav.appendChild(lien);
        });

        const bouton = document.createElement("button");
        bouton.type = "button";
        bouton.className = "app-nav-item" + (estPageDuMenu ? " actif" : "");
        bouton.innerHTML = `<span class="app-nav-icone">☰</span><span>Plus</span>`;
        bouton.addEventListener("click", ouvrirMenu);
        nav.appendChild(bouton);

        document.body.appendChild(nav);
    }

    // ----- Menu latéral -----
    function creerLienMenu(icone, label, href, action) {
        const el = document.createElement(href ? "a" : "button");
        if (href) {
            el.href = href;
        } else {
            el.type = "button";
        }
        el.className = "app-menu-lien" + (href && estActif(href) ? " actif" : "");
        el.innerHTML = `<span class="app-menu-icone">${icone}</span><span>${label}</span>`;
        if (action) el.addEventListener("click", action);
        return el;
    }

    function creerMenu() {
        overlay = document.createElement("div");
        overlay.className = "app-menu-overlay";
        overlay.addEventListener("click", fermerMenu);

        tiroir = document.createElement("aside");
        tiroir.className = "app-menu-tiroir";
        tiroir.setAttribute("aria-label", "Menu");

        // En-tête avec le nom de l'utilisateur (textContent : pas de HTML injecté)
        const user = lireUtilisateur();
        const entete = document.createElement("div");
        entete.className = "app-menu-entete";

        const avatar = document.createElement("div");
        avatar.className = "app-menu-avatar";
        const nom = document.createElement("div");
        nom.className = "app-menu-nom";

        if (user) {
            const nomAffiche = (user.prenom && user.nom)
                ? `${user.prenom} ${user.nom}`
                : (user.username || "");
            avatar.textContent = nomAffiche.charAt(0).toUpperCase() || "?";
            nom.textContent = nomAffiche || "Mon compte";
        } else {
            avatar.textContent = "?";
            nom.textContent = "Invité";
        }
        entete.appendChild(avatar);
        entete.appendChild(nom);
        tiroir.appendChild(entete);
            // Visiteurs non connectés : bouton d'inscription en haut du menu
    if (!lireUtilisateur()) {
        const lienInscription = creerLienMenu("✨", "Créer mon compte", "auth.html?inscription=1");
        tiroir.insertBefore(lienInscription, tiroir.firstChild.nextSibling);
    }
        

        // Sections
        MENU.forEach(function (section) {
            const titre = document.createElement("div");
            titre.className = "app-menu-section";
            titre.textContent = section.titre;
            tiroir.appendChild(titre);

            section.liens.forEach(function (lien) {
                tiroir.appendChild(creerLienMenu(lien.icone, lien.label, lien.href));
            });
        });

        

        // Inviter des amis : ouvre la fenêtre de partage (js/partage.js)
        const titreInvitation = document.createElement("div");
        titreInvitation.className = "app-menu-section";
        titreInvitation.textContent = "Faire connaître l'appli";
        tiroir.appendChild(titreInvitation);
        tiroir.appendChild(creerLienMenu("📲", "Inviter des amis", null, function () {
            fermerMenu();
            if (typeof window.ouvrirPartage === "function") window.ouvrirPartage();
        }));

        document.body.appendChild(overlay);
        document.body.appendChild(tiroir);
    }

    function ouvrirMenu() {
        if (!tiroir) creerMenu();
        overlay.classList.add("ouvert");
        tiroir.classList.add("ouvert");
        document.body.classList.add("menu-ouvert");
    }

    function fermerMenu() {
        if (!tiroir) return;
        overlay.classList.remove("ouvert");
        tiroir.classList.remove("ouvert");
        document.body.classList.remove("menu-ouvert");
    }

    function deconnecter() {
        if (!confirm("Te déconnecter ?")) return;
        localStorage.removeItem("token");
        localStorage.removeItem("user");
        window.location.href = "auth.html";
    }

    document.addEventListener("keydown", function (e) {
        if (e.key === "Escape") fermerMenu();
    });
        // ----- Badge de messages non lus -----
    async function majBadgeMessages() {
        const token = localStorage.getItem("token");
        const onglet = document.querySelector('.app-nav-bas a[href="messages.html"]');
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
        creerMenu();
        majBadgeMessages();
        setInterval(majBadgeMessages, 15000);
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", init);
    } else {
        init();
    }
})();