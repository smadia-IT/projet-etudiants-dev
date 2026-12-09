// ============================================
// INVITER DES AMIS : partage du lien de l'appli
// Utilisation : ouvrirPartage();
// ou n'importe quel élément avec l'attribut data-partage
// ============================================

(function () {
    // Adresse officielle de l'appli. Si le site change d'adresse, c'est ici (et dans le QR code) qu'il faut la changer.
    const URL_APPLI = "https://projet-etudiants-it.vercel.app";
    const TITRE = "Étudiants IT";
    const MESSAGE = "Salut 👋 Je t'invite sur Étudiants IT, l'app gratuite des étudiants en informatique et de toute personne passionnée par l'informatique : un dictionnaire de plus de 600 mots d'informatique, quiz, forum, messagerie et documents de cours.";
    const MESSAGE_COMPLET = MESSAGE + "\n\n👉 " + URL_APPLI;

    let fond = null;
    let elementAvantOuverture = null;
    let minuterieCopie = null;

    function creer(balise, classe, texte) {
        const el = document.createElement(balise);
        if (classe) el.className = classe;
        if (texte !== undefined) el.textContent = texte;
        return el;
    }

    function fermer() {
        if (!fond) return;
        clearTimeout(minuterieCopie);
        document.removeEventListener("keydown", surTouche);
        fond.remove();
        fond = null;
        if (elementAvantOuverture && elementAvantOuverture.focus) {
            elementAvantOuverture.focus();
        }
    }

    function surTouche(e) {
        if (e.key === "Escape") fermer();
    }

    function lienExterne(texte, adresse) {
        const a = creer("a", "partage-btn", texte);
        a.href = adresse;
        if (!adresse.startsWith("mailto:")) {
            a.target = "_blank";
            a.rel = "noopener noreferrer";
        }
        return a;
    }

    // Copie le lien : méthode moderne, puis méthode de secours pour les vieux navigateurs
    async function copierLien(champ, bouton, retour) {
        let reussi = false;
        try {
            if (navigator.clipboard && window.isSecureContext) {
                await navigator.clipboard.writeText(URL_APPLI);
                reussi = true;
            }
        } catch (erreur) {
            reussi = false;
        }
        if (!reussi) {
            try {
                champ.focus();
                champ.select();
                champ.setSelectionRange(0, champ.value.length);
                reussi = document.execCommand("copy");
            } catch (erreur) {
                reussi = false;
            }
        }

        clearTimeout(minuterieCopie);
        if (reussi) {
            bouton.textContent = "✅ Copié";
            retour.textContent = "Lien copié. Colle-le dans une conversation.";
            minuterieCopie = setTimeout(function () {
                bouton.textContent = "📋 Copier";
            }, 2500);
        } else {
            retour.textContent = "Copie impossible ici : touche le lien et copie-le à la main.";
        }
    }

    window.ouvrirPartage = function () {
        if (fond) fermer();
        elementAvantOuverture = document.activeElement;

        // ----- Fenêtre -----
        fond = creer("div", "modale-overlay");
        fond.setAttribute("role", "dialog");
        fond.setAttribute("aria-modal", "true");
        fond.setAttribute("aria-labelledby", "partage-titre");
        fond.addEventListener("click", function (e) {
            if (e.target === fond) fermer();
        });

        const boite = creer("div", "modale");
        fond.appendChild(boite);

        const entete = creer("div", "modale-entete");
        const titre = creer("h3", "", "📲 Invite tes amis");
        titre.id = "partage-titre";
        const btnX = creer("button", "btn-fermer-modale", "✕");
        btnX.type = "button";
        btnX.setAttribute("aria-label", "Fermer");
        btnX.addEventListener("click", fermer);
        entete.appendChild(titre);
        entete.appendChild(btnX);
        boite.appendChild(entete);

        boite.appendChild(creer("p", "modale-hint",
            "Envoie le lien d'Étudiants IT à tes camarades : c'est gratuit et ça s'installe comme une application."));

        // ----- Le lien + bouton Copier -----
        const ligneLien = creer("div", "partage-lien-champ");
        const champ = creer("input");
        champ.type = "text";
        champ.readOnly = true;
        champ.value = URL_APPLI;
        champ.setAttribute("aria-label", "Lien de l'appli");
        champ.addEventListener("focus", function () { champ.select(); });
        const btnCopier = creer("button", "btn-secondaire partage-copier", "📋 Copier");
        btnCopier.type = "button";
        const retour = creer("p", "partage-retour");
        retour.setAttribute("aria-live", "polite");
        btnCopier.addEventListener("click", function () { copierLien(champ, btnCopier, retour); });
        ligneLien.appendChild(champ);
        ligneLien.appendChild(btnCopier);
        boite.appendChild(ligneLien);
        boite.appendChild(retour);

        // ----- Boutons de partage -----
        const grille = creer("div", "partage-grille");

        // Sur téléphone : la liste de partage du système (WhatsApp, SMS, Messenger...)
        if (navigator.share) {
            const btnNatif = creer("button", "partage-btn partage-btn-principal", "📤 Partager…");
            btnNatif.type = "button";
            btnNatif.addEventListener("click", async function () {
                try {
                    await navigator.share({ title: TITRE, text: MESSAGE, url: URL_APPLI });
                } catch (erreur) {
                    // L'utilisateur a fermé la liste : rien à faire
                }
            });
            grille.appendChild(btnNatif);
        }

        grille.appendChild(lienExterne("💬 WhatsApp", "https://wa.me/?text=" + encodeURIComponent(MESSAGE_COMPLET)));
        grille.appendChild(lienExterne("📘 Facebook", "https://www.facebook.com/sharer/sharer.php?u=" + encodeURIComponent(URL_APPLI)));
        grille.appendChild(lienExterne("✈️ Telegram", "https://t.me/share/url?url=" + encodeURIComponent(URL_APPLI) + "&text=" + encodeURIComponent(MESSAGE)));
        grille.appendChild(lienExterne("✉️ E-mail", "mailto:?subject=" + encodeURIComponent("Je t'invite sur Étudiants IT") + "&body=" + encodeURIComponent(MESSAGE_COMPLET)));
        boite.appendChild(grille);

        // ----- QR code : à faire scanner en classe ou à imprimer -----
        const blocQr = creer("div", "partage-qr");
        const image = creer("img");
        image.src = "img/qr-etudiants-it.svg";
        image.alt = "QR code pour ouvrir Étudiants IT";
        image.width = 112;
        image.height = 112;
        const texteQr = creer("div", "partage-qr-texte");
        texteQr.appendChild(creer("p", "", "Un ami à côté de toi ? Fais-lui scanner ce QR code avec l'appareil photo de son téléphone."));
        const lienQr = creer("a", "", "⬇️ Enregistrer le QR code (image)");
        lienQr.href = "img/qr-etudiants-it.png";
        lienQr.setAttribute("download", "qr-etudiants-it.png");
        texteQr.appendChild(lienQr);
        blocQr.appendChild(image);
        blocQr.appendChild(texteQr);
        boite.appendChild(blocQr);

        document.body.appendChild(fond);
        document.addEventListener("keydown", surTouche);

        // Le focus va sur le premier bouton utile
        const premier = grille.querySelector(".partage-btn") || btnCopier;
        premier.focus();
    };

    // ----- Boutons « Inviter des amis » : tout élément avec data-partage -----
    document.addEventListener("click", function (e) {
        const declencheur = e.target.closest ? e.target.closest("[data-partage]") : null;
        if (!declencheur) return;
        e.preventDefault();
        const menu = declencheur.closest(".nav-dropdown-menu");
        if (menu) menu.classList.remove("ouvert");
        window.ouvrirPartage();
    }, true); // « true » : le menu Plus bloque la propagation des clics, on les attrape avant lui

    // ----- Entrées ajoutées automatiquement : menu « Plus » (PC) et pied de page -----
    function ajouterEntrees() {
        const menuPc = document.querySelector(".nav-dropdown-menu");
        if (menuPc && !menuPc.querySelector("[data-partage]")) {
            const lien = creer("a", "", "📲 Inviter des amis");
            lien.href = "#";
            lien.setAttribute("data-partage", "");
            menuPc.appendChild(lien);
        }

        const ressources = document.querySelector(".footer-ressources");
        if (ressources && !ressources.querySelector("[data-partage]")) {
            const lien = creer("a", "", "📲 Inviter des amis");
            lien.href = "#";
            lien.setAttribute("data-partage", "");
            ressources.appendChild(lien);
        }
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", ajouterEntrees);
    } else {
        ajouterEntrees();
    }
})();
