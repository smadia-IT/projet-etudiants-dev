// ============================================
// PAGE MESSAGES - GESTION DE LA MESSAGERIE
// ============================================
function escapeHtml(texte) {
    const div = document.createElement("div");
    div.textContent = texte ?? "";
    return div.innerHTML;
}
document.addEventListener("DOMContentLoaded", function() {
    
    // ===== VÉRIFIER CONNEXION =====
    const token = localStorage.getItem("token");
    const user = JSON.parse(localStorage.getItem("user") || "null");
    
    const ecranNonConnecte = document.getElementById("ecran-non-connecte");
    const ecranPrincipal = document.getElementById("ecran-principal");
    
    if (!token || !user) {
        ecranNonConnecte.classList.remove("cache");
        return;
    }
    
    ecranPrincipal.classList.remove("cache");
    
    // ===== HEADERS POUR L'API =====
    const headers = {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${token}`
    };
    
    // ===== RÉFÉRENCES DOM =====
    const listeConversations = document.getElementById("liste-conversations");
    const messagesVide = document.getElementById("messages-vide");
    const conversationActive = document.getElementById("conversation-active");
    const historiqueMessages = document.getElementById("historique-messages");
    const avatarConversation = document.getElementById("avatar-conversation");
    const usernameConversation = document.getElementById("username-conversation");
    const formEnvoi = document.getElementById("form-envoi");
    const inputMessage = document.getElementById("input-message");
    const btnEnvoyer = document.getElementById("btn-envoyer-message");
    const btnNouveauMessage = document.getElementById("btn-nouveau-message");
    const modaleNouveauMessage = document.getElementById("modale-nouveau-message");
    const btnFermerModale = document.getElementById("btn-fermer-modale");
    const listeAmisModale = document.getElementById("liste-amis-modale");
    const btnChargerPlus = document.getElementById("btn-charger-plus");
    const chargerPlusContainer = document.getElementById("charger-plus-container");
    
    // ===== ÉTAT =====
    let conversationActuelleId = null;
    let conversationActuelleUser = null;
    let dernierMessageId = 0;       // ID du dernier message affiché (pour l'auto-refresh)
    let plusAncienMessageId = null; // ID du plus ancien message chargé (pour la pagination)
    let aPlusDeMessages = false;    // Y a-t-il des messages plus anciens à charger ?
    let timerRefresh = null;        // minuteur du prochain rafraîchissement
    let enRafraichissement = false; // un rafraîchissement est déjà en cours

    // ============================================
    // CHARGER LES CONVERSATIONS
    // ============================================
    async function chargerConversations() {
        try {
            const reponse = await fetch(`${API_URL}/messages/conversations`, { headers });
            const data = await reponse.json();

            if (!data.success) throw new Error(data.error);

            listeConversations.textContent = "";

            if (data.count === 0) {
                listeConversations.appendChild(creerListeVide("Aucune conversation pour l'instant.", true));
                return;
            }

            data.data.forEach(conv => {
                listeConversations.appendChild(creerItemConversation(conv));
            });
            filtrerConversations();
        } catch (erreur) {
            console.error("Erreur chargement conversations:", erreur);
            listeConversations.textContent = "";
            listeConversations.appendChild(creerListeVide("Impossible de charger les conversations.", false));
        }
    }

    function creerListeVide(texte, avecLien) {
        const bloc = document.createElement("div");
        bloc.className = "msg-liste-vide";
        const p = document.createElement("p");
        p.textContent = texte;
        bloc.appendChild(p);
        if (avecLien) {
            const lien = document.createElement("a");
            lien.href = "amis.html";
            lien.textContent = "Voir mes amis";
            bloc.appendChild(lien);
        }
        return bloc;
    }

    // Recherche dans la liste (par nom)
    function filtrerConversations() {
        const champ = document.getElementById("recherche-conversation");
        const mot = champ ? champ.value.trim().toLowerCase() : "";
        listeConversations.querySelectorAll(".conv-item").forEach(item => {
            const nom = (item.querySelector(".conv-username") || {}).textContent || "";
            item.classList.toggle("cache", mot !== "" && !nom.toLowerCase().includes(mot));
        });
    }
    const champRecherche = document.getElementById("recherche-conversation");
    if (champRecherche) champRecherche.addEventListener("input", filtrerConversations);

    // ============================================
    // CRÉER UN ITEM DE CONVERSATION
    // ============================================
    function creerItemConversation(conv) {
        const item = document.createElement("div");
        item.className = "conv-item";
        item.tabIndex = 0;
        item.setAttribute("role", "button");
        if (conv.user_id === conversationActuelleId) {
            item.classList.add("actif");
        }

        const prefixe = conv.dernier_expediteur === user.id ? "Toi : " : "";
        const apercu = String(conv.dernier_message || "");

        const date = new Date(conv.date_dernier);
        const diffHeures = (new Date() - date) / (1000 * 60 * 60);
        let dateAffichage;
        if (diffHeures < 24) {
            dateAffichage = date.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
        } else if (diffHeures < 48) {
            dateAffichage = "Hier";
        } else {
            dateAffichage = date.toLocaleDateString("fr-FR", { day: "2-digit", month: "2-digit" });
        }

        const avatar = document.createElement("span");
        avatar.className = "msg-avatar";
        avatar.setAttribute("aria-hidden", "true");
        avatar.textContent = String(conv.username || "?").charAt(0).toUpperCase();

        const info = document.createElement("div");
        info.className = "conv-info";

        const haut = document.createElement("div");
        haut.className = "conv-ligne";
        const nom = document.createElement("span");
        nom.className = "conv-username";
        nom.textContent = conv.username;
        const heure = document.createElement("span");
        heure.className = "conv-date";
        heure.textContent = dateAffichage;
        haut.append(nom, heure);

        const bas = document.createElement("div");
        bas.className = "conv-ligne";
        const texte = document.createElement("span");
        texte.className = "conv-apercu";
        texte.textContent = prefixe + apercu;
        bas.appendChild(texte);
        if (conv.nb_non_lus > 0) {
            const pastille = document.createElement("span");
            pastille.className = "conv-badge";
            pastille.textContent = conv.nb_non_lus;
            pastille.setAttribute("aria-label", conv.nb_non_lus + " messages non lus");
            bas.appendChild(pastille);
        }

        info.append(haut, bas);
        item.append(avatar, info);

        const ouvrir = () => ouvrirConversation(conv.user_id, conv.username);
        item.addEventListener("click", ouvrir);
        item.addEventListener("keydown", (e) => {
            if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                ouvrir();
            }
        });

        return item;
    }

    // ===== MASQUER UNE CONVERSATION =====
    async function masquerConversation(userId, username) {
        if (!confirm(`Masquer la conversation avec ${username} ?\n\nElle réapparaîtra si ${username} t'envoie un nouveau message.`)) {
            return;
        }

        try {
            const reponse = await fetch(`${API_URL}/messages/conversations/${userId}`, {
                method: "DELETE",
                headers
            });
            const data = await reponse.json();

            if (!data.success) throw new Error(data.error);

            // Si la conversation était ouverte, on la ferme
            if (conversationActuelleId === userId) {
                fermerConversation(true);
            }

            chargerConversations();
        } catch (erreur) {
            alert("Erreur : " + erreur.message);
        }
    }

    // ============================================
    // ÉCRAN DE CONVERSATION (téléphone : plein écran, retour = liste)
    // ============================================
    const ecranEtroit = window.matchMedia("(max-width: 768px)");

    function afficherEcranConversation() {
        document.body.classList.add("conv-ouverte");
        // Le bouton « retour » du téléphone ramène à la liste
        if (ecranEtroit.matches && !(history.state && history.state.conv)) {
            try { history.pushState({ conv: true }, ""); } catch (e) { /* sans importance */ }
        }
    }

    function fermerConversation(depuisBouton) {
        arreterAutoRefresh();
        conversationActuelleId = null;
        conversationActuelleUser = null;
        document.body.classList.remove("conv-ouverte");
        conversationActive.classList.add("cache");
        messagesVide.classList.remove("cache");
        fermerMenuConversation();
        if (depuisBouton && history.state && history.state.conv) {
            try { history.back(); } catch (e) { /* sans importance */ }
        }
        chargerConversations();
    }

    window.addEventListener("popstate", function () {
        if (document.body.classList.contains("conv-ouverte")) fermerConversation(false);
    });

    const btnRetourListe = document.getElementById("btn-retour-liste");
    if (btnRetourListe) btnRetourListe.addEventListener("click", () => fermerConversation(true));

    // Menu « plus d'actions » de la conversation
    const btnMenuConversation = document.getElementById("btn-menu-conversation");
    const menuConversation = document.getElementById("menu-conversation");
    function fermerMenuConversation() {
        if (!menuConversation) return;
        menuConversation.classList.add("cache");
        if (btnMenuConversation) btnMenuConversation.setAttribute("aria-expanded", "false");
    }
    if (btnMenuConversation && menuConversation) {
        btnMenuConversation.addEventListener("click", (e) => {
            e.stopPropagation();
            const ouvert = menuConversation.classList.toggle("cache") === false;
            btnMenuConversation.setAttribute("aria-expanded", ouvert ? "true" : "false");
        });
        document.addEventListener("click", (e) => {
            if (!e.target.closest(".msg-menu-zone")) fermerMenuConversation();
        });
        const btnMasquer = document.getElementById("btn-masquer-conversation");
        if (btnMasquer) btnMasquer.addEventListener("click", () => {
            fermerMenuConversation();
            if (conversationActuelleId) masquerConversation(conversationActuelleId, conversationActuelleUser);
        });
    }

    // ============================================
    // OUVRIR UNE CONVERSATION
    // ============================================
    async function ouvrirConversation(userId, username) {
        conversationActuelleId = userId;
        conversationActuelleUser = username;

        messagesVide.classList.add("cache");
        conversationActive.classList.remove("cache");
        afficherEcranConversation();

        // En-tête de la conversation
        const nomAffiche = username || "Ami";
        usernameConversation.textContent = nomAffiche;
        avatarConversation.textContent = nomAffiche.charAt(0).toUpperCase();

        // Recharger la liste pour mettre à jour la conversation active
        chargerConversations();

        await chargerMessages(userId);
        await marquerCommeLu(userId);
        demarrerAutoRefresh();

        // Sur téléphone, on ne force pas le clavier à s'ouvrir
        if (!ecranEtroit.matches) inputMessage.focus();
    }

    // ============================================
    // CHARGER LES MESSAGES (avec pagination)
    // ============================================
    async function chargerMessages(userId) {
        try {
            const reponse = await fetch(`${API_URL}/messages/${userId}?limit=30`, { headers });
            const data = await reponse.json();
            
            if (!data.success) throw new Error(data.error);
            
            historiqueMessages.querySelectorAll(":scope > :not(#charger-plus-container)").forEach(el => el.remove());

            // Reset des flags de pagination
            aPlusDeMessages = data.has_more;
            plusAncienMessageId = data.plus_ancien_id;
            dernierMessageId = data.data.length > 0 ? data.data[data.data.length - 1].id : 0;
            
            if (data.count === 0) {
                const vide = document.createElement("div");
                vide.className = "msg-historique-vide";
                const ligne1 = document.createElement("p");
                ligne1.textContent = "Aucun message pour l'instant.";
                const ligne2 = document.createElement("p");
                ligne2.textContent = "Envoie le premier.";
                vide.append(ligne1, ligne2);
                historiqueMessages.appendChild(vide);
                if (chargerPlusContainer) chargerPlusContainer.classList.add("cache");
                return;
            }
            
            // Afficher ou cacher le bouton "Charger plus"
            if (chargerPlusContainer) {
                if (aPlusDeMessages) {
                    chargerPlusContainer.classList.remove("cache");
                } else {
                    chargerPlusContainer.classList.add("cache");
                }
            }
            
            // Insérer les messages groupés par date
            insererMessagesGroupes(data.data, false);
            
            // Scroller vers le bas
            historiqueMessages.scrollTop = historiqueMessages.scrollHeight;
        } catch (erreur) {
            console.error("Erreur chargement messages:", erreur);
        }
    }
    
    // ============================================
    // CHARGER PLUS DE MESSAGES (scroll infini)
    // ============================================
    async function chargerPlusAnciens() {
        if (!aPlusDeMessages || !plusAncienMessageId || !conversationActuelleId) return;
        
        if (btnChargerPlus) {
            btnChargerPlus.disabled = true;
            btnChargerPlus.textContent = "Chargement…";
        }
        
        try {
            const reponse = await fetch(
                `${API_URL}/messages/${conversationActuelleId}?limit=30&before=${plusAncienMessageId}`,
                { headers }
            );
            const data = await reponse.json();
            
            if (!data.success) throw new Error(data.error);
            
            aPlusDeMessages = data.has_more;
            plusAncienMessageId = data.plus_ancien_id;
            
            // Mémoriser la position de scroll pour ne pas sauter
            const ancienScrollHeight = historiqueMessages.scrollHeight;
            
            // Insérer les messages en haut
            insererMessagesGroupes(data.data, true);
            
            // Restaurer la position de scroll (rester sur le même message)
            const nouveauScrollHeight = historiqueMessages.scrollHeight;
            historiqueMessages.scrollTop = nouveauScrollHeight - ancienScrollHeight;
            
            // Cacher le bouton si plus de messages
            if (!aPlusDeMessages && chargerPlusContainer) {
                chargerPlusContainer.classList.add("cache");
            }
        } catch (erreur) {
            console.error("Erreur chargement plus anciens:", erreur);
        } finally {
            if (btnChargerPlus) {
                btnChargerPlus.disabled = false;
                btnChargerPlus.textContent = "Charger les messages plus anciens";
            }
        }
    }
    
    // ============================================
    // INSÉRER DES MESSAGES GROUPÉS PAR DATE
    // ============================================
    function insererMessagesGroupes(messages, enHaut) {
        if (!messages.length) return;

        // Le texte « Aucun message pour l'instant » disparaît dès qu'un message arrive
        historiqueMessages.querySelectorAll(":scope > .msg-historique-vide").forEach(el => el.remove());

        const fragment = document.createDocumentFragment();
        let derniereDateAffichee = null;
        
        // Récupérer la dernière date affichée si on insère en bas
        if (!enHaut) {
            const derniersSeps = historiqueMessages.querySelectorAll(".msg-date span");
            if (derniersSeps.length > 0) {
                derniereDateAffichee = derniersSeps[derniersSeps.length - 1].textContent;
            }
        }
        
        messages.forEach(msg => {
            const dateJour = formaterDateJour(msg.date);
            if (dateJour !== derniereDateAffichee) {
                fragment.appendChild(creerSeparateurDate(dateJour));
                derniereDateAffichee = dateJour;
            }
            fragment.appendChild(creerMessageAvecAvatar(msg));
        });
        
        if (enHaut) {
            // Insérer après le conteneur "Charger plus"
            if (chargerPlusContainer) {
                chargerPlusContainer.after(fragment);
            } else {
                historiqueMessages.prepend(fragment);
            }
        } else {
            historiqueMessages.appendChild(fragment);
        }
    }
    
    // ============================================
    // CRÉER UN SÉPARATEUR DE DATE
    // ============================================
    function creerSeparateurDate(dateStr) {
        const sep = document.createElement("div");
        sep.className = "msg-date";
        const mot = document.createElement("span");
        mot.textContent = dateStr;
        sep.appendChild(mot);
        return sep;
    }
    
    // ============================================
    // FORMATER LA DATE DU JOUR
    // ============================================
    function formaterDateJour(dateISO) {
        const date = new Date(dateISO);
        const aujourdhui = new Date();
        const hier = new Date();
        hier.setDate(hier.getDate() - 1);
        
        const memeJour = (d1, d2) => 
            d1.getDate() === d2.getDate() &&
            d1.getMonth() === d2.getMonth() &&
            d1.getFullYear() === d2.getFullYear();
        
        if (memeJour(date, aujourdhui)) return "Aujourd'hui";
        if (memeJour(date, hier)) return "Hier";
        
        return date.toLocaleDateString("fr-FR", {
            day: "numeric",
            month: "long",
            year: date.getFullYear() !== aujourdhui.getFullYear() ? "numeric" : undefined
        });
    }
    
    // ============================================
    // CRÉER UN MESSAGE AVEC AVATAR
    // ============================================
function creerIconeMsg(nom, classeSup) {
        const i = document.createElement("i");
        i.className = "ico ico-" + nom + (classeSup ? " " + classeSup : "");
        i.setAttribute("aria-hidden", "true");
        return i;
    }

    // Accusé de réception : une coche discrète, ou « Lu » quand l'autre a ouvert le message
    function majCoche(coche, lu) {
        coche.textContent = "";
        coche.classList.toggle("lu", !!lu);
        coche.title = lu ? "Lu" : "Envoyé";
        if (lu) {
            coche.textContent = "Lu";
        } else {
            coche.appendChild(creerIconeMsg("valider"));
        }
    }

    // Réactions proposées (le serveur n'accepte que ces trois valeurs)
    const REACTIONS = [
        { emoji: "\u2764\uFE0F", icone: "coeur", libelle: "J'aime", propose: true },
        { emoji: "\uD83D\uDC4D", icone: "pouce", libelle: "D'accord", propose: true },
        { emoji: "\uD83D\uDE02", icone: "rire", libelle: "Drôle", propose: false }
    ];

    function creerMessageAvecAvatar(msg) {
        const ligne = document.createElement("div");
        const estMoi = msg.expediteur_id === user.id;
        ligne.className = "msg-ligne " + (estMoi ? "moi" : "lui");

        const contenu = document.createElement("div");
        contenu.className = "msg-contenu";

        // Bulle : vocal ou texte
        const bulle = document.createElement("div");
        bulle.className = "msg-bulle " + (estMoi ? "moi" : "lui");
        let audioPlayer = null;
        if (msg.audio_url) {
            audioPlayer = document.createElement("div");
            audioPlayer.className = "msg-audio";
            audioPlayer.dataset.src = msg.audio_url;
            const btnPlay = document.createElement("button");
            btnPlay.type = "button";
            btnPlay.className = "msg-audio-play";
            btnPlay.title = "Lire";
            btnPlay.setAttribute("aria-label", "Lire le message vocal");
            btnPlay.appendChild(creerIconeMsg("lecture", "audio-play-icon"));
            const piste = document.createElement("div");
            piste.className = "msg-audio-piste";
            const barre = document.createElement("div");
            barre.className = "msg-audio-barre";
            piste.appendChild(barre);
            const duree = document.createElement("span");
            duree.className = "msg-audio-temps";
            duree.textContent = "0:00";
            audioPlayer.append(btnPlay, piste, duree);
            bulle.appendChild(audioPlayer);
        } else {
            bulle.textContent = msg.contenu;
        }

        // Heure, accusé de lecture, actions
        const statut = document.createElement("div");
        statut.className = "msg-statut";
        const heure = document.createElement("span");
        heure.className = "msg-heure";
        heure.textContent = new Date(msg.date).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
        statut.appendChild(heure);

        if (estMoi) {
            const coche = document.createElement("span");
            coche.className = "coche";
            coche.dataset.id = Number(msg.id) || 0;
            majCoche(coche, msg.lu);
            statut.appendChild(coche);
        }

        if (estMoi && msg.id) {
            const btnSupprimer = document.createElement("button");
            btnSupprimer.type = "button";
            btnSupprimer.className = "btn-supprimer-message msg-action";
            btnSupprimer.dataset.id = msg.id;
            btnSupprimer.title = "Supprimer ce message";
            btnSupprimer.setAttribute("aria-label", "Supprimer ce message");
            btnSupprimer.appendChild(creerIconeMsg("corbeille"));
            statut.appendChild(btnSupprimer);
        }

        if (!estMoi && msg.id) {
            const btnSignaler = document.createElement("button");
            btnSignaler.type = "button";
            btnSignaler.className = "btn-signaler-message msg-action";
            btnSignaler.dataset.id = msg.id;
            btnSignaler.title = "Signaler ce message";
            btnSignaler.setAttribute("aria-label", "Signaler ce message");
            btnSignaler.appendChild(creerIconeMsg("drapeau"));
            statut.appendChild(btnSignaler);
        }

        // Réactions
        const conteneurReactions = document.createElement("div");
        conteneurReactions.className = "msg-reactions";
        const reactions = msg.reactions || [];
        const maReaction = reactions.find(r => r.user_id === user.id);
        REACTIONS.forEach(r => {
            const nb = reactions.filter(x => x.emoji === r.emoji).length;
            if (!r.propose && nb === 0) return;
            const btn = document.createElement("button");
            btn.type = "button";
            btn.className = "btn-reaction"
                + (maReaction && maReaction.emoji === r.emoji ? " active" : "")
                + (nb > 0 ? " a-compte" : "");
            btn.dataset.messageId = msg.id;
            btn.dataset.emoji = r.emoji;
            btn.title = r.libelle;
            btn.setAttribute("aria-label", r.libelle + (nb > 0 ? " (" + nb + ")" : ""));
            btn.appendChild(creerIconeMsg(r.icone));
            if (nb > 0) {
                const compte = document.createElement("span");
                compte.textContent = nb;
                btn.appendChild(compte);
            }
            conteneurReactions.appendChild(btn);
        });

        contenu.append(bulle, conteneurReactions, statut);
        ligne.appendChild(contenu);

        if (audioPlayer) initialiserAudioPlayer(audioPlayer);

        return ligne;
    }

    // Un appui sur un message montre ses actions (réagir, supprimer, signaler)
    historiqueMessages.addEventListener("click", function (e) {
        if (e.target.closest("button, a, .msg-audio-piste")) return;
        const ligne = e.target.closest(".msg-ligne");
        const deja = ligne && ligne.classList.contains("ouvert");
        historiqueMessages.querySelectorAll(".msg-ligne.ouvert").forEach(el => el.classList.remove("ouvert"));
        if (ligne && !deja) ligne.classList.add("ouvert");
    });

// ============================================
// LECTEUR AUDIO CUSTOM
// ============================================
function initialiserAudioPlayer(container) {
    const btnPlay = container.querySelector(".msg-audio-play");
    const iconPlay = container.querySelector(".audio-play-icon");
    const progressBar = container.querySelector(".msg-audio-barre");
    const timeDisplay = container.querySelector(".msg-audio-temps");
    const src = container.dataset.src;

    function montrerIcone(nom) {
        iconPlay.className = "ico ico-" + nom + " audio-play-icon";
    }

    // Audio caché
    const audio = new Audio(src);
    audio.preload = "metadata";

    let isPlaying = false;

    // Durée : parfois inconnue au départ (WebM), on la calcule en lisant
    audio.addEventListener("loadedmetadata", () => {
        if (isFinite(audio.duration)) {
            timeDisplay.textContent = formaterDuree(audio.duration);
        }
    });

    audio.addEventListener("durationchange", () => {
        if (isFinite(audio.duration)) {
            timeDisplay.textContent = formaterDuree(audio.duration);
        }
    });

    // Play / Pause
    btnPlay.addEventListener("click", () => {
        if (isPlaying) {
            audio.pause();
        } else {
            // Arrêter les autres lecteurs
            document.querySelectorAll(".msg-audio audio").forEach(a => a.pause());
            audio.play();
        }
    });

    audio.addEventListener("play", () => {
        isPlaying = true;
        montrerIcone("pause");
    });

    audio.addEventListener("pause", () => {
        isPlaying = false;
        montrerIcone("lecture");
    });

    audio.addEventListener("ended", () => {
        isPlaying = false;
        montrerIcone("lecture");
        progressBar.style.width = "0%";
        timeDisplay.textContent = formaterDuree(audio.duration);
    });

    // Progression
    audio.addEventListener("timeupdate", () => {
        if (isFinite(audio.duration) && audio.duration > 0) {
            const progression = (audio.currentTime / audio.duration) * 100;
            progressBar.style.width = progression + "%";
        }
        timeDisplay.textContent = formaterDuree(audio.currentTime);
    });

    // Clic sur la barre : aller à cet endroit
    container.querySelector(".msg-audio-piste").addEventListener("click", (e) => {
        const rect = e.currentTarget.getBoundingClientRect();
        const pourcentage = (e.clientX - rect.left) / rect.width;
        if (audio.duration) {
            audio.currentTime = pourcentage * audio.duration;
        }
    });
}

function formaterDuree(secondes) {
    if (!isFinite(secondes) || isNaN(secondes)) return "0:00";
    const min = Math.floor(secondes / 60);
    const sec = Math.floor(secondes % 60);
    return `${min}:${sec.toString().padStart(2, "0")}`;
}

    // ============================================
    // SUPPRIMER UN MESSAGE (mes propres messages)
    // ============================================
    historiqueMessages.addEventListener("click", async function (e) {
        const btn = e.target.closest(".btn-supprimer-message");
        if (!btn) return;

        if (!confirm("Supprimer ce message ?")) return;

        const ligne = btn.closest(".msg-ligne");
        btn.disabled = true;

        try {
            const reponse = await fetch(`${API_URL}/messages/${btn.dataset.id}`, {
                method: "DELETE",
                headers
            });
            const data = await reponse.json();
            if (!data.success) throw new Error(data.error);
            ligne.remove();
        } catch (erreur) {
            alert("Erreur : " + erreur.message);
            btn.disabled = false;
        }
    });
        // ============================================
    // SIGNALER UN MESSAGE
    // ============================================
    historiqueMessages.addEventListener("click", function (e) {
        const btn = e.target.closest(".btn-signaler-message");
        if (!btn) return;
        ouvrirSignalement("message", btn.dataset.id);
    });

    // ============================================
    // RÉACTIONS AUX MESSAGES
    // ============================================
    historiqueMessages.addEventListener("click", async function (e) {
        const btn = e.target.closest(".btn-reaction");
        if (!btn) return;

        const messageId = btn.dataset.messageId;
        const emoji = btn.dataset.emoji;
        const estActive = btn.classList.contains("active");

        btn.disabled = true;
        try {
            const reponse = await fetch(`${API_URL}/messages/${messageId}/reaction`, {
                method: estActive ? "DELETE" : "POST",
                headers,
                body: estActive ? undefined : JSON.stringify({ emoji })
            });
            const data = await reponse.json();
            if (!data.success) throw new Error(data.error);

            // Recharger la conversation pour afficher les compteurs à jour
            if (conversationActuelleId) {
                await chargerMessages(conversationActuelleId);
            }
        } catch (erreur) {
            alert("Erreur : " + erreur.message);
        } finally {
            btn.disabled = false;
        }
    });
    // ============================================
    // ENVOYER UN MESSAGE
    // ============================================
    formEnvoi.addEventListener("submit", async function(e) {
        e.preventDefault();
        
        const contenu = inputMessage.value.trim();
        if (!contenu || !conversationActuelleId) return;
        
        btnEnvoyer.disabled = true;
        inputMessage.disabled = true;
        
        try {
            const reponse = await fetch(`${API_URL}/messages/${conversationActuelleId}`, {
                method: "POST",
                headers,
                body: JSON.stringify({ contenu })
            });
            
            const data = await reponse.json();
            
            if (!data.success) throw new Error(data.error);
            
            // Ajouter le message à l'historique
            insererMessagesGroupes([data.data], false);
            historiqueMessages.scrollTop = historiqueMessages.scrollHeight;
            
            // Mettre à jour dernierMessageId
            if (data.data.id > dernierMessageId) {
                dernierMessageId = data.data.id;
            }
            
            // Vider l'input et réinitialiser sa hauteur
            inputMessage.value = "";
            inputMessage.style.height = "auto";
            
            // Rafraîchir les conversations
            chargerConversations();
        } catch (erreur) {
            alert("Erreur : " + erreur.message);
        } finally {
            btnEnvoyer.disabled = false;
            inputMessage.disabled = false;
            inputMessage.focus();
        }
    });
    
    // ============================================
    // MARQUER COMME LU
    // ============================================
    async function marquerCommeLu(userId) {
        try {
            await fetch(`${API_URL}/messages/${userId}/lu`, {
                method: "POST",
                headers
            });
            // Rafraîchir le badge dans le header
            if (typeof chargerBadgeMessages === "function") {
                chargerBadgeMessages(token);
            }
        } catch (erreur) {
            console.error("Erreur marquage lu:", erreur);
        }
    }
    
    // ============================================
    // AUTO-REFRESH ADAPTATIF
    // 3 s quand l'onglet est visible, 15 s quand il est caché.
    // Une seule requête par cycle : nouveaux messages + accusés de lecture.
    // ============================================
    const DELAI_VISIBLE = 3000;
    const DELAI_CACHE = 15000;

    function delaiRefresh() {
        return document.hidden ? DELAI_CACHE : DELAI_VISIBLE;
    }

    // Planifie le prochain cycle. On efface toujours l'ancien minuteur d'abord :
    // il n'y a ainsi jamais deux boucles qui tournent en même temps.
    function planifierRefresh() {
        arreterAutoRefresh();
        if (!conversationActuelleId) return;
        timerRefresh = setTimeout(cycleRefresh, delaiRefresh());
    }

    async function cycleRefresh() {
        timerRefresh = null;
        if (!conversationActuelleId) return;
        await rafraichirConversation();
        planifierRefresh();
    }

    function demarrerAutoRefresh() {
        planifierRefresh();
    }

    function arreterAutoRefresh() {
        if (timerRefresh) {
            clearTimeout(timerRefresh);
            timerRefresh = null;
        }
    }

    // Retour sur l'onglet : on marque les messages comme lus et on rafraîchit tout de suite
    document.addEventListener("visibilitychange", () => {
        if (document.hidden || !conversationActuelleId) return;
        marquerCommeLu(conversationActuelleId);
        arreterAutoRefresh();
        cycleRefresh();
    });

    // Passe les coches à « Lu » pour les messages que l'autre a lus
    function appliquerAccusesLecture(ids) {
        ids.forEach(id => {
            const coche = historiqueMessages.querySelector(`.coche[data-id="${Number(id)}"]`);
            if (coche && !coche.classList.contains("lu")) {
                majCoche(coche, true);
            }
        });
    }

    // Va chercher les nouveaux messages et les accusés de lecture
    async function rafraichirConversation() {
        if (enRafraichissement) return;
        const convId = conversationActuelleId;
        if (!convId) return;
        enRafraichissement = true;

        try {
            const reponse = await fetch(
                `${API_URL}/messages/${convId}/nouveaux?after=${dernierMessageId}`,
                { headers }
            );
            const data = await reponse.json();

            // La personne a changé de conversation pendant l'attente : on ignore la réponse
            if (convId !== conversationActuelleId || !data.success) return;

            if (data.count > 0) {
                // On ne force le défilement que si la personne est déjà en bas de la discussion
                const presDuBas = historiqueMessages.scrollHeight
                    - historiqueMessages.scrollTop
                    - historiqueMessages.clientHeight < 150;
                const venantDeLautre = data.data.some(msg => msg.expediteur_id !== user.id);

                insererMessagesGroupes(data.data, false);
                dernierMessageId = Math.max(dernierMessageId, ...data.data.map(msg => msg.id));

                if (presDuBas || !venantDeLautre) {
                    historiqueMessages.scrollTop = historiqueMessages.scrollHeight;
                }

                if (venantDeLautre) {
                    signalerNouveauMessage();
                    // « Lu » seulement si la personne regarde vraiment l'écran
                    if (!document.hidden) marquerCommeLu(convId);
                }

                // Met à jour les aperçus dans la liste des conversations
                chargerConversations();
            }

            if (Array.isArray(data.lus)) appliquerAccusesLecture(data.lus);
        } catch (erreur) {
            console.error("Erreur auto-refresh:", erreur);
        } finally {
            enRafraichissement = false;
        }
    }

    // ============================================
    // MODALE NOUVEAU MESSAGE
    // ============================================
    btnNouveauMessage.addEventListener("click", ouvrirModale);
    btnFermerModale.addEventListener("click", fermerModale);
    
    modaleNouveauMessage.addEventListener("click", function(e) {
        if (e.target === modaleNouveauMessage) {
            fermerModale();
        }
    });
    
    // Fermer avec Échap
    document.addEventListener("keydown", function(e) {
        if (e.key === "Escape") {
            fermerMenuConversation();
            if (!modaleNouveauMessage.classList.contains("cache")) fermerModale();
        }
    });
    
    async function ouvrirModale() {
        modaleNouveauMessage.classList.remove("cache");
        listeAmisModale.innerHTML = '<p class="msg-feuille-etat">Chargement…</p>';
        
        try {
            const reponse = await fetch(`${API_URL}/amis`, { headers });
            const data = await reponse.json();
            
            if (!data.success) throw new Error(data.error);
            
            if (data.count === 0) {
                listeAmisModale.innerHTML = '<p class="msg-feuille-etat">Tu n\'as pas encore d\'amis. <a href="amis.html">Ajouter des amis</a></p>';
                return;
            }
            
            listeAmisModale.innerHTML = "";
            data.data.forEach(ami => {
                listeAmisModale.appendChild(creerAmiModale(ami));
            });
        } catch (erreur) {
            listeAmisModale.innerHTML = '<p class="msg-feuille-etat">Impossible de charger tes amis.</p>';
        }
    }
    
    function creerAmiModale(ami) {
        const item = document.createElement("button");
        item.type = "button";
        item.className = "ami-modale msg-feuille-ligne";

        const avatar = document.createElement("span");
        avatar.className = "msg-avatar";
        avatar.setAttribute("aria-hidden", "true");
        avatar.textContent = String(ami.username || "?").charAt(0).toUpperCase();

        const texte = document.createElement("span");
        texte.className = "msg-feuille-texte";
        const nom = document.createElement("span");
        nom.className = "ami-modale-nom";
        nom.textContent = ami.username;
        texte.appendChild(nom);
        if (ami.email) {
            const email = document.createElement("span");
            email.className = "ami-modale-email";
            email.textContent = ami.email;
            texte.appendChild(email);
        }

        item.append(avatar, texte);
        item.addEventListener("click", () => {
            fermerModale();
            ouvrirConversation(ami.id, ami.username);
        });
        return item;
    }

    function fermerModale() {
        modaleNouveauMessage.classList.add("cache");
    }
    
    // ============================================
    // GESTION DES PARAMÈTRES D'URL
    // ============================================
        function lireParametresURL() {
        const params = new URLSearchParams(window.location.search);
        const userId = params.get("user");
        const username = params.get("username"); // déjà décodé par URLSearchParams

        if (userId && username) {
            ouvrirConversation(parseInt(userId, 10), username);
        }
    }
    
    // ============================================
    // BOUTON CHARGER PLUS + SCROLL INFINI
    // ============================================
    if (btnChargerPlus) {
        btnChargerPlus.addEventListener("click", chargerPlusAnciens);
    }
    
    // Scroll infini : charger quand on remonte tout en haut
    historiqueMessages.addEventListener("scroll", function() {
        if (historiqueMessages.scrollTop < 50 && aPlusDeMessages && conversationActuelleId) {
            chargerPlusAnciens();
        }
    });
    
    // ============================================
    // TEXTAREA : MAJ+ENTRÉE = SAUT DE LIGNE, ENTRÉE = ENVOYER
    // ============================================
    inputMessage.addEventListener("keydown", function(e) {
        if (e.key === "Enter" && !e.shiftKey) {
            e.preventDefault();
            formEnvoi.dispatchEvent(new Event("submit"));
        }
    });
    
    // Auto-resize du textarea selon le contenu
    inputMessage.addEventListener("input", function() {
        this.style.height = "auto";
        this.style.height = Math.min(this.scrollHeight, 120) + "px";
    });
    
    // ============================================
    // CHARGEMENT INITIAL
    // ============================================
    chargerConversations().then(() => {
        lireParametresURL();
    });
    
        // ============================================
    // MESSAGES VOCAUX
    // ============================================
    
    const btnAudio = document.getElementById("btn-audio");
    const zoneAudio = document.getElementById("zone-audio");
    const btnAnnulerAudio = document.getElementById("btn-annuler-audio");
    const btnEnvoyerAudio = document.getElementById("btn-envoyer-audio");
    const audioDuree = document.getElementById("audio-duree");
    const audioPreview = document.getElementById("audio-preview");
    
    let mediaRecorder = null;
    let audioChunks = [];
    let audioBlob = null;
    let timerAudio = null;
    let secondesAudio = 0;
    const DUREE_MAX = 60; // 60 secondes
    
    // Démarrer l'enregistrement
    if (btnAudio) {
        btnAudio.addEventListener("click", async () => {
            if (!conversationActuelleId) {
                alert("Sélectionne d'abord une conversation");
                return;
            }
            
            try {
                const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
                
                // Choisir le meilleur codec disponible
                let options = { mimeType: "audio/webm" };
                if (!MediaRecorder.isTypeSupported(options.mimeType)) {
                    options = { mimeType: "audio/mp4" };
                }
                
                mediaRecorder = new MediaRecorder(stream, options);
                audioChunks = [];
                secondesAudio = 0;
                
                mediaRecorder.addEventListener("dataavailable", (e) => {
                    if (e.data.size > 0) audioChunks.push(e.data);
                });
                
                mediaRecorder.addEventListener("stop", () => {
                    audioBlob = new Blob(audioChunks, { type: mediaRecorder.mimeType });
                    audioPreview.src = URL.createObjectURL(audioBlob);
                    
                    // Arrêter le stream
                    stream.getTracks().forEach(t => t.stop());
                });
                
                               mediaRecorder.start(1000); // un morceau toutes les secondes
                
                // Afficher la zone audio
                zoneAudio.classList.remove("cache");
                btnAudio.classList.add("cache");
                
                // Démarrer le timer
                audioDuree.textContent = "0:00";
                timerAudio = setInterval(() => {
                    secondesAudio++;
                    const min = Math.floor(secondesAudio / 60);
                    const sec = secondesAudio % 60;
                    audioDuree.textContent = `${min}:${sec.toString().padStart(2, "0")}`;
                    
                    // Arrêt auto à 60 sec
                    if (secondesAudio >= DUREE_MAX) {
                        arreterEnregistrement();
                    }
                }, 1000);
                
            } catch (erreur) {
                console.error("Erreur micro:", erreur);
                alert("Impossible d'accéder au micro. Vérifie les autorisations de ton navigateur.");
            }
        });
    }
    
    function arreterEnregistrement() {
        if (mediaRecorder && mediaRecorder.state !== "inactive") {
            mediaRecorder.stop();
        }
        if (timerAudio) {
            clearInterval(timerAudio);
            timerAudio = null;
        }
    }
    
    // Annuler l'enregistrement
    if (btnAnnulerAudio) {
        btnAnnulerAudio.addEventListener("click", () => {
            arreterEnregistrement();
            
            // Reset
            audioBlob = null;
            secondesAudio = 0;
            audioPreview.src = "";
            zoneAudio.classList.add("cache");
            btnAudio.classList.remove("cache");
        });
    }
    
        // Envoyer l'audio
    if (btnEnvoyerAudio) {
        btnEnvoyerAudio.addEventListener("click", async () => {
            if (!conversationActuelleId) return;
            
            btnEnvoyerAudio.disabled = true;
            
            // Si l'enregistrement est encore en cours, l'arrêter et attendre
            if (mediaRecorder && mediaRecorder.state !== "inactive") {
                await new Promise(resolve => {
                    mediaRecorder.addEventListener("stop", resolve, { once: true });
                    mediaRecorder.stop();
                });
                
                // Arrêter le timer
                if (timerAudio) {
                    clearInterval(timerAudio);
                    timerAudio = null;
                }
                
                // Arrêter le stream
                if (mediaRecorder.stream) {
                    mediaRecorder.stream.getTracks().forEach(t => t.stop());
                }
            }
            
            // Maintenant, audioBlob devrait être rempli
            if (!audioBlob) {
                alert("Aucun enregistrement à envoyer.");
                btnEnvoyerAudio.disabled = false;
                return;
            }
            
            try {
                // Préparer le FormData
                const formData = new FormData();
                const extension = audioBlob.type.includes("mp4") ? "mp4" : "webm";
                formData.append("audio", audioBlob, `vocal.${extension}`);
                
                // Envoyer au backend
                const reponse = await fetch(`${API_URL}/messages/${conversationActuelleId}/audio`, {
                    method: "POST",
                    headers: {
                        "Authorization": `Bearer ${token}`
                    },
                    body: formData
                });
                
                const data = await reponse.json();
                if (!data.success) throw new Error(data.error);
                
                // Ajouter le message à la conversation
                insererMessagesGroupes([data.data], false);
                historiqueMessages.scrollTop = historiqueMessages.scrollHeight;
                
                // Mettre à jour l'ID du dernier message
                if (data.data.id > dernierMessageId) {
                    dernierMessageId = data.data.id;
                }
                
                // Reset la zone
                audioBlob = null;
                secondesAudio = 0;
                audioPreview.src = "";
                zoneAudio.classList.add("cache");
                btnAudio.classList.remove("cache");
                
                // Rafraîchir les conversations
                chargerConversations();
                
            } catch (erreur) {
                alert("Erreur : " + erreur.message);
            } finally {
                btnEnvoyerAudio.disabled = false;
            }
        });
    }
});