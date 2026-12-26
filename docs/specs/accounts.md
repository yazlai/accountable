# Comptes et auteurs

Fait partie de la spécification d'Accountable. Résumé et index : `docs/spec.md`. Voir aussi : `common.md` pour la barre du haut et le thème, `design.md` pour l'apparence, `data.md` pour l'enregistrement des auteurs, `api.md` pour l'authentification.

## 1.9 Comptes et auteurs

**Connexion.** Sans être connecté, chaque adresse affiche l'écran de connexion, et l'API refuse l'accès aux données.

- L'écran demande l'e-mail et le mot de passe, avec un bouton « Se connecter ». Le titre de l'onglet est « Connexion ».
- L'adresse demandée est conservée : sa page s'affiche après la connexion.
- La session est conservée après un rafraîchissement et un redémarrage, dans le même navigateur. Elle se renouvelle seule.
- Une session expirée ou refusée ramène à l'écran de connexion.
- Il n'y a pas de page d'inscription. Les personnes sont ajoutées dans le tableau de bord de Supabase, où les inscriptions sont désactivées.

| Cas | Message |
|---|---|
| E-mail ou mot de passe refusé | « E-mail ou mot de passe incorrect. » |
| Trop d'essais | « Trop d'essais. Attendez quelques minutes. » |
| Supabase injoignable | « La connexion est impossible pour le moment. Vérifiez votre accès à internet. » |

En cas d'erreur, l'e-mail saisi est conservé.

**Menu utilisateur.** Un bouton à droite de la barre du haut porte les initiales de la personne connectée. Son menu contient, dans cet ordre :

1. le nom et l'e-mail ;
2. le choix du thème : Clair, Sombre ou Système (1.1) ;
3. « Se déconnecter ».

La déconnexion ne concerne que ce navigateur. Elle ramène à l'écran de connexion et vide les données gardées en mémoire.

**Nom et initiales.** Ils sont tirés de l'e-mail, et personne ne les saisit : marie.dupont@entreprise.fr donne « Marie Dupont » et MD.

- Le nom est la partie avant `@`, sans ce qui suit un `+`, coupée aux points, tirets et tirets bas, avec une majuscule à chaque mot.
- Les initiales sont celles du premier et du dernier mot. Un nom d'un seul mot donne une seule initiale.

**Auteurs.** Chaque organisation, contact, affaire et activité enregistre qui l'a ajouté et qui l'a modifié en dernier. Seul l'auteur de l'ajout est affiché.

- La page d'une organisation, d'un contact ou d'une affaire indique « Ajouté par » suivi du nom.
- Chaque activité montre le nom de son auteur dans la chronologie, l'activité récente et les relances.
- Les tableaux et les cartes du pipeline ne montrent pas l'auteur.
- L'auteur d'un changement d'étape automatique est la personne qui a changé l'étape de l'affaire.
- Les données d'exemple ont pour auteur « Données d'exemple », qui n'est pas un compte.
- Un compte supprimé garde son nom sur ce qu'il a ajouté.
