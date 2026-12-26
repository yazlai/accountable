# API

Fait partie de la spécification d'Accountable. Résumé et index : `docs/spec.md`. Voir aussi : `accounts.md` pour la connexion et les auteurs, `data.md` pour les champs des enregistrements.

## 2.5 API

Toutes les adresses commencent par `/api`.

| Méthode et adresse | Rôle |
|---|---|
| `GET`, `POST` `/organizations`, `/contacts`, `/deals` | Lister, créer |
| `GET`, `PATCH`, `DELETE` `/organizations/{id}`, `/contacts/{id}`, `/deals/{id}` | Lire avec les enregistrements liés, modifier, supprimer |
| `POST` `/deals/{id}/move` | Déplacer une carte : `{ "stage": "won", "position": 0 }` |
| `POST` `/activities` | Consigner une activité |
| `PATCH`, `DELETE` `/activities/{id}` | Modifier, marquer comme faite, supprimer |
| `GET` `/dashboard` | Tous les chiffres et listes du tableau de bord |
| `GET` `/me` | Nom, initiales et e-mail de la personne connectée |
| `GET` `/config` | Adresse de Supabase et clé publiable, pour l'écran de connexion |
| `GET` `/health` | Dire que le backend répond, pour le lancement |

- `PATCH` ne modifie que les champs envoyés. Si l'étape change sans probabilité envoyée, la probabilité habituelle s'applique ; de même pour la date du jour lors d'une conclusion.
- `position` est la place finale de la carte, une fois celle-ci retirée de son ancienne place. Une valeur trop grande la met en dernier.
- Les listes et les pages fournissent les nombres nécessaires aux messages de suppression.
- La valeur d'une affaire est envoyée dans `value`, sous forme de texte tel que saisi (« 1 234,56 »). Les réponses contiennent `value_cents`, un entier en centimes.
- Codes : 201 à la création, 204 à la suppression, 404 si l'enregistrement n'existe pas, 422 si la saisie est invalide, 401 si le jeton est absent ou refusé, 503 si les clés de Supabase sont injoignables, 403 pour une écriture venant d'un autre site, 415 si elle n'est pas en JSON.
- Un champ inconnu est refusé, `created_by` et `updated_by` compris, de même qu'un lien vers un enregistrement qui n'existe plus.

**Contenu des réponses**

| Réponse | Contenu, en plus des champs de l'enregistrement (2.4) |
|---|---|
| Organisation, dans la liste | `contact_count`, `deal_count`, `open_value_cents` |
| Organisation, page | Le contenu de la liste, plus `contacts` et `deals` |
| Contact, dans la liste | `organization`, `deal_count`, `activity_count` (ses propres activités, celles que sa suppression efface) |
| Contact, page | Le contenu de la liste, plus `deals` et `activities` (les siennes et celles de ces affaires) |
| Affaire, dans la liste | `organization`, `contact`, `activity_count`, `is_overdue` |
| Affaire, page | Le contenu de la liste, plus `activities` |
| Activité | `contact`, `deal`, `is_overdue` |
| Tableau de bord | `key_figures` : `won_value_cents`, `won_count`, `open_value_cents`, `expected_value_cents` |
| | `months` : six éléments, du plus ancien au plus récent, avec `month` (« 2026-12 »), `won_value_cents`, `won_count` |
| | `funnel` : cinq éléments, de Nouvelle à Gagnée, avec `stage` et `value_cents` |
| | `follow_ups` : toutes les relances non faites, déjà triées ; `recent_activities` : dix activités au plus |

- Une organisation, un contact, une affaire ou une activité contient aussi `created_by`, le nom affiché de l'auteur de l'ajout. `updated_by` n'est jamais renvoyé.
- Une liste est un tableau JSON simple. `organization`, `contact` et `deal` contiennent `id` et `name`, ou valent `null`.
- Les chronologies sont déjà triées, de la plus récente à la plus ancienne. Les affaires sont triées par étape, puis par `position`.
- Une création, une modification ou un déplacement renvoie l'enregistrement à jour, avec le contenu de sa page. Pour une activité, c'est l'activité elle-même.
- Le chiffre d'affaires attendu est arrondi au centime une seule fois, sur le total, la moitié vers le haut. Le backend et le frontend appliquent la même règle.
- Les types du frontend sont générés à partir du schéma OpenAPI du backend.

Le backend est la seule source des règles de validation. Ses erreurs sont en français et le formulaire les place près des champs. Une erreur sans champ porte la clé `request` :

```json
{ "errors": { "email": "Saisissez un e-mail valide, par exemple nom@entreprise.fr." } }
```

**Authentification.** Chaque requête porte le jeton de la session Supabase. Le backend vérifie à chaque fois sa signature (ES256 seulement), son expiration, son émetteur et son destinataire, et en tire l'e-mail de l'utilisateur, qui est obligatoire. Seules `/health` et `/config` répondent sans jeton : elles ne contiennent aucune donnée. Le schéma OpenAPI n'est pas publié. Une panne de Supabase donne 503 et non 401, pour ne déconnecter personne.

**Sécurité.** Sur un ordinateur, le serveur n'écoute que sur `127.0.0.1`. L'API refuse les noms d'hôte inconnus, n'autorise aucun autre site et n'accepte que du JSON en écriture. Sur Render, elle accepte en plus l'adresse du service. Un site web ouvert dans le même navigateur ne peut donc pas modifier les données.
