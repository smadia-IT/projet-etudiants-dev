// ============================================
// ACCUEIL
// Date + salutation, cours à suivre, mot du jour, coffre du jour, explorer.
// Visiteur : à la place de la salutation, une phrase d'accueil et deux boutons.
// ============================================
document.addEventListener("DOMContentLoaded", function () {
    "use strict";

    // ---------- Qui est là ? ----------
    let user = null;
    try { user = JSON.parse(localStorage.getItem("user") || "null"); } catch (e) { user = null; }
    const token = localStorage.getItem("token");
    const connecte = !!(user && token);

    function el(balise, classe, texte) {
        const e = document.createElement(balise);
        if (classe) e.className = classe;
        if (texte !== undefined) e.textContent = texte;
        return e;
    }
    function icone(nom) {
        const i = document.createElement("i");
        i.className = "ico ico-" + nom;
        i.setAttribute("aria-hidden", "true");
        return i;
    }
    function lireJson(cle, defaut) {
        try {
            const v = localStorage.getItem(cle);
            return v ? JSON.parse(v) : defaut;
        } catch (e) { return defaut; }
    }
    // Apostrophe typographique, comme sur les maquettes (l'informatique → l’informatique)
    function typo(t) { return String(t || "").replace(/'/g, "\u2019"); }
    function majuscule(t) { return t ? t.charAt(0).toUpperCase() + t.slice(1) : t; }
    // Les anciens messages du serveur contiennent des emoji : on les retire à l'affichage
    function sansEmoji(t) {
        return String(t || "").replace(/[\u{1F000}-\u{1FFFF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}\u{FE0F}\u{200D}]/gu, "").replace(/\s+/g, " ").trim();
    }

    // ---------- Date et salutation ----------
    const zoneDate = document.getElementById("accueil-date");
    const zoneSalut = document.getElementById("accueil-salut");
    if (connecte) {
        zoneDate.textContent = majuscule(new Date().toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" }));
        const prenom = user.prenom || user.username || "";
        zoneSalut.textContent = prenom ? "Bonjour, " + majuscule(prenom) : "Bonjour";
    } else {
        zoneDate.classList.add("cache");
        zoneSalut.textContent = typo("Apprends l'informatique, gratuitement.");
        document.getElementById("accueil-visiteur").classList.remove("cache");
    }

    // ---------- Cours à suivre ----------
    const CLE_PROGRES = "coursProgression";
    const CLE_DERNIER = "coursDernier";

    function afficherCours(domaines) {
        const progres = lireJson(CLE_PROGRES, {});
        const fait = function (d, n) {
            const r = progres[d.id + "/" + n.id];
            return !!(r && typeof r.score === "number");
        };
        const dernier = lireJson(CLE_DERNIER, null);

        // Domaine à proposer : celui de la dernière leçon s'il reste des notions,
        // sinon le premier domaine qui n'est pas terminé
        let choisi = null;
        if (typeof dernier === "string" && dernier.indexOf("/") > 0) {
            const idDomaine = dernier.split("/")[0];
            const d = domaines.find(x => x.id === idDomaine);
            if (d && d.notions.some(n => !fait(d, n))) choisi = d;
        }
        if (!choisi) choisi = domaines.find(d => d.notions.some(n => !fait(d, n))) || null;

        const titre = document.getElementById("cours-titre");
        const meta = document.getElementById("cours-meta");
        const barre = document.getElementById("cours-barre");
        const jauge = document.getElementById("cours-progression");
        const cta = document.getElementById("cours-cta");

        if (!choisi) {
            titre.textContent = "Tous les cours sont terminés";
            meta.textContent = "";
            meta.appendChild(el("span", "", "Bravo, tu as fini les " + domaines.length + " domaines."));
            barre.style.width = "100%";
            jauge.setAttribute("aria-valuenow", "100");
            cta.textContent = "Revoir les cours";
            cta.href = "cours.html";
            return;
        }

        const total = choisi.notions.length;
        const faites = choisi.notions.filter(n => fait(choisi, n)).length;
        const restantes = choisi.notions.filter(n => !fait(choisi, n));
        const minutes = restantes.reduce((s, n) => s + (n.duree || 0), 0);

        titre.textContent = typo(choisi.titre);
        meta.textContent = "";
        const m1 = el("span", "accueil-meta-item");
        m1.appendChild(icone("couches"));
        m1.appendChild(document.createTextNode(faites > 0 ? faites + " sur " + total + " notions" : total + " notions"));
        const m2 = el("span", "accueil-meta-item");
        m2.appendChild(icone("horloge"));
        m2.appendChild(document.createTextNode(minutes + " min"));
        meta.appendChild(m1);
        meta.appendChild(m2);

        const pourcent = Math.round((faites / total) * 100);
        barre.style.width = pourcent + "%";
        jauge.setAttribute("aria-valuenow", String(pourcent));

        // Prochaine notion : la première non faite après la dernière ouverte, sinon la première non faite
        let prochaine = restantes[0];
        if (typeof dernier === "string" && dernier.indexOf(choisi.id + "/") === 0) {
            const idDernier = dernier.split("/")[1];
            const position = choisi.notions.findIndex(n => n.id === idDernier);
            const apres = choisi.notions.slice(position + 1).find(n => !fait(choisi, n));
            if (apres) prochaine = apres;
        }
        cta.textContent = faites > 0 ? "Continuer le cours" : "Commencer le cours";
        cta.href = "cours.html#/" + choisi.id + "/" + prochaine.id;
    }

    // ---------- Chiffres pour les visiteurs ----------
    function afficherChiffres(nbDomaines, nbNotions, nbMots) {
        const zone = document.getElementById("accueil-chiffres");
        if (!zone) return;
        zone.textContent = "";
        [[nbDomaines, "Domaines"], [nbNotions, "Notions"], [nbMots, "Mots"]].forEach(function (c) {
            if (!c[0]) return;
            const bloc = el("div", "chiffre");
            bloc.appendChild(el("dd", "chiffre-valeur", String(c[0])));
            bloc.appendChild(el("dt", "chiffre-label", c[1]));
            zone.appendChild(bloc);
        });
    }

    let nbDomaines = 0, nbNotions = 0, nbMots = 0;

    fetch("data/cours/index.json")
        .then(r => r.json())
        .then(function (donnees) {
            const domaines = donnees.domaines || [];
            nbDomaines = domaines.length;
            nbNotions = domaines.reduce((s, d) => s + d.notions.length, 0);
            afficherCours(domaines);
            if (!connecte) afficherChiffres(nbDomaines, nbNotions, nbMots);
        })
        .catch(function (erreur) {
            console.error("Erreur cours :", erreur);
            document.getElementById("accueil-cours").classList.add("cache");
        });

    // ---------- Mot du jour ----------
    const contenuMotJour = document.getElementById("contenu-mot-jour");

    fetch("data/dictionnaire.json")
        .then(r => r.json())
        .then(function (mots) {
            nbMots = mots.length;
            if (!connecte && nbDomaines) afficherChiffres(nbDomaines, nbNotions, nbMots);
            afficherMotDuJour(mots);
        })
        .catch(function (erreur) {
            console.error("Erreur dictionnaire :", erreur);
            document.getElementById("mot-du-jour").classList.add("cache");
        });

    function afficherMotDuJour(mots) {
        const aujourdhui = new Date();
        const debutAnnee = new Date(aujourdhui.getFullYear(), 0, 0);
        const numeroJour = Math.floor((aujourdhui - debutAnnee) / (1000 * 60 * 60 * 24));
        const mot = mots[numeroJour % mots.length];
        const dansRevision = typeof estDansListeRevision === "function" && estDansListeRevision(mot.mot);

        contenuMotJour.textContent = "";
        contenuMotJour.appendChild(el("h3", "mot-titre", typo(mot.mot)));
        contenuMotJour.appendChild(el("p", "mot-domaine", typo(String(mot.domaine || "").toLowerCase())));
        contenuMotJour.appendChild(el("p", "mot-definition", typo(mot.definition)));

        const bouton = el("button", "btn-lien");
        bouton.type = "button";
        bouton.id = "btn-reviser-mot-jour";
        if (dansRevision) bouton.appendChild(icone("valider"));
        bouton.appendChild(document.createTextNode(dansRevision ? "Dans ma révision" : "Réviser ce mot"));
        bouton.addEventListener("click", function () {
            if (typeof estDansListeRevision !== "function") return;
            if (estDansListeRevision(mot.mot)) retirerMotRevision(mot.mot);
            else ajouterMotRevision(mot.mot);
            afficherMotDuJour(mots);
        });
        contenuMotJour.appendChild(bouton);
    }

    // ---------- Coffre du jour (compte connecté) ----------
    if (connecte) initCoffre();

    function initCoffre() {
        const section = document.getElementById("coffre-quotidien");
        const titre = document.getElementById("coffre-titre");
        const jours = document.getElementById("coffre-jours");
        const note = document.getElementById("coffre-streak");
        const btnOuvrir = document.getElementById("btn-ouvrir-coffre");
        const modale = document.getElementById("modale-coffre");
        const modaleTitre = document.getElementById("coffre-recompense-titre");
        const modaleContenu = document.getElementById("coffre-recompense-contenu");
        const btnFermer = document.getElementById("btn-fermer-coffre");
        if (!section || !btnOuvrir) return;

        let peutOuvrir = false;

        function dessinerJours(remplis) {
            jours.textContent = "";
            for (let i = 0; i < 7; i++) {
                jours.appendChild(el("span", "coffre-jour" + (i < remplis ? " fait" : "")));
            }
        }

        async function chargerStatut() {
            try {
                const reponse = await fetch(`${API_URL}/coffres/statut`, { headers: { "Authorization": `Bearer ${token}` } });
                const data = await reponse.json();
                if (!data.success) return;

                section.classList.remove("cache");
                peutOuvrir = !!data.peut_ouvrir;

                if (peutOuvrir) {
                    titre.textContent = data.prochain_jour === 7 ? "Coffre du jour, jour 7" : "Coffre du jour";
                    dessinerJours(data.prochain_jour);
                    btnOuvrir.textContent = "Ouvrir";
                    btnOuvrir.disabled = false;
                    note.textContent = data.streak > 0 ? data.streak + " jour" + (data.streak > 1 ? "s" : "") + " d'affilée" : "";
                } else {
                    titre.textContent = "Coffre du jour";
                    dessinerJours(Math.min(data.streak || 0, 7));
                    btnOuvrir.textContent = "Ouvert";
                    btnOuvrir.disabled = true;
                    note.textContent = "Reviens demain pour le prochain coffre.";
                }
                note.classList.toggle("cache", !note.textContent);
            } catch (erreur) {
                console.error("Erreur statut coffre :", erreur);
            }
        }

        btnOuvrir.addEventListener("click", async function () {
            if (!peutOuvrir) return;
            btnOuvrir.disabled = true;
            btnOuvrir.textContent = "Ouverture...";
            try {
                const reponse = await fetch(`${API_URL}/coffres/ouvrir`, {
                    method: "POST",
                    headers: { "Authorization": `Bearer ${token}` }
                });
                const data = await reponse.json();
                if (!data.success) {
                    note.textContent = data.error || "Impossible d'ouvrir le coffre pour le moment.";
                    note.classList.remove("cache");
                    btnOuvrir.disabled = false;
                    btnOuvrir.textContent = "Ouvrir";
                    return;
                }
                afficherRecompense(data);
                chargerStatut();
            } catch (erreur) {
                note.textContent = "Connexion impossible. Réessaie dans un instant.";
                note.classList.remove("cache");
                btnOuvrir.disabled = false;
                btnOuvrir.textContent = "Ouvrir";
            }
        });

        function afficherRecompense(data) {
            modale.classList.remove("cache");
            if (data.jour === 7) modaleTitre.textContent = "Coffre légendaire";
            else if (data.jour >= 5) modaleTitre.textContent = "Excellent";
            else if (data.jour >= 3) modaleTitre.textContent = "Bravo";
            else modaleTitre.textContent = "Bien joué";

            modaleContenu.textContent = "";
            const points = el("p", "recompense-points");
            points.appendChild(el("span", "recompense-valeur", "+" + data.points_gagnes));
            points.appendChild(document.createTextNode(" points"));
            modaleContenu.appendChild(points);

            if (data.recompense_type === "message") {
                modaleContenu.appendChild(el("p", "recompense-texte", sansEmoji(data.recompense_valeur)));
            } else if (data.recompense_type === "badge") {
                modaleContenu.appendChild(el("p", "recompense-texte", "Nouveau badge débloqué."));
            } else if (data.recompense_type === "mot") {
                try {
                    const mot = JSON.parse(data.recompense_valeur);
                    const bloc = el("div", "recompense-mot");
                    bloc.appendChild(el("p", "etiquette", "Mot coup de cœur"));
                    bloc.appendChild(el("p", "mot-titre", mot.mot));
                    bloc.appendChild(el("p", "mot-definition", mot.definition));
                    modaleContenu.appendChild(bloc);
                } catch (e) { /* mot illisible : on ignore */ }
            }
            modaleContenu.appendChild(el("p", "recompense-total", "Total : " + data.total_points + " points"));
        }

        btnFermer.addEventListener("click", function () { modale.classList.add("cache"); });
        modale.addEventListener("click", function (e) { if (e.target === modale) modale.classList.add("cache"); });
        document.addEventListener("keydown", function (e) { if (e.key === "Escape") modale.classList.add("cache"); });

        chargerStatut();
    }
});
