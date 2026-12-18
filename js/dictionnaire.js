// ============================================
// PAGE DICTIONNAIRE
// ============================================
// Recherche, filtres (niveau, domaine, favoris), liste de révision.
// Une entrée se déplie au toucher : définition complète, explication et exemple.
// ============================================

document.addEventListener("DOMContentLoaded", function () {

    // ===== RÉFÉRENCES DOM =====
    const listeMots = document.getElementById("liste-mots");
    const compteur = document.getElementById("compteur-mots");
    const champRecherche = document.getElementById("recherche");
    const boutonsNiveau = document.querySelectorAll("#filtres-niveau [data-niveau]");
    const btnFavoris = document.getElementById("btn-favoris");
    const compteurFavoris = document.getElementById("compteur-favoris");
    const menuFiltres = document.getElementById("menu-filtres");
    const btnPrincipal = document.getElementById("btn-filtre-principal");
    const labelActuel = document.getElementById("filtre-actuel-label");
    const zoneFiltres = document.getElementById("dico-filtres");
    const btnBascule = document.getElementById("btn-filtres-bascule");

    // ===== RÉGLAGES =====
    const TAILLE_PAGE = 40;
    const comparerMots = new Intl.Collator("fr", { sensitivity: "base" });

    // ===== ÉTAT =====
    let tousLesMots = [];
    let motsFiltres = [];
    let nbAffiches = TAILLE_PAGE;
    let filtreActif = "tous";
    let filtreNiveauActif = "tous";
    let filtreFavorisActif = false;
    let motsFavoris = [];
    let texteRecherche = "";
    let timeoutRecherche = null;
    let motsOuverts = new Set();

    // ===== OUTILS D'AFFICHAGE =====
    function majuscule(texte) {
        texte = texte || "";
        return texte.charAt(0).toUpperCase() + texte.slice(1);
    }

    // Les données utilisent l'apostrophe droite : à l'écran, on affiche l'apostrophe typographique
    function typo(texte) {
        return (texte || "").replace(/'/g, "’");
    }

    function icone(nom) {
        return `<i class="ico ico-${nom}" aria-hidden="true"></i>`;
    }

    // Liste de révision : si le stockage du navigateur est indisponible, on continue sans elle
    function lireListeRevision() {
        try {
            return getListeRevision();
        } catch (erreur) {
            return [];
        }
    }

    // ===== FAVORIS =====
    function chargerFavoris() {
        try {
            motsFavoris = JSON.parse(localStorage.getItem("motsFavoris") || "[]");
        } catch (erreur) {
            motsFavoris = [];
        }
    }

    function sauvegarderFavoris() {
        try {
            localStorage.setItem("motsFavoris", JSON.stringify(motsFavoris));
        } catch (erreur) { /* stockage indisponible : on continue */ }
    }

    function majCompteurFavoris() {
        compteurFavoris.textContent = String(motsFavoris.length);
    }

    function toggleFavori(mot) {
        if (motsFavoris.includes(mot)) {
            motsFavoris = motsFavoris.filter(m => m !== mot);
        } else {
            motsFavoris.push(mot);
        }
        sauvegarderFavoris();
        majCompteurFavoris();
    }

    chargerFavoris();
    majCompteurFavoris();

    // ===== CHARGEMENT DES DONNÉES =====
    listeMots.innerHTML = "<p class='dico-chargement'>Chargement…</p>";

    fetch("data/dictionnaire.json")
        .then(reponse => {
            if (!reponse.ok) throw new Error("HTTP " + reponse.status);
            return reponse.json();
        })
        .then(mots => {
            tousLesMots = mots;
            genererFiltresDomaines();
            filtrer();
        })
        .catch(erreur => {
            console.error("Erreur chargement dictionnaire :", erreur);
            afficherVide("alerte", "Dictionnaire indisponible",
                "Vérifie ta connexion, puis réessaie.", "Réessayer", function () {
                    window.location.reload();
                });
        });

    // ===== RECHERCHE (avec délai) =====
    champRecherche.addEventListener("input", function () {
        clearTimeout(timeoutRecherche);
        timeoutRecherche = setTimeout(function () {
            texteRecherche = champRecherche.value.trim().toLowerCase();
            filtrer();
        }, 200);
    });

    // ===== FILTRES PAR NIVEAU =====
    boutonsNiveau.forEach(function (bouton) {
        bouton.addEventListener("click", function () {
            boutonsNiveau.forEach(function (b) {
                b.classList.remove("actif");
                b.setAttribute("aria-pressed", "false");
            });
            bouton.classList.add("actif");
            bouton.setAttribute("aria-pressed", "true");
            filtreNiveauActif = bouton.dataset.niveau;
            filtrer();
        });
    });

    // ===== FILTRE FAVORIS =====
    btnFavoris.addEventListener("click", function () {
        filtreFavorisActif = !filtreFavorisActif;
        btnFavoris.classList.toggle("actif", filtreFavorisActif);
        btnFavoris.setAttribute("aria-pressed", String(filtreFavorisActif));
        btnFavoris.dataset.favoris = filtreFavorisActif ? "oui" : "non";
        const ico = btnFavoris.querySelector(".ico");
        if (ico) ico.className = "ico ico-" + (filtreFavorisActif ? "etoile-pleine" : "etoile");
        filtrer();
    });

    // ===== AFFICHER / MASQUER LES FILTRES (icône « curseurs » du champ de recherche) =====
    if (btnBascule && zoneFiltres) {
        btnBascule.addEventListener("click", function () {
            const masquer = !zoneFiltres.classList.contains("cache");
            zoneFiltres.classList.toggle("cache", masquer);
            btnBascule.setAttribute("aria-expanded", String(!masquer));
            btnBascule.setAttribute("aria-label", masquer ? "Afficher les filtres" : "Masquer les filtres");
            fermerMenu();
            majIndicateurFiltres();
        });
    }

    // Petit point sur l'icône quand des filtres sont actifs alors qu'ils sont repliés
    function majIndicateurFiltres() {
        if (!btnBascule || !zoneFiltres) return;
        const actifs = filtreActif !== "tous" || filtreNiveauActif !== "tous" || filtreFavorisActif;
        btnBascule.classList.toggle("a-filtre", actifs && zoneFiltres.classList.contains("cache"));
    }

    // ===== MENU DES DOMAINES =====
    function genererFiltresDomaines() {
        if (!menuFiltres || !btnPrincipal || !labelActuel) return;

        menuFiltres.innerHTML = "";

        const compteurDomaines = {};
        tousLesMots.forEach(function (mot) {
            compteurDomaines[mot.domaine] = (compteurDomaines[mot.domaine] || 0) + 1;
        });

        menuFiltres.appendChild(creerItemDomaine("tous", "Tous les domaines", tousLesMots.length));

        const domaines = [...new Set(tousLesMots.map(m => m.domaine))]
            .sort((a, b) => comparerMots.compare(a, b));

        domaines.forEach(function (domaine) {
            menuFiltres.appendChild(creerItemDomaine(domaine, domaine, compteurDomaines[domaine]));
        });
    }

    function creerItemDomaine(valeur, label, nombre) {
        const item = document.createElement("button");
        item.type = "button";
        item.className = "dico-menu-item";
        item.setAttribute("role", "menuitem");
        item.dataset.domaine = valeur;

        if (valeur === filtreActif) item.classList.add("actif");

        item.innerHTML = `
            <span class="dico-menu-nom">${escapeHtml(majuscule(typo(label)))}</span>
            <span class="dico-menu-compte">${nombre}</span>
        `;

        item.addEventListener("click", function (e) {
            e.stopPropagation();
            filtreActif = valeur;
            labelActuel.textContent = majuscule(typo(label));
            btnPrincipal.classList.toggle("actif", valeur !== "tous");
            menuFiltres.querySelectorAll(".dico-menu-item").forEach(i => i.classList.remove("actif"));
            item.classList.add("actif");
            fermerMenu();
            filtrer();
        });

        return item;
    }

    function fermerMenu() {
        if (!menuFiltres || !btnPrincipal) return;
        menuFiltres.classList.add("cache");
        btnPrincipal.setAttribute("aria-expanded", "false");
    }

    if (btnPrincipal && menuFiltres) {
        btnPrincipal.addEventListener("click", function (e) {
            e.stopPropagation();
            const ouvert = menuFiltres.classList.toggle("cache") === false;
            btnPrincipal.setAttribute("aria-expanded", String(ouvert));
            if (ouvert) {
                const actif = menuFiltres.querySelector(".dico-menu-item.actif");
                if (actif && actif.scrollIntoView) actif.scrollIntoView({ block: "nearest" });
            }
        });

        document.addEventListener("click", fermerMenu);
        document.addEventListener("keydown", function (e) {
            if (e.key === "Escape" && !menuFiltres.classList.contains("cache")) {
                fermerMenu();
                btnPrincipal.focus();
            }
        });

        menuFiltres.addEventListener("click", function (e) {
            e.stopPropagation();
        });
    }

    // ===== FILTRER ET TRIER =====
    function filtrer() {
        motsFiltres = tousLesMots.filter(function (unMot) {
            const correspondDomaine = filtreActif === "tous" || unMot.domaine === filtreActif;
            const correspondNiveau = filtreNiveauActif === "tous" || unMot.niveau === filtreNiveauActif;
            const correspondTexte = texteRecherche === "" ||
                unMot.mot.toLowerCase().includes(texteRecherche) ||
                unMot.definition.toLowerCase().includes(texteRecherche);
            const correspondFavoris = !filtreFavorisActif || motsFavoris.includes(unMot.mot);

            return correspondDomaine && correspondNiveau && correspondTexte && correspondFavoris;
        });

        motsFiltres.sort((a, b) => comparerMots.compare(a.mot, b.mot));

        // Nouvelle recherche : on repart de la première page
        nbAffiches = TAILLE_PAGE;
        majIndicateurFiltres();
        afficherListe();
    }

    // ===== PAGE VIDE (aucun résultat, erreur…) =====
    function afficherVide(nomIcone, titre, texte, libelleBouton, auClic) {
        listeMots.innerHTML = `
            <div class="etat-vide">
                <div class="etat-vide-icone">${icone(nomIcone)}</div>
                <h2 class="etat-vide-titre">${escapeHtml(titre)}</h2>
                <p class="etat-vide-texte">${escapeHtml(texte)}</p>
            </div>
        `;
        if (libelleBouton) {
            const bouton = document.createElement("button");
            bouton.type = "button";
            bouton.className = "btn-primaire";
            bouton.textContent = libelleBouton;
            bouton.addEventListener("click", auClic);
            listeMots.querySelector(".etat-vide").appendChild(bouton);
        }
    }

    // ===== AFFICHAGE PAR PAGES, GROUPÉ PAR LETTRE =====
    function lettreDe(mot) {
        const premiere = (mot || "").normalize("NFD").replace(/[̀-ͯ]/g, "").charAt(0).toUpperCase();
        return /[A-Z]/.test(premiere) ? premiere : "#";
    }

    function afficherListe() {
        listeMots.innerHTML = "";

        if (compteur) {
            const n = motsFiltres.length;
            compteur.textContent = n + " mot" + (n > 1 ? "s" : "");
        }

        if (motsFiltres.length === 0) {
            if (filtreFavorisActif && motsFavoris.length === 0 && texteRecherche === "" &&
                filtreActif === "tous" && filtreNiveauActif === "tous") {
                afficherVide("etoile", "Pas encore de favoris", "Touche l’étoile d’un mot pour le retrouver ici.");
            } else {
                afficherVide("chercher", "Aucun mot trouvé", "Essaie une autre orthographe ou retire un filtre.");
            }
            return;
        }

        const revisionSet = new Set(lireListeRevision().map(item => item.mot));
        const fragment = document.createDocumentFragment();

        let lettreCourante = "";
        let groupe = null;

        motsFiltres.slice(0, nbAffiches).forEach(function (unMot) {
            const lettre = lettreDe(unMot.mot);
            if (lettre !== lettreCourante) {
                lettreCourante = lettre;
                groupe = document.createElement("section");
                groupe.className = "dico-groupe";
                groupe.setAttribute("aria-label", "Lettre " + lettre);
                const titreLettre = document.createElement("h2");
                titreLettre.className = "dico-lettre";
                titreLettre.textContent = lettre;
                groupe.appendChild(titreLettre);
                fragment.appendChild(groupe);
            }
            groupe.appendChild(creerEntree(unMot, revisionSet));
        });

        listeMots.appendChild(fragment);

        const restants = motsFiltres.length - nbAffiches;
        if (restants > 0) {
            const bouton = document.createElement("button");
            bouton.type = "button";
            bouton.id = "btn-voir-plus";
            bouton.className = "btn-voir-plus";
            bouton.textContent = "Voir plus de mots";
            listeMots.appendChild(bouton);
        }
    }

    // Les boutons existent en deux versions : icône seule (à droite du mot) et avec libellé (dans le détail)
    function contenuBouton(nomIcone, bouton, libelle) {
        bouton.innerHTML = icone(nomIcone);
        if (bouton.hasAttribute("data-avec-libelle")) {
            const texte = document.createElement("span");
            texte.textContent = libelle;
            bouton.appendChild(texte);
        }
    }

    function majBoutonFavori(bouton, actif) {
        bouton.classList.toggle("est-favori", actif);
        bouton.setAttribute("aria-pressed", String(actif));
        const libelle = actif ? "Retirer des favoris" : "Ajouter aux favoris";
        bouton.title = libelle;
        bouton.setAttribute("aria-label", libelle);
        contenuBouton(actif ? "etoile-pleine" : "etoile", bouton, actif ? "Dans mes favoris" : "Ajouter aux favoris");
    }

    function majBoutonRevision(bouton, actif) {
        bouton.classList.toggle("est-dans-liste", actif);
        bouton.setAttribute("aria-pressed", String(actif));
        const libelle = actif ? "Retirer de ma révision" : "Ajouter à ma révision";
        bouton.title = libelle;
        bouton.setAttribute("aria-label", libelle);
        contenuBouton(actif ? "signet" : "signet-plus", bouton, actif ? "Dans ma révision" : "Ajouter à ma révision");
    }

    // Remet à jour tous les boutons d'un mot (icônes + boutons du détail)
    function majBoutonsEntree(entree, dansRevision) {
        const mot = entree.dataset.mot;
        const favori = motsFavoris.includes(mot);
        const aReviser = typeof dansRevision === "boolean" ? dansRevision : lireListeRevision().some(item => item.mot === mot);
        entree.querySelectorAll(".mot-favori").forEach(b => majBoutonFavori(b, favori));
        entree.querySelectorAll(".mot-reviser").forEach(b => majBoutonRevision(b, aReviser));
    }

    function creerEntree(unMot, revisionSet) {
        const entree = document.createElement("article");
        entree.className = "mot-entree";
        entree.dataset.mot = unMot.mot;
        entree.dataset.domaine = normaliserDomaine(unMot.domaine);

        const niveau = unMot.niveau || "Débutant";
        const ouvert = motsOuverts.has(unMot.mot);
        if (ouvert) entree.classList.add("ouvert");

        const detail = [];
        if (unMot.explication) {
            detail.push(`
                <div class="mot-detail-bloc">
                    <h4 class="mot-detail-titre">${icone("ampoule")}En termes simples</h4>
                    <p>${escapeHtml(typo(unMot.explication))}</p>
                </div>`);
        }
        if (unMot.exemple) {
            detail.push(`
                <div class="mot-detail-bloc">
                    <h4 class="mot-detail-titre">${icone("viseur")}Exemple concret</h4>
                    <p>${escapeHtml(typo(unMot.exemple))}</p>
                </div>`);
        }
        detail.push(`
                <div class="mot-detail-actions">
                    <button type="button" class="btn-contour mot-reviser" data-avec-libelle></button>
                    <button type="button" class="btn-contour mot-favori" data-avec-libelle></button>
                </div>`);

        entree.innerHTML = `
            <div class="mot-corps">
                <h3 class="mot-titre">
                    <button type="button" class="mot-ouvrir" aria-expanded="${ouvert}">${escapeHtml(typo(unMot.mot))}</button>
                </h3>
                <p class="mot-domaine domaine-ital">${escapeHtml(typo((unMot.domaine || "").toLowerCase()))}</p>
                <p class="mot-definition">${escapeHtml(typo(unMot.definition))}</p>
                <span class="niveau niveau-${normaliserDomaine(niveau)}">${escapeHtml(niveau)}</span>
                <div class="mot-detail">${detail.join("")}</div>
            </div>
            <div class="mot-actions">
                <button type="button" class="btn-icone mot-favori"></button>
                <button type="button" class="btn-icone mot-reviser"></button>
            </div>
        `;

        majBoutonsEntree(entree, revisionSet.has(unMot.mot));

        return entree;
    }

    // ===== UN SEUL ÉCOUTEUR POUR TOUTE LA LISTE =====
    listeMots.addEventListener("click", function (e) {

        // Bouton « Voir plus »
        if (e.target.closest("#btn-voir-plus")) {
            nbAffiches += TAILLE_PAGE;
            afficherListe();
            return;
        }

        const entree = e.target.closest(".mot-entree");
        if (!entree) return;

        const mot = entree.dataset.mot;

        // Favori
        const btnFavori = e.target.closest(".mot-favori");
        if (btnFavori) {
            toggleFavori(mot);
            if (filtreFavorisActif) {
                filtrer();
            } else {
                majBoutonsEntree(entree);
            }
            return;
        }

        // Liste de révision
        const btnRevision = e.target.closest(".mot-reviser");
        if (btnRevision) {
            try {
                if (estDansListeRevision(mot)) {
                    retirerMotRevision(mot);
                } else {
                    ajouterMotRevision(mot);
                }
            } catch (erreur) { /* stockage indisponible : on continue */ }
            majBoutonsEntree(entree);
            return;
        }

        // Déplier / replier le détail
        if (e.target.closest(".mot-corps") && !e.target.closest(".mot-detail-actions")) {
            const ouvert = entree.classList.toggle("ouvert");
            const bouton = entree.querySelector(".mot-ouvrir");
            if (bouton) bouton.setAttribute("aria-expanded", String(ouvert));
            if (ouvert) motsOuverts.add(mot); else motsOuverts.delete(mot);
        }
    });

});

// ============================================
// UTILITAIRES (hors DOMContentLoaded)
// ============================================
function escapeHtml(texte) {
    const div = document.createElement("div");
    div.textContent = texte ?? "";
    return div.innerHTML;
}

function normaliserDomaine(texte) {
    return (texte || "")
        .toLowerCase()
        .normalize("NFD")
        .replace(/[̀-ͯ]/g, "")
        .replace(/\s+/g, "-");
}
