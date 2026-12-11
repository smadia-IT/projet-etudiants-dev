// ============================================
// NAVIGATION : UNE SEULE LISTE POUR TOUT LE SITE
// Barre latérale (ordinateur), barre du bas et page « Plus » (téléphone).
// Pour ajouter ou déplacer un lien, on ne modifie que ce fichier.
// Les icônes sont dans css/icones.css (classe ico-xxx).
// ============================================
(function () {
    "use strict";
    if (window.NAVIGATION) return;

    const PAGE = (window.location.pathname.split("/").pop() || "index.html").toLowerCase();

    // Onglets de la barre du bas (téléphone) et début de la barre latérale (ordinateur)
    const principal = [
        { href: "index.html", icone: "accueil", label: "Accueil" },
        { href: "dictionnaire.html", icone: "livre", label: "Dictionnaire" },
        { href: "quiz.html", icone: "cible", label: "Quiz" },
        { href: "messages.html", icone: "message", label: "Messages" }
    ];

    // Le reste : section de la barre latérale ET contenu de la page « Plus »
    const groupes = [
        {
            titre: "Apprendre",
            liens: [
                { href: "cours.html", icone: "diplome", label: "Cours" },
                { href: "documents.html", icone: "document", label: "Documents" },
                { href: "revision.html", icone: "revision", label: "Révision" },
                { href: "chat.html", icone: "robot", label: "Assistant IA" }
            ]
        },
        {
            titre: "Communauté",
            liens: [
                { href: "amis.html", icone: "amis", label: "Amis" },
                { href: "forum.html", icone: "forum", label: "Forum d'entraide" },
                { partage: true, icone: "inviter", label: "Inviter des amis" }
            ]
        },
        {
            titre: "Mon espace",
            liens: [
                { href: "profil.html", icone: "utilisateur", label: "Mon profil" },
                { href: "badges.html", icone: "badge", label: "Badges" },
                { href: "parametres.html", icone: "reglages", label: "Paramètres" }
            ]
        }
    ];

    // Pages qui dépendent d'une autre : la bonne entrée du menu reste allumée
    const pagesLiees = {
        "sujet.html": "forum.html",
        "profil-public.html": "amis.html",
        "plus.html": "plus.html"
    };
    const pageActive = pagesLiees[PAGE] || PAGE;

    function estActif(href) {
        return !!href && href === pageActive;
    }

    // Vrai si la page courante est dans « Plus » (donc l'onglet Plus doit être allumé)
    const dansPlus = pageActive === "plus.html" ||
        groupes.some(g => g.liens.some(l => l.href && l.href === pageActive));

    function creerIcone(nom, classes) {
        const i = document.createElement("i");
        i.className = "ico ico-" + nom + (classes ? " " + classes : "");
        i.setAttribute("aria-hidden", "true");
        return i;
    }

    function creerLien(lien) {
        const el = document.createElement("a");
        el.className = "nav-lien" + (estActif(lien.href) ? " actif" : "");
        el.href = lien.href || "#";
        if (lien.partage) el.setAttribute("data-partage", "");
        if (estActif(lien.href)) el.setAttribute("aria-current", "page");
        el.appendChild(creerIcone(lien.icone));
        const texte = document.createElement("span");
        texte.className = "nav-texte";
        texte.textContent = lien.label;
        el.appendChild(texte);
        return el;
    }

    // Remplit <nav class="nav-principale"> (barre latérale sur ordinateur)
    function construireMenuCote() {
        const nav = document.querySelector(".nav-principale");
        if (!nav) return;
        nav.textContent = "";
        principal.forEach(l => nav.appendChild(creerLien(l)));
        groupes.forEach(function (g) {
            const titre = document.createElement("p");
            titre.className = "nav-groupe";
            titre.textContent = g.titre;
            nav.appendChild(titre);
            g.liens.forEach(l => nav.appendChild(creerLien(l)));
        });
    }

    window.NAVIGATION = {
        principal: principal,
        groupes: groupes,
        pageActive: pageActive,
        dansPlus: dansPlus,
        creerIcone: creerIcone,
        creerLien: creerLien
    };

    construireMenuCote();
})();
