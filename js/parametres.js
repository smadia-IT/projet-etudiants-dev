// ============================================
// PAGE PARAMÈTRES
// Thème, notifications, installation, session, données.
// Tout le texte est inséré avec textContent. Aucune fenêtre alert().
// ============================================

document.addEventListener("DOMContentLoaded", function () {

    const token = localStorage.getItem("token");
    let user = null;
    try { user = JSON.parse(localStorage.getItem("user") || "null"); } catch (e) { user = null; }
    const connecte = !!(token && user);

    const zoneCompte = document.getElementById("param-compte");
    const zoneStatut = document.getElementById("param-statut");

    // ===== OUTILS =====
    function el(balise, classe, texte) {
        const e = document.createElement(balise);
        if (classe) e.className = classe;
        if (texte !== undefined && texte !== null) e.textContent = texte;
        return e;
    }

    function icone(nom, classe) {
        const i = document.createElement("i");
        i.className = "ico ico-" + nom + (classe ? " " + classe : "");
        i.setAttribute("aria-hidden", "true");
        return i;
    }

    let minuterieStatut = null;
    function dire(texte, erreur) {
        zoneStatut.textContent = texte || "";
        zoneStatut.classList.toggle("erreur", !!erreur);
        zoneStatut.classList.toggle("ok", !!texte && !erreur);
        clearTimeout(minuterieStatut);
        if (texte && !erreur) minuterieStatut = setTimeout(function () { zoneStatut.textContent = ""; }, 6000);
    }

    // ===== FEUILLE (confirmation ou aide) =====
    // options : { titre, corps (liste de nœuds), actions: [{ libelle, classe, auClic(fermer) }], sansAnnuler }
    function ouvrirFeuille(options) {
        const precedent = document.activeElement;

        const fond = el("div", "feuille-fond");
        const feuille = el("div", "feuille");
        feuille.setAttribute("role", "dialog");
        feuille.setAttribute("aria-modal", "true");
        const idTitre = "param-feuille-titre";
        feuille.setAttribute("aria-labelledby", idTitre);

        const entete = el("div", "feuille-entete");
        const titre = el("h2", "", options.titre);
        titre.id = idTitre;
        entete.appendChild(titre);
        const fermerBtn = el("button", "btn-icone");
        fermerBtn.type = "button";
        fermerBtn.setAttribute("aria-label", "Fermer");
        fermerBtn.appendChild(icone("fermer"));
        entete.appendChild(fermerBtn);
        feuille.appendChild(entete);

        (options.corps || []).forEach(function (n) { feuille.appendChild(n); });

        function fermer() {
            document.removeEventListener("keydown", surTouche);
            fond.remove();
            if (precedent && typeof precedent.focus === "function") precedent.focus();
        }
        function surTouche(e) { if (e.key === "Escape") fermer(); }

        if (options.actions && options.actions.length) {
            const barre = el("div", "param-feuille-actions");
            if (!options.sansAnnuler) {
                const annuler = el("button", "btn-secondaire", "Annuler");
                annuler.type = "button";
                annuler.addEventListener("click", fermer);
                barre.appendChild(annuler);
            }
            options.actions.forEach(function (a) {
                const b = el("button", a.classe || "btn-primaire", a.libelle);
                b.type = "button";
                b.addEventListener("click", function () { a.auClic(fermer, b); });
                barre.appendChild(b);
            });
            feuille.appendChild(barre);
        }

        fermerBtn.addEventListener("click", fermer);
        fond.addEventListener("click", function (e) { if (e.target === fond) fermer(); });
        document.addEventListener("keydown", surTouche);

        fond.appendChild(feuille);
        document.body.appendChild(fond);
        const premier = feuille.querySelector("input, .param-feuille-actions button:last-child") || fermerBtn;
        premier.focus();
        return { fermer: fermer, feuille: feuille };
    }

    function paragraphe(texte) { return el("p", "param-feuille-texte", texte); }

    function liste(etapes) {
        const ol = el("ol", "param-feuille-liste");
        etapes.forEach(function (t) { ol.appendChild(el("li", "", t)); });
        return ol;
    }

    // ===== COMPTE =====
    (function afficherCompte() {
        zoneCompte.replaceChildren();
        if (connecte) {
            const nom = (user.prenom && user.nom) ? user.prenom + " " + user.nom : (user.username || "Mon compte");
            const lien = el("a", "param-profil");
            lien.href = "profil.html";
            const av = el("span", "param-profil-avatar");
            if (typeof genererAvatarHTML === "function") {
                const modele = document.createElement("template");
                modele.innerHTML = genererAvatarHTML(user, "moyen");
                if (modele.content.firstElementChild) av.appendChild(modele.content.firstElementChild);
            } else {
                av.textContent = nom.charAt(0).toUpperCase();
            }
            const texte = el("span", "param-profil-texte");
            texte.appendChild(el("span", "param-profil-nom", nom));
            texte.appendChild(el("span", "param-profil-sous", "Voir mon profil"));
            lien.appendChild(av);
            lien.appendChild(texte);
            lien.appendChild(icone("droite", "ligne-fleche"));
            zoneCompte.appendChild(lien);

            document.getElementById("param-bloc-notifs").classList.remove("cache");
            document.getElementById("param-deconnexion").classList.remove("cache");
            document.getElementById("param-supprimer-compte").classList.remove("cache");
        } else {
            const bloc = el("div", "param-visiteur");
            bloc.appendChild(el("p", "", "Connecte-toi pour retrouver ta progression, tes messages et tes notifications."));
            const boutons = el("div", "param-visiteur-boutons");
            const connexion = el("a", "btn-primaire", "Se connecter");
            connexion.href = "auth.html";
            const inscription = el("a", "btn-contour", "Créer mon compte");
            inscription.href = "auth.html?inscription=1";
            boutons.appendChild(connexion);
            boutons.appendChild(inscription);
            bloc.appendChild(boutons);
            zoneCompte.appendChild(bloc);
        }
    })();

    // ===== THÈME =====
    const segments = document.querySelectorAll(".param-segment");
    function marquerTheme() {
        const choix = typeof window.themeChoisi === "function" ? window.themeChoisi() : "sombre";
        segments.forEach(function (s) { s.setAttribute("aria-checked", s.dataset.theme === choix ? "true" : "false"); });
    }
    segments.forEach(function (s) {
        s.addEventListener("click", function () {
            if (typeof window.definirTheme === "function") window.definirTheme(s.dataset.theme);
            marquerTheme();
        });
    });
    marquerTheme();

    // ===== NOTIFICATIONS =====
    const notifsTitre = document.getElementById("notifs-titre");
    const notifsSous = document.getElementById("notifs-sous");
    const notifsAction = document.getElementById("btn-notifs-action");
    const sureTelephone = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) || (window.matchMedia && window.matchMedia("(pointer: coarse)").matches);
    notifsTitre.textContent = sureTelephone ? "Sur ce téléphone" : "Sur cet ordinateur";

    let actionNotifs = null;

    function montrerAction(libelle, auClic) {
        notifsAction.textContent = libelle;
        notifsAction.classList.remove("cache");
        notifsAction.disabled = false;
        actionNotifs = auClic;
    }

    function aideNotificationsBloquees() {
        ouvrirFeuille({
            titre: "Activer les notifications",
            corps: [
                paragraphe("Les notifications sont bloquées pour Étudiants IT dans ton navigateur. Pour les autoriser :"),
                el("p", "param-feuille-titre-groupe", "Dans Chrome sur Android"),
                liste([
                    "Touche l’icône à gauche de l’adresse du site, ou le menu à trois points puis Paramètres.",
                    "Ouvre Notifications (ou Paramètres des sites, puis Notifications).",
                    "Choisis Autoriser pour ce site.",
                    "Reviens sur cette page et recharge-la."
                ]),
                el("p", "param-feuille-titre-groupe", "Si tu as installé l’application"),
                paragraphe("Paramètres du téléphone, Applications, Étudiants IT (ou Chrome), Notifications, puis Activer.")
            ],
            actions: [{ libelle: "Compris", classe: "btn-primaire", auClic: function (fermer) { fermer(); } }],
            sansAnnuler: true
        });
    }

    async function majStatutNotifs() {
        notifsAction.classList.add("cache");
        actionNotifs = null;

        if (!("Notification" in window) || typeof PushManager === "undefined") {
            notifsSous.textContent = "Non prises en charge sur ce navigateur";
            return;
        }

        if (Notification.permission === "denied") {
            notifsSous.textContent = "Bloquées dans le navigateur";
            montrerAction("Aide", aideNotificationsBloquees);
            return;
        }

        let abonne = false;
        try { abonne = await PushManager.estAbonne(); } catch (e) { abonne = false; }

        if (abonne) {
            notifsSous.textContent = "Activées";
            montrerAction("Désactiver", desactiverNotifs);
        } else {
            notifsSous.textContent = "Désactivées";
            montrerAction("Activer", activerNotifs);
        }
    }

    async function activerNotifs() {
        notifsAction.disabled = true;
        notifsAction.textContent = "Activation…";
        const autorise = await PushManager.demanderPermission();
        if (!autorise) {
            dire("Tu as refusé les notifications. Autorise-les dans les paramètres du navigateur.", true);
            majStatutNotifs();
            return;
        }
        const ok = await PushManager.subscribe();
        if (ok) dire("Notifications activées.", false);
        else dire("Impossible d’activer les notifications pour le moment.", true);
        majStatutNotifs();
    }

    function desactiverNotifs() {
        ouvrirFeuille({
            titre: "Désactiver les notifications ?",
            corps: [paragraphe("Tu ne recevras plus d’alerte pour les messages, les demandes d’amis et les réponses du forum.")],
            actions: [{
                libelle: "Désactiver", classe: "btn-primaire",
                auClic: async function (fermer) {
                    fermer();
                    const ok = await PushManager.unsubscribe();
                    dire(ok ? "Notifications désactivées." : "Impossible de désactiver les notifications.", !ok);
                    setTimeout(majStatutNotifs, 600);
                }
            }]
        });
    }

    notifsAction.addEventListener("click", function () { if (actionNotifs) actionNotifs(); });
    if (connecte) majStatutNotifs();

    // ===== INSTALLATION DE L'APPLICATION =====
    const btnInstaller = document.getElementById("param-installer");
    const dejaInstallee = window.matchMedia("(display-mode: standalone)").matches || window.navigator.standalone;
    const estIphone = /iPhone|iPad|iPod/.test(navigator.userAgent);
    const estAndroid = /Android/i.test(navigator.userAgent);
    let invitationInstall = null;

    if (!dejaInstallee) btnInstaller.classList.remove("cache");

    window.addEventListener("beforeinstallprompt", function (e) {
        e.preventDefault();
        invitationInstall = e;
    });
    window.addEventListener("appinstalled", function () { btnInstaller.classList.add("cache"); });

    btnInstaller.addEventListener("click", async function () {
        if (invitationInstall) {
            invitationInstall.prompt();
            await invitationInstall.userChoice;
            invitationInstall = null;
            return;
        }
        const corps = [paragraphe("Étudiants IT s’utilise comme une vraie application, en plein écran.")];
        if (estIphone) {
            corps.push(el("p", "param-feuille-titre-groupe", "Sur iPhone (Safari)"));
            corps.push(liste([
                "Ouvre ce site dans Safari (pas Chrome).",
                "Touche le bouton Partager, en bas de l’écran.",
                "Fais défiler et touche « Sur l’écran d’accueil ».",
                "Touche « Ajouter » en haut à droite."
            ]));
        } else {
            corps.push(el("p", "param-feuille-titre-groupe", "Sur Android (Chrome) ou sur ordinateur"));
            corps.push(liste([
                "Ouvre le menu du navigateur (trois points).",
                "Touche « Installer l’application » (ou « Ajouter à l’écran d’accueil »).",
                "Confirme avec « Installer »."
            ]));
            if (estAndroid) {
                const apk = el("a", "param-feuille-lien");
                apk.href = "telechargements/etudiants-it.apk";
                apk.setAttribute("download", "");
                apk.appendChild(icone("telecharger"));
                apk.appendChild(document.createTextNode("Télécharger l’application Android"));
                corps.push(apk);
            }
        }
        ouvrirFeuille({
            titre: "Installer l’application",
            corps: corps,
            actions: [{ libelle: "Compris", classe: "btn-primaire", auClic: function (fermer) { fermer(); } }],
            sansAnnuler: true
        });
    });

    // ===== AIDE ET QUESTIONS (petit assistant) =====
    document.getElementById("param-aide").addEventListener("click", function () {
        const bulle = document.getElementById("btn-chatbot");
        if (bulle) bulle.click();
        else window.location.href = "chat.html";
    });

    // ===== DÉCONNEXION =====
    document.getElementById("param-deconnexion").addEventListener("click", function () {
        ouvrirFeuille({
            titre: "Te déconnecter ?",
            corps: [paragraphe("Tu pourras te reconnecter à tout moment avec ton e-mail et ton mot de passe.")],
            actions: [{
                libelle: "Se déconnecter", classe: "btn-primaire",
                auClic: function () {
                    localStorage.removeItem("token");
                    localStorage.removeItem("user");
                    window.location.href = "auth.html";
                }
            }]
        });
    });

    // ===== RÉINITIALISER MES DONNÉES (sur cet appareil) =====
    const CLES_PROGRESSION = ["partiesJouees", "meilleurScore", "meilleurStreak", "motsFavoris", "motsAReviser", "badgesDebloques"];

    document.getElementById("param-reinitialiser").addEventListener("click", function () {
        ouvrirFeuille({
            titre: "Réinitialiser mes données ?",
            corps: [paragraphe("Tes scores de quiz, tes mots favoris, tes mots à réviser et tes badges seront effacés de cet appareil. Cette action est définitive.")],
            actions: [{
                libelle: "Tout effacer", classe: "btn-primaire btn-danger-plein",
                auClic: function (fermer) {
                    CLES_PROGRESSION.forEach(function (cle) { localStorage.removeItem(cle); });
                    fermer();
                    dire("Tes données ont été réinitialisées sur cet appareil.", false);
                }
            }]
        });
    });

    // ===== SUPPRESSION DU COMPTE =====
    document.getElementById("param-supprimer-compte").addEventListener("click", function () {
        const champBloc = el("div", "champ-bloc");
        const etiquette = el("label", "champ-etiquette", "Ton mot de passe");
        etiquette.setAttribute("for", "param-mdp-suppression");
        const champ = document.createElement("input");
        champ.type = "password";
        champ.id = "param-mdp-suppression";
        champ.autocomplete = "current-password";
        champBloc.appendChild(etiquette);
        champBloc.appendChild(champ);
        const erreur = el("p", "etat-message erreur");
        erreur.setAttribute("role", "alert");

        ouvrirFeuille({
            titre: "Supprimer mon compte ?",
            corps: [
                paragraphe("Ton compte et toutes tes données seront supprimés définitivement. Cette action est irréversible. Pour confirmer, saisis ton mot de passe."),
                champBloc,
                erreur
            ],
            actions: [{
                libelle: "Supprimer", classe: "btn-primaire btn-danger-plein",
                auClic: async function (fermer, bouton) {
                    erreur.textContent = "";
                    if (!champ.value) { erreur.textContent = "Saisis ton mot de passe."; champ.focus(); return; }
                    bouton.disabled = true;
                    try {
                        const reponse = await fetch(API_URL + "/auth/compte", {
                            method: "DELETE",
                            headers: {
                                "Content-Type": "application/json",
                                "Authorization": "Bearer " + localStorage.getItem("token")
                            },
                            body: JSON.stringify({ password: champ.value })
                        });
                        const data = await reponse.json();
                        if (!data.success) throw new Error(data.error);
                        localStorage.clear();
                        window.location.href = "index.html";
                    } catch (e) {
                        erreur.textContent = e.message || "Impossible de supprimer le compte.";
                        bouton.disabled = false;
                    }
                }
            }]
        });
    });
});
