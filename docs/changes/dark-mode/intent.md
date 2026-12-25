# Intent : mode sombre

## Problème

Accountable n'a qu'un mode clair, et certaines personnes préfèrent un écran sombre.

## Résultat proposé

Un mode sombre avec un bouton de bascule sur chaque page, dans toutes les sections.

Le bouton est en bas de la barre latérale, avec une icône et un libellé : « Mode sombre » en mode clair, « Mode clair » en mode sombre.

## Contraintes

- Le mode clair reste le mode par défaut, et l'application se souvient du choix.
- Le mode clair a exactement la même apparence qu'aujourd'hui, à part le bouton de bascule.
- Les couleurs restent à un seul endroit, sous forme de tokens, sans surcharges éparpillées.
- Le texte en mode sombre respecte les mêmes règles de contraste que dans spec.md.
- En mode sombre, l'étape Gagnée est en Sea Mist `#CDD8DB` avec une coche foncée, car Midnight serait presque invisible sur les panneaux noirs. Le gris de Perdue est assombri pour rester distinct.
- Les graphiques, les boîtes de dialogue et les messages suivent aussi le mode.
- Aucune nouvelle dépendance, sauf si le plan en justifie une.

## Hors de ce changement

- Suivre le réglage de mode sombre de l'appareil.
- Une mise en page pour les téléphones.

## Critères de réussite

1. npm run check réussit.
2. Un nouveau test de bout en bout prouve que le bouton de bascule fonctionne et que le choix est conservé après un rechargement.
3. Des captures d'écran du tableau de bord et du pipeline dans les deux modes sont enregistrées dans docs/changes/dark-mode/.
4. Les contrôles axe de Playwright, contraste compris, réussissent en mode sombre sur chaque écran, ainsi que sur une boîte de dialogue et un message temporaire.
