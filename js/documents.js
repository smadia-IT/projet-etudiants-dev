document.addEventListener("DOMContentLoaded", function () {

    // ===== RÉFÉRENCES DOM =====
    const listeDocuments = document.getElementById("doc-resultats");
    const compteurDoc = document.getElementById("doc-compteur");
    const champRecherche = document.getElementById("doc-recherche");
    const zoneTypes = document.getElementById("doc-types");
    const selectTri = document.getElementById("tri-doc");
    const zoneOutils = document.getElementById("doc-outils");
    const sectionTelechargements = document.getElementById("mes-telechargements");
    const listeTelechargements = document.getElementById("liste-telechargements");

    // ===== ÉTAT =====
    let tousLesDocuments = [];
    let filtreType = "tous";
    let texteRecherche = "";
    let tri = "nom";

    const JOURS_NOUVEAU = 30;

    // Types connus : ordre d'affichage et libellé au pluriel pour les pastilles
    const TYPES = [
        { type: "Cours", pluriel: "Cours" },
        { type: "Fiche", pluriel: "Fiches" },
        { type: "Résumé", pluriel: "Résumés" },
        { type: "Exercice", pluriel: "Exercices" },
        { type: "Annale", pluriel: "Annales" }
    ];

    const NOTE_SOURCES =
        "Ces documents sont publiés par leurs auteurs sur leurs propres sites. " +
        "Étudiants IT t'envoie vers la source officielle et ne les copie pas.";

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

    // Lit le localStorage sans planter si la donnée est corrompue
    function lireStorage(cle, valeurParDefaut) {
        try {
            const valeur = JSON.parse(localStorage.getItem(cle));
            return valeur ?? valeurParDefaut;
        } catch (erreur) {
            return valeurParDefaut;
        }
    }

    function ecrireStorage(cle, valeur) {
        try { localStorage.setItem(cle, JSON.stringify(valeur)); } catch (erreur) { /* stockage plein ou bloqué : on continue */ }
    }

    function estRecent(dateTexte) {
        const jours = (Date.now() - new Date(dateTexte)) / (1000 * 60 * 60 * 24);
        return jours <= JOURS_NOUVEAU;
    }

    function formaterDate(dateTexte) {
        return new Date(dateTexte).toLocaleDateString("fr-FR", {
            day: "numeric",
            month: "short",
            year: "numeric"
        });
    }

    function getNbTelechargements(titre) {
        return lireStorage("compteursTelechargements", {})[titre] || 0;
    }

    // Apostrophes typographiques dans les titres
    function typo(t) {
        return String(t ?? "").replace(/'/g, "\u2019");
    }

    // Le nom de l'auteur est déjà dans la source : on l'enlève du titre (« Titre (Auteur) » devient « Titre »)
    function titreAffiche(doc) {
        const titre = String(doc.titre || "");
        const m = titre.match(/^(.*\S)\s*\(([^()]+)\)\s*$/);
        if (!m) return titre;
        const dedans = m[2].toLowerCase();
        const ailleurs = (String(doc.source || "") + " " + String(doc.taille || "")).toLowerCase();
        return ailleurs.includes(dedans) ? m[1] : titre;
    }

    // « Auteur (site.fr) » devient « Auteur, site.fr »
    function sourceAffichee(source) {
        return String(source || "").replace(/\s*\(([^()]+)\)\s*$/, ", $1");
    }

    // « Livre PDF · environ 450 p. » devient « PDF, environ 450 p. » (le format d'abord)
    function formatTaille(taille) {
        const morceaux = String(taille || "")
            .split("·")
            .map(function (m) { return m.trim(); })
            .filter(Boolean)
            .map(function (m) { return m.replace(/^(Livre|Guide|Cours)\s+(?=PDF)/i, ""); });
        morceaux.sort(function (a, b) { return (/^PDF$/i.test(b) ? 1 : 0) - (/^PDF$/i.test(a) ? 1 : 0); });
        return morceaux.join(", ");
    }

    // Un lien qui commence par http est un document publié ailleurs (source officielle)
    function estLienExterne(doc) {
        return /^https?:\/\//i.test(doc.fichier || "");
    }

    // ===== PETITE FEUILLE « COMMENT ÇA MARCHE » (téléphone) =====
    let feuilleOuverte = null;
    let declencheur = null;

    function fermerFeuille() {
        if (!feuilleOuverte) return;
        feuilleOuverte.remove();
        feuilleOuverte = null;
        document.removeEventListener("keydown", surTouche);
        if (declencheur && typeof declencheur.focus === "function") declencheur.focus();
    }

    function surTouche(e) {
        if (e.key === "Escape") fermerFeuille();
    }

    function ouvrirFeuille(source) {
        if (feuilleOuverte) return;
        declencheur = source || document.activeElement;

        const fond = el("div", "doc-feuille-fond");
        fond.addEventListener("click", function (e) { if (e.target === fond) fermerFeuille(); });

        const feuille = el("div", "doc-feuille");
        feuille.setAttribute("role", "dialog");
        feuille.setAttribute("aria-modal", "true");
        feuille.setAttribute("aria-labelledby", "doc-feuille-titre");

        const entete = el("div", "doc-feuille-entete");
        const titre = el("h2", "", "Comment ça marche");
        titre.id = "doc-feuille-titre";
        entete.appendChild(titre);
        const fermer = el("button", "btn-icone");
        fermer.type = "button";
        fermer.setAttribute("aria-label", "Fermer");
        fermer.appendChild(icone("fermer"));
        fermer.addEventListener("click", fermerFeuille);
        entete.appendChild(fermer);
        feuille.appendChild(entete);

        feuille.appendChild(el("p", "doc-feuille-texte", typo(NOTE_SOURCES)));
        feuille.appendChild(el("p", "doc-feuille-texte", "Chaque document s'ouvre dans un nouvel onglet, sur le site de son auteur.".replace(/'/g, "\u2019")));

        const ok = el("button", "btn-primaire", "Compris");
        ok.type = "button";
        ok.addEventListener("click", fermerFeuille);
        feuille.appendChild(ok);

        fond.appendChild(feuille);
        document.body.appendChild(fond);
        feuilleOuverte = fond;
        document.addEventListener("keydown", surTouche);
        ok.focus();
    }

    if (window.NAVIGATION && typeof NAVIGATION.ajouterAction === "function") {
        const boutonInfo = NAVIGATION.ajouterAction("info", "Comment ça marche", function (e) { ouvrirFeuille(e.currentTarget); });
        if (boutonInfo) boutonInfo.classList.add("neutre");
    }

    // ===== PASTILLES DE TYPE =====
    function construirePastilles() {
        zoneTypes.replaceChildren();
        const presents = TYPES.filter(function (t) {
            return tousLesDocuments.some(function (d) { return d.type === t.type; });
        });
        // Types inconnus présents dans les données : on les ajoute à la fin
        tousLesDocuments.forEach(function (d) {
            if (d.type && !presents.some(function (t) { return t.type === d.type; })) presents.push({ type: d.type, pluriel: d.type });
        });

        const tous = [{ type: "tous", pluriel: "Tous types" }].concat(presents);
        tous.forEach(function (t) {
            const b = el("button", "puce" + (t.type === filtreType ? " actif" : ""), t.pluriel);
            b.type = "button";
            b.dataset.type = t.type;
            b.setAttribute("aria-pressed", t.type === filtreType ? "true" : "false");
            b.addEventListener("click", function () {
                filtreType = t.type;
                zoneTypes.querySelectorAll(".puce").forEach(function (autre) {
                    const actif = autre === b;
                    autre.classList.toggle("actif", actif);
                    autre.setAttribute("aria-pressed", actif ? "true" : "false");
                });
                afficherDocuments();
            });
            zoneTypes.appendChild(b);
        });
    }

    // ===== ÉTATS (vide, erreur, aucun résultat) =====
    function etat(nomIcone, titre, texte, libelleBouton, auClic) {
        const bloc = el("div", "etat-vide");
        const rond = el("span", "etat-vide-icone");
        rond.appendChild(icone(nomIcone));
        bloc.appendChild(rond);
        bloc.appendChild(el("p", "etat-vide-titre", typo(titre)));
        bloc.appendChild(el("p", "etat-vide-texte", typo(texte)));
        if (libelleBouton) {
            const b = el("button", "btn-primaire", libelleBouton);
            b.type = "button";
            b.addEventListener("click", auClic);
            bloc.appendChild(b);
        }
        return bloc;
    }

    function montrerOutils(visible) {
        zoneOutils.classList.toggle("cache", !visible);
    }

    // ===== CHARGEMENT =====
    function charger() {
        listeDocuments.replaceChildren();
        fetch("data/documents.json")
            .then(function (reponse) {
                if (!reponse.ok) throw new Error("HTTP " + reponse.status);
                return reponse.json();
            })
            .then(function (docs) {
                tousLesDocuments = Array.isArray(docs) ? docs : [];
                afficherTelechargements();

                if (tousLesDocuments.length === 0) {
                    montrerOutils(false);
                    listeDocuments.replaceChildren(etat(
                        "document",
                        "Aucun document pour l'instant",
                        "Les fiches de révision arrivent bientôt. Reviens plus tard."
                    ));
                    return;
                }

                montrerOutils(true);
                construirePastilles();
                afficherDocuments();
            })
            .catch(function (erreur) {
                console.error("Erreur documents :", erreur);
                montrerOutils(false);
                listeDocuments.replaceChildren(etat(
                    "alerte",
                    "Impossible de charger les documents",
                    "Vérifie ta connexion, puis réessaie.",
                    "Réessayer",
                    charger
                ));
            });
    }

    // ===== ÉCOUTEURS =====
    champRecherche.addEventListener("input", function () {
        texteRecherche = champRecherche.value.trim().toLowerCase();
        afficherDocuments();
    });

    selectTri.addEventListener("change", function () {
        tri = selectTri.value;
        afficherDocuments();
    });

    // ===== FILTRER ET TRIER =====
    function documentsFiltres() {
        const resultats = tousLesDocuments.filter(function (doc) {
            const correspondType = filtreType === "tous" || doc.type === filtreType;
            const correspondTexte =
                texteRecherche === "" ||
                (doc.titre || "").toLowerCase().includes(texteRecherche) ||
                (doc.description || "").toLowerCase().includes(texteRecherche) ||
                (doc.source || "").toLowerCase().includes(texteRecherche) ||
                (doc.domaine || "").toLowerCase().includes(texteRecherche);
            return correspondType && correspondTexte;
        });

        resultats.sort(function (a, b) {
            if (tri === "popularite") return getNbTelechargements(b.titre) - getNbTelechargements(a.titre);
            if (tri === "date") return new Date(b.date) - new Date(a.date);
            return a.titre.localeCompare(b.titre, "fr");
        });

        return resultats;
    }

    function reinitialiserFiltres() {
        filtreType = "tous";
        texteRecherche = "";
        champRecherche.value = "";
        construirePastilles();
        afficherDocuments();
    }

    // ===== AFFICHAGE DES DOCUMENTS =====
    function afficherDocuments() {
        const resultats = documentsFiltres();
        compteurDoc.textContent = resultats.length + (resultats.length > 1 ? " documents" : " document");
        listeDocuments.replaceChildren();

        if (resultats.length === 0) {
            listeDocuments.appendChild(etat(
                "chercher",
                "Aucun résultat",
                "Aucun document ne correspond à ta recherche.",
                "Tout afficher",
                reinitialiserFiltres
            ));
            return;
        }

        resultats.forEach(function (doc) {
            listeDocuments.appendChild(creerEntree(doc));
        });
    }

    function creerEntree(doc) {
        const externe = estLienExterne(doc);
        const entree = el("article", "doc-entree");

        const corps = el("div", "doc-corps");

        const etiquettes = el("div", "doc-etiquettes");
        etiquettes.appendChild(el("span", "tag", doc.type));
        if (estRecent(doc.date)) etiquettes.appendChild(el("span", "nouveau", "Nouveau"));
        corps.appendChild(etiquettes);

        const titre = el("h2", "doc-titre");
        const lien = document.createElement("a");
        lien.className = "doc-lien";
        lien.textContent = typo(titreAffiche(doc));
        if (externe) {
            lien.href = String(doc.fichier);
            lien.target = "_blank";
            lien.rel = "noopener noreferrer";
        } else {
            lien.href = encodeURI(doc.fichier);
            lien.setAttribute("download", "");
        }
        lien.addEventListener("click", function () { enregistrerTelechargement(doc); });
        titre.appendChild(lien);
        corps.appendChild(titre);

        if (doc.source) corps.appendChild(el("p", "doc-source", typo(sourceAffichee(doc.source))));
        if (doc.description) corps.appendChild(el("p", "doc-description", typo(doc.description)));

        const pied = el("p", "doc-pied");
        const format = el("span", "doc-format");
        format.appendChild(icone("document"));
        format.appendChild(el("span", "", formatTaille(doc.taille)));
        pied.appendChild(format);
        if (doc.domaine) pied.appendChild(el("span", "domaine-ital", String(doc.domaine).toLowerCase()));
        corps.appendChild(pied);

        entree.appendChild(corps);

        const action = el("span", "doc-action");
        action.appendChild(icone(externe ? "lien-externe" : "telecharger"));
        entree.appendChild(action);

        return entree;
    }

    // ===== OUVERTURES RÉCENTES =====
    function enregistrerTelechargement(doc) {
        // Historique : les 5 derniers, sans doublon
        const historique = lireStorage("telechargements", []).filter(function (t) { return t.titre !== doc.titre; });
        historique.unshift({ titre: doc.titre, date: new Date().toISOString() });
        ecrireStorage("telechargements", historique.slice(0, 5));

        // Compteur par document
        const compteurs = lireStorage("compteursTelechargements", {});
        compteurs[doc.titre] = (compteurs[doc.titre] || 0) + 1;
        ecrireStorage("compteursTelechargements", compteurs);

        // On attend un instant avant de redessiner : l'ouverture doit démarrer d'abord
        setTimeout(function () {
            afficherTelechargements();
            if (tri === "popularite") afficherDocuments();
        }, 100);
    }

    function afficherTelechargements() {
        const historique = lireStorage("telechargements", []);

        if (!Array.isArray(historique) || historique.length === 0) {
            sectionTelechargements.classList.add("cache");
            return;
        }

        sectionTelechargements.classList.remove("cache");
        listeTelechargements.replaceChildren();
        historique.forEach(function (t) {
            const ligne = el("li", "doc-recent");
            ligne.appendChild(el("span", "doc-recent-nom", typo(t.titre)));
            ligne.appendChild(el("span", "doc-recent-date", formaterDate(t.date)));
            listeTelechargements.appendChild(ligne);
        });
    }

    charger();

});
