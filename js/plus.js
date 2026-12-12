// ============================================
// PAGE « PLUS » (téléphone)
// Carte du profil, puis les liens rangés par groupes.
// La liste des liens vient de js/navigation.js
// ============================================
(function () {
    "use strict";

    // Sur ordinateur, tout est déjà dans la barre latérale
    if (window.matchMedia && window.matchMedia("(min-width: 769px)").matches) {
        window.location.replace("index.html");
        return;
    }

    const racine = document.getElementById("plus-app");
    const N = window.NAVIGATION;
    if (!racine || !N) return;

    let user = null;
    try { user = JSON.parse(localStorage.getItem("user") || "null"); } catch (e) { user = null; }
    const connecte = !!(user && localStorage.getItem("token"));

    function lireListe(cle) {
        try {
            const v = JSON.parse(localStorage.getItem(cle) || "[]");
            return Array.isArray(v) ? v : [];
        } catch (e) { return []; }
    }

    function el(balise, classe, texte) {
        const e = document.createElement(balise);
        if (classe) e.className = classe;
        if (texte !== undefined) e.textContent = texte;
        return e;
    }

    // Petite information à droite d'une ligne (« 1 mot », « 0 sur 16 »)
    function infoLigne(type) {
        if (type === "revision") {
            const n = lireListe("motsAReviser").length;
            return n + " mot" + (n > 1 ? "s" : "");
        }
        if (type === "badges") {
            const n = lireListe("badgesDebloques").length;
            const total = (typeof BADGES !== "undefined" && BADGES.length) ? BADGES.length : null;
            return total ? n + " sur " + total : String(n);
        }
        return "";
    }

    // ----- Carte du haut : profil ou invitation à se connecter -----
    function carteProfil() {
        if (connecte) {
            const nom = (user.prenom && user.nom) ? `${user.prenom} ${user.nom}` : (user.username || "Mon compte");
            const carte = el("a", "plus-profil");
            carte.href = "profil.html";

            const avatar = el("span", "plus-profil-avatar");
            if (typeof genererAvatarHTML === "function") {
                avatar.innerHTML = genererAvatarHTML(user, "moyen");
            } else {
                avatar.textContent = nom.charAt(0).toUpperCase();
            }
            const texte = el("span", "plus-profil-texte");
            texte.appendChild(el("span", "plus-profil-nom", nom));
            texte.appendChild(el("span", "plus-profil-sous", user.email || "Voir mon profil"));

            carte.appendChild(avatar);
            carte.appendChild(texte);
            carte.appendChild(N.creerIcone("droite", "ligne-fleche"));
            return carte;
        }

        const carte = el("div", "plus-visiteur");
        carte.appendChild(el("p", "plus-visiteur-titre", "Garde ta progression"));
        carte.appendChild(el("p", "plus-visiteur-texte", "Crée un compte gratuit pour retrouver tes cours, tes badges et tes messages sur tous tes appareils."));
        const boutons = el("div", "plus-visiteur-boutons");
        const inscription = el("a", "btn-primaire", "Créer mon compte");
        inscription.href = "auth.html?inscription=1";
        const connexion = el("a", "btn-secondaire", "Se connecter");
        connexion.href = "auth.html";
        boutons.appendChild(inscription);
        boutons.appendChild(connexion);
        carte.appendChild(boutons);
        return carte;
    }

    function ligne(lien) {
        const a = el("a", "ligne-liste");
        a.href = lien.href || "#";
        if (lien.partage) a.setAttribute("data-partage", "");
        a.appendChild(N.creerIcone(lien.icone));
        a.appendChild(el("span", "ligne-texte", lien.label));
        if (lien.meta) {
            const info = infoLigne(lien.meta);
            if (info) a.appendChild(el("span", "ligne-meta", info));
        }
        a.appendChild(N.creerIcone("droite", "ligne-fleche"));
        return a;
    }

    racine.appendChild(carteProfil());

    N.groupes.forEach(function (groupe) {
        const section = el("section", "plus-groupe");
        section.appendChild(el("h2", "titre-section", groupe.titre));
        const liste = el("div", "groupe-liste");
        groupe.liens.forEach(function (lien) {
            if (lien.pcSeulement) return;
            liste.appendChild(ligne(lien));
        });
        if (liste.children.length) {
            section.appendChild(liste);
            racine.appendChild(section);
        }
    });

    // Aide : ouvre le petit assistant d'aide (sa bulle flottante n'existe plus)
    const sectionAide = el("section", "plus-groupe");
    const listeAide = el("div", "groupe-liste");
    const boutonAide = el("button", "ligne-liste");
    boutonAide.type = "button";
    boutonAide.appendChild(N.creerIcone("aide"));
    boutonAide.appendChild(el("span", "ligne-texte", "Aide et questions"));
    boutonAide.appendChild(N.creerIcone("droite", "ligne-fleche"));
    boutonAide.addEventListener("click", function () {
        const bulle = document.getElementById("btn-chatbot");
        if (bulle) bulle.click();
    });
    listeAide.appendChild(boutonAide);
    sectionAide.appendChild(listeAide);
    racine.appendChild(sectionAide);
})();
