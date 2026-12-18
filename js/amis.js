// ============================================
// PAGE AMIS : liste, demandes, découverte
// Tout le texte venant du serveur est inséré avec textContent (jamais en HTML).
// ============================================

document.addEventListener("DOMContentLoaded", function () {

    // ===== VÉRIFIER LA CONNEXION =====
    const token = localStorage.getItem("token");
    let user = null;
    try { user = JSON.parse(localStorage.getItem("user") || "null"); } catch (e) { user = null; }

    const ecranNonConnecte = document.getElementById("ecran-non-connecte");
    const ecranPrincipal = document.getElementById("ecran-principal");

    if (!token || !user) {
        ecranNonConnecte.classList.remove("cache");
        return;
    }
    ecranPrincipal.classList.remove("cache");

    const headers = {
        "Content-Type": "application/json",
        "Authorization": "Bearer " + token
    };

    // ===== RÉFÉRENCES DOM =====
    const listeAmis = document.getElementById("liste-amis");
    const listeDemandesRecues = document.getElementById("liste-demandes-recues");
    const listeDemandesEnvoyees = document.getElementById("liste-demandes-envoyees");
    const listeUtilisateurs = document.getElementById("liste-utilisateurs");
    const rechercheUtilisateur = document.getElementById("recherche-utilisateur");
    const compteurAmis = document.getElementById("compteur-amis");
    const compteurDemandes = document.getElementById("compteur-demandes");
    const zoneStatut = document.getElementById("amis-statut");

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

    // L'avatar vient d'avatar-utils.js, qui protège déjà le texte
    function avatar(u) {
        const modele = document.createElement("template");
        modele.innerHTML = genererAvatarHTML(u, "moyen");
        return modele.content.firstElementChild;
    }

    function nomAffiche(u) {
        return (u.prenom && u.nom) ? u.prenom + " " + u.nom : (u.username || "");
    }

    let minuterieStatut = null;
    function dire(texte, erreur) {
        zoneStatut.textContent = texte || "";
        zoneStatut.classList.toggle("erreur", !!erreur);
        clearTimeout(minuterieStatut);
        if (texte) minuterieStatut = setTimeout(function () { zoneStatut.textContent = ""; }, 5000);
    }

    function messageVide(parent, texte) {
        parent.replaceChildren();
        parent.appendChild(el("p", "amis-vide", texte));
    }

    // ===== MENU « ⋮ » D'UNE LIGNE =====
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

    function creerMenuAmi(u, idSur) {
        const zone = el("div", "menu-zone");
        const declencheur = el("button", "btn-icone");
        declencheur.type = "button";
        declencheur.setAttribute("aria-label", "Plus d’actions pour " + nomAffiche(u));
        declencheur.setAttribute("aria-haspopup", "menu");
        declencheur.setAttribute("aria-expanded", "false");
        declencheur.appendChild(icone("points-verticaux"));

        const menu = el("div", "menu-pop");
        menu.setAttribute("role", "menu");
        menu.hidden = true;

        const voir = el("a", "menu-pop-ligne");
        voir.href = "profil-public.html?id=" + idSur;
        voir.setAttribute("role", "menuitem");
        voir.appendChild(icone("utilisateur"));
        voir.appendChild(document.createTextNode("Voir le profil"));
        menu.appendChild(voir);

        const retirer = el("button", "menu-pop-ligne danger");
        retirer.type = "button";
        retirer.setAttribute("role", "menuitem");
        retirer.appendChild(icone("corbeille"));
        retirer.appendChild(document.createTextNode("Retirer cet ami"));
        retirer.addEventListener("click", function () {
            fermerMenu();
            retirerAmi(parseInt(u.amitie_id, 10) || 0);
        });
        menu.appendChild(retirer);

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

    // ===== UNE LIGNE DE PERSONNE =====
    function creerLigne(u, type) {
        const idSur = parseInt(u.id, 10) || 0;
        const nom = nomAffiche(u);
        const ligne = el("div", "amis-ligne");

        const lienAvatar = el("a", "amis-avatar-lien");
        lienAvatar.href = "profil-public.html?id=" + idSur;
        lienAvatar.setAttribute("aria-label", "Profil de " + nom);
        lienAvatar.appendChild(avatar(u));
        ligne.appendChild(lienAvatar);

        const corps = el("div", "amis-corps");
        const lienNom = el("a", "amis-nom", nom);
        lienNom.href = "profil-public.html?id=" + idSur;
        corps.appendChild(lienNom);
        ligne.appendChild(corps);

        // Actions sous le nom (demandes, découverte) ou à droite (amis)
        const sous = el("div", "amis-actions");
        let aDesActions = false;

        if (type === "ami") {
            const droite = el("div", "amis-actions-droite");
            droite.appendChild(bouton("btn-primaire", "Message", "message", function () {
                ouvrirMessagerie(idSur, nom);
            }));
            droite.appendChild(creerMenuAmi(u, idSur));
            ligne.appendChild(droite);
        } else if (type === "demande-recue") {
            sous.appendChild(bouton("btn-primaire", "Accepter", null, function () { accepterDemande(u.amitie_id); }));
            sous.appendChild(bouton("btn-contour", "Refuser", null, function () { refuserDemande(u.amitie_id); }));
            aDesActions = true;
        } else if (type === "demande-envoyee") {
            ligne.appendChild(el("span", "amis-etat", "En attente"));
        } else if (type === "decouvrir") {
            if (u.statutAmitie === "acceptee") {
                ligne.appendChild(el("span", "amis-etat", "Déjà amis"));
            } else if (u.statutAmitie === "en_attente") {
                if (u.envoyeParMoi) {
                    ligne.appendChild(el("span", "amis-etat", "En attente"));
                } else {
                    sous.appendChild(bouton("btn-primaire", "Accepter", null, function () { accepterDemande(u.amitieId); }));
                    sous.appendChild(bouton("btn-contour", "Refuser", null, function () { refuserDemande(u.amitieId); }));
                    aDesActions = true;
                }
            } else {
                ligne.appendChild(bouton("btn-contour", "Ajouter", "plus", function () { envoyerDemande(idSur); }));
            }
        }

        if (aDesActions) corps.appendChild(sous);
        return ligne;
    }

    // ===== ONGLETS =====
    const onglets = document.querySelectorAll(".onglets .onglet");
    onglets.forEach(function (onglet) {
        onglet.addEventListener("click", function () {
            const cible = onglet.dataset.onglet;
            onglets.forEach(function (o) {
                const actif = o === onglet;
                o.classList.toggle("actif", actif);
                o.setAttribute("aria-selected", actif ? "true" : "false");
            });
            document.querySelectorAll(".amis-volet").forEach(function (c) { c.classList.add("cache"); });
            document.getElementById("onglet-" + cible).classList.remove("cache");
            fermerMenu();
        });
    });

    // ===== CHARGEMENTS =====
    async function appeler(chemin, options) {
        const reponse = await fetch(API_URL + chemin, Object.assign({ headers: headers }, options || {}));
        const data = await reponse.json();
        if (!data.success) throw new Error(data.error || "Erreur du serveur");
        return data;
    }

    async function chargerMesAmis() {
        try {
            const data = await appeler("/amis");
            compteurAmis.textContent = data.count;
            if (data.count === 0) {
                messageVide(listeAmis, "Tu n’as pas encore d’amis. Va dans l’onglet Découvrir pour en trouver.");
                return;
            }
            listeAmis.replaceChildren();
            data.data.forEach(function (ami) { listeAmis.appendChild(creerLigne(ami, "ami")); });
        } catch (erreur) {
            console.error("Erreur chargement amis :", erreur);
            messageVide(listeAmis, "Impossible de charger tes amis pour le moment.");
        }
    }

    async function chargerDemandesRecues() {
        try {
            const data = await appeler("/amis/demandes");
            compteurDemandes.textContent = data.count;
            if (data.count === 0) {
                messageVide(listeDemandesRecues, "Aucune demande en attente.");
                return;
            }
            listeDemandesRecues.replaceChildren();
            data.data.forEach(function (d) {
                listeDemandesRecues.appendChild(creerLigne(
                    { id: d.user_id, username: d.username, email: d.email, prenom: d.prenom, nom: d.nom, avatar_url: d.avatar_url, amitie_id: d.amitie_id },
                    "demande-recue"
                ));
            });
        } catch (erreur) {
            console.error("Erreur chargement demandes :", erreur);
        }
    }

    async function chargerDemandesEnvoyees() {
        try {
            const data = await appeler("/amis/envoyees");
            if (data.count === 0) {
                messageVide(listeDemandesEnvoyees, "Aucune demande envoyée en attente.");
                return;
            }
            listeDemandesEnvoyees.replaceChildren();
            data.data.forEach(function (d) {
                listeDemandesEnvoyees.appendChild(creerLigne(
                    { id: d.user_id, username: d.username, prenom: d.prenom, nom: d.nom, avatar_url: d.avatar_url, amitie_id: d.amitie_id },
                    "demande-envoyee"
                ));
            });
        } catch (erreur) {
            console.error("Erreur chargement demandes envoyées :", erreur);
        }
    }

    async function chargerUtilisateurs(recherche) {
        try {
            const chemin = recherche
                ? "/utilisateurs/recherche/" + encodeURIComponent(recherche)
                : "/utilisateurs";
            const data = await appeler(chemin);
            if (data.count === 0) {
                messageVide(listeUtilisateurs, recherche ? "Aucun étudiant trouvé." : "Aucun autre étudiant inscrit pour l’instant.");
                return;
            }
            listeUtilisateurs.replaceChildren();
            data.data.forEach(function (u) { listeUtilisateurs.appendChild(creerLigne(u, "decouvrir")); });
        } catch (erreur) {
            console.error("Erreur chargement utilisateurs :", erreur);
            messageVide(listeUtilisateurs, "Impossible de charger la liste pour le moment.");
        }
    }

    // ===== ACTIONS =====
    async function retirerAmi(amitieId) {
        if (!confirm("Retirer cet ami ?")) return;
        try {
            await appeler("/amis/" + amitieId, { method: "DELETE" });
            chargerMesAmis();
        } catch (erreur) {
            dire("Impossible de retirer cet ami : " + erreur.message, true);
        }
    }

    async function accepterDemande(amitieId) {
        try {
            await appeler("/amis/accepter/" + (parseInt(amitieId, 10) || 0), { method: "POST" });
            chargerDemandesRecues();
            chargerMesAmis();
            chargerUtilisateurs(rechercheUtilisateur.value.trim());
        } catch (erreur) {
            dire("Impossible d’accepter la demande : " + erreur.message, true);
        }
    }

    async function refuserDemande(amitieId) {
        if (!confirm("Refuser cette demande ?")) return;
        try {
            await appeler("/amis/refuser/" + (parseInt(amitieId, 10) || 0), { method: "POST" });
            chargerDemandesRecues();
            chargerUtilisateurs(rechercheUtilisateur.value.trim());
        } catch (erreur) {
            dire("Impossible de refuser la demande : " + erreur.message, true);
        }
    }

    async function envoyerDemande(userId) {
        try {
            await appeler("/amis/demande/" + userId, { method: "POST" });
            chargerUtilisateurs(rechercheUtilisateur.value.trim());
            chargerDemandesEnvoyees();
        } catch (erreur) {
            dire("Impossible d’envoyer la demande : " + erreur.message, true);
        }
    }

    function ouvrirMessagerie(userId, nom) {
        window.location.href = "messages.html?user=" + userId + "&username=" + encodeURIComponent(nom);
    }

    // ===== RECHERCHE (on attend 300 ms après la dernière frappe) =====
    let minuterieRecherche = null;
    rechercheUtilisateur.addEventListener("input", function () {
        const texte = rechercheUtilisateur.value.trim();
        clearTimeout(minuterieRecherche);
        minuterieRecherche = setTimeout(function () { chargerUtilisateurs(texte); }, 300);
    });

    // ===== CHARGEMENT INITIAL =====
    chargerMesAmis();
    chargerDemandesRecues();
    chargerDemandesEnvoyees();
    chargerUtilisateurs("");
});
