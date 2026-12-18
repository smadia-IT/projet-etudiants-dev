// ============================================
// PROFIL PUBLIC D'UN UTILISATEUR
// Le texte venant du serveur est inséré avec textContent (jamais en HTML).
// ============================================

document.addEventListener("DOMContentLoaded", function () {

    // ===== VÉRIFIER CONNEXION =====
    const token = localStorage.getItem("token");
    let user = null;
    try { user = JSON.parse(localStorage.getItem("user") || "null"); } catch (e) { user = null; }

    if (!token || !user) {
        window.location.href = "auth.html";
        return;
    }

    // ===== RÉCUPÉRER L'ID DEPUIS L'URL =====
    const params = new URLSearchParams(window.location.search);
    const userId = parseInt(params.get("id"), 10);

    if (!userId || userId === user.id) {
        // Pas d'ID, ou c'est moi : on va vers mon profil
        window.location.href = "profil.html";
        return;
    }

    // ===== RÉFÉRENCES DOM =====
    const ecranChargement = document.getElementById("ecran-chargement");
    const ecranErreur = document.getElementById("ecran-erreur");
    const ecranProfil = document.getElementById("ecran-profil");
    const erreurMessage = document.getElementById("erreur-message");

    const profilAvatar = document.getElementById("profil-avatar");
    const profilUsername = document.getElementById("profil-username");
    const profilDateInscription = document.getElementById("profil-date-inscription");
    const profilActions = document.getElementById("profil-actions");
    const zoneStatut = document.getElementById("pp-statut");

    const statAmis = document.getElementById("stat-amis");
    const statMessages = document.getElementById("stat-messages");
    const statPosts = document.getElementById("stat-posts");

    const listeAmisProfil = document.getElementById("liste-amis-profil");

    const headers = {
        "Content-Type": "application/json",
        "Authorization": "Bearer " + token
    };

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

    function bouton(classe, libelle, nomIcone, auClic) {
        const b = el("button", classe);
        b.type = "button";
        if (nomIcone) b.appendChild(icone(nomIcone));
        b.appendChild(document.createTextNode(libelle));
        b.addEventListener("click", auClic);
        return b;
    }

    function etatTexte(libelle, nomIcone) {
        const s = el("span", "pp-etat");
        if (nomIcone) s.appendChild(icone(nomIcone));
        s.appendChild(document.createTextNode(libelle));
        return s;
    }

    function avatar(u, taille) {
        const modele = document.createElement("template");
        modele.innerHTML = genererAvatarHTML(u, taille);
        return modele.content.firstElementChild;
    }

    function dire(texte, erreur) {
        zoneStatut.textContent = texte || "";
        zoneStatut.classList.toggle("erreur", !!erreur);
        zoneStatut.classList.toggle("ok", !!texte && !erreur);
    }

    // ===== MENU « ⋮ » (signaler) =====
    let menuOuvert = null;
    function fermerMenu() {
        if (!menuOuvert) return;
        menuOuvert.menu.hidden = true;
        menuOuvert.declencheur.setAttribute("aria-expanded", "false");
        menuOuvert = null;
    }
    document.addEventListener("click", function (e) {
        if (menuOuvert && !e.target.closest(".menu-zone")) fermerMenu();
    });
    document.addEventListener("keydown", function (e) {
        if (e.key === "Escape") fermerMenu();
    });

    function creerMenuSignaler(u) {
        const zone = el("div", "menu-zone");
        const declencheur = el("button", "btn-icone");
        declencheur.type = "button";
        declencheur.setAttribute("aria-label", "Plus d’actions");
        declencheur.setAttribute("aria-haspopup", "menu");
        declencheur.setAttribute("aria-expanded", "false");
        declencheur.appendChild(icone("points-verticaux"));

        const menu = el("div", "menu-pop");
        menu.setAttribute("role", "menu");
        menu.hidden = true;
        const signaler = el("button", "menu-pop-ligne");
        signaler.type = "button";
        signaler.setAttribute("role", "menuitem");
        signaler.appendChild(icone("drapeau"));
        signaler.appendChild(document.createTextNode("Signaler ce profil"));
        signaler.addEventListener("click", function () {
            fermerMenu();
            ouvrirSignalement("profil", u.id);
        });
        menu.appendChild(signaler);

        declencheur.addEventListener("click", function (e) {
            e.stopPropagation();
            const etaitOuvert = menuOuvert && menuOuvert.menu === menu;
            fermerMenu();
            if (!etaitOuvert) {
                menu.hidden = false;
                declencheur.setAttribute("aria-expanded", "true");
                menuOuvert = { menu: menu, declencheur: declencheur };
            }
        });

        zone.appendChild(declencheur);
        zone.appendChild(menu);
        return zone;
    }

    // ===== CHARGER LE PROFIL =====
    async function chargerProfil() {
        try {
            const reponse = await fetch(API_URL + "/utilisateurs/" + userId, { headers: headers });
            const data = await reponse.json();
            if (!data.success) throw new Error(data.error);
            afficherProfil(data.data);
        } catch (erreur) {
            ecranChargement.classList.add("cache");
            ecranErreur.classList.remove("cache");
            if (erreur && erreur.message) erreurMessage.textContent = erreur.message;
        }
    }

    // ===== AFFICHER LE PROFIL =====
    function afficherProfil(data) {
        const u = data.utilisateur;
        const stats = data.stats;
        const amitie = data.statut_amitie;
        const amis = data.amis || [];

        profilAvatar.replaceChildren(avatar(u, "grand"));
        profilUsername.textContent = getNomComplet(u);
        document.title = getNomComplet(u) + " – Étudiants IT";

        profilDateInscription.textContent = new Date(u.created_at).toLocaleDateString("fr-FR", {
            month: "long",
            year: "numeric"
        });

        statAmis.textContent = stats.nb_amis;
        statMessages.textContent = stats.nb_messages;
        statPosts.textContent = stats.nb_posts;

        afficherActions(u, amitie);

        listeAmisProfil.replaceChildren();
        if (amis.length === 0) {
            listeAmisProfil.appendChild(el("p", "pp-vide", "Aucun ami pour l’instant."));
        } else {
            amis.forEach(function (ami) {
                const ligne = el("a", "pp-ami");
                ligne.href = "profil-public.html?id=" + (parseInt(ami.id, 10) || 0);
                ligne.appendChild(avatar(ami, "petit"));
                ligne.appendChild(el("span", "pp-ami-nom", getNomComplet(ami)));
                listeAmisProfil.appendChild(ligne);
            });
        }

        ecranChargement.classList.add("cache");
        ecranProfil.classList.remove("cache");
    }

    // ===== ACTIONS =====
    function afficherActions(u, amitie) {
        profilActions.replaceChildren();

        profilActions.appendChild(bouton("btn-primaire", "Envoyer un message", "message", function () {
            window.location.href = "messages.html?user=" + u.id + "&username=" + encodeURIComponent(u.username);
        }));

        if (amitie.statut === "acceptee") {
            profilActions.appendChild(etatTexte("Vous êtes amis", "valider"));
        } else if (amitie.statut === "en_attente") {
            if (amitie.envoye_par_moi) {
                profilActions.appendChild(etatTexte("Demande envoyée", "horloge"));
            } else {
                profilActions.appendChild(bouton("btn-contour", "Accepter", null, function () { accepterDemande(amitie.amitie_id); }));
                profilActions.appendChild(bouton("btn-contour", "Refuser", null, function () { refuserDemande(amitie.amitie_id); }));
            }
        } else {
            profilActions.appendChild(bouton("btn-contour", "Ajouter en ami", "plus", function () { envoyerDemande(u.id); }));
        }

        if (user && u.id !== user.id) {
            profilActions.appendChild(creerMenuSignaler(u));
        }
    }

    async function appeler(chemin) {
        const reponse = await fetch(API_URL + chemin, { method: "POST", headers: headers });
        const data = await reponse.json();
        if (!data.success) throw new Error(data.error);
    }

    async function envoyerDemande(id) {
        try {
            await appeler("/amis/demande/" + id);
            chargerProfil().then(function () { dire("Demande envoyée.", false); });
        } catch (erreur) {
            dire("Impossible d’envoyer la demande : " + erreur.message, true);
        }
    }

    async function accepterDemande(amitieId) {
        try {
            await appeler("/amis/accepter/" + (parseInt(amitieId, 10) || 0));
            chargerProfil().then(function () { dire("Demande acceptée.", false); });
        } catch (erreur) {
            dire("Impossible d’accepter la demande : " + erreur.message, true);
        }
    }

    async function refuserDemande(amitieId) {
        try {
            await appeler("/amis/refuser/" + (parseInt(amitieId, 10) || 0));
            chargerProfil();
        } catch (erreur) {
            dire("Impossible de refuser la demande : " + erreur.message, true);
        }
    }

    // ===== LANCEMENT =====
    chargerProfil();
});
