// ============================================
// PAGE COURS : domaines, notions, leçon et questions
// Adresses (après le #) :
//   #/                 la liste des domaines
//   #/domaine          les notions d'un domaine
//   #/domaine/notion   une leçon et ses 3 questions
// Le contenu est dans data/cours/ (un fichier par domaine + index.json).
// ============================================

(function () {
    "use strict";

    const racine = document.getElementById("cours-app");
    if (!racine) return;

    const CLE_PROGRES = "coursProgression";   // { "domaine/notion": { score: 0 à 3, date: "2026-12-09" } }
    const CLE_DERNIER = "coursDernier";       // "domaine/notion" ouverte en dernier
    const TITRE_ACCUEIL = "Cours d'informatique gratuits pour débutants — Étudiants IT";

    let index = null;              // la liste des domaines (index.json)
    const domainesCharges = {};    // le contenu complet de chaque domaine, gardé en mémoire
    let jetonAffichage = 0;        // pour ignorer un affichage devenu inutile (clics rapides)

    // =============== OUTILS ===============

    function el(balise, classe, texte, brut) {
        const e = document.createElement(balise);
        if (classe) e.className = classe;
        if (texte !== undefined && texte !== null) e.textContent = brut ? texte : typo(texte);
        return e;
    }

    // Espaces insécables avant : ; ! ? et autour des guillemets français
    function typo(t) {
        return String(t)
            .replace(/« /g, "« ")
            .replace(/ »/g, " »")
            .replace(/ ([:;!?])/g, " $1")
            .replace(/'/g, "\u2019");
    }

    // Écrit un texte avec **gras** et `code`, sans jamais injecter de HTML
    function ajouterTexte(parent, texte) {
        String(texte).split(/(\*\*[^*]+\*\*|`[^`]+`)/).forEach(function (morceau) {
            if (!morceau) return;
            if (morceau.length > 4 && morceau.startsWith("**") && morceau.endsWith("**")) {
                const gras = el("strong");
                ajouterTexte(gras, morceau.slice(2, -2));
                parent.appendChild(gras);
            } else if (morceau.length > 2 && morceau.startsWith("`") && morceau.endsWith("`")) {
                parent.appendChild(el("code", "cours-code-inline", morceau.slice(1, -1), true));
            } else {
                parent.appendChild(document.createTextNode(typo(morceau)));
            }
        });
    }

    function pluriel(n, mot) {
        return n + " " + mot + (n > 1 ? "s" : "");
    }

    function minutes(n) {
        if (n < 60) return "environ " + n + " min";
        const h = Math.floor(n / 60);
        const m = n % 60;
        return "environ " + h + " h" + (m ? " " + (m < 10 ? "0" : "") + m : "");
    }

    function melanger(liste) {
        const copie = liste.slice();
        for (let i = copie.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            const tmp = copie[i];
            copie[i] = copie[j];
            copie[j] = tmp;
        }
        return copie;
    }

    function aujourdhui() {
        return new Date().toISOString().slice(0, 10);
    }

    // =============== PROGRESSION (gardée sur cet appareil) ===============

    function lire(cle, defaut) {
        try {
            const brut = localStorage.getItem(cle);
            return brut ? JSON.parse(brut) : defaut;
        } catch (erreur) {
            return defaut;
        }
    }

    function ecrire(cle, valeur) {
        try {
            localStorage.setItem(cle, JSON.stringify(valeur));
        } catch (erreur) {
            // Stockage indisponible : la progression ne sera pas gardée, mais le cours fonctionne
        }
    }

    function progres() {
        const p = lire(CLE_PROGRES, {});
        return (p && typeof p === "object" && !Array.isArray(p)) ? p : {};
    }

    function cle(domaine, notion) {
        return domaine + "/" + notion;
    }

    function resultatNotion(domaine, notion) {
        const r = progres()[cle(domaine, notion)];
        return (r && typeof r.score === "number") ? r : null;
    }

    function enregistrerResultat(domaine, notion, score) {
        const p = progres();
        const ancien = p[cle(domaine, notion)];
        const meilleur = (ancien && typeof ancien.score === "number") ? Math.max(ancien.score, score) : score;
        p[cle(domaine, notion)] = { score: meilleur, date: aujourdhui() };
        ecrire(CLE_PROGRES, p);
    }

    function nbFaites(domaine) {
        return domaine.notions.filter(function (n) { return resultatNotion(domaine.id, n.id); }).length;
    }

    function totalMinutes(notions) {
        return notions.reduce(function (somme, n) { return somme + n.duree; }, 0);
    }

    // =============== CHARGEMENT DES DONNÉES ===============

    async function chargerJson(url) {
        const reponse = await fetch(url);
        if (!reponse.ok) throw new Error("HTTP " + reponse.status);
        return reponse.json();
    }

    async function chargerIndex() {
        if (!index) index = (await chargerJson("data/cours/index.json")).domaines;
        return index;
    }

    async function chargerDomaine(id) {
        if (!domainesCharges[id]) domainesCharges[id] = await chargerJson("data/cours/" + id + ".json");
        return domainesCharges[id];
    }

    // =============== ÉLÉMENTS RÉUTILISABLES ===============

    const ICONES_DOMAINES = {
        "bases": "ordinateur",
        "systemes": "processeur",
        "algorithmique": "organigramme",
        "programmation": "code",
        "reseau": "reseau",
        "bases-de-donnees": "base",
        "web": "globe",
        "cybersecurite": "bouclier",
        "ia": "cerveau"
    };

    function icone(nom, classe) {
        const i = el("i", "ico ico-" + nom + (classe ? " " + classe : ""));
        i.setAttribute("aria-hidden", "true");
        return i;
    }

    function iconeDomaine(d) {
        return ICONES_DOMAINES[d.id] || "livre";
    }

    // « 3 h 43 » ou « 20 min »
    function dureeCourte(n) {
        if (n < 60) return n + " min";
        const h = Math.floor(n / 60);
        const m = n % 60;
        return h + " h" + (m ? " " + (m < 10 ? "0" : "") + m : "");
    }

    function pourcent(fait, total) {
        return total ? Math.round(100 * fait / total) : 0;
    }

    function barre(fait, total, etiquette) {
        const b = el("div", "barre-fine");
        b.setAttribute("role", "progressbar");
        b.setAttribute("aria-valuemin", "0");
        b.setAttribute("aria-valuemax", String(total));
        b.setAttribute("aria-valuenow", String(fait));
        b.setAttribute("aria-label", etiquette);
        const rempli = el("span");
        rempli.style.width = pourcent(fait, total) + "%";
        b.appendChild(rempli);
        return b;
    }

    function lien(classe, texte, adresse) {
        const a = el("a", classe, texte);
        a.href = adresse;
        return a;
    }

    function titreEntete(texte) {
        if (window.NAVIGATION && typeof NAVIGATION.definirTitre === "function") NAVIGATION.definirTitre(typo(texte));
    }

    // Toutes les notions dans l'ordre, pour « reprendre » là où on s'est arrêté
    function listeNotions() {
        const liste = [];
        index.forEach(function (d) {
            d.notions.forEach(function (n) { liste.push({ domaine: d, notion: n }); });
        });
        return liste;
    }

    function notionARepartir() {
        const liste = listeNotions();
        const dernier = lire(CLE_DERNIER, null);
        const pos = liste.findIndex(function (x) { return cle(x.domaine.id, x.notion.id) === dernier; });
        if (pos < 0) return null;
        if (!resultatNotion(liste[pos].domaine.id, liste[pos].notion.id)) {
            return { cible: liste[pos], verbe: "Reprendre" };
        }
        for (let i = 1; i <= liste.length; i++) {
            const x = liste[(pos + i) % liste.length];
            if (!resultatNotion(x.domaine.id, x.notion.id)) return { cible: x, verbe: "Continuer" };
        }
        return null;   // tout est terminé
    }

    // Ligne de chiffres sous l'introduction (« 9 domaines   46 notions … »)
    function ligneChiffres(textes) {
        const p = el("p", "page-chiffres");
        textes.forEach(function (t) { p.appendChild(el("span", "", t)); });
        return p;
    }

    // =============== VUE : ACCUEIL (liste des domaines) ===============

    function vueAccueil() {
        document.title = TITRE_ACCUEIL;
        titreEntete("Cours");
        const toutes = listeNotions();
        const faites = toutes.filter(function (x) { return resultatNotion(x.domaine.id, x.notion.id); }).length;
        const minutesTotales = totalMinutes(toutes.map(function (x) { return x.notion; }));

        const page = el("div", "cours-accueil");

        const titre = el("h1", "titre-page titre-page-pc", "Cours");
        titre.tabIndex = -1;
        page.appendChild(titre);
        page.appendChild(el("p", "page-intro page-intro-grande",
            "Les notions de base de chaque domaine, expliquées simplement. Chaque leçon se termine par 3 questions."));
        page.appendChild(ligneChiffres([
            pluriel(index.length, "domaine"),
            pluriel(toutes.length, "notion"),
            dureeCourte(minutesTotales) + " de lecture"
        ]));

        const suite = notionARepartir();
        if (suite) {
            page.appendChild(lien("btn-primaire cours-cta", suite.verbe + " : " + suite.cible.notion.titre,
                "#/" + suite.cible.domaine.id + "/" + suite.cible.notion.id));
        } else if (faites === 0 && toutes.length) {
            page.appendChild(lien("btn-primaire cours-cta", "Commencer par les bases",
                "#/" + toutes[0].domaine.id + "/" + toutes[0].notion.id));
        }

        if (faites > 0) {
            const suivi = el("div", "cours-suivi");
            suivi.appendChild(el("p", "cours-suivi-texte",
                faites + " notion" + (faites > 1 ? "s" : "") + " terminée" + (faites > 1 ? "s" : "") + " sur " + toutes.length
                + (faites === toutes.length ? ". Bravo, tout est terminé." : "")));
            suivi.appendChild(barre(faites, toutes.length, "Progression globale"));
            page.appendChild(suivi);
        }

        // --- Les domaines : des lignes fines, sans cadre ---
        const liste = el("ul", "liste-lignes cours-domaines");
        index.forEach(function (d) {
            const f = nbFaites(d);
            const li = el("li");
            const a = lien("cours-ligne", "", "#/" + d.id);

            const pastille = el("span", "cours-ligne-icone");
            pastille.appendChild(icone(iconeDomaine(d)));
            a.appendChild(pastille);

            const corps = el("span", "cours-ligne-corps");
            corps.appendChild(el("span", "cours-ligne-titre", d.titre));
            corps.appendChild(el("span", "cours-ligne-sous",
                pluriel(d.notions.length, "notion") + ", " + minutes(totalMinutes(d.notions))));
            a.appendChild(corps);

            const etat = el("span", "cours-ligne-pct", pourcent(f, d.notions.length) + " %");
            etat.setAttribute("aria-label", f + " notion" + (f > 1 ? "s" : "") + " terminée" + (f > 1 ? "s" : "") + " sur " + d.notions.length);
            a.appendChild(etat);
            a.appendChild(icone("droite", "cours-ligne-fleche"));
            li.appendChild(a);
            liste.appendChild(li);
        });
        page.appendChild(liste);

        // --- Pour aller plus loin ---
        const bas = el("p", "cours-bas");
        bas.appendChild(document.createTextNode("Un mot que tu ne connais pas ? "));
        bas.appendChild(lien("", "Cherche-le dans le dictionnaire", "dictionnaire.html"));
        bas.appendChild(document.createTextNode(". Pour aller plus loin, il y a les "));
        bas.appendChild(lien("", "documents de cours", "documents.html"));
        bas.appendChild(document.createTextNode("."));
        page.appendChild(bas);

        racine.replaceChildren(page);
        return titre;
    }

    // =============== VUE : UN DOMAINE (liste des notions) ===============

    function vueDomaine(d) {
        document.title = d.titre + " — Cours — Étudiants IT";
        titreEntete(d.titre);
        const page = el("div", "cours-domaine");

        const titre = el("h1", "titre-page titre-page-pc", d.titre);
        titre.tabIndex = -1;
        page.appendChild(titre);
        page.appendChild(el("p", "page-intro page-intro-grande", d.description));
        page.appendChild(ligneChiffres([
            pluriel(d.notions.length, "notion"),
            minutes(totalMinutes(d.notions)),
            "3 questions par notion"
        ]));

        const f = nbFaites(d);
        const prochaine = d.notions.find(function (n) { return !resultatNotion(d.id, n.id); }) || d.notions[0];
        page.appendChild(lien("btn-primaire cours-cta",
            f === 0 ? "Commencer" : (f === d.notions.length ? "Revoir la première notion" : "Continuer : " + prochaine.titre),
            "#/" + d.id + "/" + prochaine.id));

        if (f > 0) {
            const suivi = el("div", "cours-suivi");
            suivi.appendChild(el("p", "cours-suivi-texte",
                f === d.notions.length
                    ? "Tu as terminé ce domaine."
                    : f + " notion" + (f > 1 ? "s" : "") + " terminée" + (f > 1 ? "s" : "") + " sur " + d.notions.length));
            suivi.appendChild(barre(f, d.notions.length, "Progression : " + d.titre));
            page.appendChild(suivi);
        }

        const parcours = el("ol", "liste-lignes cours-domaines");
        d.notions.forEach(function (n, i) {
            const r = resultatNotion(d.id, n.id);
            const li = el("li");
            const a = lien("cours-ligne cours-ligne-notion" + (r ? " est-fait" : ""), "", "#/" + d.id + "/" + n.id);

            const pastille = el("span", "cours-ligne-icone cours-ligne-numero");
            if (r) pastille.appendChild(icone("valide-rond"));
            else pastille.textContent = String(i + 1);
            a.appendChild(pastille);

            const corps = el("span", "cours-ligne-corps");
            corps.appendChild(el("span", "cours-ligne-titre", n.titre));
            corps.appendChild(el("span", "cours-ligne-sous", n.resume));
            corps.appendChild(el("span", "cours-ligne-meta", n.duree + " min de lecture, 3 questions"));
            a.appendChild(corps);

            if (r) a.appendChild(el("span", "cours-ligne-pct", r.score + "/3"));
            a.appendChild(icone("droite", "cours-ligne-fleche"));
            li.appendChild(a);
            parcours.appendChild(li);
        });
        page.appendChild(parcours);

        racine.replaceChildren(page);
        return titre;
    }

    // =============== VUE : UNE LEÇON ===============

    function encart(type, texte) {
        const etiquettes = { exemple: "Exemple", astuce: "Astuce", attention: "Attention" };
        const icones = { exemple: "cible", astuce: "ampoule", attention: "alerte" };
        const boite = el("aside", "cours-encart cours-" + type);
        const etiquette = el("span", "cours-encart-etiquette");
        etiquette.appendChild(icone(icones[type]));
        etiquette.appendChild(document.createTextNode(etiquettes[type]));
        boite.appendChild(etiquette);
        const p = el("p");
        ajouterTexte(p, texte);
        boite.appendChild(p);
        return boite;
    }

    function bloc(b) {
        switch (b.t) {
            case "p": {
                const p = el("p");
                ajouterTexte(p, b.x);
                return p;
            }
            case "h":
                return el("h2", "cours-h", typo(b.x));
            case "liste":
            case "etapes": {
                const liste = el(b.t === "liste" ? "ul" : "ol", b.t === "liste" ? "cours-liste" : "cours-liste cours-etapes");
                b.x.forEach(function (t) {
                    const li = el("li");
                    ajouterTexte(li, t);
                    liste.appendChild(li);
                });
                return liste;
            }
            case "exemple":
            case "astuce":
            case "attention":
                return encart(b.t, b.x);
            case "code": {
                const fig = el("figure", "cours-code");
                if (b.langage) fig.appendChild(el("figcaption", "cours-code-langue", b.langage));
                const pre = el("pre");
                pre.tabIndex = 0;
                pre.appendChild(el("code", "", b.x, true));
                fig.appendChild(pre);
                return fig;
            }
            case "tableau": {
                const zone = el("div", "cours-tableau");
                zone.tabIndex = 0;
                zone.setAttribute("role", "region");
                zone.setAttribute("aria-label", b.legende || "Tableau");
                const table = el("table");
                if (b.legende) table.appendChild(el("caption", "", b.legende));
                const tete = el("tr");
                b.tete.forEach(function (t) {
                    const th = el("th");
                    th.scope = "col";
                    ajouterTexte(th, t);
                    tete.appendChild(th);
                });
                table.appendChild(el("thead")).appendChild(tete);
                const corps = el("tbody");
                b.lignes.forEach(function (ligne) {
                    const tr = el("tr");
                    ligne.forEach(function (cellule) {
                        const td = el("td");
                        ajouterTexte(td, cellule);
                        tr.appendChild(td);
                    });
                    corps.appendChild(tr);
                });
                table.appendChild(corps);
                zone.appendChild(table);
                return zone;
            }
            case "flux": {
                const flux = el("div", "cours-flux");
                b.x.forEach(function (t, i) {
                    if (i > 0) flux.appendChild(icone("fleche-droite", "cours-flux-fleche"));
                    flux.appendChild(el("span", "cours-flux-etape", typo(t)));
                });
                return flux;
            }
        }
        return null;
    }

    // ----- Les 3 questions -----
    function creerQuiz(d, data, pos) {
        const notion = data.notions[pos];
        const questions = notion.questions;
        const section = el("section", "cours-quiz");
        section.id = "cours-quiz";
        section.appendChild(el("h2", "cours-quiz-titre", "Teste-toi"));
        const zone = el("div", "cours-quiz-zone");
        section.appendChild(zone);

        let numero = 0;
        let score = 0;

        function afficherQuestion() {
            const q = questions[numero];
            let repondu = false;
            zone.replaceChildren();

            const entete = el("div", "cours-q-entete");
            entete.appendChild(el("span", "cours-q-compteur", "Question " + (numero + 1) + " sur " + questions.length));
            const points = el("span", "cours-q-points");
            points.setAttribute("aria-hidden", "true");
            questions.forEach(function (_, i) {
                points.appendChild(el("span", i < numero ? "fait" : (i === numero ? "courant" : "")));
            });
            entete.appendChild(points);
            zone.appendChild(entete);

            const texte = el("p", "cours-q-texte");
            ajouterTexte(texte, q.q);
            zone.appendChild(texte);

            const choix = el("div", "cours-choix");
            choix.setAttribute("role", "group");
            choix.setAttribute("aria-label", "Réponses possibles");
            const retour = el("div", "cours-retour");
            retour.setAttribute("role", "status");
            const boutons = [];

            melanger(q.choix.map(function (t, i) { return { texte: t, bon: i === q.bonne }; })).forEach(function (c) {
                const b = el("button", "cours-choix-btn");
                b.type = "button";
                b.dataset.bon = c.bon ? "1" : "0";
                b.appendChild(el("span", "cours-choix-texte", c.texte));
                b.addEventListener("click", function () {
                    if (repondu) return;
                    repondu = true;
                    if (c.bon) score++;
                    boutons.forEach(function (autre) {
                        autre.disabled = true;
                        if (autre.dataset.bon === "1") {
                            autre.classList.add("est-bon");
                            autre.appendChild(icone("valide-rond", "cours-choix-marque"));
                        }
                    });
                    if (!c.bon) b.classList.add("est-faux");

                    retour.appendChild(el("p", "cours-verdict " + (c.bon ? "est-bon" : "est-faux"),
                        c.bon ? "Bonne réponse" : "Pas tout à fait. La bonne réponse est marquée."));
                    const expl = el("p", "cours-explication");
                    ajouterTexte(expl, q.explication);
                    retour.appendChild(expl);

                    const dernier = numero === questions.length - 1;
                    const suite = el("button", "btn-primaire cours-q-suite", dernier ? "Voir mon résultat" : "Question suivante");
                    suite.type = "button";
                    suite.addEventListener("click", function () {
                        if (dernier) afficherResultat();
                        else { numero++; afficherQuestion(); }
                    });
                    retour.appendChild(suite);
                    suite.focus({ preventScroll: false });
                });
                boutons.push(b);
                choix.appendChild(b);
            });
            zone.appendChild(choix);
            zone.appendChild(retour);
        }

        function afficherResultat() {
            enregistrerResultat(d.id, notion.id, score);
            zone.replaceChildren();

            const boite = el("div", "cours-resultat");
            boite.appendChild(el("div", "cours-score", score + "/" + questions.length));
            const message = score === questions.length
                ? "Parfait, tu as bien compris cette notion."
                : (score === questions.length - 1
                    ? "Presque. Relis le cours pour les points ratés, puis réessaie."
                    : "Pas de souci. Relis la leçon calmement et refais les questions : c'est comme ça qu'on apprend.");
            const texte = el("p", "cours-resultat-texte", message);
            texte.tabIndex = -1;
            boite.appendChild(texte);

            const actions = el("div", "cours-actions");
            const suivante = data.notions[pos + 1];
            if (suivante) {
                actions.appendChild(lien("btn-primaire", "Notion suivante", "#/" + d.id + "/" + suivante.id));
            } else {
                const liste = index;
                const i = liste.findIndex(function (x) { return x.id === d.id; });
                const domaineSuivant = liste[i + 1];
                if (domaineSuivant) {
                    actions.appendChild(lien("btn-primaire", "Domaine suivant", "#/" + domaineSuivant.id));
                } else {
                    actions.appendChild(lien("btn-primaire", "Voir tous les cours", "#/"));
                }
            }
            const refaire = el("button", "btn-secondaire", "Refaire les questions");
            refaire.type = "button";
            refaire.addEventListener("click", function () {
                numero = 0;
                score = 0;
                afficherQuestion();
            });
            actions.appendChild(refaire);
            actions.appendChild(lien("cours-lien-retour", "Retour aux notions de « " + d.titre + " »", "#/" + d.id));
            boite.appendChild(actions);

            zone.appendChild(boite);
            texte.focus({ preventScroll: true });
        }

        afficherQuestion();
        return section;
    }

    function vueLecon(d, data, pos) {
        const notion = data.notions[pos];
        document.title = notion.titre + " — " + d.titre + " — Étudiants IT";
        titreEntete(d.titre);
        ecrire(CLE_DERNIER, cle(d.id, notion.id));

        const page = el("div", "cours-lecon-page");

        const entete = el("header", "cours-lecon-entete");
        entete.appendChild(el("p", "domaine-ital", d.titre));
        const titre = el("h1", "cours-titre-lecon", notion.titre);
        titre.tabIndex = -1;
        entete.appendChild(titre);
        entete.appendChild(el("p", "cours-meta", "Notion " + (pos + 1) + " sur " + data.notions.length + ", " + notion.duree + " min de lecture"));
        const r = resultatNotion(d.id, notion.id);
        if (r) {
            const deja = el("p", "cours-deja");
            deja.appendChild(icone("valide-rond"));
            deja.appendChild(document.createTextNode("Déjà terminée, meilleur score : " + r.score + "/3"));
            entete.appendChild(deja);
        }
        page.appendChild(entete);

        const article = el("article", "cours-lecon");
        notion.contenu.forEach(function (b) {
            const e = bloc(b);
            if (e) article.appendChild(e);
        });

        const retenir = el("aside", "cours-retenir");
        retenir.appendChild(el("h2", "cours-retenir-titre", "À retenir"));
        const liste = el("ul", "cours-liste");
        notion.retenir.forEach(function (t) {
            const li = el("li");
            ajouterTexte(li, t);
            liste.appendChild(li);
        });
        retenir.appendChild(liste);
        article.appendChild(retenir);
        page.appendChild(article);

        page.appendChild(creerQuiz(d, data, pos));

        // Notion précédente / suivante
        const nav = el("nav", "cours-pager");
        nav.setAttribute("aria-label", "Autres notions");
        const avant = data.notions[pos - 1];
        const apres = data.notions[pos + 1];
        if (avant) {
            const a = lien("cours-pager-lien cours-pager-avant", "", "#/" + d.id + "/" + avant.id);
            a.appendChild(icone("gauche"));
            const t = el("span", "cours-pager-texte");
            t.appendChild(el("span", "cours-pager-sens", "Notion précédente"));
            t.appendChild(el("span", "cours-pager-titre", avant.titre));
            a.appendChild(t);
            nav.appendChild(a);
        }
        if (apres) {
            const a = lien("cours-pager-lien cours-pager-apres", "", "#/" + d.id + "/" + apres.id);
            const t = el("span", "cours-pager-texte");
            t.appendChild(el("span", "cours-pager-sens", "Notion suivante"));
            t.appendChild(el("span", "cours-pager-titre", apres.titre));
            a.appendChild(t);
            a.appendChild(icone("droite"));
            nav.appendChild(a);
        }
        if (nav.childNodes.length) page.appendChild(nav);

        racine.replaceChildren(page);
        return titre;
    }

    // =============== VUES D'ERREUR ===============

    function vueMessage(nomIcone, texteTitre, texte) {
        const page = el("div", "etat-vide cours-message");
        const rond = el("div", "etat-vide-icone");
        rond.appendChild(icone(nomIcone));
        page.appendChild(rond);
        const titre = el("h1", "etat-vide-titre", texteTitre);
        titre.tabIndex = -1;
        page.appendChild(titre);
        page.appendChild(el("p", "etat-vide-texte", texte));
        return { page: page, titre: titre };
    }

    function vueIntrouvable() {
        document.title = "Page introuvable — Cours — Étudiants IT";
        titreEntete("Cours");
        const v = vueMessage("chercher", "Cette leçon n'existe pas", "L'adresse est peut-être incorrecte, ou la leçon a changé de place.");
        v.page.appendChild(lien("btn-primaire", "Voir tous les cours", "#/"));
        racine.replaceChildren(v.page);
        return v.titre;
    }

    function vueErreur() {
        document.title = "Cours — Étudiants IT";
        titreEntete("Cours");
        const v = vueMessage("alerte", "Impossible de charger les cours", "Vérifie ta connexion Internet, puis réessaie. Une leçon déjà ouverte reste disponible sans connexion.");
        const bouton = el("button", "btn-primaire", "Réessayer");
        bouton.type = "button";
        bouton.addEventListener("click", afficher);
        v.page.appendChild(bouton);
        racine.replaceChildren(v.page);
        return v.titre;
    }

    // =============== AIGUILLAGE ===============

    async function afficher() {
        const jeton = ++jetonAffichage;
        const parties = location.hash.replace(/^#\/?/, "").split("/").filter(Boolean).map(function (p) {
            try { return decodeURIComponent(p); } catch (erreur) { return p; }
        });

        if (!index) racine.replaceChildren(el("p", "cours-chargement", "Chargement des cours…"));

        let titre = null;
        try {
            await chargerIndex();
            if (jeton !== jetonAffichage) return;

            if (parties.length === 0) {
                titre = vueAccueil();
            } else {
                const d = index.find(function (x) { return x.id === parties[0]; });
                if (!d) {
                    titre = vueIntrouvable();
                } else if (parties.length === 1) {
                    titre = vueDomaine(d);
                } else {
                    const data = await chargerDomaine(d.id);
                    if (jeton !== jetonAffichage) return;
                    const pos = data.notions.findIndex(function (n) { return n.id === parties[1]; });
                    titre = pos < 0 ? vueIntrouvable() : vueLecon(d, data, pos);
                }
            }
        } catch (erreur) {
            if (jeton !== jetonAffichage) return;
            titre = vueErreur();
        }

        window.scrollTo(0, 0);
        if (titre) titre.focus({ preventScroll: true });
    }

    window.addEventListener("hashchange", afficher);
    afficher();
})();
