// ============================================
// SIGNALEMENT DE CONTENU
// Messages, sujets du forum, commentaires et profils.
// Utilisation : ouvrirSignalement("message", 12);
// ============================================

(function () {
    const MOTIFS = [
        "Spam ou publicité",
        "Insultes ou harcèlement",
        "Contenu inapproprié",
        "Fausse information",
        "Autre"
    ];

    const NOMS = {
        message: "ce message",
        sujet: "ce sujet",
        commentaire: "ce commentaire",
        profil: "ce profil"
    };

    let fond = null;
    let elementAvantOuverture = null;

    function fermer() {
        if (!fond) return;
        document.removeEventListener("keydown", surTouche);
        fond.remove();
        fond = null;
        if (elementAvantOuverture && elementAvantOuverture.focus) {
            elementAvantOuverture.focus();
        }
    }

    function surTouche(e) {
        if (e.key === "Escape") fermer();
    }

    function creer(balise, classe, texte) {
        const el = document.createElement(balise);
        if (classe) el.className = classe;
        if (texte !== undefined) el.textContent = texte;
        return el;
    }

    // Icône du site (voir css/icones.css) : <i class="ico ico-nom">
    function icone(nom) {
        const i = document.createElement("i");
        i.className = "ico ico-" + nom;
        i.setAttribute("aria-hidden", "true");
        return i;
    }

    // Élément contenant une icône suivie d'un texte
    function creerAvecIcone(balise, classe, nomIcone, texte) {
        const el = creer(balise, classe);
        el.appendChild(icone(nomIcone));
        el.appendChild(document.createTextNode(texte));
        return el;
    }

    window.ouvrirSignalement = function (type, cibleId) {
        const token = localStorage.getItem("token");
        if (!token) {
            alert("Connecte-toi pour signaler un contenu.");
            return;
        }
        if (!NOMS[type]) return;
        if (fond) fermer();

        elementAvantOuverture = document.activeElement;
        const nom = NOMS[type];

        // ----- Fenêtre -----
        fond = creer("div", "modale-overlay");
        fond.setAttribute("role", "dialog");
        fond.setAttribute("aria-modal", "true");
        fond.setAttribute("aria-labelledby", "signalement-titre");
        fond.addEventListener("click", function (e) {
            if (e.target === fond) fermer();
        });

        const boite = creer("div", "modale");
        fond.appendChild(boite);

        const entete = creer("div", "modale-entete");
        const titre = creerAvecIcone("h3", "modale-titre", "drapeau", "Signaler " + nom);
        titre.id = "signalement-titre";
        const btnX = creer("button", "btn-fermer-modale");
        btnX.appendChild(icone("fermer"));
        btnX.type = "button";
        btnX.setAttribute("aria-label", "Fermer");
        btnX.addEventListener("click", fermer);
        entete.appendChild(titre);
        entete.appendChild(btnX);
        boite.appendChild(entete);

        const contenu = creer("div", "signalement-contenu");
        boite.appendChild(contenu);

        // ----- Formulaire -----
        const aide = creer("p", "modale-hint", "Pourquoi signales-tu " + nom + " ? L'équipe l'examinera. L'auteur ne saura pas que c'est toi.");
        contenu.appendChild(aide);

        const liste = creer("div", "signalement-motifs");
        MOTIFS.forEach(function (motif, i) {
            const etiquette = creer("label", "signalement-motif");
            const radio = document.createElement("input");
            radio.type = "radio";
            radio.name = "signalement-motif";
            radio.value = motif;
            radio.id = "signalement-motif-" + i;
            etiquette.appendChild(radio);
            etiquette.appendChild(creer("span", "", motif));
            liste.appendChild(etiquette);
        });
        contenu.appendChild(liste);

        const precision = document.createElement("textarea");
        precision.className = "signalement-precision";
        precision.maxLength = 150;
        precision.rows = 2;
        precision.placeholder = "Précision (facultatif)";
        contenu.appendChild(precision);

        const erreur = creer("p", "signalement-erreur cache");
        erreur.setAttribute("role", "alert");
        contenu.appendChild(erreur);

        const actions = creer("div", "signalement-actions");
        const btnAnnuler = creer("button", "btn-secondaire", "Annuler");
        btnAnnuler.type = "button";
        btnAnnuler.addEventListener("click", fermer);
        const btnEnvoyer = creer("button", "btn-primaire", "Signaler");
        btnEnvoyer.type = "button";
        btnEnvoyer.disabled = true;
        actions.appendChild(btnAnnuler);
        actions.appendChild(btnEnvoyer);
        contenu.appendChild(actions);

        liste.addEventListener("change", function () {
            btnEnvoyer.disabled = false;
        });

        // ----- Envoi -----
        function afficherResultat(message, reussi) {
            contenu.innerHTML = "";
            contenu.appendChild(creerAvecIcone("p", "signalement-merci", reussi ? "valide-rond" : "info", message));
            const btnOk = creer("button", "btn-primaire", "Fermer");
            btnOk.type = "button";
            btnOk.addEventListener("click", fermer);
            contenu.appendChild(btnOk);
            btnOk.focus();
        }

        btnEnvoyer.addEventListener("click", async function () {
            const choisi = liste.querySelector("input:checked");
            if (!choisi) return;

            let motif = choisi.value;
            const detail = precision.value.trim();
            if (detail) motif += " — " + detail;

            btnEnvoyer.disabled = true;
            btnEnvoyer.textContent = "Envoi…";
            erreur.classList.add("cache");

            try {
                const reponse = await fetch(`${API_URL}/auth/signaler`, {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                        "Authorization": `Bearer ${token}`
                    },
                    body: JSON.stringify({ type: type, cible_id: Number(cibleId), motif: motif })
                });
                const data = await reponse.json();
                if (!data.success) throw new Error(data.error || "Erreur");
                afficherResultat(data.deja ? data.message : "Merci. Le signalement a été envoyé, l'équipe va l'examiner.", !data.deja);
            } catch (e) {
                erreur.textContent = "";
                erreur.appendChild(icone("alerte"));
                erreur.appendChild(document.createTextNode(e.message === "Failed to fetch"
                    ? "Pas de connexion au serveur. Réessaie dans un instant."
                    : e.message));
                erreur.classList.remove("cache");
                btnEnvoyer.disabled = false;
                btnEnvoyer.textContent = "Signaler";
            }
        });

        document.body.appendChild(fond);
        document.addEventListener("keydown", surTouche);
        const premier = liste.querySelector("input");
        if (premier) premier.focus();
    };
})();
