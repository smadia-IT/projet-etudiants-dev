// ============================================
// PAGE RÉVISION — VERSION AMÉLIORÉE
// ============================================
// 2 modes : Apprentissage (découverte) + Quiz (test)
// ============================================

document.addEventListener("DOMContentLoaded", function() {
    
    // ===== RÉFÉRENCES DOM =====
    const ecranVide = document.getElementById("ecran-vide");
    const ecranAccueil = document.getElementById("ecran-accueil");
    const ecranApprentissage = document.getElementById("ecran-apprentissage");
    const ecranRevision = document.getElementById("ecran-revision");
    const ecranFinRevision = document.getElementById("ecran-fin-revision");
    
    // Accueil
    const btnModeApprentissage = document.getElementById("btn-mode-apprentissage");
    const btnModeQuiz = document.getElementById("btn-mode-quiz");
    const btnToutEffacer = document.getElementById("btn-tout-effacer");
    const statsRevision = document.getElementById("stats-revision");
    
    // Apprentissage
    const compteurApprentissage = document.getElementById("compteur-apprentissage");
    const apprentissageMotTitre = document.getElementById("apprentissage-mot-titre");
    const apprentissageDomaine = document.getElementById("apprentissage-domaine");
    const apprentissageNiveau = document.getElementById("apprentissage-niveau");
    const apprentissageDefinition = document.getElementById("apprentissage-definition");
    const apprentissageExplication = document.getElementById("apprentissage-explication");
    const apprentissageExemple = document.getElementById("apprentissage-exemple");
    const btnPrecedentApprentissage = document.getElementById("btn-precedent-apprentissage");
    const btnSuivantApprentissage = document.getElementById("btn-suivant-apprentissage");
    const btnQuitterApprentissage = document.getElementById("btn-quitter-apprentissage");
    
    // Quiz
    const compteurRevision = document.getElementById("compteur-revision");
    const progressionRevision = document.getElementById("progression-revision");
    const texteRevision = document.getElementById("texte-revision");
    const optionsRevision = document.getElementById("options-revision");
    const feedbackRevision = document.getElementById("feedback-revision");
    const btnSuivant = document.getElementById("btn-suivant-revision");
    
    // Fin
    const finTitre = document.getElementById("fin-titre");
    const resumeRevision = document.getElementById("resume-revision");
    const btnRecommencer = document.getElementById("btn-recommencer-revision");
    const finScore = document.getElementById("fin-score");
    const barreApprentissage = document.getElementById("barre-apprentissage");
    const barreRevision = document.getElementById("barre-revision");
    const statsMaitrise = document.getElementById("stats-maitrise");
    const barreMaitrise = document.getElementById("barre-maitrise");
    const N = window.NAVIGATION;
    
    // Apostrophes typographiques dans les textes affichés (comme sur les maquettes)
    const typo = t => String(t == null ? "" : t).replace(/'/g, "\u2019");

    // ===== ÉTAT =====
    let tousLesMots = [];
    let motsAReviser = [];          // Les mots de la liste de révision
    let motsAleatoires = [];         // Mots mélangés pour le quiz
    let indexApprentissage = 0;      // Position actuelle en mode Apprentissage
    let questionActuelle = 0;        // Position actuelle dans le quiz
    let repondu = false;             // Pour éviter les double-clics
    let bonsReponses = 0;            // Score du quiz
    
    // ============================================
    // CHARGEMENT DES DONNÉES
    // ============================================
    fetch("data/dictionnaire.json")
        .then(response => response.json())
        .then(donnees => {
            tousLesMots = donnees;
            console.log(`${tousLesMots.length} mots chargés pour la révision`);
            initialiser();
        })
        .catch(erreur => console.error("Erreur chargement dictionnaire :", erreur));
    
    function initialiser() {
        const liste = getListeRevision();
        
        modeAccueil();
        if (liste.length === 0) {
            ecranVide.classList.remove("cache");
            return;
        }
        
        ecranAccueil.classList.remove("cache");
        majStatsAccueil();
    }
    
    function majStatsAccueil() {
        const liste = getListeRevision();
        const maitrises = compterMaitrises();
        statsRevision.textContent = `Tu as ${liste.length} mot${liste.length > 1 ? "s" : ""} dans ta liste de révision.`;
        statsMaitrise.textContent = `Mots maîtrisés : ${maitrises} sur ${liste.length}`;
        barreMaitrise.style.width = (liste.length ? Math.round(maitrises / liste.length * 100) : 0) + "%";
    }

    // ===== EN-TÊTE : flèche retour (accueil) ou croix + « Mot 1 sur N » (session) =====
    function retourAuMenu() {
        let memeSite = false;
        try { memeSite = !!document.referrer && new URL(document.referrer).origin === window.location.origin; } catch (e) { /* ignore */ }
        if (window.history.length > 1 && memeSite) window.history.back();
        else window.location.href = "plus.html";
    }
    function modeAccueil() {
        document.body.classList.remove("rev-en-session");
        if (N) { N.definirRetour("fleche-gauche", retourAuMenu, "Retour"); N.definirInfo(""); N.definirTitre("Révision"); }
    }
    function modeSession() {
        document.body.classList.add("rev-en-session");
        if (N) {
            N.definirRetour("fermer", function () {
                if (confirm("Quitter la révision ? Ta progression est enregistrée.")) { afficherEcran(ecranAccueil); majStatsAccueil(); }
            }, "Quitter la révision");
        }
    }
    function majInfo(i, total) {
        const texte = `Mot ${i} sur ${total}`;
        if (N) N.definirInfo(texte);
        return texte;
    }

    // ============================================
    // NAVIGATION ENTRE ÉCRANS
    // ============================================
    function afficherEcran(ecran) {
        [ecranVide, ecranAccueil, ecranApprentissage, ecranRevision, ecranFinRevision].forEach(e => {
            e.classList.add("cache");
        });
        ecran.classList.remove("cache");
        if (ecran === ecranApprentissage || ecran === ecranRevision) modeSession(); else modeAccueil();
        window.scrollTo({ top: 0 });
    }
    
    // ============================================
    // BOUTONS ACCUEIL
    // ============================================
    btnModeApprentissage.addEventListener("click", demarrerApprentissage);
    btnModeQuiz.addEventListener("click", demarrerQuiz);
    
    btnToutEffacer.addEventListener("click", function() {
        if (confirm("Vider toute ta liste de révision ?")) {
            viderListeRevision();
            location.reload();
        }
    });
    
    // ============================================
    // MODE APPRENTISSAGE
    // ============================================
    function demarrerApprentissage() {
        const liste = getListeRevision();
        if (liste.length === 0) {
            location.reload();
            return;
        }
        
        // Construire la liste complète des mots à réviser
        motsAReviser = liste.map(item => {
            const motComplet = tousLesMots.find(m => m.mot === item.mot);
            return { ...motComplet, maitrise: item.maitrise };
        }).filter(m => m.mot);
        
        // Trier : les moins maîtrisés d'abord
        motsAReviser.sort((a, b) => a.maitrise - b.maitrise);
        
        indexApprentissage = 0;
        afficherEcran(ecranApprentissage);
        afficherMotApprentissage();
    }
    
    function afficherMotApprentissage() {
        const mot = motsAReviser[indexApprentissage];
        if (!mot) return;
        
        compteurApprentissage.textContent = majInfo(indexApprentissage + 1, motsAReviser.length);
        barreApprentissage.style.width = Math.round((indexApprentissage + 1) / motsAReviser.length * 100) + "%";
        apprentissageMotTitre.textContent = mot.mot;
        apprentissageDomaine.textContent = mot.domaine || "";
        const niveauMot = mot.niveau || "Débutant";
        apprentissageNiveau.textContent = niveauMot;
        apprentissageNiveau.className = "niveau niveau-" + niveauMot.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
        apprentissageDefinition.textContent = typo(mot.definition || "—");
        apprentissageExplication.textContent = typo(mot.explication || "Pas encore d'explication pour ce mot.");
        apprentissageExemple.textContent = typo(mot.exemple || "Pas encore d'exemple pour ce mot.");
        
        // Désactiver Précédent si on est au début
        btnPrecedentApprentissage.disabled = (indexApprentissage === 0);
        
        // Adapter le bouton Suivant
        if (indexApprentissage === motsAReviser.length - 1) {
            btnSuivantApprentissage.textContent = "Passer au quiz";
        } else {
            btnSuivantApprentissage.textContent = "Suivant";
        }
    }
    
    btnPrecedentApprentissage.addEventListener("click", function() {
        if (indexApprentissage > 0) {
            indexApprentissage--;
            afficherMotApprentissage();
        }
    });
    
    btnSuivantApprentissage.addEventListener("click", function() {
        if (indexApprentissage < motsAReviser.length - 1) {
            indexApprentissage++;
            afficherMotApprentissage();
        } else {
            // Fin de l’apprentissage : on lance le quiz
            demarrerQuiz();
        }
    });
    
    btnQuitterApprentissage.addEventListener("click", function() {
        afficherEcran(ecranAccueil);
        majStatsAccueil();
    });
    
    // ============================================
    // MODE QUIZ
    // ============================================
    function demarrerQuiz() {
        const liste = getListeRevision();
        if (liste.length === 0) {
            location.reload();
            return;
        }
        
        // Reconstruire la liste des mots (au cas où on vient de l'apprentissage)
        if (motsAReviser.length === 0) {
            motsAReviser = liste.map(item => {
                const motComplet = tousLesMots.find(m => m.mot === item.mot);
                return { ...motComplet, maitrise: item.maitrise };
            }).filter(m => m.mot);
        }
        
        // Mélanger les mots pour le quiz
        motsAleatoires = [...motsAReviser].sort(() => Math.random() - 0.5);
        
        questionActuelle = 0;
        bonsReponses = 0;
        
        afficherEcran(ecranRevision);
        afficherQuestionRevision();
    }
    
    function afficherQuestionRevision() {
        const mot = motsAleatoires[questionActuelle];
        repondu = false;
        
        compteurRevision.textContent = majInfo(questionActuelle + 1, motsAleatoires.length);
        barreRevision.style.width = Math.round((questionActuelle + 1) / motsAleatoires.length * 100) + "%";
        progressionRevision.textContent = `${compterMaitrises()} sur ${motsAleatoires.length} maîtrisés`;
        
        // Générer 3 mauvaises définitions (dans le dictionnaire complet)
        const autresMots = tousLesMots.filter(m => m.mot !== mot.mot);
        const mauvaises = [...autresMots]
            .sort(() => Math.random() - 0.5)
            .slice(0, 3)
            .map(m => m.definition);
        
        // Mélanger les 4 options
        const options = [mot.definition, ...mauvaises]
            .sort(() => Math.random() - 0.5);
        
        texteRevision.textContent = typo(`Que signifie « ${mot.mot} » ?`);
        
        optionsRevision.innerHTML = "";
        options.forEach(option => {
            const btn = document.createElement("button");
            btn.className = "option";
            btn.textContent = typo(option);
            btn.addEventListener("click", () => verifierReponseRevision(btn, option, mot));
            optionsRevision.appendChild(btn);
        });
        
        optionsRevision.className = "options-reponse rev-options type-definition";
        feedbackRevision.classList.add("cache");
        btnSuivant.classList.add("cache");
    }
    
    function verifierReponseRevision(btnClique, optionChoisie, mot) {
        if (repondu) return;
        repondu = true;
        
        const estBonne = optionChoisie === mot.definition || optionChoisie === typo(mot.definition);
        
        // Désactiver toutes les options + colorer la bonne
        const toutesLesOptions = optionsRevision.querySelectorAll(".option");
        toutesLesOptions.forEach(opt => {
            opt.disabled = true;
            if (opt.textContent === typo(mot.definition)) {
                opt.classList.add("bonne");
            }
        });
        
        if (!estBonne) {
            btnClique.classList.add("mauvaise");
        }
        
        // Mettre à jour la maîtrise dans le localStorage
        mettreAJourMaitrise(mot.mot, estBonne);
        
        if (estBonne) bonsReponses++;
        
        // Retour sur la réponse : texte seulement, construit sans HTML inséré
        feedbackRevision.classList.remove("cache", "succes", "erreur");
        feedbackRevision.textContent = "";
        const ligneFeedback = (classe, texte) => {
            const el = document.createElement("p");
            if (classe) el.className = classe;
            el.textContent = texte;
            feedbackRevision.appendChild(el);
            return el;
        };
        const detail = (etiquette, texte) => {
            if (!texte) return;
            const p = ligneFeedback("", "");
            const e = document.createElement("span");
            e.className = "rev-feedback-etiquette";
            e.textContent = etiquette;
            p.appendChild(e);
            p.appendChild(document.createTextNode(texte));
        };
        feedbackRevision.classList.add(estBonne ? "succes" : "erreur");
        ligneFeedback("rev-feedback-titre", estBonne ? "Bonne réponse" : "Pas tout à fait");
        if (!estBonne) detail("La bonne réponse", typo(mot.definition));
        detail("En termes simples", typo(mot.explication));
        detail("Exemple concret", typo(mot.exemple));
        
        progressionRevision.textContent = `${compterMaitrises()} sur ${motsAleatoires.length} maîtrisés`;
        
        btnSuivant.classList.remove("cache");
        if (questionActuelle === motsAleatoires.length - 1) {
            btnSuivant.textContent = "Voir le résultat";
        } else {
            btnSuivant.textContent = "Mot suivant";
        }
    }
    
    btnSuivant.addEventListener("click", function() {
        questionActuelle++;
        
        if (questionActuelle >= motsAleatoires.length) {
            afficherFinRevision();
        } else {
            afficherQuestionRevision();
        }
    });
    
    // ============================================
    // ÉCRAN DE FIN
    // ============================================
    function afficherFinRevision() {
        afficherEcran(ecranFinRevision);
        
        const total = motsAleatoires.length;
        const pourcentage = Math.round((bonsReponses / total) * 100);
        
        finScore.textContent = `${bonsReponses} sur ${total}`;
        if (pourcentage >= 80) {
            finTitre.textContent = "Excellent";
        } else if (pourcentage >= 50) {
            finTitre.textContent = "Bien joué";
        } else {
            finTitre.textContent = "Continue tes efforts";
        }
        
        resumeRevision.textContent = `Tu as révisé ${total} mot${total > 1 ? "s" : ""} : ${pourcentage} % de bonnes réponses. Mots maîtrisés : ${compterMaitrises()} sur ${total}.`;
    }
    
    btnRecommencer.addEventListener("click", function() {
        demarrerQuiz();
    });
    
});