// ============================================
// CONNEXION / INSCRIPTION (2 étapes)
// Le serveur ne change pas : mêmes routes, mêmes champs.
//   POST /auth/login            { username, password }
//   POST /auth/register         { username, email, password, prenom, nom, telephone }
//   POST /auth/completer-profil { prenom, nom, telephone }  (comptes anciens)
//   GET  /auth/me
// ============================================

document.addEventListener("DOMContentLoaded", function () {
    "use strict";

    const $ = (id) => document.getElementById(id);

    const vueConnexion = $("vue-connexion");
    const vueInscription = $("vue-inscription");
    const vueDejaConnecte = $("deja-connecte");

    const formConnexion = $("form-connexion");
    const formInscription = $("form-inscription");
    const formProfil = $("form-completer-profil");
    const modaleProfil = $("modale-profil");

    const etape1 = $("etape-1");
    const etape2 = $("etape-2");

    let etapeCourante = 1;
    let jeton = null;
    try { jeton = localStorage.getItem("token"); } catch (e) { jeton = null; }

    // ---------- Petits outils ----------
    function lireUtilisateur() {
        try { return JSON.parse(localStorage.getItem("user") || "null"); } catch (e) { return null; }
    }

    function montrer(el, oui) { el.classList.toggle("cache", !oui); }

    function messageGeneral(zone, texte) {
        zone.textContent = texte || "";
        montrer(zone, !!texte);
    }

    function erreurChamp(idChamp, texte) {
        const champ = $(idChamp);
        const zone = $("err-" + idChamp);
        if (zone) zone.textContent = texte || "";
        if (champ) {
            if (texte) champ.setAttribute("aria-invalid", "true");
            else champ.removeAttribute("aria-invalid");
        }
        if (idChamp === "register-password") {
            // La règle et l'erreur disent la même chose : on n'affiche que l'une des deux
            $("cx-regle").hidden = !!texte;
        }
        if (idChamp === "telephone") {
            const bloc = champ && champ.closest(".cx-tel");
            if (bloc) bloc.classList.toggle("invalide", !!texte);
        }
    }

    function viderErreurs(conteneur) {
        conteneur.querySelectorAll(".cx-erreur").forEach(function (z) { z.textContent = ""; });
        conteneur.querySelectorAll("[aria-invalid]").forEach(function (c) { c.removeAttribute("aria-invalid"); });
        const regle = $("cx-regle");
        if (regle && conteneur.contains(regle)) regle.hidden = false;
        conteneur.querySelectorAll(".cx-tel.invalide").forEach(function (b) { b.classList.remove("invalide"); });
    }

    function occupe(bouton, oui, texteEnCours) {
        if (oui) {
            bouton.dataset.texte = bouton.textContent;
            bouton.textContent = texteEnCours;
            bouton.disabled = true;
        } else {
            if (bouton.dataset.texte) bouton.textContent = bouton.dataset.texte;
            bouton.disabled = false;
        }
    }

    async function appelerApi(chemin, corps, avecJeton) {
        const entetes = { "Content-Type": "application/json" };
        if (avecJeton && jeton) entetes["Authorization"] = "Bearer " + jeton;
        let reponse;
        try {
            reponse = await fetch(API_URL + chemin, { method: "POST", headers: entetes, body: JSON.stringify(corps) });
        } catch (e) {
            throw new Error("Impossible de joindre le serveur. Vérifie ta connexion internet et réessaie.");
        }
        let donnees = {};
        try { donnees = await reponse.json(); } catch (e) { donnees = {}; }
        if (!reponse.ok) {
            const err = new Error(donnees.error || "Une erreur est survenue. Réessaie dans un instant.");
            err.statut = reponse.status;
            throw err;
        }
        return donnees;
    }

    // ---------- Œil du mot de passe ----------
    document.querySelectorAll(".cx-oeil").forEach(function (bouton) {
        bouton.addEventListener("click", function () {
            const champ = $(bouton.dataset.cible);
            const visible = champ.type === "password";
            champ.type = visible ? "text" : "password";
            bouton.setAttribute("aria-pressed", visible ? "true" : "false");
            bouton.setAttribute("aria-label", visible ? "Masquer le mot de passe" : "Afficher le mot de passe");
            const icone = bouton.querySelector(".ico");
            icone.classList.toggle("ico-oeil", !visible);
            icone.classList.toggle("ico-oeil-barre", visible);
            champ.focus();
        });
    });

    // ---------- Bascule connexion / inscription ----------
    function afficherVue(nom) {
        montrer(vueConnexion, nom === "connexion");
        montrer(vueInscription, nom === "inscription");
        montrer(vueDejaConnecte, nom === "deja");
        messageGeneral($("auth-message"), "");
        messageGeneral($("auth-message-inscription"), "");
        if (nom === "inscription") {
            document.title = "Créer mon compte — Étudiants IT";
            afficherEtape(1);
        } else if (nom === "connexion") {
            document.title = "Connexion — Étudiants IT";
        }
    }

    function changerVue(nom) {
        afficherVue(nom);
        const premier = nom === "inscription" ? $("register-email") : $("login-username");
        if (premier) premier.focus();
        try {
            const url = new URL(window.location.href);
            if (nom === "inscription") url.searchParams.set("inscription", "1");
            else url.searchParams.delete("inscription");
            window.history.replaceState(null, "", url.pathname + url.search);
        } catch (e) { /* ignore */ }
    }

    document.querySelectorAll("[data-vers]").forEach(function (lien) {
        lien.addEventListener("click", function () { changerVue(lien.dataset.vers); });
    });

    // ---------- Connexion ----------
    formConnexion.addEventListener("submit", async function (e) {
        e.preventDefault();
        viderErreurs(formConnexion);
        messageGeneral($("auth-message"), "");

        const username = $("login-username").value.trim();
        const password = $("login-password").value;

        let ok = true;
        if (!username) { erreurChamp("login-username", "Entre ton e-mail ou ton nom d\u2019utilisateur."); ok = false; }
        if (!password) { erreurChamp("login-password", "Entre ton mot de passe."); ok = false; }
        if (!ok) return;

        const bouton = $("btn-connexion");
        occupe(bouton, true, "Connexion\u2026");
        try {
            const data = await appelerApi("/auth/login", { username: username, password: password }, false);
            localStorage.setItem("token", data.token);
            localStorage.setItem("user", JSON.stringify(data.user));
            jeton = data.token;
            if (data.profil_complet === false) {
                window.location.reload();
                return;
            }
            window.location.href = "profil.html";
        } catch (erreur) {
            occupe(bouton, false);
            messageGeneral($("auth-message"), erreur.message);
        }
    });

    // ---------- Inscription : étapes ----------
    function afficherEtape(n) {
        etapeCourante = n;
        montrer(etape1, n === 1);
        montrer(etape2, n === 2);
        $("cx-etape-texte").textContent = "\u00c9tape " + n + " sur 2";
        $("cx-etape-barre").style.width = (n * 50) + "%";
        $("cx-inscription-sous-titre").textContent = n === 1
            ? "Commence par ton e-mail et un mot de passe."
            : "Dis-nous qui tu es pour finir.";
    }

    function reglesMotDePasse(mdp) {
        return {
            longueur: mdp.length >= 8,
            majuscule: /[A-Z]/.test(mdp),
            chiffre: /\d/.test(mdp)
        };
    }

    $("register-password").addEventListener("input", function () {
        const mdp = this.value;
        const r = reglesMotDePasse(mdp);
        const nb = (r.longueur ? 1 : 0) + (r.majuscule ? 1 : 0) + (r.chiffre ? 1 : 0);
        const zone = $("cx-force");
        zone.style.width = mdp ? Math.round((nb / 3) * 100) + "%" : "0";
        const barre = zone.parentElement;
        barre.classList.toggle("moyen", nb === 2);
        barre.classList.toggle("fort", nb === 3);
        if (this.getAttribute("aria-invalid")) erreurChamp("register-password", "");
    });

    ["register-email", "register-prenom", "register-nom", "register-username", "telephone", "login-username", "login-password"].forEach(function (id) {
        const champ = $(id);
        if (champ) champ.addEventListener("input", function () { erreurChamp(id, ""); });
    });

    function validerEtape1() {
        viderErreurs(etape1);
        let ok = true;
        const email = $("register-email").value.trim();
        const mdp = $("register-password").value;

        if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
            erreurChamp("register-email", "Entre une adresse e-mail valide, par exemple nom@exemple.com.");
            ok = false;
        }
        const r = reglesMotDePasse(mdp);
        if (!(r.longueur && r.majuscule && r.chiffre)) {
            erreurChamp("register-password", "Il faut au moins 8 caractères, une majuscule et un chiffre.");
            ok = false;
        }
        if (!ok) {
            const premier = etape1.querySelector("[aria-invalid]");
            if (premier) premier.focus();
        }
        return ok;
    }

    function validerEtape2() {
        viderErreurs(etape2);
        let ok = true;
        if ($("register-prenom").value.trim().length < 2) { erreurChamp("register-prenom", "Au moins 2 lettres."); ok = false; }
        if ($("register-nom").value.trim().length < 2) { erreurChamp("register-nom", "Au moins 2 lettres."); ok = false; }
        if ($("register-username").value.trim().length < 3) { erreurChamp("register-username", "Au moins 3 caractères."); ok = false; }
        if (!formaterTelephone()) { erreurChamp("telephone", "Entre ton numéro (au moins 6 chiffres)."); ok = false; }
        if (!ok) {
            const premier = etape2.querySelector("[aria-invalid]");
            if (premier) premier.focus();
        }
        return ok;
    }

    function allerEtape2() {
        if (!validerEtape1()) return;
        afficherEtape(2);
        $("register-prenom").focus();
    }

    $("btn-etape-suivante").addEventListener("click", allerEtape2);
    $("btn-etape-retour").addEventListener("click", function () {
        afficherEtape(1);
        messageGeneral($("auth-message-inscription"), "");
        $("register-email").focus();
    });

    // ---------- Inscription : envoi ----------
    function placerErreurServeur(texte) {
        const t = (texte || "").toLowerCase();
        if (t.indexOf("nom d'utilisateur") !== -1 || t.indexOf("nom d\u2019utilisateur") !== -1) {
            erreurChamp("register-username", texte); return true;
        }
        if (t.indexOf("pr\u00e9nom") !== -1) { erreurChamp("register-prenom", texte); return true; }
        if (/^le nom /.test(t)) { erreurChamp("register-nom", texte); return true; }
        if (t.indexOf("t\u00e9l\u00e9phone") !== -1 || t.indexOf("num\u00e9ro") !== -1) {
            erreurChamp("telephone", texte); return true;
        }
        if (t.indexOf("email") !== -1 || t.indexOf("e-mail") !== -1) {
            afficherEtape(1);
            erreurChamp("register-email", texte); return true;
        }
        if (t.indexOf("mot de passe") !== -1) {
            afficherEtape(1);
            erreurChamp("register-password", texte); return true;
        }
        return false;
    }

    formInscription.addEventListener("submit", async function (e) {
        e.preventDefault();
        if (etapeCourante === 1) { allerEtape2(); return; }

        messageGeneral($("auth-message-inscription"), "");
        if (!validerEtape1()) { afficherEtape(1); return; }
        if (!validerEtape2()) return;

        const bouton = $("btn-inscription");
        occupe(bouton, true, "Création\u2026");
        try {
            const data = await appelerApi("/auth/register", {
                username: $("register-username").value.trim(),
                email: $("register-email").value.trim(),
                password: $("register-password").value,
                prenom: $("register-prenom").value.trim(),
                nom: $("register-nom").value.trim(),
                telephone: formaterTelephone()
            }, false);
            localStorage.setItem("token", data.token);
            localStorage.setItem("user", JSON.stringify(data.user));
            window.location.href = "profil.html";
        } catch (erreur) {
            occupe(bouton, false);
            if (!placerErreurServeur(erreur.message)) {
                messageGeneral($("auth-message-inscription"), erreur.message);
            } else {
                const premier = formInscription.querySelector("[aria-invalid]");
                if (premier) premier.focus();
            }
        }
    });

    // ---------- Déjà connecté ----------
    function afficherDejaConnecte(user) {
        const nom = user && user.prenom && user.nom ? user.prenom + " " + user.nom : (user && user.username) || "";
        $("username-deja-connecte").textContent = nom;
        afficherVue("deja");
        document.title = "Mon compte \u2014 \u00c9tudiants IT";
    }

    $("btn-deconnexion").addEventListener("click", function () {
        try {
            localStorage.removeItem("token");
            localStorage.removeItem("user");
        } catch (e) { /* ignore */ }
        window.location.href = "index.html";
    });

    // ---------- Compléter le profil (comptes créés avant l'ajout du téléphone) ----------
    if (formProfil) {
        formProfil.addEventListener("submit", async function (e) {
            e.preventDefault();
            const zone = $("profil-message");
            messageGeneral(zone, "");

            const prenom = $("profil-prenom").value.trim();
            const nom = $("profil-nom").value.trim();
            const brut = $("profil-telephone").value.trim();

            if (prenom.length < 2 || nom.length < 2) {
                messageGeneral(zone, "Le prénom et le nom doivent avoir au moins 2 lettres.");
                return;
            }
            if (!/^\+\d{1,4}[\s-]+\d{6,15}$/.test(brut)) {
                messageGeneral(zone, "Numéro invalide. Exemple : +243 823456789");
                return;
            }
            const telephone = brut.replace(/[\s-]+/, "-");

            const bouton = formProfil.querySelector("button[type=submit]");
            occupe(bouton, true, "Enregistrement\u2026");
            try {
                const data = await appelerApi("/auth/completer-profil", { prenom: prenom, nom: nom, telephone: telephone }, true);
                if (data.user) localStorage.setItem("user", JSON.stringify(data.user));
                window.location.href = "profil.html";
            } catch (erreur) {
                occupe(bouton, false);
                messageGeneral(zone, erreur.message);
            }
        });
    }

    // ---------- Démarrage ----------
    if (new URLSearchParams(window.location.search).get("inscription") === "1") {
        afficherVue("inscription");
    } else {
        afficherVue("connexion");
    }

    const utilisateur = lireUtilisateur();
    if (jeton && utilisateur) {
        fetch(API_URL + "/auth/me", { headers: { "Authorization": "Bearer " + jeton } })
            .then(function (r) {
                if (!r.ok) throw new Error("Jeton expiré");
                return r.json();
            })
            .then(function (data) {
                localStorage.setItem("user", JSON.stringify(data.data));
                afficherDejaConnecte(data.data);
                if (!data.profil_complet) {
                    const u = data.data || {};
                    $("profil-prenom").value = u.prenom || "";
                    $("profil-nom").value = u.nom || "";
                    montrer(modaleProfil, true);
                    $("profil-prenom").focus();
                }
            })
            .catch(function () {
                try {
                    localStorage.removeItem("token");
                    localStorage.removeItem("user");
                } catch (e) { /* ignore */ }
            });
    }
});
