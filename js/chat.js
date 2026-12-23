// ============================================
// ASSISTANT IA — interface (via le serveur : le serveur appelle l'IA)
// Les conversations restent dans le téléphone (localStorage).
// Tout le texte est inséré avec textContent (jamais en HTML).
// ============================================

document.addEventListener("DOMContentLoaded", function () {

    const fil = document.getElementById("chat-fil");
    const formSaisie = document.getElementById("chat-saisie");
    const champQuestion = document.getElementById("chat-question");
    const btnEnvoyer = document.getElementById("chat-envoyer");
    const listeConversations = document.getElementById("liste-conversations");
    const feuilleHistorique = document.getElementById("chat-historique");
    const btnFermerHistorique = document.getElementById("chat-historique-fermer");

    const SUGGESTIONS = [
        "C’est quoi un algorithme ?",
        "Explique le DNS simplement",
        "Quelle différence entre RAM et SSD ?"
    ];

    const token = localStorage.getItem("token");

    // ===== ÉTAT =====
    let conversations = [];
    let conversationActive = null;
    let enAttente = false;
    let declencheurHistorique = null;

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

    function allerEnBas() {
        window.scrollTo({ top: document.documentElement.scrollHeight, behavior: "auto" });
    }

    // ===== STOCKAGE =====
    function chargerConversations() {
        try {
            const stockees = localStorage.getItem("conversationsChat");
            const lues = stockees ? JSON.parse(stockees) : [];
            conversations = Array.isArray(lues) ? lues : [];
        } catch (e) {
            conversations = [];
        }
    }

    function sauvegarderConversations() {
        try { localStorage.setItem("conversationsChat", JSON.stringify(conversations)); } catch (e) { /* stockage plein ou bloqué */ }
    }

    function getConversationActive() {
        return conversations.find(function (c) { return c.id === conversationActive; });
    }

    function creerNouvelleConversation() {
        // Pas besoin d'en créer une autre si la conversation en cours est encore vide
        const courante = getConversationActive();
        if (courante && courante.messages.length === 0) {
            fermerHistorique();
            afficherConversation();
            champQuestion.focus();
            return;
        }
        const nouvelle = {
            id: Date.now(),
            titre: "Nouvelle conversation",
            messages: [],
            dateCreation: new Date().toISOString()
        };
        conversations.push(nouvelle);
        conversationActive = nouvelle.id;
        sauvegarderConversations();
        fermerHistorique();
        afficherConversation();
        if (!champQuestion.closest("[hidden]")) champQuestion.focus();
    }

    function ouvrirConversation(id) {
        conversationActive = id;
        fermerHistorique();
        afficherConversation();
    }

    // ===== AFFICHAGE DU TEXTE DE L'ASSISTANT (mise en forme simple) =====
    // Gère : paragraphes, titres (#), listes (-, *, 1.), blocs de code (```), `code` et **gras**.
    function ajouterTexteEnLigne(parent, texte) {
        const motif = /(`[^`\n]+`|\*\*[^*\n]+\*\*)/g;
        let dernier = 0;
        let m;
        while ((m = motif.exec(texte)) !== null) {
            if (m.index > dernier) parent.appendChild(document.createTextNode(texte.slice(dernier, m.index)));
            const bout = m[0];
            if (bout.charAt(0) === "`") {
                parent.appendChild(el("code", "", bout.slice(1, -1)));
            } else {
                parent.appendChild(el("strong", "", bout.slice(2, -2)));
            }
            dernier = m.index + bout.length;
        }
        if (dernier < texte.length) parent.appendChild(document.createTextNode(texte.slice(dernier)));
    }

    function blocCode(code) {
        const bloc = el("div", "chat-code");
        const pre = document.createElement("pre");
        pre.appendChild(el("code", "", code));
        bloc.appendChild(pre);

        const copier = el("button", "chat-code-copier");
        copier.type = "button";
        copier.setAttribute("aria-label", "Copier le code");
        copier.appendChild(icone("copier"));
        copier.addEventListener("click", function () {
            function ok() {
                copier.replaceChildren(icone("valider"));
                copier.setAttribute("aria-label", "Code copié");
                setTimeout(function () {
                    copier.replaceChildren(icone("copier"));
                    copier.setAttribute("aria-label", "Copier le code");
                }, 1500);
            }
            if (navigator.clipboard && navigator.clipboard.writeText) {
                navigator.clipboard.writeText(code).then(ok, function () {});
            }
        });
        bloc.appendChild(copier);
        return bloc;
    }

    function rendreReponse(conteneur, texte) {
        conteneur.replaceChildren();
        const lignes = String(texte).replace(/\r\n/g, "\n").split("\n");
        let i = 0;
        let paragraphe = [];

        function viderParagraphe() {
            if (!paragraphe.length) return;
            const p = el("p");
            paragraphe.forEach(function (l, k) {
                if (k > 0) p.appendChild(document.createElement("br"));
                ajouterTexteEnLigne(p, l);
            });
            conteneur.appendChild(p);
            paragraphe = [];
        }

        while (i < lignes.length) {
            const ligne = lignes[i];

            if (/^\s*```/.test(ligne)) {
                viderParagraphe();
                const code = [];
                i++;
                while (i < lignes.length && !/^\s*```/.test(lignes[i])) { code.push(lignes[i]); i++; }
                i++; // fermeture du bloc
                conteneur.appendChild(blocCode(code.join("\n")));
                continue;
            }

            const titre = /^#{1,4}\s+(.*)$/.exec(ligne);
            if (titre) {
                viderParagraphe();
                const h = el("h3");
                ajouterTexteEnLigne(h, titre[1]);
                conteneur.appendChild(h);
                i++;
                continue;
            }

            if (/^\s*[-*]\s+/.test(ligne) || /^\s*\d+[.)]\s+/.test(ligne)) {
                viderParagraphe();
                const ordonnee = /^\s*\d+[.)]\s+/.test(ligne);
                const liste = el(ordonnee ? "ol" : "ul");
                const motif = ordonnee ? /^\s*\d+[.)]\s+(.*)$/ : /^\s*[-*]\s+(.*)$/;
                while (i < lignes.length && motif.test(lignes[i])) {
                    const li = el("li");
                    ajouterTexteEnLigne(li, motif.exec(lignes[i])[1]);
                    liste.appendChild(li);
                    i++;
                }
                conteneur.appendChild(liste);
                continue;
            }

            if (ligne.trim() === "") {
                viderParagraphe();
            } else {
                paragraphe.push(ligne);
            }
            i++;
        }
        viderParagraphe();
    }

    // ===== AFFICHAGE =====
    function ajouterQuestion(texte) {
        const q = el("p", "chat-question", texte);
        fil.appendChild(q);
        return q;
    }

    function ajouterReponse(texte, erreur) {
        const r = el("div", "chat-reponse" + (erreur ? " chat-erreur" : ""));
        if (erreur) r.textContent = texte; else rendreReponse(r, sansEmoji(texte)); // sansEmoji : aussi pour les anciennes conversations gardées sur l'appareil
        fil.appendChild(r);
        return r;
    }

    function creerAttente() {
        const r = el("div", "chat-reponse");
        const ind = el("span", "chat-reflexion");
        ind.setAttribute("role", "status");
        const points = el("span", "chat-points");
        points.setAttribute("aria-hidden", "true");
        for (let k = 0; k < 3; k++) points.appendChild(document.createElement("span"));
        ind.appendChild(points);
        ind.appendChild(document.createTextNode("Je réfléchis…"));
        r.appendChild(ind);
        fil.appendChild(r);
        return r;
    }

    function afficherVide() {
        const bloc = el("div", "chat-vide");

        const etat = el("div", "etat-vide");
        const rond = el("span", "etat-vide-icone");
        rond.appendChild(icone("etincelle"));
        etat.appendChild(rond);

        if (!token) {
            etat.appendChild(el("p", "etat-vide-titre", "Connecte-toi pour discuter"));
            etat.appendChild(el("p", "etat-vide-texte", "L’assistant répond à tes questions de cours et t’aide à comprendre une erreur de code."));
            const lien = el("a", "btn-primaire", "Se connecter");
            lien.href = "auth.html";
            etat.appendChild(lien);
            bloc.appendChild(etat);
            fil.appendChild(bloc);
            return;
        }

        etat.appendChild(el("p", "etat-vide-titre", "Pose ta première question"));
        etat.appendChild(el("p", "etat-vide-texte", "Un terme à comprendre, un point de cours, une erreur de code : je t’aide."));
        bloc.appendChild(etat);

        bloc.appendChild(el("h2", "titre-section chat-suggestions-titre", "Pour commencer"));
        const liste = el("div", "liste-lignes");
        SUGGESTIONS.forEach(function (texte) {
            const b = el("button", "chat-suggestion");
            b.type = "button";
            b.appendChild(icone("message"));
            b.appendChild(document.createTextNode(texte));
            b.addEventListener("click", function () {
                champQuestion.value = texte;
                envoyerMessage();
            });
            liste.appendChild(b);
        });
        bloc.appendChild(liste);
        fil.appendChild(bloc);
    }

    function afficherConversation() {
        fil.replaceChildren();
        formSaisie.hidden = !token;
        const conv = getConversationActive();
        if (!conv) return;

        if (conv.messages.length === 0) {
            afficherVide();
            return;
        }
        conv.messages.forEach(function (msg) {
            if (msg.role === "user") ajouterQuestion(msg.texte);
            else ajouterReponse(msg.texte, !!msg.erreur);
        });
        allerEnBas();
    }

    // ===== HISTORIQUE =====
    function formaterDate(texte) {
        const d = new Date(texte);
        if (isNaN(d.getTime())) return "";
        return d.toLocaleDateString("fr-FR", { day: "numeric", month: "short", year: "numeric" });
    }

    function afficherListeConversations() {
        listeConversations.replaceChildren();
        const avecMessages = conversations.filter(function (c) { return c.messages.length > 0; });
        if (avecMessages.length === 0) {
            listeConversations.appendChild(el("p", "chat-historique-vide", "Aucune conversation pour l’instant."));
            return;
        }
        avecMessages.slice().reverse().forEach(function (conv) {
            const ligne = el("div", "chat-conv" + (conv.id === conversationActive ? " active" : ""));

            const ouvrir = el("button", "chat-conv-ouvrir");
            ouvrir.type = "button";
            ouvrir.appendChild(el("span", "chat-conv-titre", conv.titre));
            ouvrir.appendChild(el("span", "chat-conv-date", formaterDate(conv.dateCreation)));
            ouvrir.addEventListener("click", function () { ouvrirConversation(conv.id); });
            ligne.appendChild(ouvrir);

            const suppr = el("button", "btn-icone");
            suppr.type = "button";
            suppr.setAttribute("aria-label", "Supprimer la conversation « " + conv.titre + " »");
            suppr.appendChild(icone("corbeille"));
            suppr.addEventListener("click", function () { supprimerConversation(conv.id); });
            ligne.appendChild(suppr);

            listeConversations.appendChild(ligne);
        });
    }

    function ouvrirHistorique(source) {
        declencheurHistorique = source || document.activeElement;
        afficherListeConversations();
        feuilleHistorique.classList.remove("cache");
        btnFermerHistorique.focus();
    }

    function fermerHistorique() {
        if (feuilleHistorique.classList.contains("cache")) return;
        feuilleHistorique.classList.add("cache");
        if (declencheurHistorique && typeof declencheurHistorique.focus === "function") declencheurHistorique.focus();
    }

    function supprimerConversation(id) {
        if (!confirm("Supprimer cette conversation ?")) return;
        conversations = conversations.filter(function (c) { return c.id !== id; });
        sauvegarderConversations();

        if (conversationActive === id) {
            const restantes = conversations.filter(function (c) { return c.messages.length > 0; });
            if (restantes.length > 0) {
                conversationActive = restantes[restantes.length - 1].id;
            } else {
                conversationActive = null;
                creerNouvelleConversation();
            }
            afficherConversation();
        }
        afficherListeConversations();
    }

    // ===== ENVOI =====
    async function envoyerMessage() {
        if (enAttente) return;
        const question = champQuestion.value.trim();
        if (question === "") return;

        const conv = getConversationActive();
        if (!conv) return;

        if (!token) {
            window.location.href = "auth.html";
            return;
        }

        // Si on était sur l'écran vide, on le remplace par la conversation
        if (conv.messages.length === 0) fil.replaceChildren();

        conv.messages.push({ role: "user", texte: question });
        if (conv.messages.length === 1) {
            conv.titre = question.length > 40 ? question.substring(0, 40) + "…" : question;
        }
        ajouterQuestion(question);
        champQuestion.value = "";
        sauvegarderConversations();

        enAttente = true;
        btnEnvoyer.disabled = true;
        const attente = creerAttente();
        allerEnBas();

        try {
            const reponse = await fetch(API_URL + "/chat", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "Authorization": "Bearer " + token
                },
                body: JSON.stringify({ message: question })
            });
            const data = await reponse.json();
            if (!data.success) throw new Error(data.error || "Erreur inconnue");

            attente.remove();
            const texteReponse = sansEmoji(data.data.reponse);
            ajouterReponse(texteReponse, false);
            conv.messages.push({ role: "ia", texte: texteReponse });
            sauvegarderConversations();
        } catch (erreur) {
            console.error(erreur);
            attente.remove();
            const texte = "Je n’ai pas pu répondre : " + erreur.message;
            ajouterReponse(texte, true);
            conv.messages.push({ role: "ia", texte: texte, erreur: true });
            sauvegarderConversations();
        } finally {
            enAttente = false;
            btnEnvoyer.disabled = false;
            allerEnBas();
            champQuestion.focus();
        }
    }

    // ===== ÉCOUTEURS =====
    formSaisie.addEventListener("submit", function (e) {
        e.preventDefault();
        envoyerMessage();
    });

    document.getElementById("btn-historique-pc").addEventListener("click", function (e) { ouvrirHistorique(e.currentTarget); });
    document.getElementById("btn-nouvelle-conv-pc").addEventListener("click", creerNouvelleConversation);
    if (window.NAVIGATION && typeof NAVIGATION.ajouterAction === "function") {
        NAVIGATION.ajouterAction("historique", "Historique des conversations", function (e) { ouvrirHistorique(e.currentTarget); });
        NAVIGATION.ajouterAction("crayon-carre", "Nouvelle conversation", creerNouvelleConversation);
    }

    btnFermerHistorique.addEventListener("click", fermerHistorique);
    feuilleHistorique.addEventListener("click", function (e) { if (e.target === feuilleHistorique) fermerHistorique(); });
    document.addEventListener("keydown", function (e) {
        if (e.key === "Escape") fermerHistorique();
    });

    // ===== DÉMARRAGE =====
    chargerConversations();
    const avecMessages = conversations.filter(function (c) { return c.messages.length > 0; });
    if (avecMessages.length > 0) {
        conversationActive = avecMessages[avecMessages.length - 1].id;
    } else {
        // On repart d'une conversation vide
        conversations = [];
        const nouvelle = { id: Date.now(), titre: "Nouvelle conversation", messages: [], dateCreation: new Date().toISOString() };
        conversations.push(nouvelle);
        conversationActive = nouvelle.id;
    }
    // On ne garde pas les conversations vides en trop
    conversations = conversations.filter(function (c) { return c.messages.length > 0 || c.id === conversationActive; });
    sauvegarderConversations();
    afficherConversation();
});
