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

    function el(balise, classe, texte) {
        const e = document.createElement(balise);
        if (classe) e.className = classe;
        if (texte !== undefined && texte !== null) e.textContent = texte;
        return e;
    }

    // Espaces insécables avant : ; ! ? et autour des guillemets français
    function typo(t) {
        return String(t)
            .replace(/« /g, "« ")
            .replace(/ »/g, " »")
            .replace(/ ([:;!?])/g, " $1");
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
                parent.appendChild(el("code", "cours-code-inline", morceau.slice(1, -1)));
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

    function barre(fait, total, etiquette) {
        const b = el("div", "cours-barre");
        b.setAttribute("role", "progressbar");
        b.setAttribute("aria-valuemin", "0");
        b.setAttribute("aria-valuemax", String(total));
        b.setAttribute("aria-valuenow", String(fait));
        b.setAttribute("aria-label", etiquette);
        const rempli = el("span");
        rempli.style.width = (total ? Math.round(100 * fait / total) : 0) + "%";
        b.appendChild(rempli);
        return b;
    }

    function lien(classe, texte, adresse) {
        const a = el("a", classe, texte);
        a.href = adresse;
        return a;
    }

    function filAriane(elements) {
        const nav = el("nav", "cours-ariane");
        nav.setAttribute("aria-label", "Fil d'Ariane");
        elements.forEach(function (e, i) {
            if (i > 0) nav.appendChild(el("span", "cours-ariane-sep", "›"));
            if (e.adresse) nav.appendChild(lien("", e.texte, e.adresse));
            else nav.appendChild(el("span", "cours-ariane-ici", e.texte));
        });
        return nav;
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

    // =============== VUE : ACCUEIL (liste des domaines) ===============

    function vueAccueil() {
        document.title = TITRE_ACCUEIL;
        const toutes = listeNotions();
        const faites = toutes.filter(function (x) { return resultatNotion(x.domaine.id, x.notion.id); }).length;
        const minutesTotales = totalMinutes(toutes.map(function (x) { return x.notion; }));

        const page = el("div", "cours-accueil");

        // --- En-tête ---
        const entete = el("header", "cours-entete");
        const titre = el("h1", "cours-titre", "Cours d'informatique");
        titre.tabIndex = -1;
        entete.appendChild(titre);
        entete.appendChild(el("p", "cours-intro",
            "Les notions de base de chaque domaine, expliquées simplement. Chaque leçon se termine par 3 questions pour vérifier que tu as compris."));

        const chiffres = el("ul", "cours-chiffres");
        [pluriel(index.length, "domaine"), pluriel(toutes.length, "notion"), minutes(minutesTotales) + " de lecture"].forEach(function (t) {
            chiffres.appendChild(el("li", "", t));
        });
        entete.appendChild(chiffres);

        const suite = notionARepartir();
        const actions = el("div", "cours-actions");
        if (suite) {
            actions.appendChild(lien("btn-primaire", suite.verbe + " : " + suite.cible.notion.titre,
                "#/" + suite.cible.domaine.id + "/" + suite.cible.notion.id));
        } else if (faites === 0 && toutes.length) {
            actions.appendChild(lien("btn-primaire", "Commencer par les bases",
                "#/" + toutes[0].domaine.id + "/" + toutes[0].notion.id));
        }
        if (actions.childNodes.length) entete.appendChild(actions);

        if (faites > 0) {
            const suivi = el("div", "cours-suivi");
            suivi.appendChild(el("p", "cours-suivi-texte",
                "Ta progression : " + faites + " notion" + (faites > 1 ? "s" : "") + " sur " + toutes.length + (faites === toutes.length ? " — bravo, tout est terminé !" : "")));
            suivi.appendChild(barre(faites, toutes.length, "Progression globale"));
            entete.appendChild(suivi);
        }
        page.appendChild(entete);

        // --- Les domaines ---
        const grille = el("div", "cours-grille");
        index.forEach(function (d, i) {
            const carte = lien("cours-carte", "", "#/" + d.id);
            carte.style.setProperty("--accent", d.couleur);

            const haut = el("div", "cours-carte-haut");
            haut.appendChild(el("span", "cours-carte-icone", d.icone));
            if (i === 0 && faites === 0) haut.appendChild(el("span", "cours-etiquette", "Commence ici"));
            carte.appendChild(haut);

            carte.appendChild(el("h2", "cours-carte-titre", d.titre));
            carte.appendChild(el("p", "cours-carte-desc", d.description));
            carte.appendChild(el("p", "cours-carte-meta",
                pluriel(d.notions.length, "notion") + " · " + minutes(totalMinutes(d.notions))));

            const f = nbFaites(d);
            carte.appendChild(barre(f, d.notions.length, "Progression : " + d.titre));
            carte.appendChild(el("p", "cours-carte-fait",
                f === 0 ? "Pas encore commencé" : (f === d.notions.length ? "✓ Terminé" : f + " sur " + d.notions.length + " terminées")));
            grille.appendChild(carte);
        });
        page.appendChild(grille);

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
        const page = el("div", "cours-domaine");
        page.style.setProperty("--accent", d.couleur);

        page.appendChild(filAriane([{ texte: "Cours", adresse: "#/" }, { texte: d.titre }]));

        const entete = el("header", "cours-entete cours-entete-domaine");
        entete.appendChild(el("span", "cours-grande-icone", d.icone));
        const titre = el("h1", "cours-titre", d.titre);
        titre.tabIndex = -1;
        entete.appendChild(titre);
        entete.appendChild(el("p", "cours-intro", d.description));
        entete.appendChild(el("p", "cours-meta",
            pluriel(d.notions.length, "notion") + " · " + minutes(totalMinutes(d.notions)) + " · 3 questions par notion"));

        const f = nbFaites(d);
        if (f > 0) {
            const suivi = el("div", "cours-suivi");
            suivi.appendChild(el("p", "cours-suivi-texte",
                f === d.notions.length ? "✓ Tu as terminé ce domaine" : f + " notion" + (f > 1 ? "s" : "") + " terminée" + (f > 1 ? "s" : "") + " sur " + d.notions.length));
            suivi.appendChild(barre(f, d.notions.length, "Progression : " + d.titre));
            entete.appendChild(suivi);
        }

        const prochaine = d.notions.find(function (n) { return !resultatNotion(d.id, n.id); }) || d.notions[0];
        const actions = el("div", "cours-actions");
        actions.appendChild(lien("btn-primaire",
            f === 0 ? "Commencer" : (f === d.notions.length ? "Revoir la première notion" : "Continuer : " + prochaine.titre),
            "#/" + d.id + "/" + prochaine.id));
        entete.appendChild(actions);
        page.appendChild(entete);

        const parcours = el("ol", "cours-parcours");
        d.notions.forEach(function (n, i) {
            const r = resultatNotion(d.id, n.id);
            const li = el("li", "cours-etape" + (r ? " est-fait" : ""));
            const a = lien("cours-etape-lien", "", "#/" + d.id + "/" + n.id);

            a.appendChild(el("span", "cours-numero", r ? "✓" : String(i + 1)));
            const corps = el("span", "cours-etape-corps");
            corps.appendChild(el("span", "cours-etape-titre", n.titre));
            corps.appendChild(el("span", "cours-etape-resume", n.resume));
            corps.appendChild(el("span", "cours-etape-meta", n.duree + " min de lecture · 3 questions"));
            a.appendChild(corps);
            if (r) a.appendChild(el("span", "cours-note", r.score + "/3"));
            li.appendChild(a);
            parcours.appendChild(li);
        });
        page.appendChild(parcours);

        racine.replaceChildren(page);
        return titre;
    }

    // =============== VUE : UNE LEÇON ===============

    function encart(type, texte) {
        const etiquettes = { exemple: "📌 Exemple", astuce: "💡 Astuce", attention: "⚠️ Attention" };
        const boite = el("aside", "cours-encart cours-" + type);
        boite.appendChild(el("span", "cours-encart-etiquette", etiquettes[type]));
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
                pre.appendChild(el("code", "", b.x));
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
                    if (i > 0) {
                        const fleche = el("span", "cours-flux-fleche");
                        fleche.setAttribute("aria-hidden", "true");
                        flux.appendChild(fleche);
                    }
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
        section.appendChild(el("h2", "cours-quiz-titre", "🧠 Teste-toi"));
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

            melanger(q.choix.map(function (t, i) { return { texte: t, bon: i === q.bonne }; })).forEach(function (c, i) {
                const b = el("button", "cours-choix-btn");
                b.type = "button";
                b.dataset.bon = c.bon ? "1" : "0";
                b.appendChild(el("span", "cours-choix-lettre", "ABCD".charAt(i)));
                b.appendChild(el("span", "cours-choix-texte", c.texte));
                b.addEventListener("click", function () {
                    if (repondu) return;
                    repondu = true;
                    if (c.bon) score++;
                    boutons.forEach(function (autre) {
                        autre.disabled = true;
                        if (autre.dataset.bon === "1") {
                            autre.classList.add("est-bon");
                            autre.appendChild(el("span", "cours-choix-marque", "✓"));
                        }
                    });
                    if (!c.bon) {
                        b.classList.add("est-faux");
                        b.appendChild(el("span", "cours-choix-marque", "✗"));
                    }

                    const verdict = el("p", "cours-verdict " + (c.bon ? "est-bon" : "est-faux"),
                        c.bon ? "✅ Bonne réponse !" : "❌ Pas tout à fait. La bonne réponse est en vert.");
                    retour.appendChild(verdict);
                    const expl = el("p", "cours-explication");
                    ajouterTexte(expl, q.explication);
                    retour.appendChild(expl);

                    const dernier = numero === questions.length - 1;
                    const suite = el("button", "btn-primaire cours-q-suite", dernier ? "Voir mon résultat" : "Question suivante →");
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
                ? "🎉 Parfait ! Tu as bien compris cette notion."
                : (score === questions.length - 1
                    ? "👍 Presque ! Relis le cours pour les points que tu as ratés, puis réessaie."
                    : "📖 Pas de souci. Relis la leçon calmement et refais les questions : c'est comme ça qu'on apprend.");
            const texte = el("p", "cours-resultat-texte", message);
            texte.tabIndex = -1;
            boite.appendChild(texte);

            const actions = el("div", "cours-actions cours-actions-centre");
            const suivante = data.notions[pos + 1];
            if (suivante) {
                actions.appendChild(lien("btn-primaire", "Notion suivante : " + suivante.titre, "#/" + d.id + "/" + suivante.id));
            } else {
                const liste = index;
                const i = liste.findIndex(function (x) { return x.id === d.id; });
                const domaineSuivant = liste[i + 1];
                if (domaineSuivant) {
                    actions.appendChild(lien("btn-primaire", "Domaine suivant : " + domaineSuivant.titre, "#/" + domaineSuivant.id));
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
        ecrire(CLE_DERNIER, cle(d.id, notion.id));

        const page = el("div", "cours-lecon-page");
        page.style.setProperty("--accent", d.couleur);
        page.appendChild(filAriane([
            { texte: "Cours", adresse: "#/" },
            { texte: d.titre, adresse: "#/" + d.id },
            { texte: notion.titre }
        ]));

        const entete = el("header", "cours-lecon-entete");
        entete.appendChild(el("p", "cours-kicker",
            d.icone + " " + d.titre + " · Notion " + (pos + 1) + " sur " + data.notions.length + " · " + notion.duree + " min de lecture"));
        const titre = el("h1", "cours-titre cours-titre-lecon", notion.titre);
        titre.tabIndex = -1;
        entete.appendChild(titre);
        const r = resultatNotion(d.id, notion.id);
        if (r) entete.appendChild(el("p", "cours-deja", "✓ Déjà terminée · meilleur score : " + r.score + "/3"));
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
            a.appendChild(el("span", "cours-pager-sens", "← Notion précédente"));
            a.appendChild(el("span", "cours-pager-titre", avant.titre));
            nav.appendChild(a);
        }
        if (apres) {
            const a = lien("cours-pager-lien cours-pager-apres", "", "#/" + d.id + "/" + apres.id);
            a.appendChild(el("span", "cours-pager-sens", "Notion suivante →"));
            a.appendChild(el("span", "cours-pager-titre", apres.titre));
            nav.appendChild(a);
        }
        if (nav.childNodes.length) page.appendChild(nav);

        racine.replaceChildren(page);
        return titre;
    }

    // =============== VUES D'ERREUR ===============

    function vueIntrouvable() {
        document.title = "Page introuvable — Cours — Étudiants IT";
        const page = el("div", "cours-message");
        page.appendChild(el("span", "cours-grande-icone", "🔎"));
        const titre = el("h1", "cours-titre", "Cette leçon n'existe pas");
        titre.tabIndex = -1;
        page.appendChild(titre);
        page.appendChild(el("p", "cours-intro", "L'adresse est peut-être incorrecte, ou la leçon a changé de place."));
        page.appendChild(lien("btn-primaire", "Voir tous les cours", "#/"));
        racine.replaceChildren(page);
        return titre;
    }

    function vueErreur() {
        document.title = "Cours — Étudiants IT";
        const page = el("div", "cours-message");
        page.appendChild(el("span", "cours-grande-icone", "📡"));
        const titre = el("h1", "cours-titre", "Impossible de charger les cours");
        titre.tabIndex = -1;
        page.appendChild(titre);
        page.appendChild(el("p", "cours-intro", "Vérifie ta connexion Internet, puis réessaie. Une leçon déjà ouverte reste disponible sans connexion."));
        const bouton = el("button", "btn-primaire", "Réessayer");
        bouton.type = "button";
        bouton.addEventListener("click", afficher);
        page.appendChild(bouton);
        racine.replaceChildren(page);
        return titre;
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
