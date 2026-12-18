// ============================================
// PAGE FORUM : liste des sujets, recherche, filtre, nouveau sujet
// Le texte venant du serveur est inséré avec textContent (jamais en HTML).
// ============================================

document.addEventListener("DOMContentLoaded", function () {

    const token = localStorage.getItem("token");
    let user = null;
    try { user = JSON.parse(localStorage.getItem("user") || "null"); } catch (e) { user = null; }
    const connecte = !!(token && user);

    // ===== RÉFÉRENCES DOM =====
    const btnNouveauSujetPc = document.getElementById("btn-nouveau-sujet");
    const modale = document.getElementById("modale-nouveau-sujet");
    const btnFermerModale = document.getElementById("btn-fermer-modale-sujet");
    const btnAnnulerSujet = document.getElementById("btn-annuler-sujet");
    const formNouveauSujet = document.getElementById("form-nouveau-sujet");
    const statutSujet = document.getElementById("sujet-statut");
    const champDomaine = document.getElementById("sujet-domaine");
    const zoneDomaines = document.getElementById("sujet-domaines");

    const listeSujets = document.getElementById("liste-sujets");
    const rechercheForum = document.getElementById("recherche-forum");
    const filtres = document.querySelectorAll("#forum-filtres .puce");

    const statPosts = document.getElementById("stat-posts");
    const statCommentaires = document.getElementById("stat-commentaires");
    const statMembres = document.getElementById("stat-membres");

    // ===== ÉTAT =====
    let domaineActif = "tous";
    let texteRecherche = "";
    let minuterieRecherche = null;
    let declencheurFeuille = null;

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

    function pluriel(n, mot) {
        return n + " " + mot + (n === 1 ? "" : "s");
    }

    // « il y a 2 h », « il y a 3 j », sinon la date
    function ilYa(dateTexte) {
        const date = new Date(dateTexte);
        const minutes = Math.floor((Date.now() - date.getTime()) / 60000);
        if (isNaN(minutes)) return "";
        if (minutes < 1) return "à l’instant";
        if (minutes < 60) return "il y a " + minutes + " min";
        const heures = Math.floor(minutes / 60);
        if (heures < 24) return "il y a " + heures + " h";
        const jours = Math.floor(heures / 24);
        if (jours < 7) return "il y a " + jours + " j";
        return date.toLocaleDateString("fr-FR", { day: "numeric", month: "short", year: "numeric" });
    }

    // ===== STATS =====
    async function chargerStats() {
        try {
            const reponse = await fetch(API_URL + "/forum/stats");
            const data = await reponse.json();
            if (!data.success) return;
            statPosts.textContent = pluriel(data.data.nb_posts, "sujet");
            statCommentaires.textContent = pluriel(data.data.nb_commentaires, "réponse");
            statMembres.textContent = pluriel(data.data.nb_utilisateurs, "membre");
        } catch (erreur) {
            console.error("Erreur stats :", erreur);
        }
    }

    // ===== ÉTATS (vide, erreur) =====
    function etat(nomIcone, titre, texte, bouton) {
        const bloc = el("div", "etat-vide");
        const rond = el("span", "etat-vide-icone");
        rond.appendChild(icone(nomIcone));
        bloc.appendChild(rond);
        bloc.appendChild(el("p", "etat-vide-titre", titre));
        bloc.appendChild(el("p", "etat-vide-texte", texte));
        if (bouton) bloc.appendChild(bouton);
        return bloc;
    }

    function boutonNouveauSujet() {
        if (connecte) {
            const b = el("button", "btn-primaire", "Nouveau sujet");
            b.type = "button";
            b.addEventListener("click", function () { ouvrirFeuille(b); });
            return b;
        }
        const a = el("a", "btn-primaire", "Se connecter");
        a.href = "auth.html";
        return a;
    }

    // ===== SUJETS =====
    async function chargerSujets() {
        try {
            let url = API_URL + "/forum/posts";
            const params = new URLSearchParams();
            if (domaineActif !== "tous") params.append("domaine", domaineActif);
            if (texteRecherche) params.append("recherche", texteRecherche);
            if (params.toString()) url += "?" + params.toString();

            const reponse = await fetch(url);
            const data = await reponse.json();
            if (!data.success) throw new Error(data.error);

            listeSujets.replaceChildren();

            if (data.count === 0) {
                const filtre = domaineActif !== "tous" || texteRecherche;
                if (filtre) {
                    listeSujets.appendChild(etat("chercher", "Aucun sujet trouvé", "Essaie un autre mot ou un autre domaine."));
                } else {
                    listeSujets.appendChild(etat(
                        "forum",
                        "Aucun sujet pour l’instant",
                        connecte ? "Pose la première question et lance la discussion." : "Connecte-toi pour poser la première question.",
                        boutonNouveauSujet()
                    ));
                }
                return;
            }

            data.data.forEach(function (post) { listeSujets.appendChild(creerLigneSujet(post)); });
        } catch (erreur) {
            console.error("Erreur chargement sujets :", erreur);
            listeSujets.replaceChildren(etat("alerte", "Impossible de charger le forum", "Vérifie ta connexion, puis réessaie."));
        }
    }

    function creerLigneSujet(post) {
        const ligne = el("a", "forum-sujet");
        ligne.href = "sujet.html?id=" + (parseInt(post.id, 10) || 0);

        if (post.domaine) ligne.appendChild(el("span", "tag", post.domaine));
        ligne.appendChild(el("h3", "forum-sujet-titre", post.titre));
        if (post.apercu) ligne.appendChild(el("p", "forum-sujet-apercu", post.apercu));

        const meta = el("p", "forum-sujet-meta");
        meta.appendChild(el("span", "", getNomComplet(post) + " · " + ilYa(post.date)));
        const nb = parseInt(post.nb_commentaires, 10) || 0;
        const reponses = el("span", "forum-sujet-reponses");
        reponses.appendChild(icone("message"));
        reponses.appendChild(document.createTextNode(pluriel(nb, "réponse")));
        meta.appendChild(reponses);
        ligne.appendChild(meta);

        return ligne;
    }

    // ===== FILTRES =====
    filtres.forEach(function (btn) {
        btn.addEventListener("click", function () {
            filtres.forEach(function (b) {
                const actif = b === btn;
                b.classList.toggle("actif", actif);
                b.setAttribute("aria-pressed", actif ? "true" : "false");
            });
            domaineActif = btn.dataset.domaine;
            chargerSujets();
        });
    });

    // ===== RECHERCHE =====
    rechercheForum.addEventListener("input", function () {
        texteRecherche = rechercheForum.value.trim();
        clearTimeout(minuterieRecherche);
        minuterieRecherche = setTimeout(chargerSujets, 300);
    });

    // ===== FEUILLE « NOUVEAU SUJET » =====
    function ouvrirFeuille(source) {
        if (!connecte) { window.location.href = "auth.html"; return; }
        declencheurFeuille = source || document.activeElement;
        statutSujet.textContent = "";
        modale.classList.remove("cache");
        document.getElementById("sujet-titre").focus();
    }

    function fermerFeuille() {
        modale.classList.add("cache");
        formNouveauSujet.reset();
        champDomaine.value = "";
        zoneDomaines.querySelectorAll(".puce").forEach(function (p) {
            p.classList.remove("actif");
            p.setAttribute("aria-pressed", "false");
        });
        statutSujet.textContent = "";
        statutSujet.classList.remove("erreur");
        if (declencheurFeuille && typeof declencheurFeuille.focus === "function") declencheurFeuille.focus();
    }

    // Bouton dans l'en-tête (téléphone) et bouton dans la page (ordinateur)
    if (connecte) {
        btnNouveauSujetPc.classList.remove("cache");
        btnNouveauSujetPc.addEventListener("click", function () { ouvrirFeuille(btnNouveauSujetPc); });
        if (window.NAVIGATION && typeof NAVIGATION.ajouterAction === "function") {
            NAVIGATION.ajouterAction("crayon-carre", "Nouveau sujet", function (e) { ouvrirFeuille(e.currentTarget); });
        }
    }

    zoneDomaines.querySelectorAll(".puce").forEach(function (puce) {
        puce.addEventListener("click", function () {
            champDomaine.value = puce.dataset.valeur;
            zoneDomaines.querySelectorAll(".puce").forEach(function (p) {
                const actif = p === puce;
                p.classList.toggle("actif", actif);
                p.setAttribute("aria-pressed", actif ? "true" : "false");
            });
        });
    });

    btnFermerModale.addEventListener("click", fermerFeuille);
    btnAnnulerSujet.addEventListener("click", fermerFeuille);
    modale.addEventListener("click", function (e) { if (e.target === modale) fermerFeuille(); });
    document.addEventListener("keydown", function (e) {
        if (e.key === "Escape" && !modale.classList.contains("cache")) fermerFeuille();
    });

    function direStatut(texte, erreur) {
        statutSujet.textContent = texte;
        statutSujet.classList.toggle("erreur", !!erreur);
    }

    // ===== CRÉATION D'UN SUJET =====
    formNouveauSujet.addEventListener("submit", async function (e) {
        e.preventDefault();

        const titre = document.getElementById("sujet-titre").value.trim();
        const domaine = champDomaine.value;
        const contenu = document.getElementById("sujet-contenu").value.trim();

        if (titre.length < 5) { direStatut("Le titre doit faire au moins 5 caractères.", true); return; }
        if (!domaine) { direStatut("Choisis un domaine.", true); return; }
        if (contenu.length < 10) { direStatut("Ta question doit faire au moins 10 caractères.", true); return; }

        const btnSubmit = formNouveauSujet.querySelector('button[type="submit"]');
        btnSubmit.disabled = true;
        btnSubmit.textContent = "Publication…";
        direStatut("", false);

        try {
            const reponse = await fetch(API_URL + "/forum/posts", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "Authorization": "Bearer " + token
                },
                body: JSON.stringify({ titre: titre, contenu: contenu, domaine: domaine })
            });
            const data = await reponse.json();
            if (!data.success) throw new Error(data.error);

            window.location.href = "sujet.html?id=" + data.data.id;
        } catch (erreur) {
            direStatut("Impossible de publier : " + erreur.message, true);
            btnSubmit.disabled = false;
            btnSubmit.textContent = "Publier";
        }
    });

    // ===== CHARGEMENT INITIAL =====
    chargerStats();
    chargerSujets();
});
