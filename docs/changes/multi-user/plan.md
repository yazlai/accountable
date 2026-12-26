# Plan : connexion, recherche et menu utilisateur

Ce plan construit ce que décrit `intent.md`.

## Constats de départ

Vérifiés le 26/12/2026 :

- Le projet Supabase n'a aucune table dans le schéma `public`. Ses jetons sont signés en ES256, avec une clé publique lisible à `/auth/v1/.well-known/jwks.json`.
- Render n'accepte que l'IPv4. La connexion directe de Supabase est en IPv6 sur le forfait gratuit : il faut l'adresse **Session pooler**, port 5432.
- L'environnement Python de Render fournit aussi Node.js et npm. Il installe uv si `uv.lock` est à la racine.
- SQLite annule bien une création de tables interrompue avec `autocommit=False`. Le même code peut donc préparer les deux bases.
- `value_cents` est un `Integer`, limité à 21 millions d'euros sur Postgres, alors que la spec permet 999 999 999,99 €.
- Un test Vitest dépasse déjà une seconde : « l'étape règle la probabilité… » (`DealForm.test.tsx`), 1,4 s. Quatre autres dépassent 0,8 s. Le test pytest le plus lent prend 0,53 s.

## Décisions

### 1. Un seul serveur

FastAPI sert l'interface compilée et l'API, sur Render, avec `npm run dev` et dans les tests de bout en bout. Ce qui est testé est donc ce qui est déployé. Vite ne sert plus que pour `npm run dev:live`, avec l'API sur le port 8000.

- Une adresse hors de `/api` sans fichier correspondant renvoie `index.html`, pour que chaque page garde son adresse. Une adresse inconnue sous `/api` reste une erreur 404 en JSON.
- `index.html` n'est pas mis en cache. Les fichiers de `/assets` le sont, car leur nom change avec leur contenu.
- Sur Render, le serveur écoute sur `0.0.0.0` et le port `PORT`. Ailleurs, il reste sur `127.0.0.1`.
- L'hôte et l'origine acceptés en plus viennent de `RENDER_EXTERNAL_HOSTNAME` et `RENDER_EXTERNAL_URL`, que Render fournit. Les contrôles actuels d'hôte, d'origine et de JSON restent.

### 2. Réglages

- Le backend ne lit que les variables d'environnement. Seuls `scripts/dev.mjs` et `scripts/seed.mjs` chargent `.env`. Les tests, les contrôles et la génération des types ne le lisent jamais : c'est ce qui garantit le critère 1. Les tests imposent aussi leurs propres valeurs, au cas où le terminal en définirait.
- S'il manque un réglage, l'application s'arrête avec un message en français qui le nomme, sans afficher sa valeur.
- `ACCOUNTABLE_DB` disparaît au profit de `DATABASE_URL`. `data/accountable.db` n'est plus utilisé, ni modifié, ni supprimé.
- `.env.example` donne les trois noms, sans valeur réelle.

### 3. Base et migrations

- Alembic gère le schéma. Une première migration crée les quatre tables, avec `created_by` et `updated_by`, et `value_cents` en `BigInteger`.
- Au démarrage, dans une seule transaction : verrou, migrations, puis données d'exemple si la base n'avait encore aucune migration. Une interruption n'enregistre rien, et une base vidée reste vide.
- Sur Postgres, les numéros automatiques sont recalés après l'ajout des données d'exemple, sinon le premier ajout échouerait.
- Cet ordinateur et Render peuvent écrire en même temps : sur Postgres, chaque écriture prend un verrou commun (`pg_advisory_xact_lock`, par `func` de SQLAlchemy). Le verrou actuel ne vaut que dans un seul processus ; il reste pour SQLite.
- La renumérotation d'une colonne du pipeline passe d'une requête par carte à une seule, car chaque requête traverse maintenant internet.
- Connexion chiffrée obligatoire (`sslmode=require`), cinq connexions au plus par serveur, connexions vérifiées avant usage.
- Postgres refuse le caractère nul dans un texte : la validation le refuse avant, avec une erreur 422.
- `npm run seed` refuse toute base autre que SQLite, même avec `--yes`, avant de s'y connecter. Il ne sert donc plus qu'aux tests et à la démonstration.

**Accès direct aux tables.** Supabase expose le schéma `public` par sa propre API, avec la clé publiable, que tout visiteur peut lire. La migration active donc Row Level Security, sans aucune règle, sur toutes les tables, y compris `alembic_version` : seul le backend y accède. SQLAlchemy n'a pas de fonction pour cela : c'est une seconde exception à « pas de SQL brut », à noter dans la spec (2.4).

### 4. Connexion

- **Navigateur :** `@supabase/auth-js` ouvre, garde et renouvelle la session. L'adresse de Supabase et la clé publiable viennent de `GET /api/config`, pour que la même compilation serve partout.
- **Backend :** une dépendance commune protège toutes les routes de l'API. Elle vérifie avec PyJWT la signature (ES256 seulement), l'expiration, l'émetteur et le destinataire, puis exige un e-mail. Seules `/api/health` et `/api/config` restent ouvertes : elles servent avant la connexion et ne contiennent aucune donnée. `/openapi.json` est fermé.
- Un jeton absent ou refusé donne 401. Si les clés de Supabase sont injoignables, la réponse est 503, pour ne pas déconnecter tout le monde lors d'une panne.
- Un 401 ramène à l'écran de connexion. L'adresse est conservée : après la connexion, la page demandée s'affiche.
- La déconnexion ne concerne que cet appareil (`scope: 'local'`) et vide les données en mémoire.
- Messages : « E-mail ou mot de passe incorrect. », « Trop d'essais. Attendez quelques minutes. », « La connexion est impossible pour le moment. Vérifiez votre accès à internet. »

**Inscriptions.** L'absence de page d'inscription ne suffit pas : par défaut, Supabase laisse quiconque a la clé publiable créer un compte par son API. Il faut désactiver les inscriptions dans le tableau de bord. Voir « Ce que vous devez faire ».

### 5. Auteurs

- `created_by` et `updated_by` contiennent l'e-mail tiré du jeton, ou « Données d'exemple ». Pas de table d'utilisateurs : rien d'autre n'est à retenir, et un compte supprimé garde son nom sur ses enregistrements. En contrepartie, un changement d'e-mail ne modifie pas les anciens enregistrements.
- `updated_by` change lors d'une modification, d'une relance cochée ou d'un déplacement. Il ne change pas pour les cartes simplement renumérotées, ni quand la suppression d'un autre enregistrement vide un lien.
- Le backend calcule le nom affiché : partie avant `@`, sans ce qui suit `+`, coupée aux points, tirets et tirets bas, majuscule à chaque mot. Les initiales sont celles du premier et du dernier mot. `GET /api/me` renvoie nom, initiales et e-mail.
- Les réponses contiennent `created_by`, le nom. `updated_by` n'est pas renvoyé.
- Affichage : ligne « Ajouté par » sur la page d'une organisation, d'un contact et d'une affaire ; nom sur chaque activité de la chronologie, de l'activité récente et des relances. Les tableaux et les cartes ne changent pas.

### 6. Recherche

Elle se fait dans le navigateur, avec la fonction `matches` des tableaux et les listes déjà fournies par l'API. Le résultat est donc le même quelle que soit la base, sans nouvelle route ni seconde règle pour les accents, et chaque frappe répond sans attendre le réseau. J'avais d'abord envisagé le backend ; ces volumes ne le justifient pas.

- Les listes sont chargées quand le champ prend le focus.
- Résultats groupés : Organisations, Contacts, Affaires. Cinq au plus par groupe, avec le nombre total s'il y en a davantage. Un contact ou une affaire montre aussi son organisation, pour distinguer deux noms identiques.
- Clavier : flèches, Entrée pour ouvrir, Échap pour fermer. Les lecteurs d'écran annoncent le champ et les résultats.
- États : chargement, « Aucun résultat », serveur injoignable.

### 7. Barre du haut, menu et thème

- La barre du haut porte la recherche à gauche et les initiales à droite. Le bouton de la barre latérale disparaît.
- Le menu (Radix) montre le nom et l'e-mail, le choix Clair, Sombre ou Système, puis « Se déconnecter ».
- La clé `accountable-theme` reste la même et accepte `system` : les choix déjà faits sont conservés. Sans choix, le thème est clair.
- Système suit l'appareil en direct et avant le premier affichage, grâce au script d'`index.html`. L'écran de connexion suit aussi le thème.

### 8. Heure de Paris

`clock.now()`, `today()`, `currentMinute()` et la date du tableau de bord utilisent Europe/Paris, sur le serveur comme dans le navigateur. Les heures restent enregistrées sans fuseau.

### 9. Tests sans Supabase

- **Aucun contournement dans le produit.** Un faux serveur Supabase Auth (`scripts/fake-auth.mjs`) tourne sur `127.0.0.1`. Il crée une clé ES256 à chaque démarrage, publie sa partie publique et accepte deux comptes fictifs. L'application suit le même code qu'avec Supabase ; seule `SUPABASE_URL` change.
- **pytest** signe ses jetons avec sa propre clé, sans réseau. Une base migrée est créée une fois, puis copiée pour chaque test, pour rester rapide.
- **Playwright** se connecte une fois par processus et réutilise la session. L'écran de connexion a ses propres tests. Le contrôle des requêtes n'admet que l'application et le faux serveur.
- **`npm run demo`** démarre l'application sur une base SQLite temporaire avec ce faux serveur, et affiche le compte de test. `ui-check` l'utilise : il ne voit plus de vraies données.
- **Limite d'une seconde :** le test de 1,4 s est découpé, et ceux au-dessus de 0,8 s sont allégés. La durée est mesurée à l'étape Test, pas imposée en CI, où la machine est plus lente.

## Nouvelles dépendances

| Paquet | Pourquoi |
|---|---|
| `psycopg[binary]` | Pilote Postgres de SQLAlchemy |
| `alembic` | Migrations, l'outil de SQLAlchemy, déjà prévu par la spec |
| `pyjwt[crypto]` | Vérifier une signature ES256 ne s'écrit pas à la main |
| `@supabase/auth-js` | Renouvellement de la session et accord entre onglets. Plus léger que `supabase-js`, dont le reste ne servirait pas |

`tzdata` est ajouté sous Windows seulement, où Python n'a pas les fuseaux horaires.

## Étapes

Chaque étape se termine par `npm run check:quick` et un commit.

1. **Base :** réglages, Alembic, migration, préparation au démarrage, verrou, `seed` protégé, heure de Paris.
2. **Connexion, backend :** vérification du jeton, routes protégées, `/api/config`, `/api/me`, auteurs dans les écritures et les réponses.
3. **Serveur unique :** interface servie par FastAPI, scripts, faux serveur, `npm run demo`, adaptation des tests de bout en bout.
4. **Connexion, frontend :** écran de connexion, session, jeton dans chaque requête, gestion du 401.
5. **Barre du haut :** menu, thème, recherche, affichage des auteurs.
6. **Déploiement :** `render.yaml`, `.env.example`, commandes de Render essayées sur cet ordinateur.
7. **Documentation :** spec, pile technique, état d'avancement, `ui-check`.

Entre les étapes 2 et 4, les tests de bout en bout ne passent pas : l'API exige un jeton que l'interface n'envoie pas encore. `npm run check` complet reprend à la fin de l'étape 4.

## Fichiers

**Backend, nouveaux**

- `backend/app/auth.py` : jeton, utilisateur, nom et initiales
- `backend/app/interface.py` : fichiers de l'interface compilée
- `backend/app/migrate.py` : préparation de la base au démarrage
- `backend/app/migrations/env.py`, `script.py.mako`, `versions/0001_initial.py`
- `backend/tests/test_auth.py`, `test_authors.py`, `test_config.py`, `test_interface.py`, `test_migrations.py`

**Backend, modifiés**

- `backend/app/` : `config.py`, `db.py`, `schema.py`, `main.py`, `security.py`, `errors.py`, `seed.py`, `clock.py`, `sample_data.py`, `queries.py`, `responses.py`, `validation.py`, `export_schema.py`, `organizations.py`, `contacts.py`, `deals.py`, `activities.py`
- `backend/tests/` : `conftest.py`, `test_api_security.py`, `test_database.py`, `test_sample_data.py`, `test_activities.py`, `test_contacts.py`, `test_deals.py`, `test_deal_moves.py`, `test_organizations.py`, `test_dashboard.py`, `test_validation.py`
- `pyproject.toml`, `uv.lock`

**Frontend, nouveaux**

- `frontend/src/auth/` : `session.ts`, `AuthGate.tsx`, `LoginPage.tsx`, et leurs tests
- `frontend/src/components/` : `TopBar.tsx`, `UserMenu.tsx`, `GlobalSearch.tsx`, et leurs tests
- `frontend/src/styles/topbar.css`, `frontend/src/styles/login.css`

**Frontend, modifiés**

- `frontend/index.html`, `frontend/package.json`, `frontend/vite.config.ts`
- `frontend/src/App.tsx`, `App.test.tsx`
- `frontend/src/api/` : `client.ts`, `client.test.ts`, `queries.ts`, `queries.test.tsx`, `schema.d.ts` (généré)
- `frontend/src/lib/` : `theme.ts`, `theme.test.ts`, `format.ts`, `format.test.ts`
- `frontend/src/activities/` : `Timeline.tsx`, `Timeline.test.tsx`
- `frontend/src/dashboard/` : `Dashboard.tsx`, `Dashboard.test.tsx`, `RecentActivity.tsx`, `FollowUps.tsx`
- `frontend/src/organizations/OrganizationPage.tsx`, `contacts/ContactPage.tsx`, `deals/DealPage.tsx`, et leurs tests
- `frontend/src/deals/DealForm.test.tsx`, `contacts/ContactsTable.test.tsx`, `pipeline/PipelineBoard.test.tsx`, pour leur durée
- `frontend/src/styles/base.css`, `index.css`, `timeline.css`, `dashboard.css`
- `frontend/src/test/helpers.tsx`

**Frontend, supprimés :** `frontend/src/components/ThemeToggle.tsx` et son test.

**Racine, scripts et bout en bout**

- Nouveaux : `render.yaml`, `.env.example`, `scripts/fake-auth.mjs`, `scripts/demo.mjs`, `e2e/login.spec.ts`, `e2e/search.spec.ts`, `e2e/authors.spec.ts`
- Modifiés : `package.json`, `package-lock.json`, `playwright.config.ts`, `scripts/dev.mjs`, `scripts/seed.mjs`, `scripts/api-types.mjs`, `e2e/server.ts`, `e2e/fixtures.ts`, `e2e/helpers.ts`, `e2e/persistence.spec.ts`, `e2e/pipeline.spec.ts`, `e2e/quality.spec.ts`, `e2e/startup.spec.ts`, `e2e/theme.spec.ts`

**Documentation :** `docs/spec.md`, les fichiers de `docs/specs/`, dont deux nouveaux, `accounts.md` et `search.md`, `docs/TECH_STACK.md`, `docs/STATUS.md`, `.claude/agents/ui-check.md`, ce dossier. Le découpage de la spec par domaine, fait sur cette branche, modifie aussi `AGENTS.md`, `docs/REVIEW.md` et `.claude/agents/reviewer.md`.

La CI ne change pas.

## Mise à jour de la spec

Les numéros de section existants ne changent pas. Les sections 1.9, 1.10 et 2.10 sont nouvelles. Le produit et les limites connues sont dans `docs/spec.md`, dont l'index donne le fichier de `docs/specs/` pour chaque section numérotée.

| Section | Changement |
|---|---|
| Produit, Hors du produit | Une petite équipe partage les données. La connexion, le partage, l'accès à distance et le suivi du thème de l'appareil entrent dans le produit |
| Limites connues | Ajout : veille de Render (environ une minute) ; pause d'un projet Supabase gratuit resté inutilisé ; un compte supprimé garde l'accès jusqu'à l'expiration de son jeton, une heure par défaut ; si deux personnes changent le même champ, la dernière l'emporte. Retrait : pas de connexion, pas de migration |
| 1.1, 2.6 | Barre du haut, thème, heure de Paris, écran de connexion |
| 1.9 (nouvelle) | Connexion, menu utilisateur, auteurs |
| 1.10 (nouvelle) | Recherche globale |
| 1.2 à 1.7 | Affichage de l'auteur |
| 1.8, 2.7, 2.9 | Internet nécessaire, sauf pour les tests ; nouvelles commandes et nouveaux réglages |
| 2.1 | Aspect de la barre du haut, du menu et de l'écran de connexion |
| 2.2 à 2.5 | Serveur unique, Postgres, colonnes d'auteur, RLS, authentification, codes 401 et 503 |
| 2.8 | Auteur des données d'exemple |
| 2.10 (nouvelle) | Déploiement sur Render |

## Ce que vous devez faire

Je ne lis pas `.env` et je n'ai pas à connaître vos mots de passe.

1. **Dans Supabase, avant l'étape 6 :**
   - désactiver les inscriptions, dans les réglages d'authentification (« Allow new users to sign up ») ;
   - ajouter les personnes, avec un e-mail déjà confirmé.
2. **Dans `.env`, avant l'étape 6 :** `DATABASE_URL` (Connect, puis **Session pooler**), `SUPABASE_URL` et `SUPABASE_PUBLISHABLE_KEY`.
3. **Dans Render, à l'étape Deploy :** créer le service à partir de `render.yaml`, choisir la région la plus proche de celle de Supabase et saisir les trois réglages.

Le premier démarrage avec votre `.env` crée les tables et les données d'exemple dans la base partagée. Je vous le demanderai avant de le lancer.

## Vérification

| Critère | Preuve |
|---|---|
| 1. `npm run check` sans Supabase | Lancé avec les trois réglages absents, puis avec des valeurs injoignables. Playwright échoue sur toute requête vers internet |
| 2. Accès refusé sans connexion | pytest parcourt toutes les routes déclarées, donc aussi les futures, et attend 401. Jetons expiré, mal signé, d'un autre projet, sans e-mail. Playwright ouvre chaque écran sans session, puis refait tous les parcours existants avec une session |
| 3. Auteurs | pytest avec deux comptes : l'un ajoute, l'autre modifie. Playwright sur chaque type de page |
| 4. Recherche | Vitest et Playwright : partie de nom, majuscules, accents, clavier, aucun résultat |
| 5. Thème | Vitest et Playwright : choix conservé, Système suivi en direct et avant le premier affichage |
| 6. Comme sur Render | Commandes de `render.yaml` lancées ici avec votre `.env`, puis connexion par vous dans le navigateur |
| 7. `seed` refusé | pytest : refus avec une adresse Postgres, sans tentative de connexion |
| Tests de moins d'une seconde | Durées relevées pour pytest et Vitest |
| Accessibilité, contraste, rapidité | axe et mesures existantes, étendus à l'écran de connexion, au menu et à la recherche |

**Postgres.** Les tests restent sur SQLite, comme le demande l'intent. pytest vérifie en plus le SQL que la migration produit pour Postgres : `BIGINT` et RLS sur chaque table. Le reste se vérifie sur Supabase à l'étape 6 : création, ajout, modification, déplacement et suppression d'enregistrements d'essai, valeur maximale, et refus de la clé publiable sur les tables.

## Risques

- **Rapidité avec Supabase :** chaque requête traverse internet. Les temps d'affichage seront mesurés à l'étape 6 et notés dans `docs/STATUS.md`. S'ils dépassent une seconde, je réduirai le nombre de requêtes avant de continuer.
- **Test du serveur arrêté :** l'interface et l'API s'arrêtent maintenant ensemble. Le test actuel recharge la page et devra changer de page dans l'application à la place.
- **Mémoire de Render :** le forfait gratuit est limité, et la compilation de l'interface s'y fait aussi. À surveiller au premier déploiement.
