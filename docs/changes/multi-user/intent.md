# Intent : connexion, recherche et menu utilisateur

## Problème

Accountable tourne sur un seul ordinateur, pour une seule personne. Une équipe ne peut pas le partager, personne ne se connecte et il n'y a aucun moyen rapide de trouver un enregistrement.

## Résultat proposé

Une petite équipe partage un même Accountable sur le web. Chacun se connecte et travaille sur les mêmes organisations, contacts et deals, et chaque enregistrement montre qui l'a ajouté. Un champ de recherche dans la barre du haut trouve n'importe quelle organisation, n'importe quel contact ou n'importe quel deal. Un menu sous vos initiales contient le thème, clair, sombre ou système, et la déconnexion.

## Contraintes

- Les données se trouvent dans Postgres sur Supabase, toujours via SQLAlchemy Core. Les tests gardent leurs propres bases de données SQLite.
- La connexion utilise Supabase Auth avec un e-mail et un mot de passe. Le navigateur ne détient que la clé publiable. Le backend vérifie le jeton à chaque requête et en tire l'utilisateur, jamais de la requête.
- Il n'y a pas de page d'inscription. Les personnes sont ajoutées dans le tableau de bord de Supabase.
- Les paramètres se trouvent dans .env sous les noms DATABASE_URL, SUPABASE_URL et SUPABASE_PUBLISHABLE_KEY.
- Chaque organisation, contact, deal et activité enregistre qui l'a ajouté et qui l'a modifié en dernier.
- Seul l'auteur de l'ajout est affiché. L'auteur de la dernière modification est enregistré, sans être montré.
- L'auteur d'un changement d'étape automatique est la personne qui a déplacé le deal.
- Les données d'exemple ont pour auteur « Données d'exemple », qui n'est pas un vrai compte.
- Le nom affiché et les initiales sont tirés de l'e-mail : marie.dupont@entreprise.fr donne « Marie Dupont » et MD. Personne ne saisit son nom.
- Cet ordinateur et Render utilisent la même base Supabase. Les données d'exemple n'y sont ajoutées qu'à la création de la base, et npm run seed refuse d'agir sur Postgres, pour ne jamais effacer les données de l'équipe.
- Les tests de bout en bout et ui-check se connectent sans le vrai mot de passe de quiconque et ne touchent jamais à Supabase. La CI n'a besoin d'aucun secret.
- La recherche de la barre du haut porte sur le nom seulement. Elle ignore la casse et les accents, comme celle des tableaux, et fonctionne de la même façon sur SQLite et Postgres.
- Le thème passe du bouton de mode sombre au menu. Système suit le réglage de l'appareil.
- Le thème reste clair tant que la personne n'a rien choisi.
- Accountable a désormais besoin d'une connexion internet, pour Supabase. Les tests tournent toujours sans connexion.
- L'application se déploie sur le forfait gratuit de Render sous la forme d'un seul service web : FastAPI sert le frontend compilé et l'API, les migrations s'exécutent au démarrage, et l'application répond à son adresse onrender.com. Un fichier render.yaml la décrit, avec les paramètres Supabase saisis dans Render, et non écrits dans le fichier.
- Le forfait gratuit de Render met l'application en veille quand personne ne l'utilise : le premier accès peut alors prendre environ une minute. C'est accepté, et docs/spec.md le note dans les limites connues. L'affichage en moins d'une seconde vaut pour une application réveillée.
- « Aujourd'hui » et les heures suivent le fuseau de Paris, quelle que soit l'horloge du serveur.
- L'interface continue de dire « Affaires » ; « deal » est le mot de ce document et du code.
- Chaque test unitaire, ancien ou nouveau, s'exécute en moins d'une seconde sur cet ordinateur, car la CI tourne sur une machine beaucoup plus lente.
- Aucune nouvelle dépendance, sauf si le plan en justifie une.

## Hors de ce changement

- Les rôles et les permissions : tout le monde peut tout faire.
- Le transfert vers Supabase des données du fichier SQLite local. Supabase démarre avec les données d'exemple.
- La connexion avec Google, les liens magiques ou la réinitialisation du mot de passe.

## Critères de réussite

1. npm run check réussit et ne touche jamais à Supabase, avec ou sans les paramètres dans .env.
2. Sans être connecté, chaque page affiche l'écran de connexion et chaque route de l'API refuse l'accès. Une fois connecté, tout fonctionne comme avant.
3. Chaque enregistrement et chaque activité montre qui l'a ajouté.
4. La recherche trouve une organisation, un contact et un deal à partir d'une partie de leur nom, quels que soient la casse et les accents : « helene » trouve « Hélène ».
5. Le choix de thème du menu est mémorisé, et Système suit le réglage de l'appareil.
6. L'application compilée tourne sur cet ordinateur comme Render la fait tourner, avec une connexion via Supabase.
7. npm run seed refuse d'agir quand DATABASE_URL désigne une base Postgres, et n'y change rien.
