# Vérification

Fait partie de la spécification d'Accountable. Résumé et index : `docs/spec.md`. Voir aussi : `docs/STATUS.md` pour les essais déjà faits.

## 2.9 Vérification

Les tests utilisent leurs propres ports et leurs propres bases SQLite. Ils ne touchent jamais à Supabase, ne lisent pas `.env` et n'ont besoin d'aucun secret, y compris en CI.

Un faux serveur de connexion local remplace Supabase Auth, avec des comptes fictifs. L'application suit le même code qu'avec Supabase : elle ne contient aucun contournement pour les tests. `ui-check` utilise `npm run demo`, qui repose sur ce même serveur.

Chaque test unitaire s'exécute en moins d'une seconde sur l'ordinateur de développement.

| Exigence | Preuve |
|---|---|
| Démarrage | Essai depuis une copie neuve du dépôt ; test de l'arrivée sur le tableau de bord |
| Tableaux, saisie, suppression, persistance | pytest pour les règles ; Playwright pour les parcours, avec rafraîchissement et redémarrage du backend |
| Filtre et liens | Vitest et Playwright |
| Pipeline | pytest pour l'étape, la date et la place ; Playwright pour le glisser-déposer et les totaux |
| Chronologie et relances | pytest et Playwright |
| Chiffres du tableau de bord | pytest avec des données dont les résultats sont connus ; Playwright après une vente et une relance |
| Connexion | pytest : chaque route refuse l'accès sans jeton valide, sauf `/health` et `/config` ; Playwright : chaque écran sans session, connexion, déconnexion et retour à la page demandée |
| Auteurs | pytest avec deux comptes, l'un qui ajoute, l'autre qui modifie ; Playwright sur chaque type de page |
| Recherche globale | Vitest et Playwright : partie de nom, majuscules, accents, clavier, aucun résultat |
| Base Postgres | pytest pour le SQL produit par la migration et le refus de `npm run seed` ; essai manuel sur Supabase, avec la connexion et des enregistrements d'essai |
| Déploiement | Essai de l'application compilée sur cet ordinateur, avec les commandes de `render.yaml` |
| Thème | Vitest et Playwright pour le choix conservé après un rafraîchissement et le suivi de l'appareil avec Système ; axe, contraste compris, en mode sombre sur chaque écran, celui de connexion compris, sur le menu, les résultats de recherche, une fenêtre et sur un message temporaire ; captures du tableau de bord et du pipeline dans les deux modes |
| Apparence et rapidité | Captures comparées à la maquette et à la charte ; temps d'affichage mesuré sur chaque écran |
| Parcours complet | Essai manuel dans un vrai navigateur ; les tests Playwright échouent aussi sur toute erreur de console, sauf les 422, 404, 401 et refus de connexion qu'ils provoquent exprès |

Playwright échoue sur toute requête vers internet, ce qui prouve que les tests s'en passent. Les commandes doivent fonctionner sous Mac, Linux et Windows ; `docs/STATUS.md` dit quels systèmes ont été essayés.
