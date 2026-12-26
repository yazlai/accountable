# Plan : connexion, recherche et menu utilisateur

Ce plan construit ce que décrit `intent.md`. Le comportement attendu est dans `docs/spec.md` et `docs/specs/`, déjà à jour : ce plan ne le répète pas, il dit comment y arriver.

## Fichiers modifiés

Le travail est découpé en huit parties, de A à H. **Chaque fichier appartient à une seule partie, pour toute la durée du changement.** Une partie peut intervenir dans plusieurs phases, mais elle reste la seule à toucher ses fichiers. Un agent qui a besoin d'un changement ailleurs le demande au propriétaire du fichier.

| Partie | Contenu | Phases |
|---|---|---|
| A. Base de données | Réglages, Postgres, migrations, données d'exemple, heure de Paris | 1 |
| B. API | Jetons, routes protégées, auteurs, interface servie par FastAPI | 1 |
| C. Outillage | Scripts, faux serveur de connexion, socle des tests de bout en bout, Render | 1, 4 |
| D. Socle de l'interface | Session, écran de connexion, structure de la page, barre du haut | 1, 2, 3 |
| E. Écrans existants | Affichage des auteurs, dates de Paris, durée des tests | 1 |
| F. Recherche | Recherche globale | 2 |
| G. Menu et thème | Menu utilisateur, Clair, Sombre ou Système | 1 (un test), 3 |
| H. Documentation | État d'avancement, pile technique, `ui-check`, écarts avec la spec | 4 |

### A. Base de données

| Fichier | État | Changement |
|---|---|---|
| `pyproject.toml` | modifié | `psycopg[binary]`, `alembic`, `pyjwt[crypto]` ; `tzdata` sous Windows seulement |
| `uv.lock` | généré | |
| `backend/app/config.py` | modifié | Nouveaux réglages, message en français s'il en manque un |
| `backend/app/db.py` | modifié | Postgres et SQLite, verrou d'écriture commun |
| `backend/app/schema.py` | modifié | `created_by`, `updated_by`, `value_cents` en `BigInteger` |
| `backend/app/migrate.py` | nouveau | Préparation de la base au démarrage |
| `backend/app/migrations/env.py` | nouveau | |
| `backend/app/migrations/script.py.mako` | nouveau | |
| `backend/app/migrations/versions/0001_initial.py` | nouveau | Les quatre tables et Row Level Security |
| `backend/app/seed.py` | modifié | Réinitialisation seulement, refus de Postgres |
| `backend/app/sample_data.py` | modifié | Auteur « Données d'exemple » |
| `backend/app/clock.py` | modifié | Europe/Paris |
| `backend/app/validation.py` | modifié | Caractère nul refusé |
| `backend/tests/conftest.py` | modifié | Base migrée copiée, jetons signés, clients connectés |
| `backend/tests/test_config.py` | nouveau | |
| `backend/tests/test_migrations.py` | nouveau | |
| `backend/tests/test_clock.py` | nouveau | |
| `backend/tests/test_database.py` | modifié | |
| `backend/tests/test_sample_data.py` | modifié | |
| `backend/tests/test_validation.py` | modifié | |

### B. API

| Fichier | État | Changement |
|---|---|---|
| `backend/app/auth.py` | nouveau | Vérification du jeton, utilisateur, nom et initiales, `/api/me` |
| `backend/app/interface.py` | nouveau | Interface compilée, `index.html` pour les autres adresses |
| `backend/app/main.py` | modifié | Routes protégées, `/api/config`, préparation de la base, écoute |
| `backend/app/security.py` | modifié | Hôte et origine de Render |
| `backend/app/errors.py` | modifié | 401 et 503 |
| `backend/app/queries.py` | modifié | Auteurs dans les écritures et les lectures |
| `backend/app/responses.py` | modifié | `created_by`, `Me`, `Config` |
| `backend/app/organizations.py` | modifié | Auteurs |
| `backend/app/contacts.py` | modifié | Auteurs |
| `backend/app/deals.py` | modifié | Auteurs, renumérotation en une seule requête |
| `backend/app/activities.py` | modifié | Auteurs |
| `backend/app/export_schema.py` | modifié | Réglages fixes : ne dépend plus de l'environnement |
| `backend/tests/test_auth.py` | nouveau | |
| `backend/tests/test_authors.py` | nouveau | |
| `backend/tests/test_interface.py` | nouveau | |
| `backend/tests/test_api_security.py` | modifié | |
| `backend/tests/test_organizations.py` | modifié | |
| `backend/tests/test_contacts.py` | modifié | |
| `backend/tests/test_deals.py` | modifié | |
| `backend/tests/test_deal_moves.py` | modifié | |
| `backend/tests/test_activities.py` | modifié | |
| `backend/tests/test_dashboard.py` | modifié | |
| `frontend/src/api/schema.d.ts` | généré | Par `npm run api-types` |

### C. Outillage

| Fichier | État | Changement |
|---|---|---|
| `package.json` | modifié | Commande `demo` |
| `frontend/vite.config.ts` | modifié | Vite ne sert plus que pour compiler et pour `dev:live` |
| `scripts/dev.mjs` | modifié | Un seul serveur, lecture de `.env` |
| `scripts/seed.mjs` | modifié | Lecture de `.env` |
| `scripts/demo.mjs` | nouveau | Base SQLite temporaire et faux serveur de connexion |
| `scripts/fake-auth.mjs` | nouveau | Faux Supabase Auth |
| `.env.example` | nouveau | Les trois noms, sans valeur réelle |
| `render.yaml` | nouveau | Phase 4 |
| `e2e/server.ts` | modifié | Un seul serveur, plus le faux serveur de connexion |
| `e2e/fixtures.ts` | modifié | Session par processus, `request` avec jeton, faux serveur admis |
| `e2e/helpers.ts` | modifié | `signIn`, `expectAccessible` partagé, dates de Paris |
| `e2e/persistence.spec.ts` | modifié | Le serveur arrêté ne sert plus la page |
| `e2e/pipeline.spec.ts` | modifié | `request` avec jeton au lieu de `page.request` |
| `e2e/quality.spec.ts` | modifié | Thème choisi par le stockage, sans passer par le bouton |
| `e2e/login.spec.ts` | nouveau | |
| `e2e/authors.spec.ts` | nouveau | |

### D. Socle de l'interface

| Fichier | État | Changement |
|---|---|---|
| `frontend/package.json` | modifié | `@supabase/auth-js` |
| `package-lock.json` | généré | |
| `frontend/src/auth/session.ts` | nouveau | Session, jeton, connexion, déconnexion |
| `frontend/src/auth/session.test.ts` | nouveau | |
| `frontend/src/auth/AuthGate.tsx` | nouveau | Écran de connexion ou application |
| `frontend/src/auth/AuthGate.test.tsx` | nouveau | |
| `frontend/src/auth/LoginPage.tsx` | nouveau | |
| `frontend/src/auth/LoginPage.test.tsx` | nouveau | |
| `frontend/src/api/client.ts` | modifié | Jeton dans chaque requête, 401 |
| `frontend/src/api/client.test.ts` | modifié | |
| `frontend/src/api/queries.ts` | modifié | `useMe` |
| `frontend/src/api/queries.test.tsx` | modifié | |
| `frontend/src/App.tsx` | modifié | `AuthGate`, puis barre du haut |
| `frontend/src/App.test.tsx` | modifié | |
| `frontend/src/components/TopBar.tsx` | nouveau | Phase 2 : la recherche ; phase 3 : le menu |
| `frontend/src/styles/index.css` | modifié | Imports des nouvelles feuilles, y compris celles de F et G |
| `frontend/src/styles/base.css` | modifié | Disposition, retrait du bouton de thème |
| `frontend/src/styles/login.css` | nouveau | |
| `frontend/src/styles/topbar.css` | nouveau | |

### E. Écrans existants

| Fichier | État | Changement |
|---|---|---|
| `frontend/src/lib/format.ts` | modifié | Aujourd'hui et l'heure à Paris |
| `frontend/src/lib/format.test.ts` | modifié | |
| `frontend/src/test/helpers.tsx` | modifié | `created_by` dans les enregistrements fictifs |
| `frontend/src/organizations/OrganizationPage.tsx` | modifié | « Ajouté par » |
| `frontend/src/organizations/OrganizationPage.test.tsx` | modifié | |
| `frontend/src/contacts/ContactPage.tsx` | modifié | « Ajouté par » |
| `frontend/src/contacts/ContactPage.test.tsx` | modifié | |
| `frontend/src/deals/DealPage.tsx` | modifié | « Ajouté par » |
| `frontend/src/deals/DealPage.test.tsx` | modifié | |
| `frontend/src/activities/Timeline.tsx` | modifié | Nom de l'auteur |
| `frontend/src/activities/Timeline.test.tsx` | modifié | |
| `frontend/src/dashboard/Dashboard.tsx` | modifié | Date de Paris |
| `frontend/src/dashboard/RecentActivity.tsx` | modifié | Nom de l'auteur |
| `frontend/src/dashboard/FollowUps.tsx` | modifié | Nom de l'auteur |
| `frontend/src/dashboard/Dashboard.test.tsx` | modifié | |
| `frontend/src/styles/timeline.css` | modifié | |
| `frontend/src/styles/dashboard.css` | modifié | |
| `frontend/src/deals/DealForm.test.tsx` | modifié | Durée : un test prend 1,4 s |
| `frontend/src/contacts/ContactsTable.test.tsx` | modifié | Durée |
| `frontend/src/pipeline/PipelineBoard.test.tsx` | modifié | Durée |

### F. Recherche

| Fichier | État | Changement |
|---|---|---|
| `frontend/src/search/GlobalSearch.tsx` | nouveau | Champ, résultats, clavier |
| `frontend/src/search/GlobalSearch.test.tsx` | nouveau | |
| `frontend/src/search/results.ts` | nouveau | Groupes, limite de cinq, totaux |
| `frontend/src/search/results.test.ts` | nouveau | |
| `frontend/src/styles/search.css` | nouveau | |
| `e2e/search.spec.ts` | nouveau | |

### G. Menu et thème

| Fichier | État | Changement |
|---|---|---|
| `frontend/index.html` | modifié | `system` lu avant le premier affichage |
| `frontend/src/main.tsx` | modifié | Suivi de l'appareil, même sur l'écran de connexion |
| `frontend/src/lib/theme.ts` | modifié | Clair, Sombre ou Système |
| `frontend/src/lib/theme.test.ts` | modifié | |
| `frontend/src/components/UserMenu.tsx` | nouveau | |
| `frontend/src/components/UserMenu.test.tsx` | nouveau | |
| `frontend/src/components/ThemeToggle.tsx` | supprimé | |
| `frontend/src/components/ThemeToggle.test.tsx` | supprimé | |
| `frontend/src/styles/user-menu.css` | nouveau | |
| `e2e/theme.spec.ts` | modifié | Phase 1 : le test sans stockage. Phase 3 : le reste |
| `e2e/user-menu.spec.ts` | nouveau | Menu et déconnexion |

### H. Documentation

| Fichier | État | Changement |
|---|---|---|
| `docs/STATUS.md` | modifié | Commandes, données, déploiement, essais faits |
| `docs/TECH_STACK.md` | modifié | Supabase, Render, nouvelles commandes |
| `.claude/agents/ui-check.md` | modifié | `npm run demo`, connexion, `accounts.md` et `search.md` |
| `docs/changes/multi-user/plan.md` | modifié | Écarts constatés |
| `docs/spec.md` | si besoin | Écarts constatés |
| `docs/specs/*.md` | si besoin | Écarts constatés |

Un agent qui s'écarte du plan ou de la spec le signale à H, qui met les documents à jour dans le même travail. La CI ne change pas. `data/accountable.db` n'est plus utilisé, ni modifié, ni supprimé.

## Ordre des travaux

### Accords entre les parties

Fixés avant de commencer, pour que les parties d'une phase avancent en même temps. Les changer demande l'accord des parties concernées.

| Fourni par | Accord | Utilisé par |
|---|---|---|
| A | `Settings` : `database_url`, `supabase_url`, `supabase_publishable_key`, `host`, `port`, `allowed_hosts`, `allowed_origins`, `interface` (dossier compilé, ou rien avec `dev:live`) | B |
| A | `migrate.prepare_database(database)`, appelé au démarrage | B |
| A | Fixtures `client` (connecté en marie.dupont@entreprise.example), `anonymous`, `client_as(email)` et `token(**claims)`. Les clés publiques sont fournies en remplaçant `PyJWKClient.fetch_data` | B |
| B | `insert_record(conn, table, values, author)` et `update_record(conn, table, id, values, author)` | A, dans `conftest.py` |
| B | Clés lues avec `PyJWKClient`, à `<SUPABASE_URL>/auth/v1/.well-known/jwks.json` | A, C |
| B | `GET /api/config` : `supabase_url`, `supabase_publishable_key`. `GET /api/me` : `name`, `initials`, `email`. `created_by` : le nom affiché | D, E |
| C | Variables : `DATABASE_URL`, `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `ACCOUNTABLE_API_PORT` (port de FastAPI), `ACCOUNTABLE_WEB_PORT`, `ACCOUNTABLE_DIST` | A |
| C | `signIn(page)` et `expectAccessible(page, …)` dans `e2e/helpers.ts` | F, G |
| D | `signOut()` dans `auth/session.ts`, `useMe()` dans `api/queries.ts` | G |
| F | `<GlobalSearch />`, sans propriété. Champ de rôle `combobox`, nommé « Recherche globale » : `searchbox` reste réservé aux tableaux, que les tests existants cherchent ainsi | D |
| G | `<UserMenu />`, sans propriété. La clé `accountable-theme` vaut `light`, `dark` ou `system` | C, D |

### Phase 1 : connexion et base de données (A, B, C, D, E, puis G pour un test)

A et B avancent ensemble, puis se vérifient ensemble : les tests de l'API ont besoin des deux. C, D et E avancent en même temps, sur la base des accords. B génère `schema.d.ts` dès que ses réponses sont prêtes, car E en a besoin pour les types.

**A. Base de données**

- Le backend ne lit que les variables d'environnement. S'il en manque une, il s'arrête avec un message qui la nomme, sans afficher de valeur. `seed` n'a besoin que de `DATABASE_URL`.
- Au démarrage, dans une seule transaction : verrou, migrations, puis données d'exemple si la base n'avait encore aucune migration. Une interruption n'enregistre rien.
- Sur Postgres, les numéros automatiques sont recalés après les données d'exemple, sinon le premier ajout échouerait.
- Sur Postgres, chaque écriture prend un verrou commun (`pg_advisory_xact_lock`, par `func` de SQLAlchemy), car cet ordinateur et Render peuvent écrire en même temps. Le verrou actuel reste pour SQLite.
- Connexion chiffrée obligatoire (`sslmode=require`), vérifiée avant usage, cinq au plus par serveur.
- La migration active Row Level Security, sans aucune règle, sur les quatre tables et `alembic_version`. Sans cela, la clé publiable ouvrirait les tables à tout visiteur par l'API de Supabase.
- `npm run seed` refuse toute base autre que SQLite, même avec `--yes`, avant de s'y connecter.

**B. API**

- Une dépendance commune protège toutes les routes, sauf `/api/health` et `/api/config`. Elle vérifie la signature (ES256 seulement), l'expiration, l'émetteur et le destinataire, puis exige un e-mail. Jeton absent ou refusé : 401. Clés de Supabase injoignables : 503.
- `created_by` et `updated_by` contiennent l'e-mail. Le nom affiché est calculé à la lecture.
- L'auteur d'un changement d'étape automatique est celui de la requête. Une simple renumérotation ne change pas `updated_by`.
- Une colonne du pipeline est renumérotée en une requête au lieu d'une par carte, car chaque requête traverse maintenant internet.
- FastAPI sert l'interface : `index.html` sans cache, `/assets` avec cache, 404 en JSON sous `/api`.
- Sur Render, le serveur écoute sur `0.0.0.0` et `PORT`, et accepte l'adresse donnée par `RENDER_EXTERNAL_HOSTNAME`. Ailleurs, il reste sur `127.0.0.1`.

**C. Outillage**

- Le faux serveur de connexion crée une clé ES256 à chaque démarrage, publie sa partie publique et accepte deux comptes fictifs. L'application n'a aucun contournement : seule `SUPABASE_URL` change. Il autorise les requêtes du navigateur venant d'un autre port (CORS).
- Seuls `scripts/dev.mjs` et `scripts/seed.mjs` lisent `.env`. Les tests imposent leurs propres valeurs.
- Playwright se connecte une fois par processus et réutilise la session. `login.spec.ts` part sans session.

**D. Socle de l'interface**

- `@supabase/auth-js` ouvre, garde et renouvelle la session. L'adresse et la clé viennent de `/api/config`, pour que la même compilation serve partout.
- Un 401 ramène à l'écran de connexion sans changer l'adresse. Un 503 affiche une erreur, sans déconnecter.
- La déconnexion ne concerne que cet appareil (`scope: 'local'`) et vide les données en mémoire.
- Le bouton de thème reste dans la barre latérale jusqu'à la phase 3.

**E. Écrans existants :** affichage des auteurs, dates de Paris et tests ramenés sous une seconde.

**G.** Le test « sans stockage » de `theme.spec.ts` se connecte par le formulaire, car il ne peut plus réutiliser de session.

**Fin de phase :** `npm run check` complet, puis un commit. Le hook de commit vérifie les types de tout le dépôt : la phase 1 se commite donc en une fois. Ensuite, premier essai sur Supabase, après ce que vous devez faire ci-dessous et **avec votre accord**, car il crée les tables et les données d'exemple dans la base partagée. L'essai a lieu dès cette phase pour connaître tôt les temps de réponse.

### Phase 2 : recherche (F, puis D)

1. F construit le champ. La recherche se fait dans le navigateur, avec `matches` (`lib/search.ts`) et les listes de l'API, chargées quand le champ prend le focus. Le résultat est ainsi le même sur SQLite et Postgres, sans nouvelle route.
2. D crée `TopBar.tsx` avec la recherche à gauche, et importe `search.css`.
3. `npm run check`, puis un commit.

### Phase 3 : menu utilisateur (G, puis D)

1. G construit le menu avec Radix et le thème à trois choix. Les choix déjà mémorisés restent valables. Sans choix, le thème est clair.
2. D ajoute le menu à droite de la barre du haut, importe `user-menu.css` et retire le bouton de thème de la barre latérale.
3. G supprime `ThemeToggle.tsx` et son test, que plus rien n'utilise.
4. `npm run check`, puis un commit.

### Phase 4 : déploiement et documentation (C, puis H)

1. C écrit `render.yaml`. Ses commandes sont essayées sur cet ordinateur avec votre `.env`.
2. H met à jour la documentation, après comparaison de `git diff main --stat` et `git status --short` avec les listes ci-dessus.
3. `ui-check` sur `npm run demo`, `npm run check`, puis un commit.

### Ce que vous devez faire

Je ne lis pas `.env` et je n'ai pas à connaître vos mots de passe.

1. **Avant la fin de la phase 1, dans Supabase :** désactiver les inscriptions (« Allow new users to sign up ») et ajouter les personnes, avec un e-mail déjà confirmé.
2. **Avant la fin de la phase 1, dans `.env` :** `DATABASE_URL` (Connect, puis **Session pooler**, port 5432), `SUPABASE_URL` et `SUPABASE_PUBLISHABLE_KEY`.
3. **À l'étape Deploy, dans Render :** créer le service à partir de `render.yaml`, choisir la région la plus proche de celle de Supabase et saisir les trois réglages.

## Risques

| Risque | Parade |
|---|---|
| **Inscriptions ouvertes.** Par défaut, Supabase laisse quiconque a la clé publiable créer un compte, donc lire toutes les données | Les désactiver dans le tableau de bord. L'essai sur Supabase vérifie qu'une inscription est refusée |
| **Tables ouvertes par l'API de Supabase** | Row Level Security dans la première migration, vérifiée par pytest et sur Supabase |
| **Vraies données touchées par un test** | `.env` n'est lu que par deux scripts. Tests lancés aussi avec des réglages injoignables. `seed` refuse Postgres |
| **Lenteur avec Supabase :** chaque requête traverse internet | Temps mesurés à la fin de la phase 1. Au-delà d'une seconde, réduire le nombre de requêtes avant la phase 2 |
| **Différences entre SQLite et Postgres,** que les tests ne voient pas : numéros automatiques, sommes renvoyées en `Decimal`, étapes en `StrEnum` | SQL de la migration vérifié pour Postgres, et essai de chaque type d'écriture sur Supabase |
| **Liens non vérifiés sur SQLite :** `PRAGMA foreign_keys` n'a aucun effet dans une transaction, et `autocommit=False`, utile aux migrations, en ouvre une dès la connexion | Exécuter le `PRAGMA` hors transaction. Les tests de contraintes existants le vérifient |
| **Phase 1 longue et sans contrôle complet avant la fin** | Accords fixés d'avance. Chaque partie lance ses propres tests, puis A et B se vérifient avant C, D et E |
| **Deux agents sur un même fichier** | Un seul propriétaire par fichier. Les fichiers générés en ont un aussi : A pour `uv.lock`, B pour `schema.d.ts`, D pour `package-lock.json` |
| **Contrôle de Render refusé :** son contrôle de santé pourrait utiliser un hôte que l'API refuse | À vérifier au premier déploiement. Au besoin, admettre cet hôte sans ouvrir les autres |
| **Mémoire de Render :** la compilation s'y fait aussi, sur un forfait limité | À surveiller au premier déploiement |
| **Render n'accepte que l'IPv4,** et la connexion directe de Supabase est en IPv6 | Adresse Session pooler, rappelée dans `.env.example` |

**Nouvelles dépendances.** L'intent demande de les justifier :

| Paquet | Pourquoi |
|---|---|
| `psycopg[binary]` | Pilote Postgres de SQLAlchemy |
| `alembic` | Migrations, l'outil de SQLAlchemy |
| `pyjwt[crypto]` | Vérifier une signature ES256 ne s'écrit pas à la main |
| `@supabase/auth-js` | Renouvellement de la session et accord entre onglets, sans le reste de `supabase-js` |
| `tzdata` | Sous Windows seulement, où Python n'a pas les fuseaux horaires |

## Preuves

### Tests unitaires, backend (pytest)

| Fichier | Partie | Ce qu'il prouve |
|---|---|---|
| `test_config.py` | A | Réglage manquant nommé, sans valeur affichée ; écoute locale ou Render |
| `test_migrations.py` | A | Base créée avec les données d'exemple ; interruption sans effet ; base vidée qui reste vide ; second démarrage sans effet ; schéma migré identique à `schema.py` ; SQL Postgres avec `BIGINT` et Row Level Security sur chaque table |
| `test_clock.py` | A | Heure de Paris en été, en hiver et autour de minuit, avec un serveur en UTC |
| `test_database.py` | A | Contraintes, liens et persistance ; `seed` refuse Postgres, même avec `--yes`, sans tentative de connexion |
| `test_sample_data.py` | A | Auteur « Données d'exemple » partout |
| `test_validation.py` | A | Caractère nul refusé avec 422 |
| `test_auth.py` | B | Toutes les routes déclarées, donc aussi les futures, refusent l'accès sans jeton, sauf `/api/health` et `/api/config`. Jeton expiré, mal signé, d'un autre algorithme, émetteur ou destinataire, ou sans e-mail : 401. Clés injoignables : 503. Noms et initiales, dont `+`, tirets et mot unique |
| `test_authors.py` | B | Deux comptes, l'un ajoute et l'autre modifie : `created_by` ne change pas, `updated_by` suit. Auteur du changement d'étape. Renumérotation sans effet sur `updated_by`. Auteur envoyé dans la requête : refusé |
| `test_interface.py` | B | Adresse d'une page, fichier, cache, 404 en JSON sous `/api`, aucun accès hors du dossier |
| `test_api_security.py` | B | Hôte et origine de Render admis, les autres refusés ; schéma OpenAPI non publié |
| `test_deal_moves.py` | B | Mêmes places qu'avant, avec une seule requête de renumérotation |
| Autres tests de l'API | B | Mêmes résultats qu'avant, une fois connecté, avec `created_by` |

### Tests unitaires, frontend (Vitest)

| Fichier | Partie | Ce qu'il prouve |
|---|---|---|
| `auth/session.test.ts` | D | Jeton fourni, renouvelé, vidé à la déconnexion ; les trois messages d'erreur |
| `auth/AuthGate.test.tsx` | D | Écran de connexion sans session, adresse conservée, données vidées à la déconnexion |
| `auth/LoginPage.test.tsx` | D | Champs nommés, e-mail conservé après une erreur, pas de double envoi |
| `api/client.test.ts` | D | Jeton dans chaque requête ; 401 ramène à la connexion, 503 non |
| `api/queries.test.tsx` | D | `useMe`, et rechargement inchangé |
| `App.test.tsx` | D | Sections et titres une fois connecté ; recherche et menu sur chaque page |
| `lib/format.test.ts` | E | Dates et heures de Paris, avec un appareil dans un autre fuseau |
| Pages, `Timeline.test.tsx`, `Dashboard.test.tsx` | E | Auteur affiché aux endroits prévus |
| `search/results.test.ts` | F | « helene » trouve « Hélène » ; nom seulement ; cinq par groupe et total ; groupe vide absent |
| `search/GlobalSearch.test.tsx` | F | Flèches, Entrée, Échap, clic ; chargement, « Aucun résultat », serveur injoignable |
| `lib/theme.test.ts` | G | Trois choix, clair par défaut, anciens choix conservés, appareil suivi en direct, stockage indisponible |
| `components/UserMenu.test.tsx` | G | Nom, e-mail, initiales, coche du thème choisi, déconnexion |

Chaque test unitaire prend moins d'une seconde sur cet ordinateur : durées relevées avec `pytest --durations=10` et le rapport détaillé de Vitest. Ce n'est pas imposé en CI, où la machine est plus lente.

### Tests de bout en bout (Playwright)

| Fichier | Partie | Ce qu'il prouve |
|---|---|---|
| `login.spec.ts` | C | Chaque écran de la spec (2.6) sans session ; mauvais mot de passe ; connexion puis page demandée ; session conservée après un rafraîchissement ; session refusée ; accessibilité dans les deux modes |
| `authors.spec.ts` | C | Un ajout montre son auteur sur chaque type de page, la chronologie, l'activité récente et les relances ; un second compte modifie sans changer ce nom |
| `search.spec.ts` | F | Une organisation, un contact et une affaire trouvés par une partie du nom, avec et sans accents ; parcours au clavier ; accessibilité des résultats dans les deux modes |
| `user-menu.spec.ts` | G | Menu au clavier ; déconnexion, puis Retour sans donnée visible ; accessibilité dans les deux modes |
| `theme.spec.ts` | G | Choix conservé, y compris après une déconnexion ; Système suivi en direct et avant le premier affichage ; graphiques, fenêtres et champs qui suivent |
| `persistence.spec.ts` | C | Données et session conservées après un redémarrage ; serveur arrêté signalé |
| `quality.spec.ts` | C | Moins d'une seconde par écran, aucun débordement à 1280 et 1024 px, accessibilité |
| Parcours existants | C | Tout fonctionne comme avant, une fois connecté |

Tout test échoue sur une requête hors de l'application et du faux serveur de connexion.

### Critères de réussite de l'intent

| Critère | Preuve |
|---|---|
| 1. `npm run check` sans Supabase | Lancé sans les trois réglages, puis avec des valeurs injoignables |
| 2. Accès refusé sans connexion | `test_auth.py`, `login.spec.ts`, puis tous les parcours existants |
| 3. Auteurs | `test_authors.py`, `authors.spec.ts` |
| 4. Recherche | `results.test.ts`, `search.spec.ts` |
| 5. Thème | `theme.test.ts`, `theme.spec.ts` |
| 6. Comme sur Render | Essai manuel : commandes de `render.yaml` sur cet ordinateur, puis connexion par vous dans le navigateur |
| 7. `seed` refusé sur Postgres | `test_database.py` |

**Essai manuel sur Supabase,** à la fin de la phase 1 : création, modification, déplacement et suppression d'enregistrements d'essai, valeur maximale, tables fermées à la clé publiable, inscription refusée et temps d'affichage de chaque écran. Les enregistrements d'essai sont supprimés ensuite, et les résultats notés dans `docs/STATUS.md`.
