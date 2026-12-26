# Données

Fait partie de la spécification d'Accountable. Résumé et index : `docs/spec.md`. Voir aussi : `accounts.md` pour l'affichage des auteurs, `api.md` pour les réponses de l'API.

## 2.4 Données

Les données se trouvent dans Postgres sur Supabase, toujours par SQLAlchemy Core. Les tests et la démonstration utilisent SQLite, avec les mêmes règles.

Tous les champs texte facultatifs sont vides par défaut.

Les quatre tables ont aussi les colonnes `created_by` et `updated_by`, obligatoires : l'e-mail de la personne qui a ajouté l'enregistrement et de celle qui l'a modifié en dernier, ou « Données d'exemple ». Il n'y a pas de table d'utilisateurs.

**organizations** : `id`, `name`, `website`, `industry`, `notes`

**contacts** : `id`, `name`, `email`, `phone`, `job_title`, `organization_id` (facultatif), `status` (`lead`, `qualified`, `customer`)

**deals**

| Colonne | Détail |
|---|---|
| `id`, `name` | |
| `organization_id`, `contact_id` | Facultatifs |
| `stage` | `new`, `qualified`, `proposal`, `negotiation`, `won`, `lost` |
| `value_cents` | Entier long de 0 à 99 999 999 999, en centimes, pour éviter les erreurs d'arrondi |
| `probability` | Entier de 0 à 100 |
| `close_date` | Facultative tant que l'affaire est ouverte |
| `position` | Place dans la colonne, à partir de 0 |
| `lost_from_stage` | Dernière étape ouverte avant la perte, sinon vide |

**activities**

| Colonne | Détail |
|---|---|
| `id` | |
| `type` | `note`, `call`, `email` ou `stage_change` |
| `contact_id`, `deal_id` | Un seul des deux est rempli |
| `description` | Texte saisi, ou « Passée de … à … » |
| `occurred_at` | Date et heure de Paris, enregistrées sans fuseau |
| `follow_up_date` | Facultative |
| `done` | Vrai ou faux |

**Règles**

- Le numéro d'un enregistrement supprimé n'est jamais réattribué : une ancienne adresse ne montre pas un autre enregistrement.
- La base vérifie les liens, les valeurs permises et les bornes, en plus de l'API.
- Supprimer une organisation ou un contact vide les liens correspondants. Supprimer un contact ou une affaire supprime ses activités.
- Une opération qui touche plusieurs lignes est enregistrée entièrement ou pas du tout. C'est le cas d'un déplacement, avec sa probabilité, sa date, son historique et les places des cartes. Les écritures se font l'une après l'autre, même si plusieurs serveurs utilisent la même base.
- `lost_from_stage` vaut Nouvelle pour une affaire créée directement à Perdue, et Négociation pour une affaire passée de Gagnée à Perdue. Il est vidé si l'affaire quitte Perdue.
- L'auteur vient du jeton vérifié, jamais du contenu de la requête. À l'ajout, `created_by` et `updated_by` sont identiques.
- `updated_by` change lors d'une modification, d'une relance cochée ou d'un déplacement. Il ne change pas pour les cartes simplement renumérotées, ni quand la suppression d'un autre enregistrement vide un lien.
- « Aujourd'hui » est la date de Paris, quelle que soit l'horloge du serveur, fournie par une seule fonction du backend que les tests peuvent remplacer.
- Deux exceptions à la règle « pas de SQL brut » : le réglage SQLite `PRAGMA foreign_keys=ON`, nécessaire pour que les liens soient vérifiés, et l'activation de Row Level Security sur Postgres.
- Row Level Security est activé sur toutes les tables, y compris celle d'Alembic, sans aucune règle d'accès. Les tables sont donc fermées à l'API propre à Supabase, que la clé publiable permet d'appeler : seul le backend y accède.
- La connexion à Postgres est toujours chiffrée.

**Migrations.** Alembic crée les tables et les fait évoluer. Au démarrage, l'application exécute les migrations manquantes, puis ajoute les données d'exemple si la base vient d'être créée. Le tout est enregistré entièrement ou pas du tout, et deux serveurs qui démarrent ensemble ne le font pas deux fois.

## 2.8 Données d'exemple

- 6 organisations de secteurs différents, 15 contacts répartis entre les trois statuts, 14 affaires et 30 activités.
- Affaires : 2 Nouvelle, 2 Qualifiée, 2 Proposition, 1 Négociation, 5 Gagnée, 2 Perdue. Les ventes gagnées sont réparties sur la période de six mois. Deux affaires ouvertes sont en retard.
- Activités : les trois types et des changements d'étape cohérents avec les affaires, avec des relances faites, à venir et en retard.
- L'auteur de chaque enregistrement est « Données d'exemple ».
- Les dates sont calculées à partir du jour de création, pour que les écrans soient toujours d'actualité.
- Les entreprises et les personnes sont fictives, avec des e-mails et des sites en `.example`.
