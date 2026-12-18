document.addEventListener("DOMContentLoaded", function () {

    // ============================================
    // AFFICHAGE DE L'AVATAR ET DU NOM
    // ============================================
    const token = localStorage.getItem("token");
    const user = JSON.parse(localStorage.getItem("user") || "null");

    // Visiteur : on ne montre pas un profil vide
    if (!token || !user) {
        const contenu = document.getElementById("profil-contenu");
        const visiteur = document.getElementById("profil-visiteur");
        if (contenu) contenu.classList.add("cache");
        if (visiteur) visiteur.classList.remove("cache");
    }

    const statut = document.getElementById("profil-statut");
    function afficherStatut(texte, erreur) {
        if (!statut) return;
        statut.textContent = texte;
        statut.classList.toggle("erreur", !!erreur);
    }

    const profilAvatar = document.getElementById("profil-avatar");
    const profilNom = document.getElementById("profil-nom");
    const profilEmail = document.getElementById("profil-email");

    if (user && profilAvatar && profilNom) {
        const nomComplet = (user.prenom && user.nom)
            ? `${user.prenom} ${user.nom}`
            : user.username;
        profilNom.textContent = nomComplet;

        if (profilEmail && user.email) {
            profilEmail.textContent = user.email;
        }

        afficherAvatar(user.avatar_url, user.prenom || user.username);
    }

    // Mettre à jour les infos depuis le serveur
    if (token) {
        fetch(`${API_URL}/auth/me`, {
            headers: { "Authorization": `Bearer ${token}` }
        })
            .then(r => r.json())
            .then(data => {
                if (data.success) {
                    localStorage.setItem("user", JSON.stringify(data.data));

                    const nomComplet = (data.data.prenom && data.data.nom)
                        ? `${data.data.prenom} ${data.data.nom}`
                        : data.data.username;

                    if (profilNom) profilNom.textContent = nomComplet;
                    if (profilEmail) profilEmail.textContent = data.data.email || "";

                    afficherAvatar(data.data.avatar_url, data.data.prenom || data.data.username);
                }
            })
            .catch(err => console.error("Erreur récupération profil:", err));
    }

    function afficherAvatar(avatarUrl, fallbackText) {
        if (!profilAvatar) return;
        profilAvatar.textContent = "";

        const adresse = avatarUrl && typeof urlAvatarSure === "function" ? urlAvatarSure(avatarUrl) : avatarUrl;
        if (adresse) {
            const image = document.createElement("img");
            image.src = adresse;
            image.alt = "Photo de profil";
            profilAvatar.appendChild(image);
        } else {
            const initiale = document.createElement("span");
            initiale.textContent = (fallbackText || "?").charAt(0).toUpperCase();
            profilAvatar.appendChild(initiale);
        }
    }

    // ============================================
    // UPLOAD DE LA PHOTO DE PROFIL
    // ============================================
    const formAvatar = document.getElementById("form-avatar");
    const inputAvatar = document.getElementById("avatar-input");

    if (formAvatar && inputAvatar) {
        inputAvatar.addEventListener("change", function () {
            if (inputAvatar.files[0]) {
                formAvatar.dispatchEvent(new Event("submit"));
            }
        });

        formAvatar.addEventListener("submit", async (e) => {
            e.preventDefault();

            if (!inputAvatar.files[0]) return;

            if (inputAvatar.files[0].size > 5 * 1024 * 1024) {
                afficherStatut("L'image est trop lourde (5 Mo maximum).", true);
                return;
            }

            // Aperçu immédiat
            const reader = new FileReader();
            reader.onload = function (event) {
                profilAvatar.textContent = "";
                const apercu = document.createElement("img");
                apercu.src = event.target.result;
                apercu.alt = "Aperçu";
                profilAvatar.appendChild(apercu);
            };
            reader.readAsDataURL(inputAvatar.files[0]);

            afficherStatut("Envoi de la photo…", false);
            const formData = new FormData();
            formData.append("avatar", inputAvatar.files[0]);

            try {
                const reponse = await fetch(`${API_URL}/utilisateurs/avatar`, {
                    method: "POST",
                    headers: { "Authorization": `Bearer ${token}` },
                    body: formData
                });

                const data = await reponse.json();
                if (!data.success) throw new Error(data.error || "Erreur");

                const userActuel = JSON.parse(localStorage.getItem("user") || "{}");
                const userMaj = { ...userActuel, avatar_url: data.avatar_url };
                localStorage.setItem("user", JSON.stringify(userMaj));

                afficherAvatar(data.avatar_url, userMaj.prenom || userMaj.username);
                afficherStatut("Photo mise à jour.", false);

            } catch (erreur) {
                afficherStatut(erreur.message || "La photo n'a pas pu être envoyée.", true);
                const userActuel = JSON.parse(localStorage.getItem("user") || "null");
                if (userActuel) {
                    afficherAvatar(userActuel.avatar_url, userActuel.prenom || userActuel.username);
                }
            }
        });
    }

    // ============================================
    // STATS QUIZ
    // ============================================
    const partiesJouees = parseInt(localStorage.getItem("partiesJouees")) || 0;
    const meilleurScore = parseInt(localStorage.getItem("meilleurScore")) || 0;
    const meilleurStreak = parseInt(localStorage.getItem("meilleurStreak")) || 0;

    document.getElementById("stat-parties").textContent = partiesJouees;
    document.getElementById("stat-meilleur-score").textContent = meilleurScore;
    document.getElementById("stat-meilleur-streak").textContent = meilleurStreak;

    // ============================================
    // STATS DICTIONNAIRE
    // ============================================
    const favoris = JSON.parse(localStorage.getItem("motsFavoris") || "[]");
    document.getElementById("stat-favoris").textContent = favoris.length;

    const listeRevision = JSON.parse(localStorage.getItem("motsAReviser") || "[]");
    const maitrises = listeRevision.filter(item => item.maitrise >= 3).length;

    document.getElementById("stat-revision").textContent = listeRevision.length;
    document.getElementById("stat-maitrises").textContent = maitrises;

    // ============================================
    // STATS BADGES
    // ============================================
    const badgesDebloques = JSON.parse(localStorage.getItem("badgesDebloques") || "[]");
    const totalBadges = (typeof BADGES !== "undefined") ? BADGES.length : 16;

    document.getElementById("stat-badges").textContent = badgesDebloques.length;
    document.getElementById("stat-badges-total").textContent = totalBadges;

    const pourcentage = totalBadges > 0
        ? (badgesDebloques.length / totalBadges) * 100
        : 0;
    document.getElementById("barre-badges").style.width = pourcentage + "%";

});