// ============================================
// PAGE BADGES : « 0 sur 16 », barre, filtres, cartes
// (la notification d'un badge débloqué est dans badges-data.js)
// ============================================
document.addEventListener("DOMContentLoaded", function () {

    const listeBadges = document.getElementById("liste-badges");
    const compteurBadges = document.getElementById("compteur-badges");
    // Ce fichier est aussi chargé par la page Quiz : rien à dessiner là-bas
    if (!listeBadges || !compteurBadges) return;

    const barre = document.getElementById("barre-badges");
    const filtres = document.querySelectorAll("#filtres-badges [data-filtre]");
    const badgesDebloques = getBadgesDebloques();
    let filtre = "tous";

    // Compteur : « 3 sur 16 »
    compteurBadges.textContent = "";
    const nombre = document.createElement("span");
    nombre.className = "chiffre-grand";
    nombre.textContent = badgesDebloques.length;
    const sur = document.createElement("span");
    sur.className = "badges-sur";
    sur.textContent = `sur ${BADGES.length}`;
    compteurBadges.appendChild(nombre);
    compteurBadges.appendChild(sur);
    if (barre) barre.style.width = Math.round(badgesDebloques.length / BADGES.length * 100) + "%";

    function creerCarte(badge) {
        const estDebloque = badgesDebloques.includes(badge.id);

        const carte = document.createElement("div");
        carte.className = "badge-carte " + (estDebloque ? "debloque" : "verrouille");

        const statut = document.createElement("i");
        statut.className = "ico badge-statut-icone " + (estDebloque ? "ico-valide-rond" : "ico-cadenas");
        statut.setAttribute("aria-label", estDebloque ? "Débloqué" : "Verrouillé");
        statut.setAttribute("role", "img");

        const rond = document.createElement("div");
        rond.className = "badge-icone";
        const pictogramme = document.createElement("i");
        pictogramme.className = "ico ico-" + badge.icone;
        pictogramme.setAttribute("aria-hidden", "true");
        rond.appendChild(pictogramme);

        const nom = document.createElement("div");
        nom.className = "badge-nom";
        nom.textContent = badge.nom;

        const description = document.createElement("div");
        description.className = "badge-description";
        description.textContent = badge.description;

        carte.appendChild(statut);
        carte.appendChild(rond);
        carte.appendChild(nom);
        carte.appendChild(description);
        return carte;
    }

    function afficher() {
        listeBadges.textContent = "";
        const visibles = BADGES.filter(badge => {
            const debloque = badgesDebloques.includes(badge.id);
            if (filtre === "debloques") return debloque;
            if (filtre === "verrouilles") return !debloque;
            return true;
        });
        visibles.forEach(badge => listeBadges.appendChild(creerCarte(badge)));

        if (visibles.length === 0) {
            const vide = document.createElement("p");
            vide.className = "badges-vide";
            vide.textContent = filtre === "debloques"
                ? "Aucun badge débloqué pour l’instant. Joue une partie de quiz pour commencer."
                : "Tous les badges sont débloqués.";
            listeBadges.appendChild(vide);
        }
    }

    filtres.forEach(function (bouton) {
        bouton.addEventListener("click", function () {
            filtre = bouton.dataset.filtre;
            filtres.forEach(b => {
                const actif = b === bouton;
                b.classList.toggle("actif", actif);
                b.setAttribute("aria-pressed", actif ? "true" : "false");
            });
            afficher();
        });
    });

    afficher();
});
