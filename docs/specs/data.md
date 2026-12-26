# Données

Fait partie de la spécification d'Accountable. Résumé et index : `docs/spec.md`. Voir aussi : `api.md` pour les réponses de l'API.

## 2.4 Données

Tous les champs texte facultatifs sont vides par défaut.

**organizations** : `id`, `name`, `website`, `industry`, `notes`

**contacts** : `id`, `name`, `email`, `phone`, `job_title`, `organization_id` (facultatif), `status` (`lead`, `qualified`, `customer`)

**deals**

| Colonne | Détail |
|---|---|
| `id`, `name` | |
| `organization_id`, `contact_id` | Facultatifs |
| `stage` | `new`, `qualified`, `proposal`, `negotiation`, `won`, `lost` |
| `value_cents` | Entier de 0 à 99 999 999 999, en centimes, pour éviter les erreurs d'arrondi |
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
| `occurred_at` | Date et heure locales |
| `follow_up_date` | Facultative |
| `done` | Vrai ou faux |

**Règles**

- Le numéro d'un enregistrement supprimé n'est jamais réattribué : une ancienne adresse ne montre pas un autre enregistrement.
- La base vérifie les liens, les valeurs permises et les bornes, en plus de l'API.
- Supprimer une organisation ou un contact vide les liens correspondants. Supprimer un contact ou une affaire supprime ses activités.
- Une opération qui touche plusieurs lignes est enregistrée entièrement ou pas du tout. C'est le cas d'un déplacement, avec sa probabilité, sa date, son historique et les places des cartes. Les écritures se font l'une après l'autre.
- `lost_from_stage` vaut Nouvelle pour une affaire créée directement à Perdue, et Négociation pour une affaire passée de Gagnée à Perdue. Il est vidé si l'affaire quitte Perdue.
- « Aujourd'hui » est la date de l'ordinateur, fournie par une seule fonction du backend que les tests peuvent remplacer.
- Seule exception à la règle « pas de SQL brut » : le réglage SQLite `PRAGMA foreign_keys=ON`, nécessaire pour que les liens soient vérifiés.

## 2.8 Données d'exemple

- 6 organisations de secteurs différents, 15 contacts répartis entre les trois statuts, 14 affaires et 30 activités.
- Affaires : 2 Nouvelle, 2 Qualifiée, 2 Proposition, 1 Négociation, 5 Gagnée, 2 Perdue. Les ventes gagnées sont réparties sur la période de six mois. Deux affaires ouvertes sont en retard.
- Activités : les trois types et des changements d'étape cohérents avec les affaires, avec des relances faites, à venir et en retard.
- Les dates sont calculées à partir du jour de création, pour que les écrans soient toujours d'actualité.
- Les entreprises et les personnes sont fictives, avec des e-mails et des sites en `.example`.
