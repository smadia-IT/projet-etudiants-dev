#!/usr/bin/env python3
"""Génère css/icones.css à partir de la liste d'icônes ci-dessous.

Utilisation (depuis la racine du projet) :  python3 outils/generer-icones.py
Dans le HTML :  <i class="ico ico-accueil"></i>   (la couleur suit la couleur du texte)

Style : traits fins de 1,75 px, bouts arrondis, grille 24 x 24 (même esprit que Lucide).
Pour ajouter une icône : ajouter une ligne dans ICONES puis relancer ce script.
"""
import re, sys, pathlib

def c(cx, cy, r): return f"<circle cx='{cx}' cy='{cy}' r='{r}'/>"
def r(x, y, w, h, rx=0): return f"<rect x='{x}' y='{y}' width='{w}' height='{h}' rx='{rx}'/>"
def p(d): return f"<path d='{d}'/>"
def e(cx, cy, rx, ry): return f"<ellipse cx='{cx}' cy='{cy}' rx='{rx}' ry='{ry}'/>"

ICONES = {
 "accueil": p("M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8") + p("M3 10a2 2 0 0 1 .709-1.528l7-5.999a2 2 0 0 1 2.582 0l7 5.999A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"),
 "livre": p("M12 7v14") + p("M3 18a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h5a4 4 0 0 1 4 4 4 4 0 0 1 4-4h5a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1h-6a3 3 0 0 0-3 3 3 3 0 0 0-3-3z"),
 "cible": c(12,12,10) + c(12,12,6) + c(12,12,2),
 "message": p("M7.9 20A9 9 0 1 0 4 16.1L2 22z"),
 "menu": p("M4 6h16") + p("M4 12h16") + p("M4 18h16"),
 "cloche": p("M10.268 21a2 2 0 0 0 3.464 0") + p("M3.262 15.326A1 1 0 0 0 4 17h16a1 1 0 0 0 .74-1.673C19.41 13.956 18 12.499 18 8A6 6 0 0 0 6 8c0 4.499-1.411 5.956-2.738 7.326"),
 "diplome": p("M21.42 10.922a1 1 0 0 0-.019-1.838L12.83 5.18a2 2 0 0 0-1.66 0L2.6 9.08a1 1 0 0 0 0 1.832l8.57 3.908a2 2 0 0 0 1.66 0z") + p("M22 10v6") + p("M6 12.5V16a6 3 0 0 0 12 0v-3.5"),
 "document": p("M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7z") + p("M14 2v4a2 2 0 0 0 2 2h4") + p("M10 9H8") + p("M16 13H8") + p("M16 17H8"),
 "revision": p("M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8") + p("M21 3v5h-5") + p("M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16") + p("M8 16H3v5"),
 "robot": p("M12 8V4H8") + r(4,8,16,12,2) + p("M2 14h2") + p("M20 14h2") + p("M15 13v2") + p("M9 13v2"),
 "badge": c(12,8,6) + p("M15.477 12.89 17 22l-5-3-5 3 1.523-9.11"),
 "reglages": p("M10 5H3") + p("M12 19H3") + p("M14 3v4") + p("M16 17v4") + p("M21 12h-9") + p("M21 19h-5") + p("M21 5h-7") + p("M8 10v4") + p("M8 12H3"),
 "amis": p("M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2") + c(9,7,4) + p("M22 21v-2a4 4 0 0 0-3-3.87") + p("M16 3.13a4 4 0 0 1 0 7.75"),
 "forum": p("M22 17a2 2 0 0 1-2 2H6.828a2 2 0 0 0-1.414.586l-2.202 2.202A.71.71 0 0 1 2 21.286V5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2z"),
 "inviter": p("M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2") + c(9,7,4) + p("M19 8v6") + p("M22 11h-6"),
 "utilisateur": p("M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2") + c(12,7,4),
 "chercher": c(11,11,8) + p("m21 21-4.3-4.3"),
 "etoile": p("M11.525 2.295a.53.53 0 0 1 .95 0l2.31 4.679a2.123 2.123 0 0 0 1.595 1.16l5.166.756a.53.53 0 0 1 .294.904l-3.736 3.638a2.123 2.123 0 0 0-.611 1.878l.882 5.14a.53.53 0 0 1-.771.56l-4.618-2.428a2.122 2.122 0 0 0-1.973 0L6.396 21.01a.53.53 0 0 1-.77-.56l.881-5.139a2.122 2.122 0 0 0-.611-1.879L2.16 9.795a.53.53 0 0 1 .294-.906l5.165-.755a2.122 2.122 0 0 0 1.597-1.16z"),
 "cadeau": r(3,8,18,4,1) + p("M12 8v13") + p("M19 12v7a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-7") + p("M7.5 8a2.5 2.5 0 0 1 0-5A4.8 8 0 0 1 12 8a4.8 8 0 0 1 4.5-5 2.5 2.5 0 0 1 0 5"),
 "valider": p("M20 6 9 17l-5-5"),
 "droite": p("m9 18 6-6-6-6"),
 "gauche": p("m15 18-6-6 6-6"),
 "bas": p("m6 9 6 6 6-6"),
 "haut": p("m18 15-6-6-6 6"),
 "fleche-droite": p("M5 12h14") + p("m12 5 7 7-7 7"),
 "fleche-gauche": p("m12 19-7-7 7-7") + p("M19 12H5"),
 "bouclier": p("M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"),
 "processeur": r(4,4,16,16,2) + r(9,9,6,6,0) + p("M15 2v2") + p("M15 20v2") + p("M2 15h2") + p("M2 9h2") + p("M20 15h2") + p("M20 9h2") + p("M9 2v2") + p("M9 20v2"),
 "branche": p("M6 3v12") + c(18,6,3) + c(6,18,3) + p("M18 9a9 9 0 0 1-9 9"),
 "terminal": p("M12 19h8") + p("m4 17 6-6-6-6"),
 "globe": c(12,12,10) + p("M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20") + p("M2 12h20"),
 "base": e(12,5,9,3) + p("M3 5V19A9 3 0 0 0 21 19V5") + p("M3 12A9 3 0 0 0 21 12"),
 "ecran": r(2,3,20,14,2) + p("M8 21h8") + p("M12 17v4"),
 "fenetre": r(2,4,20,16,2) + p("M10 4v4") + p("M2 8h20") + p("M6 4v4"),
 "reseau-ia": c(18,5,3) + c(6,12,3) + c(18,19,3) + p("m8.59 13.51 6.83 3.98") + p("m15.41 6.51-6.82 3.98"),
 "soleil": c(12,12,4) + p("M12 2v2") + p("M12 20v2") + p("m4.93 4.93 1.41 1.41") + p("m17.66 17.66 1.41 1.41") + p("M2 12h2") + p("M20 12h2") + p("m6.34 17.66-1.41 1.41") + p("m19.07 4.93-1.41 1.41"),
 "lune": p("M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"),
 "sortir": p("M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4") + p("m16 17 5-5-5-5") + p("M21 12H9"),
 "entrer": p("M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4") + p("m10 17 5-5-5-5") + p("M15 12H3"),
 "cadenas": r(3,11,18,11,2) + p("M7 11V7a5 5 0 0 1 10 0v4"),
 "oeil": p("M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0") + c(12,12,3),
 "oeil-barre": p("M10.733 5.076a10.744 10.744 0 0 1 11.205 6.575 1 1 0 0 1 0 .696 10.747 10.747 0 0 1-1.444 2.49") + p("M14.084 14.158a3 3 0 0 1-4.242-4.242") + p("M17.479 17.499a10.75 10.75 0 0 1-15.417-5.151 1 1 0 0 1 0-.696 10.75 10.75 0 0 1 4.446-5.143") + p("m2 2 20 20"),
 "courrier": r(2,4,20,16,2) + p("m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"),
 "telephone": p("M13.832 16.568a1 1 0 0 0 1.213-.303l.355-.465A2 2 0 0 1 17 15h3a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2A18 18 0 0 1 2 4a2 2 0 0 1 2-2h3a2 2 0 0 1 2 2v3a2 2 0 0 1-.8 1.6l-.468.351a1 1 0 0 0-.292 1.233 14 14 0 0 0 6.392 6.384"),
 "flamme": p("M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z"),
 "trophee": p("M6 9H4.5a2.5 2.5 0 0 1 0-5H6") + p("M18 9h1.5a2.5 2.5 0 0 0 0-5H18") + p("M4 22h16") + p("M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22") + p("M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22") + p("M18 2H6v7a6 6 0 0 0 12 0V2Z"),
 "plus": p("M5 12h14") + p("M12 5v14"),
 "fermer": p("M18 6 6 18") + p("m6 6 12 12"),
 "envoyer": p("M14.536 21.686a.5.5 0 0 0 .937-.024l6.5-19a.496.496 0 0 0-.635-.635l-19 6.5a.5.5 0 0 0-.024.937l7.93 3.18a2 2 0 0 1 1.112 1.11z") + p("m21.854 2.147-10.94 10.939"),
 "telecharger": p("M12 15V3") + p("M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4") + p("m7 10 5 5 5-5"),
 "partager": c(18,5,3) + c(6,12,3) + c(18,19,3) + p("m8.59 13.51 6.83 3.98") + p("m15.41 6.51-6.82 3.98"),
 "corbeille": p("M3 6h18") + p("M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6") + p("M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2") + p("M10 11v6") + p("M14 11v6"),
 "info": c(12,12,10) + p("M12 16v-4") + p("M12 8h.01"),
 "alerte": p("m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3") + p("M12 9v4") + p("M12 17h.01"),
 "valide-rond": c(12,12,10) + p("m9 12 2 2 4-4"),
 "horloge": c(12,12,10) + p("M12 6v6l4 2"),
 "signet": p("m19 21-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16z"),
 "crayon": p("M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z") + p("m15 5 4 4"),
 "coeur": p("M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"),
 "copier": r(8,8,14,14,2) + p("M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"),
 "etincelle": p("M9.937 15.5A2 2 0 0 0 8.5 14.063l-6.135-1.582a.5.5 0 0 1 0-.962L8.5 9.936A2 2 0 0 0 9.937 8.5l1.582-6.135a.5.5 0 0 1 .963 0L14.063 8.5A2 2 0 0 0 15.5 9.937l6.135 1.581a.5.5 0 0 1 0 .964L15.5 14.063a2 2 0 0 0-1.437 1.437l-1.582 6.135a.5.5 0 0 1-.963 0z"),
 "ampoule": p("M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5") + p("M9 18h6") + p("M10 22h4"),
 "liste": p("M3 5h.01") + p("M3 12h.01") + p("M3 19h.01") + p("M8 5h13") + p("M8 12h13") + p("M8 19h13"),
 "filtre": p("M22 3H2l8 9.46V19l4 2v-8.54z"),
 "verrou-ouvert": r(3,11,18,11,2) + p("M7 11V7a5 5 0 0 1 9.9-1"),
 "aide": c(12,12,10) + p("M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3") + p("M12 17h.01"),
 "appareil": r(5,2,14,20,2) + p("M12 18h.01"),
 "points-verticaux": c(12,5,1) + c(12,12,1) + c(12,19,1),
 "image": r(3,3,18,18,2) + c(9,9,2) + p("m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21"),
 "pin": p("M12 17v5") + p("M9 10.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V7a1 1 0 0 1 1-1 2 2 0 0 0 0-4H8a2 2 0 0 0 0 4 1 1 0 0 1 1 1z"),
}

def encode(svg_inner):
    svg = ("<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' "
           "stroke-width='1.75' stroke-linecap='round' stroke-linejoin='round'>" + svg_inner + "</svg>")
    return svg.replace("%", "%25").replace("<", "%3C").replace(">", "%3E").replace("#", "%23")

def main():
    racine = pathlib.Path(__file__).resolve().parent.parent
    sortie = racine / "css" / "icones.css"
    lignes = ["/* Icônes (fichier généré par outils/generer-icones.py : ne pas modifier à la main).",
              "   Utilisation : <i class=\"ico ico-accueil\"></i>. La couleur suit la couleur du texte. */",
              ".ico { display: inline-block; flex: none; width: 1.25em; height: 1.25em; vertical-align: -0.2em;",
              "  background-color: currentColor; -webkit-mask: var(--ico) center / contain no-repeat; mask: var(--ico) center / contain no-repeat; }",
              ".ico-sm { width: 1em; height: 1em; } .ico-lg { width: 1.5em; height: 1.5em; } .ico-xl { width: 2em; height: 2em; }"]
    lignes.append(":root {")
    for nom, corps in ICONES.items():
        lignes.append(f"  --i-{nom}: url(\"data:image/svg+xml,{encode(corps)}\");")
    lignes.append("}")
    for nom in ICONES:
        lignes.append(f".ico-{nom} {{ --ico: var(--i-{nom}); }}")
    sortie.write_text("\n".join(lignes) + "\n", encoding="utf-8")
    print(f"{len(ICONES)} icônes écrites dans {sortie} ({sortie.stat().st_size} octets)")
    # liste des noms pour la planche de contrôle
    (racine / "outils" / ".noms-icones.txt").write_text("\n".join(ICONES), encoding="utf-8")

main()
