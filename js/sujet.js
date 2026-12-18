// ============================================
// PAGE SUJET (détail du forum)
// Le texte venant du serveur est inséré avec textContent (jamais en HTML).
// ============================================

document.addEventListener("DOMContentLoaded", function () {

    const token = localStorage.getItem("token");
    let user = null;
    try { user = JSON.parse(localStorage.getItem("user") || "null"); } catch (e) { user = null; }

    // ===== RÉCUPÉRER L'ID DU SUJET =====
    const params = new URLSearchParams(window.location.search);
    const postId = parseInt(params.get("id"), 10);

    if (!postId) {
        window.location.href = "forum.html";
        return;
    }

    // ===== RÉFÉRENCES DOM =====
    const ecranChargement = document.getElementById("ecran-chargement");
    const ecranErreur = document.getElementById("ecran-erreur");
    const ecranSujet = document.getElementById("ecran-sujet");
    const erreurMessage = document.getElementById("erreur-message");

    const sujetDomaine = document.getElementById("sujet-domaine");
    const sujetTitre = document.getElementById("sujet-titre");
    const sujetAvatar = document.getElementById("sujet-avatar");
    const sujetAuteurLien = document.getElementById("sujet-auteur-lien");
    const sujetAuteur = document.getElementById("sujet-auteur");
    const sujetDate = document.getElementById("sujet-date");
    const sujetContenu = document.getElementById("sujet-contenu");
    const menuZoneSujet = document.getElementById("sujet-menu-zone");
    const menuSujet = document.getElementById("sujet-menu");
    const declencheurSujet = document.getElementById("sujet-menu-declencheur");

    const nbCommentaires = document.getElementById("nb-commentaires");
    const libelleReponses = document.getElementById("libelle-reponses");
    const listeCommentaires = document.getElementById("liste-commentaires");
    const formCommentaire = document.getElementById("form-commentaire");
    const commentaireContenu = document.getElementById("commentaire-contenu");
    const commentaireStatut = document.getElementById("commentaire-statut");
    const messageNonConnecte = document.getElementById("message-non-connecte");

    // ===== OUTILS =====
    function el(balise, classe, texte) {
        const e = document.createElement(balise);
        if (classe) e.className = classe;
        if (texte !== undefined && texte !== null) e.textContent = texte;
        return e;
    }

    function icone(nom) {
        const i = document.createElement("i");
        i.className = "ico ico-" + nom;
        i.setAttribute("aria-hidden", "true");
        return i;
    }

    // L'avatar vient d'avatar-utils.js, qui protège déjà le texte
    function avatar(u, taille) {
        const modele = document.createElement("template");
        modele.innerHTML = genererAvatarHTML(u, taille);
        return modele.content.firstElementChild;
    }

    function dateLongue(texte, avecHeure) {
        const options = { day: "numeric", month: avecHeure ? "short" : "long", year: "numeric" };
        if (avecHeure) { options.hour = "2-digit"; options.minute = "2-digit"; }
        return new Date(texte).toLocaleDateString("fr-FR", options);
    }

    function direCommentaire(texte, erreur) {
        commentaireStatut.textContent = texte || "";
        commentaireStatut.classList.toggle("erreur", !!erreur);
    }

    // ===== MENUS « ⋮ » =====
    let menuOuvert = null;
    function fermerMenu() {
        if (!menuOuvert) return;
        menuOuvert.menu.hidden = true;
        menuOuvert.declencheur.setAttribute("aria-expanded", "false");
        menuOuvert = null;
    }
    function basculerMenu(declencheur, menu) {
        const etaitOuvert = menuOuvert && menuOuvert.menu === menu;
        fermerMenu();
        if (!etaitOuvert) {
            menu.hidden = false;
            declencheur.setAttribute("aria-expanded", "true");
            menuOuvert = { menu: menu, declencheur: declencheur };
        }
    }
    document.addEventListener("click", function (e) {
        if (menuOuvert && !e.target.closest(".menu-zone")) fermerMenu();
    });
    document.addEventListener("keydown", function (e) {
        if (e.key === "Escape") fermerMenu();
    });

    function ligneMenu(nomIcone, libelle, danger, auClic) {
        const b = el("button", "menu-pop-ligne" + (danger ? " danger" : ""));
        b.type = "button";
        b.setAttribute("role", "menuitem");
        b.appendChild(icone(nomIcone));
        b.appendChild(document.createTextNode(libelle));
        b.addEventListener("click", function () { fermerMenu(); auClic(); });
        return b;
    }

    // ===== CHARGER LE SUJET =====
    async function chargerSujet() {
        try {
            const reponse = await fetch(API_URL + "/forum/posts/" + postId);
            const data = await reponse.json();
            if (!data.success) throw new Error(data.error);
            afficherSujet(data.data.post, data.data.commentaires);
        } catch (erreur) {
            ecranChargement.classList.add("cache");
            ecranErreur.classList.remove("cache");
            if (erreur && erreur.message) erreurMessage.textContent = erreur.message;
        }
    }

    // ===== AFFICHER LE SUJET =====
    function afficherSujet(post, commentaires) {
        sujetDomaine.textContent = post.domaine || "";
        sujetDomaine.hidden = !post.domaine;
        sujetTitre.textContent = post.titre;
        document.title = post.titre + " – Étudiants IT";

        sujetAvatar.replaceChildren(avatar(post, "moyen"));
        sujetAuteur.textContent = getNomComplet(post);
        sujetAuteurLien.href = "profil-public.html?id=" + (parseInt(post.user_id, 10) || 0);
        sujetDate.textContent = dateLongue(post.date, true);
        sujetContenu.textContent = post.contenu;

        // Menu du sujet : supprimer (auteur) ou signaler (autres, connectés)
        menuSujet.replaceChildren();
        if (user && post.user_id === user.id) {
            menuSujet.appendChild(ligneMenu("corbeille", "Supprimer le sujet", true, supprimerSujet));
        } else if (user) {
            menuSujet.appendChild(ligneMenu("drapeau", "Signaler ce sujet", false, function () { ouvrirSignalement("sujet", post.id); }));
        }
        menuZoneSujet.hidden = menuSujet.children.length === 0;
        if (!declencheurSujet.dataset.ecoute) {
            declencheurSujet.addEventListener("click", function (e) {
                e.stopPropagation();
                basculerMenu(declencheurSujet, menuSujet);
            });
            declencheurSujet.dataset.ecoute = "1";
        }

        afficherCommentaires(commentaires);

        if (token && user) {
            formCommentaire.classList.remove("cache");
            messageNonConnecte.classList.add("cache");
        } else {
            messageNonConnecte.classList.remove("cache");
            formCommentaire.classList.add("cache");
        }

        ecranChargement.classList.add("cache");
        ecranSujet.classList.remove("cache");
    }

    // ===== COMMENTAIRES =====
    function afficherCommentaires(commentaires) {
        nbCommentaires.textContent = commentaires.length;
        libelleReponses.textContent = commentaires.length === 1 ? "réponse" : "réponses";
        listeCommentaires.replaceChildren();

        if (commentaires.length === 0) {
            listeCommentaires.appendChild(el("p", "com-vide", "Aucune réponse pour l’instant. Sois le premier à aider."));
            return;
        }
        commentaires.forEach(function (com) { listeCommentaires.appendChild(creerLigneCommentaire(com)); });
    }

    function creerLigneCommentaire(com) {
        const ligne = el("article", "com-ligne");
        const entete = el("div", "com-entete");

        const auteur = el("a", "com-auteur");
        auteur.href = "profil-public.html?id=" + (parseInt(com.user_id, 10) || 0);
        auteur.appendChild(avatar(com, "petit"));
        const texteAuteur = el("span", "com-auteur-texte");
        texteAuteur.appendChild(el("span", "com-nom", getNomComplet(com)));
        texteAuteur.appendChild(el("span", "com-date", dateLongue(com.date, true)));
        auteur.appendChild(texteAuteur);
        entete.appendChild(auteur);

        const peutSupprimer = user && com.user_id === user.id;
        const peutSignaler = user && com.user_id !== user.id;
        if (peutSupprimer || peutSignaler) {
            const zone = el("div", "menu-zone");
            const declencheur = el("button", "btn-icone");
            declencheur.type = "button";
            declencheur.setAttribute("aria-label", "Plus d’actions sur cette réponse");
            declencheur.setAttribute("aria-haspopup", "menu");
            declencheur.setAttribute("aria-expanded", "false");
            declencheur.appendChild(icone("points-verticaux"));
            const menu = el("div", "menu-pop");
            menu.setAttribute("role", "menu");
            menu.hidden = true;
            if (peutSupprimer) menu.appendChild(ligneMenu("corbeille", "Supprimer la réponse", true, function () { supprimerCommentaire(com.id); }));
            if (peutSignaler) menu.appendChild(ligneMenu("drapeau", "Signaler cette réponse", false, function () { ouvrirSignalement("commentaire", com.id); }));
            declencheur.addEventListener("click", function (e) {
                e.stopPropagation();
                basculerMenu(declencheur, menu);
            });
            zone.appendChild(declencheur);
            zone.appendChild(menu);
            entete.appendChild(zone);
        }

        ligne.appendChild(entete);
        ligne.appendChild(el("p", "com-texte", com.contenu));
        return ligne;
    }

    // ===== AJOUTER UN COMMENTAIRE =====
    formCommentaire.addEventListener("submit", async function (e) {
        e.preventDefault();

        const contenu = commentaireContenu.value.trim();
        if (contenu.length < 2) { direCommentaire("Écris au moins 2 caractères.", true); return; }

        const btnSubmit = formCommentaire.querySelector('button[type="submit"]');
        btnSubmit.disabled = true;
        btnSubmit.textContent = "Publication…";
        direCommentaire("", false);

        try {
            const reponse = await fetch(API_URL + "/forum/posts/" + postId + "/commentaires", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "Authorization": "Bearer " + token
                },
                body: JSON.stringify({ contenu: contenu })
            });
            const data = await reponse.json();
            if (!data.success) throw new Error(data.error);

            commentaireContenu.value = "";
            chargerSujet();
        } catch (erreur) {
            direCommentaire("Impossible de publier : " + erreur.message, true);
        } finally {
            btnSubmit.disabled = false;
            btnSubmit.textContent = "Répondre";
        }
    });

    // ===== SUPPRIMER LE SUJET =====
    async function supprimerSujet() {
        if (!confirm("Supprimer ce sujet et toutes ses réponses ?")) return;
        try {
            const reponse = await fetch(API_URL + "/forum/posts/" + postId, {
                method: "DELETE",
                headers: { "Authorization": "Bearer " + token }
            });
            const data = await reponse.json();
            if (!data.success) throw new Error(data.error);
            window.location.href = "forum.html";
        } catch (erreur) {
            direCommentaire("Impossible de supprimer le sujet : " + erreur.message, true);
        }
    }

    // ===== SUPPRIMER UN COMMENTAIRE =====
    async function supprimerCommentaire(commentaireId) {
        if (!confirm("Supprimer cette réponse ?")) return;
        try {
            const reponse = await fetch(API_URL + "/forum/commentaires/" + commentaireId, {
                method: "DELETE",
                headers: { "Authorization": "Bearer " + token }
            });
            const data = await reponse.json();
            if (!data.success) throw new Error(data.error);
            chargerSujet();
        } catch (erreur) {
            direCommentaire("Impossible de supprimer la réponse : " + erreur.message, true);
        }
    }

    // ===== LANCEMENT =====
    chargerSujet();
});
