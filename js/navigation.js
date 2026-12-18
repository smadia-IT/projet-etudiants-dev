// ============================================
// NAVIGATION : UNE SEULE LISTE POUR TOUT LE SITE
// Barre latérale (ordinateur), barre du bas et page « Plus » (téléphone),
// flèche retour des pages secondaires.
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

    // Le reste : sections de la barre latérale ET contenu de la page « Plus »
    // (pcSeulement : présent dans la barre latérale mais pas dans « Plus »,
    //  car sur téléphone ce lien est ailleurs, par exemple dans Amis et Messages)
    const groupes = [
        {
            titre: "Apprendre",
            liens: [
                { href: "cours.html", icone: "diplome", label: "Cours" },
                { href: "documents.html", icone: "document", label: "Documents" },
                { href: "revision.html", icone: "couches", label: "Mode révision", meta: "revision" },
                { href: "chat.html", icone: "etincelle", label: "Assistant IA" }
            ]
        },
        {
            titre: "Communauté",
            liens: [
                { href: "amis.html", icone: "amis", label: "Amis" },
                { href: "forum.html", icone: "forum", label: "Forum" },
                { partage: true, icone: "inviter", label: "Inviter des amis", pcSeulement: true } // téléphone : la carte « Invite tes camarades » est dans Messages et Amis
            ]
        },
        {
            titre: "Mon espace",
            liens: [
                { href: "badges.html", icone: "trophee", label: "Badges", meta: "badges" },
                { href: "parametres.html", icone: "reglages", label: "Paramètres" }
            ]
        }
    ];

    // Pages secondaires : sur téléphone, flèche retour + titre à la place du logo.
    // « parent » = où revenir quand on n'a pas d'historique (par défaut : Plus).
    const secondaires = {
        "cours.html": { titre: "Cours" },
        "documents.html": { titre: "Documents" },
        "revision.html": { titre: "Révision" },
        "chat.html": { titre: "Assistant IA" },
        "amis.html": { titre: "Amis" },
        "forum.html": { titre: "Forum" },
        "sujet.html": { titre: "Sujet", parent: "forum.html" },
        "profil.html": { titre: "Profil" },
        "profil-public.html": { titre: "Profil", parent: "amis.html" },
        "badges.html": { titre: "Badges" },
        "parametres.html": { titre: "Paramètres" },
        "mentions.html": { titre: "Mentions légales", parent: "parametres.html" }
    };

    // Pages qui dépendent d'une autre : la bonne entrée du menu reste allumée
    const pagesLiees = {
        "sujet.html": "forum.html",
        "profil-public.html": "amis.html",
        "mentions.html": "parametres.html"
    };
    const pageActive = pagesLiees[PAGE] || PAGE;

    function estActif(href) {
        return !!href && href === pageActive;
    }

    // Vrai si la page courante est dans « Plus » (donc l'onglet Plus doit être allumé)
    const dansPlus = PAGE === "plus.html" || !!secondaires[PAGE];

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
        // Aide : ouvre le petit assistant d'aide (sa bulle flottante n'existe plus)
        const aide = document.createElement("button");
        aide.type = "button";
        aide.className = "nav-lien nav-aide";
        aide.appendChild(creerIcone("aide"));
        const texte = document.createElement("span");
        texte.className = "nav-texte";
        texte.textContent = "Aide et questions";
        aide.appendChild(texte);
        aide.addEventListener("click", function () {
            const bulle = document.getElementById("btn-chatbot");
            if (bulle) bulle.click();
        });
        nav.appendChild(aide);
    }

    // ----- Flèche retour + titre (pages secondaires, téléphone) -----
    function retourEnArriere() {
        const info = secondaires[PAGE] || {};
        let memeSite = false;
        try { memeSite = !!document.referrer && new URL(document.referrer).origin === window.location.origin; } catch (e) { /* ignore */ }
        if (window.history.length > 1 && memeSite) {
            window.history.back();
        } else {
            window.location.href = info.parent || "plus.html";
        }
    }

    function construireEnteteRetour() {
        const info = secondaires[PAGE];
        const contenu = document.querySelector("#header .header-contenu");
        if (!info || !contenu) return;

        document.body.setAttribute("data-entete", "retour");

        const zone = document.createElement("div");
        zone.className = "entete-retour";

        const bouton = document.createElement("button");
        bouton.type = "button";
        bouton.className = "entete-retour-btn";
        bouton.setAttribute("aria-label", "Retour");
        bouton.appendChild(creerIcone("fleche-gauche"));
        bouton.addEventListener("click", retourEnArriere);

        const titre = document.createElement("span");
        titre.className = "entete-titre";
        titre.id = "entete-titre";
        titre.textContent = info.titre;

        zone.appendChild(bouton);
        zone.appendChild(titre);

        const logo = contenu.querySelector(".logo");
        if (logo && logo.nextSibling) contenu.insertBefore(zone, logo.nextSibling);
        else contenu.appendChild(zone);
    }

    // Une page peut changer le titre de l'en-tête (ex. nom du domaine d'un cours)
    function definirTitre(texte) {
        const t = document.getElementById("entete-titre");
        if (t) t.textContent = texte;
    }

    // Une page peut ajouter une icône d'action à droite de l'en-tête (téléphone).
    // Appelées dans l'ordre : la 1re icône est à gauche, la suivante à sa droite.
    function ajouterAction(icone, libelle, auClic) {
        const outils = document.querySelector("#header .header-outils");
        if (!outils) return null;
        const b = document.createElement("button");
        b.type = "button";
        b.className = "entete-action";
        b.setAttribute("aria-label", libelle);
        b.title = libelle;
        b.appendChild(creerIcone(icone));
        b.addEventListener("click", auClic);
        const actions = outils.querySelectorAll(".entete-action, .entete-info");
        if (actions.length) actions[actions.length - 1].after(b);
        else outils.insertBefore(b, outils.firstChild);
        return b;
    }

    // Petit texte à droite de l'en-tête (ex. « Mot 1 sur 5 » en révision). Renvoie l'élément pour le mettre à jour.
    function definirInfo(texte) {
        const outils = document.querySelector("#header .header-outils");
        if (!outils) return null;
        let info = outils.querySelector(".entete-info");
        if (!info) {
            info = document.createElement("span");
            info.className = "entete-info";
            outils.insertBefore(info, outils.firstChild);
        }
        info.textContent = texte;
        return info;
    }

    // Change la flèche retour (ex. « ✕ » pour fermer une session) et/ou ce qu'elle fait
    function definirRetour(icone, auClic, libelle) {
        const b = document.querySelector("#header .entete-retour-btn");
        if (!b) return null;
        if (icone) { b.textContent = ""; b.appendChild(creerIcone(icone)); }
        if (libelle) b.setAttribute("aria-label", libelle);
        if (auClic) {
            const copie = b.cloneNode(true);   // retire l'ancien clic
            copie.addEventListener("click", auClic);
            b.replaceWith(copie);
            return copie;
        }
        return b;
    }

    window.NAVIGATION = {
        principal: principal,
        groupes: groupes,
        secondaires: secondaires,
        page: PAGE,
        pageActive: pageActive,
        dansPlus: dansPlus,
        creerIcone: creerIcone,
        creerLien: creerLien,
        definirTitre: definirTitre,
        ajouterAction: ajouterAction,
        definirInfo: definirInfo,
        definirRetour: definirRetour
    };

    construireMenuCote();
    construireEnteteRetour();
})();
