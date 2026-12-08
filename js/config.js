// ============================================
// CONFIGURATION GLOBALE
// ============================================

// Détecte automatiquement l'environnement
const API_URL = 
    window.location.hostname === "localhost" || 
    window.location.hostname === "127.0.0.1"
        ? "http://localhost:3000/api"                                      // Dev local
       : "https://projet-etudiants-it-backend.onrender.com/api";
        
    

// ============================================
// SESSION EXPIRÉE : DÉCONNEXION AUTOMATIQUE
// Si le serveur refuse le jeton de connexion (session de plus de 7 jours,
// secret changé, base remise à zéro…), on efface la session locale et on
// recharge la page : les pages protégées renvoient alors vers la connexion.
// Sans ça, l'utilisateur voit « Erreur de chargement » sur chaque page.
// ============================================
(function () {
    const fetchOriginal = window.fetch.bind(window);
    let sessionEffacee = false;

    function aUnJeton(ressource, options) {
        try {
            const enTetes = (options && options.headers) || (ressource && ressource.headers);
            return !!enTetes && new Headers(enTetes).has("Authorization");
        } catch (e) {
            return false;
        }
    }

    window.fetch = function (ressource, options) {
        return fetchOriginal(ressource, options).then(function (reponse) {
            if (reponse.status !== 401 || sessionEffacee) return reponse;

            const url = typeof ressource === "string" ? ressource : ((ressource && ressource.url) || "");
            if (url.indexOf(API_URL) !== 0 || !aUnJeton(ressource, options)) return reponse;

            // On lit une copie de la réponse : l'original reste utilisable par la page
            return reponse.clone().json().then(function (data) {
                if (data && /token/i.test(data.error || "")) {
                    sessionEffacee = true;
                    localStorage.removeItem("token");
                    localStorage.removeItem("user");
                    window.location.reload();
                }
                return reponse;
            }).catch(function () {
                return reponse;
            });
        });
    };
})();
