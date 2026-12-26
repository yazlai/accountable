# Vérification

Fait partie de la spécification d'Accountable. Résumé et index : `docs/spec.md`. Voir aussi : `docs/STATUS.md` pour les essais déjà faits.

## 2.9 Vérification

Les tests utilisent leurs propres ports et leur propre base. Ils ne touchent jamais à `data/accountable.db`.

| Exigence | Preuve |
|---|---|
| Démarrage | Essai depuis une copie neuve du dépôt ; test de l'arrivée sur le tableau de bord |
| Tableaux, saisie, suppression, persistance | pytest pour les règles ; Playwright pour les parcours, avec rafraîchissement et redémarrage du backend |
| Filtre et liens | Vitest et Playwright |
| Pipeline | pytest pour l'étape, la date et la place ; Playwright pour le glisser-déposer et les totaux |
| Chronologie et relances | pytest et Playwright |
| Chiffres du tableau de bord | pytest avec des données dont les résultats sont connus ; Playwright après une vente et une relance |
| Mode sombre | Playwright pour la bascule et le choix conservé après un rafraîchissement ; axe, contraste compris, en mode sombre sur chaque écran, sur une fenêtre et sur un message temporaire ; captures du tableau de bord et du pipeline dans les deux modes |
| Apparence et rapidité | Captures comparées à la maquette et à la charte ; temps d'affichage mesuré sur chaque écran |
| Parcours complet | Essai manuel dans un vrai navigateur ; les tests Playwright échouent aussi sur toute erreur de console, sauf les 422 et 404 qu'ils provoquent exprès |

Le fonctionnement hors ligne est vérifié en coupant internet après l'installation. Les commandes doivent fonctionner sous Mac, Linux et Windows ; `docs/STATUS.md` dit quels systèmes ont été essayés.
