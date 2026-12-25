# Plan : mode sombre

Objectif et critères de réussite : `intent.md`. Comportement et couleurs : `docs/spec.md`, surtout 1.1, 1.8 et 2.1.

**Principe.** L'attribut `data-theme="dark"` sur `<html>` active le mode sombre. `tokens.css` donne alors d'autres valeurs aux mêmes variables. Comme les graphiques utilisent déjà `var(--…)`, ils changent de couleur sans être redessinés. Sans attribut, l'application est en mode clair.

**Dépendances.** Aucune nouvelle : un attribut, des variables CSS et le stockage local suffisent. Le backend, l'API et la base ne changent pas.

## Fichiers modifiés

### Nouveaux

| Fichier | Rôle |
|---|---|
| `frontend/src/lib/theme.ts` | Hook `useTheme` : lit le mode sur `<html>`, le change et le mémorise. Une erreur de stockage est ignorée |
| `frontend/src/lib/theme.test.ts` | Tests unitaires du hook |
| `frontend/src/components/ThemeToggle.tsx` | Le bouton : icône Lucide (`Moon` ou `Sun`) et nom du mode vers lequel il bascule |
| `frontend/src/components/ThemeToggle.test.tsx` | Tests unitaires du bouton |
| `e2e/theme.spec.ts` | Parcours du mode sombre |
| `docs/changes/dark-mode/*.png` | Quatre captures : `dashboard-light`, `dashboard-dark`, `pipeline-light`, `pipeline-dark` |

### Modifiés

| Fichier | Changement |
|---|---|
| `frontend/index.html` | Petit script dans `<head>`, avant tout affichage : si le choix mémorisé est « sombre », il pose l'attribut. Il ignore un stockage indisponible |
| `frontend/src/App.tsx` | `ThemeToggle` dans la barre latérale, après la navigation |
| `frontend/src/App.test.tsx` | Le bouton est présent dans chaque section |
| `frontend/src/dashboard/WonDealsBarChart.tsx` | Contour de la barre survolée : token à la place du gris par défaut de Recharts |
| `frontend/src/styles/tokens.css` | Nouveaux tokens, puis bloc `:root[data-theme='dark']` avec les valeurs sombres et `color-scheme: dark` pour les champs de date et les barres de défilement |
| `frontend/src/styles/base.css` | Bouton en bas de la barre latérale ; texte de la section active |
| `frontend/src/styles/components.css` | Couleurs en dur remplacées par des tokens ; textes sur fond vif, alertes, étiquettes, listes et messages |
| `frontend/src/styles/dashboard.css` | Bulle des graphiques et textes en retard |
| `frontend/src/styles/pipeline.css` | Ombre de la carte déplacée |
| `e2e/quality.spec.ts` | Contrôles axe, étendus au mode sombre et aux messages temporaires |
| `docs/spec.md` | Couleur des listes déroulantes en mode sombre (voir ci-dessous) |
| `docs/STATUS.md` | Mode sombre fait, vérifications manuelles |

### Nouveaux tokens

Aujourd'hui, `--ink` et `--alert` ont plusieurs rôles qui se séparent en mode sombre. Les noms ci-dessous peuvent être ajustés, pas les rôles.

| Token | Usage | Clair | Sombre |
|---|---|---|---|
| `--on-accent` | Texte et coche sur Sea Green et sur les étiquettes pâles | `#073b4c` | `#073b4c` |
| `--on-alert` | Texte sur fond d'alerte | `#fff` | `#fff` |
| `--inverse` | Fond des bulles et des messages | `#073b4c` | `#cdd8db` |
| `--on-inverse` | Texte sur `--inverse`, coche de Gagnée | `#fff` | `#073b4c` |
| `--alert-text` | Textes et contours d'alerte | `#c9264f` | `#ff7d9b` |
| `--focus` | Contour du focus | `#0e7490` | `#4db8db` |
| `--focus-on-inverse` | Contour du focus sur `--inverse` | `#0e7490` | `#0e7490` |
| `--chart-cursor` | Contour du survol des barres | `#ccc` | `#124557` |
| `--status-qualified`, `--status-customer` | Fond des étiquettes | `#ffe9bd`, `#c8f5e8` | Identiques |
| `--menu`, `--menu-highlight` | Liste déroulante et option survolée | `#fff`, `#e3ebed` | `#0b3543`, `#124557` |
| `--overlay`, `--shadow-card`, `--shadow-menu` | Voile et ombres | Valeurs actuelles | À régler à l'écran |

Tokens existants qui changent en mode sombre : `--ink`, `--ink-soft`, `--page`, `--panel`, `--sunken`, `--sunken-hover` (`#124557`), `--green-dark` (`#06d6a0`) et `--lost` (`#6b7d85`). `--control` garde sa valeur.

**Ajout à la spec.** Elle ne dit rien des listes déroulantes. Une liste noire ouverte sur une fenêtre noire n'aurait pas de bord visible, car son ombre ne se voit pas. Elle sera donc en `#0B3543`.

## Ordre des travaux

Chaque phase se termine par `npm run check:quick` sans erreur.

### Phase 1 : préparer les tokens, sans changement visible

1. Avant toute modification, capturer chaque écran, un formulaire en erreur, une liste ouverte, une suppression, une bulle de graphique et des messages (confirmation, erreur). Données d'exemple, base temporaire, 1280 px. Ces images de référence restent hors du dépôt.
2. Ajouter les nouveaux tokens avec leurs valeurs claires, puis remplacer les couleurs en dur et les usages de `--ink` et `--alert` selon leur rôle.
3. Reprendre les mêmes captures et les comparer aux références, pixel par pixel. Aucun écart n'est accepté.

### Phase 2 : bascule et mémorisation

1. Écrire `useTheme` et ses tests, puis `ThemeToggle` et ses tests.
2. Ajouter le script de `index.html`.
3. Placer le bouton dans la barre latérale et compléter `App.test.tsx`.

### Phase 3 : couleurs du mode sombre

1. Ajouter le bloc sombre de `tokens.css`, avec les valeurs de la spec 2.1.
2. Parcourir tous les écrans et états de la phase 1 en mode sombre, ainsi que le survol, le focus et une carte en déplacement. Régler le voile et les ombres.
3. Mettre à jour `docs/spec.md` pour les listes déroulantes et toute valeur modifiée.

### Phase 4 : tests de bout en bout

1. Écrire `e2e/theme.spec.ts`.
2. Étendre les contrôles axe de `e2e/quality.spec.ts`.
3. Corriger dans les tokens tout contraste insuffisant, sans ignorer de règle axe.

### Phase 5 : captures et clôture

1. Refaire la comparaison du mode clair avec les références, bouton masqué.
2. Enregistrer les quatre captures dans `docs/changes/dark-mode/`, à 1280 px, avec les données d'exemple.
3. Mettre à jour `docs/STATUS.md`.
4. Lancer `npm run check`.

## Risques

| Risque | Parade |
|---|---|
| **Le mode clair change** pendant le remplacement des couleurs | Phase 1 isolée, avec comparaison pixel par pixel avant d'aller plus loin |
| **Texte clair sur Sea Green**, à 1,3:1, là où le texte hérite de `--ink` : bouton principal, section active, bouton d'un message, case cochée. `.state .button` impose aussi `--ink` | `--on-accent` partout où le fond est vif, y compris dans `.state` ; axe en mode sombre, et contrôle à l'œil de la coche, qu'axe ne voit pas |
| **Éclair clair au chargement**, car React démarre après le premier affichage | Script dans `<head>`, et test qui retarde le code de l'application |
| **La clé de stockage est écrite à deux endroits**, le script et `theme.ts` | Seul le script lit le stockage ; le hook lit `<html>`. Le test après rechargement échoue si les clés diffèrent |
| **Stockage indisponible** : une erreur empêcherait l'application de s'afficher | Erreurs ignorées à la lecture et à l'écriture, avec un test pour chaque cas |
| **Panneaux noirs peu lisibles** : cartes en creux, bord des fenêtres peu visible | Voile réglé à l'écran. Si la charte ne convient pas, vous demander avant de s'en écarter |
| **axe ne vérifie que le texte** : ni pastilles, ni icônes, ni tracés, ni survols | Contrôle à l'œil en phase 3. Le nom de l'étape reste toujours écrit |
| **Mesures axe faussées** par l'animation d'apparition d'un message | Attendre la fin de l'animation avant l'analyse |
| **Tests existants perturbés** par un arrêt de plus dans l'ordre de tabulation | Bouton hors de `<nav>` ; suite complète en phase 5 |

Limite acceptée : deux onglets déjà ouverts ne se synchronisent pas. Le second prend le nouveau mode au rechargement.

## Preuves

### Tests unitaires (Vitest)

`frontend/src/lib/theme.test.ts`

- Sans attribut sur `<html>`, le mode est clair.
- Avec l'attribut posé, le mode initial est sombre.
- Basculer pose l'attribut et mémorise le choix ; basculer de nouveau revient au mode clair.
- Si l'écriture échoue, la bascule fonctionne quand même.

`frontend/src/components/ThemeToggle.test.tsx`

- Le bouton s'appelle « Mode sombre » en mode clair, et « Mode clair » en mode sombre.
- Il fonctionne au clavier et garde le focus après la bascule.

`frontend/src/App.test.tsx`

- Le bouton est présent dans les cinq sections et sur une adresse inconnue.

Aucun test pytest : le backend ne change pas.

### Tests de bout en bout (Playwright)

`e2e/theme.spec.ts`

- **Bascule et mémorisation (critère 2) :** le bouton change le fond de la page et son propre libellé. Le choix tient après un rechargement, dans une autre section et dans un nouvel onglet. Le retour au mode clair est mémorisé aussi.
- **Mode par défaut :** l'application est claire, même si l'appareil demande le mode sombre.
- **Pas d'éclair :** avec le choix « sombre » et le code de l'application retardé, le fond est déjà sombre.
- **Stockage indisponible :** l'application démarre en mode clair et le bouton fonctionne.
- **Saisie conservée :** une recherche en cours reste en place après la bascule.
- **Éléments qui suivent le mode :** courbe, barres, fenêtre et champ de date (`color-scheme`) changent.

`e2e/quality.spec.ts`, avec axe, contrastes compris (critère 4)

- Les huit écrans, en mode clair et en mode sombre.
- Dans les deux modes : formulaire en erreur, liste ouverte, fenêtre de suppression.
- Dans les deux modes : message de confirmation, message avec bouton (« Modifier la date ») et message d'erreur.

Les tests existants de débordement et de rapidité couvrent le nouveau bouton sans changement.

### Autres preuves

| Critère de l'intent | Preuve |
|---|---|
| 1. `npm run check` réussit | Sortie de la commande en fin de phase 5 |
| 3. Captures | Quatre fichiers PNG dans `docs/changes/dark-mode/` |
| Mode clair inchangé | Comparaison pixel par pixel des phases 1 et 5 |
| Couleurs à un seul endroit | Une recherche de `#…` et `rgb(` dans `frontend/src` ne trouve de couleurs que dans `tokens.css` |
| Aucune dépendance | `package.json`, `frontend/package.json` et le fichier de verrouillage inchangés |
