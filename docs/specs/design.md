# Application de la charte

Fait partie de la spécification d'Accountable. Résumé et index : `docs/spec.md`. Voir aussi : la compétence `brand` (`.claude/skills/brand/SKILL.md`).

## 2.1 Application de la charte

La charte prime sur toute autre recommandation de design. Les couleurs, polices et arrondis sont définis une seule fois, sous forme de variables CSS. Le mode sombre donne d'autres valeurs aux mêmes variables, au même endroit : aucun composant n'a de couleur propre à un mode.

**Polices**, livrées avec l'application par les paquets Fontsource :

| Usage | Police |
|---|---|
| Titres et texte | Instrument Sans |
| Accent, comme le sous-titre du tableau de bord | Instrument Serif |
| Montants, pourcentages, dates et autres nombres | JetBrains Mono |

**Couleurs du mode clair**

| Rôle | Couleur | Variante foncée pour le texte et les boutons |
|---|---|---|
| Action principale | Sea Green `#06D6A0`, texte Midnight | `#04785A` |
| Secondaire | Marigold `#FFC145`, texte Midnight | `#8A5A00` |
| Tertiaire | Coral `#F78C6B`, texte Midnight | `#B0452A` |
| Information | Cerulean `#118AB2` | `#0E7490`, texte blanc |
| Alerte, retard, suppression | Raspberry `#EF476F` | `#C9264F`, texte blanc |
| Texte | Midnight `#073B4C` | |
| Fond de page | `#F0F4F5` | |
| Panneaux et cartes | Blanc | |

Les variantes foncées servent aux petits textes et aux boutons, car le blanc sur Cerulean (3,96:1) et sur Raspberry (3,62:1) n'atteint pas 4,5:1. Ces variantes foncées dépassent 4,5:1 sur blanc et sur le fond de page.

**Couleurs du mode sombre**

| Rôle | Couleur |
|---|---|
| Fond de page | `#04232E` |
| Panneaux, cartes et fenêtres | Noir `#000000` |
| Colonnes du pipeline, boutons neutres et survols | `#0B3543`, plus clair que la page |
| Listes déroulantes, menu utilisateur et résultats de recherche | `#0B3543`, option survolée `#124557` : une liste noire se confondrait avec la fenêtre noire |
| Voile derrière une fenêtre, ombre d'une carte déplacée | `#124557` translucide, plus clair que la page, pour que le noir s'en détache |
| Texte | Sea Mist `#CDD8DB` |
| Texte discret | `#9DB2B9` |
| Action principale et section active | Sea Green `#06D6A0`, texte Midnight, comme en mode clair |
| Petits textes et courbe en Sea Green | `#06D6A0`, sans variante foncée |
| Focus | `#4DB8DB`, Cerulean éclairci ; `#0E7490` sur un message temporaire |
| Alerte, retard, suppression : fonds | `#C9264F`, texte blanc, comme en mode clair |
| Alerte, retard, suppression : textes et contours de champ | `#FF7D9B`, Raspberry éclairci |

Ces textes dépassent 4,5:1 sur la page, sur les panneaux et sur `#0B3543`. Un texte posé sur Sea Green, Marigold ou Coral reste en Midnight dans les deux modes. Les étiquettes de statut Qualifié et Client gardent leur fond pâle, avec un texte Midnight.

**Étapes :** Nouvelle en Sea Green, Qualifiée en Marigold, Proposition en Coral, Négociation en Cerulean, Gagnée en Midnight avec une coche, Perdue en gris neutre. En mode sombre, Gagnée passe en Sea Mist avec une coche Midnight, et Perdue en gris plus foncé, `#6B7D85` ; les autres étapes ne changent pas. Le nom de l'étape est toujours écrit, et Raspberry est réservé aux alertes.

**Graphiques.** Les valeurs sont écrites sur les graphiques ou à côté, car plusieurs couleurs de la charte sont pâles sur blanc. La courbe utilise le Sea Green foncé en mode clair, et Sea Green en mode sombre. Les barres ont la couleur du texte : Midnight en mode clair, Sea Mist en mode sombre. Au survol, le mois prend la couleur de la page, avec un contour gris `#CCCCCC` en mode clair et `#124557` en mode sombre.

**Surfaces.** Panneaux arrondis, sans contour, dans les deux modes. Les bulles des graphiques et les messages temporaires contrastent avec la page : texte blanc sur Midnight en mode clair, texte Midnight sur Sea Mist en mode sombre. Un message d'erreur est en texte blanc sur `#C9264F` dans les deux modes. Pas de bordure sur un seul côté, pas de ligne en haut de page, pas de dégradé décoratif. Les lignes des tableaux se distinguent par l'espacement et le survol.

**Ton.** Français professionnel et simple, libellés courts, vouvoiement, sans jargon ni point d'exclamation. Les montants portent toujours le symbole €.

**Disposition.** Elle suit la maquette 1, « Repères » (`docs/mockups/maquette-1-reperes.html`). En cas d'écart, cette spécification l'emporte.

- *Navigation :* barre latérale à gauche avec les cinq sections, la section active en Sea Green.
- *Barre du haut :* le champ de recherche à gauche, les initiales à droite. Elle a la couleur de la page, sans ligne ni ombre qui la sépare du contenu. Les initiales sont dans un rond : texte blanc sur Midnight en mode clair, texte Midnight sur Sea Mist en mode sombre.
- *Menu utilisateur et résultats de recherche :* panneaux arrondis sans contour, blancs en mode clair. Le thème choisi porte une coche, et le résultat choisi se distingue par son fond.
- *Écran de connexion :* un panneau centré sur le fond de page, sans barre latérale ni barre du haut, avec le nom Accountable, un court sous-titre en Instrument Serif, les deux champs et le bouton « Se connecter » en Sea Green.
- *Tableau de bord :* les quatre chiffres clés en haut, puis la courbe et les barres, puis l'entonnoir en barres horizontales, les relances et l'activité récente côte à côte.
- *Pipeline :* six colonnes neutres de même largeur, avec une pastille de couleur par étape, les totaux en tête de colonne et le bouton « Ajouter » en bas. Les colonnes neutres font ressortir les affaires en retard.
