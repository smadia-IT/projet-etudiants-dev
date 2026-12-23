// ============================================
// ZONE « COMPTE » DU MENU
// Visiteur : boutons « Se connecter » et « Créer mon compte »
// Connecté : nom + petit menu, cloche de notifications, pastille de messages
// (le menu lui-même est construit par js/navigation.js)
// ============================================

function creerIconeMenu(nom, classes) {
    const i = document.createElement("i");
    i.className = "ico ico-" + nom + (classes ? " " + classes : "");
    i.setAttribute("aria-hidden", "true");
    return i;
}

document.addEventListener("DOMContentLoaded", function () {
    const outils = document.querySelector(".header-outils");
    if (!outils) return;

    let user = null;
    try { user = JSON.parse(localStorage.getItem("user") || "null"); } catch (e) { user = null; }
    const token = localStorage.getItem("token");

    const zone = document.createElement("div");
    zone.className = "zone-compte";
    outils.insertBefore(zone, outils.firstChild);

    if (user && token) {
        construireCompteConnecte(zone, user);
        creerClocheNotifications(outils, user, token);
        demarrerRafraichissementBadge(token);
    } else {
        construireCompteVisiteur(zone);
    }
});

// ----- Visiteur -----
function construireCompteVisiteur(zone) {
    const connexion = document.createElement("a");
    connexion.id = "lien-auth";
    connexion.href = "auth.html";
    connexion.className = "btn-secondaire btn-mini";
    connexion.textContent = "Se connecter";

    const inscription = document.createElement("a");
    inscription.href = "auth.html?inscription=1";
    inscription.className = "btn-primaire btn-mini btn-inscription-menu";
    inscription.textContent = "Créer mon compte";

    zone.appendChild(connexion);
    zone.appendChild(inscription);
}

// ----- Connecté : bouton avec avatar et nom, qui ouvre un petit menu -----
function construireCompteConnecte(zone, user) {
    const nomAffiche = (user.prenom && user.nom) ? `${user.prenom} ${user.nom}` : (user.username || "Mon compte");

    const bouton = document.createElement("button");
    bouton.type = "button";
    bouton.className = "compte-bouton";
    bouton.setAttribute("aria-haspopup", "true");
    bouton.setAttribute("aria-expanded", "false");

    const avatar = document.createElement("span");
    avatar.className = "compte-avatar";
    if (typeof genererAvatarHTML === "function") {
        avatar.innerHTML = genererAvatarHTML(user, "petit");
    } else {
        avatar.textContent = nomAffiche.charAt(0).toUpperCase();
    }
    const nom = document.createElement("span");
    nom.className = "compte-nom";
    nom.textContent = nomAffiche;

    bouton.appendChild(avatar);
    bouton.appendChild(nom);
    bouton.appendChild(creerIconeMenu("haut", "compte-fleche"));

    const menu = document.createElement("div");
    menu.id = "menu-user";
    menu.className = "menu-user";
    menu.setAttribute("role", "menu");

    [["profil.html", "utilisateur", "Mon profil"],
     ["parametres.html", "reglages", "Paramètres"]].forEach(function (l) {
        const a = document.createElement("a");
        a.href = l[0];
        a.setAttribute("role", "menuitem");
        a.appendChild(creerIconeMenu(l[1]));
        a.appendChild(document.createTextNode(l[2]));
        menu.appendChild(a);
    });

    const sortie = document.createElement("button");
    sortie.type = "button";
    sortie.id = "btn-deconnexion-header";
    sortie.className = "menu-user-sortie";
    sortie.setAttribute("role", "menuitem");
    sortie.appendChild(creerIconeMenu("sortir"));
    sortie.appendChild(document.createTextNode("Se déconnecter"));
    menu.appendChild(sortie);

    zone.appendChild(bouton);
    zone.appendChild(menu);

    function fermer() {
        menu.classList.remove("ouvert");
        bouton.setAttribute("aria-expanded", "false");
    }

    bouton.addEventListener("click", function (e) {
        e.stopPropagation();
        const ouvert = menu.classList.toggle("ouvert");
        bouton.setAttribute("aria-expanded", ouvert ? "true" : "false");
    });
    document.addEventListener("click", fermer);
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") fermer(); });

    sortie.addEventListener("click", function (e) {
        e.stopPropagation();
        if (confirm("Veux-tu vraiment te déconnecter ?")) {
            localStorage.removeItem("token");
            localStorage.removeItem("user");
            window.location.href = "index.html";
        }
    });
}

// ===== PASTILLE DE MESSAGES NON LUS (menu latéral) =====
async function chargerBadgeMessages(token) {
    try {
        const reponse = await fetch(`${API_URL}/messages/non-lus/count`, {
            headers: { "Authorization": `Bearer ${token}` }
        });
        const data = await reponse.json();
        if (!data.success) return;

        const lienMessages = document.querySelector('.nav-principale a[href="messages.html"]');
        if (!lienMessages) return;

        const ancienBadge = lienMessages.querySelector(".badge-notif");
        if (ancienBadge) ancienBadge.remove();

        if (data.count > 0) {
            const badge = document.createElement("span");
            badge.className = "badge-notif";
            badge.textContent = data.count > 99 ? "99+" : data.count;
            lienMessages.appendChild(badge);
        }
    } catch (erreur) {
        console.error("Erreur badge messages:", erreur);
    }
}

function demarrerRafraichissementBadge(token) {
    chargerBadgeMessages(token);
    setInterval(() => chargerBadgeMessages(token), 30000);
}

// ============================================
// CLOCHE DE NOTIFICATIONS
// ============================================
function creerClocheNotifications(conteneur, user, token) {
    if (document.getElementById("cloche-notifs")) return;

    const btnTheme = document.getElementById("btn-theme");

    const cloche = document.createElement("div");
    cloche.id = "cloche-notifs";
    cloche.className = "cloche-notifs";
    cloche.innerHTML = `
        <button type="button" class="cloche-btn" id="cloche-btn" title="Notifications" aria-label="Notifications">
            <i class="ico ico-cloche" aria-hidden="true"></i>
            <span class="cloche-badge cache" id="cloche-badge">0</span>
        </button>
        <div class="cloche-overlay cache" id="cloche-overlay"></div>
        <div class="cloche-panneau cache" id="cloche-panneau">
            <div class="cloche-entete">
                <button type="button" class="cloche-retour" id="cloche-retour" aria-label="Fermer"><i class="ico ico-fleche-gauche" aria-hidden="true"></i></button>
                <h3>Notifications</h3>
                <button type="button" class="cloche-tout-lu" id="cloche-tout-lu">Tout lire</button>
            </div>
            <div class="cloche-liste" id="cloche-liste">
                <p class="cloche-vide">Chargement...</p>
            </div>
        </div>
    `;

    if (btnTheme && btnTheme.parentElement === conteneur) {
        conteneur.insertBefore(cloche, btnTheme);
    } else {
        conteneur.appendChild(cloche);
    }

    const btn = document.getElementById("cloche-btn");
    const panneau = document.getElementById("cloche-panneau");
    const overlay = document.getElementById("cloche-overlay");

    function ouvrir() {
        panneau.classList.remove("cache");
        overlay.classList.remove("cache");
        document.body.classList.add("cloche-ouverte");
        chargerNotifications(token);
    }

    function fermer() {
        panneau.classList.add("cache");
        overlay.classList.add("cache");
        document.body.classList.remove("cloche-ouverte");
    }

    btn.addEventListener("click", function (e) {
        e.stopPropagation();
        if (panneau.classList.contains("cache")) ouvrir();
        else fermer();
    });

    document.getElementById("cloche-retour").addEventListener("click", fermer);
    overlay.addEventListener("click", fermer);
    panneau.addEventListener("click", function (e) { e.stopPropagation(); });

    document.addEventListener("keydown", function (e) {
        if (e.key === "Escape") fermer();
    });

    document.getElementById("cloche-tout-lu").addEventListener("click", async function (e) {
        e.stopPropagation();
        try {
            await fetch(`${API_URL}/notifications/tout-lu`, {
                method: "POST",
                headers: { "Authorization": `Bearer ${token}` }
            });
            await chargerNotifications(token);
            chargerCompteurNotifs(token);
        } catch (erreur) {
            console.error("Erreur tout-lu:", erreur);
        }
    });

    chargerCompteurNotifs(token);
    setInterval(() => chargerCompteurNotifs(token), 30000);
}

// ----- Compteur et badge -----
async function chargerCompteurNotifs(token) {
    try {
        const reponse = await fetch(`${API_URL}/notifications/non-lus/count`, {
            headers: { "Authorization": `Bearer ${token}` }
        });
        const data = await reponse.json();
        if (!data.success) return;

        const badge = document.getElementById("cloche-badge");
        const btn = document.getElementById("cloche-btn");
        if (!badge || !btn) return;

        const nouveau = data.count;
        const precedent = parseInt(sessionStorage.getItem("nbNotifs") || "-1", 10);

        if (nouveau > 0) {
            badge.textContent = nouveau > 99 ? "99+" : nouveau;
            badge.classList.remove("cache");
        } else {
            badge.classList.add("cache");
        }

        if (precedent >= 0 && nouveau > precedent) {
            animerCloche(btn, badge);
            afficherToast("Nouvelle notification");
        }

        sessionStorage.setItem("nbNotifs", String(nouveau));
    } catch (erreur) {
        console.error("Erreur compteur notifs:", erreur);
    }
}

// ----- Liste regroupée par date -----
async function chargerNotifications(token) {
    const liste = document.getElementById("cloche-liste");
    if (!liste) return;

    try {
        const reponse = await fetch(`${API_URL}/notifications?limit=50`, {
            headers: { "Authorization": `Bearer ${token}` }
        });
        const data = await reponse.json();
        if (!data.success) throw new Error(data.error);

        if (data.count === 0) {
            liste.innerHTML = `
                <div class="cloche-vide-bloc">
                    <div class="cloche-vide-icone"><i class="ico ico-cloche ico-lg" aria-hidden="true"></i></div>
                    <p>Aucune notification pour le moment.</p>
                </div>`;
            return;
        }

        liste.innerHTML = "";
        const groupes = regrouperParDate(data.data);
        Object.keys(groupes).forEach(function (titre) {
            const entete = document.createElement("div");
            entete.className = "cloche-groupe";
            entete.textContent = titre;
            liste.appendChild(entete);

            groupes[titre].forEach(function (notif) {
                liste.appendChild(creerItemNotif(notif, token));
            });
        });
    } catch (erreur) {
        console.error("Erreur chargement notifs:", erreur);
        liste.innerHTML = `<p class="cloche-vide">Impossible de charger les notifications.</p>`;
    }
}

function regrouperParDate(notifs) {
    const groupes = {};
    const maintenant = new Date();
    const aujourdhui = new Date(maintenant.getFullYear(), maintenant.getMonth(), maintenant.getDate());
    const hier = new Date(aujourdhui);
    hier.setDate(hier.getDate() - 1);
    const semaine = new Date(aujourdhui);
    semaine.setDate(semaine.getDate() - 7);

    notifs.forEach(function (n) {
        const d = new Date(n.date);
        let titre;
        if (d >= aujourdhui) titre = "Aujourd'hui";
        else if (d >= hier) titre = "Hier";
        else if (d >= semaine) titre = "Cette semaine";
        else titre = "Plus ancien";

        if (!groupes[titre]) groupes[titre] = [];
        groupes[titre].push(n);
    });
    return groupes;
}

// ----- Une notification -----
function creerItemNotif(notif, token) {
    const item = document.createElement("div");
    item.className = "cloche-item" + (notif.lu ? "" : " non-lu");

    const icones = { message: "message", ami: "amis", forum: "forum", rappel: "horloge", badge: "badge" };
    const nomIcone = icones[notif.type] || "cloche";

    item.innerHTML = `
        <div class="cloche-item-icone"><i class="ico ico-${nomIcone}" aria-hidden="true"></i></div>
        <div class="cloche-item-contenu">
            <div class="cloche-item-titre">${escapeHtmlNotif(sansEmoji(notif.titre))}</div>
            ${notif.message ? `<div class="cloche-item-message">${escapeHtmlNotif(sansEmoji(notif.message))}</div>` : ""}
            <div class="cloche-item-date">${formaterDateNotif(notif.date)}</div>
        </div>
    `;

    item.addEventListener("click", async function () {
        if (!notif.lu) {
            try {
                await fetch(`${API_URL}/notifications/${notif.id}/lu`, {
                    method: "POST",
                    headers: { "Authorization": `Bearer ${token}` }
                });
            } catch (erreur) {
                console.error("Erreur marquer lu:", erreur);
            }
        }
        if (notif.lien) {
            window.location.href = notif.lien;
        } else {
            chargerNotifications(token);
            chargerCompteurNotifs(token);
        }
    });

    return item;
}

function formaterDateNotif(dateISO) {
    const date = new Date(dateISO);
    const diffMin = Math.floor((Date.now() - date) / 60000);
    const diffH = Math.floor(diffMin / 60);
    const diffJ = Math.floor(diffH / 24);

    if (diffMin < 1) return "à l'instant";
    if (diffMin < 60) return `il y a ${diffMin} min`;
    if (diffH < 24) return `il y a ${diffH} h`;
    if (diffJ < 7) return `il y a ${diffJ} j`;
    return date.toLocaleDateString("fr-FR", { day: "2-digit", month: "short" });
}

// ----- Animation et alerte -----
function animerCloche(btn, badge) {
    btn.classList.remove("cloche-secoue");
    void btn.offsetWidth;
    btn.classList.add("cloche-secoue");
    setTimeout(() => btn.classList.remove("cloche-secoue"), 1000);
}

function afficherToast(texte) {
    const toast = document.createElement("div");
    toast.className = "toast-notif";
    toast.textContent = texte;
    document.body.appendChild(toast);
    requestAnimationFrame(() => toast.classList.add("visible"));

    toast.addEventListener("click", function () {
        const btn = document.getElementById("cloche-btn");
        if (btn) btn.click();
        toast.remove();
    });

    setTimeout(function () {
        toast.classList.remove("visible");
        setTimeout(() => toast.remove(), 300);
    }, 3500);
}

function escapeHtmlNotif(texte) {
    if (!texte) return "";
    const div = document.createElement("div");
    div.textContent = texte;
    return div.innerHTML;
}
