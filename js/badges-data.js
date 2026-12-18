// ============================================
// DÉFINITION DES BADGES
// ============================================
const BADGES = [
    {
        id: "premier-pas",
        nom: "Premier pas",
        icone: "medaille",
        description: "Jouer ta première partie",
        condition: (stats) => stats.partiesJouees >= 1
    },
    {
        id: "en-feu",
        nom: "En feu",
        icone: "flamme",
        description: "Série de 5 bonnes réponses",
        condition: (stats) => stats.meilleurStreak >= 5
    },
    {
        id: "sur-une-lancee",
        nom: "Sur une lancée",
        icone: "fusee",
        description: "Série de 10 bonnes réponses",
        condition: (stats) => stats.meilleurStreak >= 10
    },
    {
        id: "precis",
        nom: "Précis",
        icone: "viseur",
        description: "20 questions avec 1 vie perdue maximum",
        condition: (stats) => stats.questionsRepondues >= 20 && stats.viesPerdues <= 1
    },
    {
        id: "apprenti",
        nom: "Apprenti",
        icone: "diplome",
        description: "Jouer 10 parties",
        condition: (stats) => stats.partiesJouees >= 10
    },
    {
        id: "cent-points",
        nom: "Cent points",
        icone: "diamant",
        description: "Atteindre 100 points en une partie",
        condition: (stats) => stats.meilleurScore >= 100
    },
    {
        id: "accro",
        nom: "Accro",
        icone: "manette",
        description: "Jouer 25 parties",
        condition: (stats) => stats.partiesJouees >= 25
    },
    {
        id: "savant",
        nom: "Savant",
        icone: "cerveau",
        description: "Atteindre 500 points en une partie",
        condition: (stats) => stats.meilleurScore >= 500
    },
    {
        id: "invincible",
        nom: "Invincible",
        icone: "bouclier",
        description: "20 questions sans perdre une vie",
        condition: (stats) => stats.questionsRepondues >= 20 && stats.viesPerdues === 0
    },
    {
        id: "legende",
        nom: "Légende",
        icone: "badge",
        description: "Atteindre 1000 points en une partie",
        condition: (stats) => stats.meilleurScore >= 1000
    },
    {
        id: "marathonien",
        nom: "Marathonien",
        icone: "horloge",
        description: "Jouer 50 parties",
        condition: (stats) => stats.partiesJouees >= 50
    },
    {
        id: "maitre",
        nom: "Maître",
        icone: "trophee",
        description: "Atteindre 2000 points en une partie",
        condition: (stats) => stats.meilleurScore >= 2000
    },
    {
        id: "coffre-regulier",
        nom: "Coffre Régulier",
        description: "Ouvrir le coffre 2 jours de suite",
        icone: "cadeau"
    },
    {
        id: "coffre-assidu",
        nom: "Coffre Assidu",
        description: "Ouvrir le coffre 5 jours de suite",
        icone: "cadeau"
    },
    {
        id: "coffre-legende",
        nom: "Légende des Coffres",
        description: "Ouvrir le coffre 7 jours de suite",
        icone: "cadeau"
    },
    {
        id: "curieux",
        nom: "Curieux",
        description: "Utiliser l’assistant d’aide",
        icone: "aide"
    }
];

// ============================================
// FONCTIONS UTILITAIRES
// ============================================

// Récupérer les badges débloqués depuis le localStorage
function getBadgesDebloques() {
    const stockes = localStorage.getItem("badgesDebloques");
    return stockes ? JSON.parse(stockes) : [];
}

// Sauvegarder les badges débloqués
function sauvegarderBadgesDebloques(badges) {
    localStorage.setItem("badgesDebloques", JSON.stringify(badges));
}

// Vérifier quels badges sont débloqués selon les stats
function verifierBadges(stats) {
    const debloques = getBadgesDebloques();
    const nouveaux = [];
    
    BADGES.forEach(badge => {
        // Si déjà débloqué, on skip
        if (debloques.includes(badge.id)) return;
        
        // Vérifier la condition
        if (badge.condition(stats)) {
            debloques.push(badge.id);
            nouveaux.push(badge);
        }
    });
    
    if (nouveaux.length > 0) {
        sauvegarderBadgesDebloques(debloques);
    }
    
    return nouveaux;
}

// Afficher une notification pour un badge débloqué
function afficherNotificationBadge(badge) {
    // Son de badge
    if (typeof sonBadge === "function") {
        sonBadge();
    }
    
    const notif = document.createElement("div");
    notif.className = "notification-badge";
    notif.setAttribute("role", "status");
    const icone = document.createElement("span");
    icone.className = "notif-icone";
    const pictogramme = document.createElement("i");
    pictogramme.className = "ico ico-" + (badge.icone || "medaille");
    pictogramme.setAttribute("aria-hidden", "true");
    icone.appendChild(pictogramme);
    const texte = document.createElement("div");
    texte.className = "notif-texte";
    const titre = document.createElement("span");
    titre.className = "notif-titre";
    titre.textContent = "Badge débloqué";
    const nom = document.createElement("span");
    nom.className = "notif-nom";
    nom.textContent = badge.nom;
    texte.appendChild(titre);
    texte.appendChild(nom);
    notif.appendChild(icone);
    notif.appendChild(texte);
    document.body.appendChild(notif);
    
    setTimeout(() => {
        notif.style.animation = "slide-out 0.5s ease forwards";
        setTimeout(() => notif.remove(), 500);
    }, 3000);
}
// Débloquer un badge spécifique (utilisé pendant le quiz)
function deverrouillerBadge(id) {
    const debloques = getBadgesDebloques();
    
    if (debloques.includes(id)) return false;  // Déjà débloqué
    
    const badge = BADGES.find(b => b.id === id);
    if (!badge) return false;
    
    debloques.push(id);
    sauvegarderBadgesDebloques(debloques);
    afficherNotificationBadge(badge);
    
    return true;  // Nouveau badge débloqué
}

// Vérifier les badges qui se débloquent PENDANT la partie
function verifierBadgesEnPartie(questionsRepondues, viesPerdues) {
    const stats = {
        questionsRepondues: questionsRepondues,
        viesPerdues: viesPerdues
    };
    
    // On vérifie seulement les badges "Précis" et "Invincible"
    BADGES.forEach(badge => {
        if (badge.id === "precis" || badge.id === "invincible") {
            if (badge.condition(stats)) {
                deverrouillerBadge(badge.id);
            }
        }
    });
}
