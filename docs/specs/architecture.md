# Architecture, code et commandes

Fait partie de la spécification d'Accountable. Résumé et index : `docs/spec.md`. Voir aussi : `docs/TECH_STACK.md` pour la pile technique.

## 2.2 Architecture

```
Navigateur (React)  →  FastAPI : interface compilée et /api  →  Postgres sur Supabase
        ↓                         ↓
   Supabase Auth           clés publiques de Supabase Auth
```

- Un seul serveur, FastAPI, sert l'interface compilée et l'API, sur Render comme avec `npm run dev` et dans les tests de bout en bout.
- Une adresse hors de `/api` sans fichier correspondant renvoie `index.html`, pour que chaque page garde son adresse. Une adresse inconnue sous `/api` renvoie une erreur 404 en JSON.
- `index.html` n'est pas mis en cache. Les fichiers de `/assets` le sont, car leur nom change avec leur contenu.
- Avec `npm run dev:live` seulement, Vite sert le code en cours et transmet les appels `/api` au backend.
- Le navigateur se connecte auprès de Supabase Auth et n'en détient que la clé publiable. Il ne lit ni n'écrit jamais les données directement dans Supabase : tout passe par l'API.
- Le backend détient les règles métier : probabilités, dates de conclusion, historique, retards, calculs du tableau de bord, auteurs, noms affichés et initiales.
- Le frontend affiche, trie et cherche. Il calcule aussi les totaux du pipeline, pour qu'ils changent dès le dépôt d'une carte. La recherche globale utilise les listes de l'API, chargées quand le champ prend le focus, et la même fonction que les tableaux.
- Le thème est un réglage d'affichage, gardé dans le stockage local du navigateur. Il ne passe ni par l'API ni par la base. Si ce stockage est indisponible, l'application démarre en mode clair et le choix du menu fonctionne quand même.
- Le code est en anglais (`deals`, `stage`). Les textes visibles sont en français.

**Bibliothèques**

| Besoin | Choix |
|---|---|
| Pages et adresses | React Router |
| Données du serveur | TanStack Query |
| Tableaux | TanStack Table |
| Formulaires | React Hook Form |
| Glisser-déposer | dnd-kit |
| Graphiques | Recharts |
| Fenêtres, menus, listes | Radix UI |
| Messages temporaires | Sonner |
| Icônes | Lucide |
| Backend | FastAPI, Pydantic, SQLAlchemy Core |
| Accès à Postgres | psycopg |
| Migrations de la base | Alembic |
| Session dans le navigateur | `@supabase/auth-js` |
| Vérification des jetons | PyJWT |
| Lancement des deux serveurs de `npm run dev:live` | concurrently |
| Types de l'API | openapi-typescript |
| Contrôle des contrastes et de l'accessibilité | axe, dans Playwright |

La recherche et le tri se font dans le navigateur : les volumes sont faibles, et les accents y sont traités de la même façon, que la base soit SQLite ou Postgres.

## 2.3 Organisation du code

```
package.json            commandes npm
pyproject.toml, uv.lock
render.yaml             déploiement sur Render
.env.example            noms des réglages, sans valeur réelle
scripts/                installation, lancement, tests, démonstration, données d'exemple, types de l'API
backend/                API, règles métier, base, migrations, données d'exemple, tests
frontend/               application React, tests
e2e/                    tests Playwright
.env                    réglages de cet ordinateur, hors de git
```

## 2.7 Commandes

| Commande | Effet |
|---|---|
| `npm run dev` | Installe ce qui manque, compile l'interface, démarre l'application et affiche l'adresse à ouvrir |
| `npm run dev:live` | Pour développer : la page suit chaque changement du code |
| `npm run demo` | Démarre l'application sur une base SQLite temporaire, avec un faux serveur de connexion, et affiche le compte de test. Ne touche jamais à Supabase |
| `npm test` | Lance tous les tests |
| `npm run api-types` | Régénère les types du frontend, après un changement de l'API |
| `npm run seed` | Sur une base SQLite seulement : demande de taper « oui », puis remet les données d'exemple. `npm run seed -- --yes` évite la question. Refuse d'agir sur Postgres, même avec `--yes`, sans s'y connecter |

- **Prérequis :** Node.js 24 ou plus, et uv, qui installe Python 3.12. S'il manque uv ou si un port est occupé, un message en français dit quoi faire.
- **Internet** est nécessaire pour utiliser l'application avec Supabase, à la première installation et quand les dépendances changent. Une fois l'installation faite, les tests et `npm run demo` s'en passent.
- **Réglages de Supabase :** `DATABASE_URL`, `SUPABASE_URL` et `SUPABASE_PUBLISHABLE_KEY`, écrits dans `.env` sur cet ordinateur et saisis dans Render en ligne. S'il en manque un, l'application s'arrête avec un message en français qui le nomme, sans afficher aucune valeur.
- **Lecture de `.env` :** seuls `npm run dev`, `npm run dev:live` et `npm run seed` le lisent. Les tests, les contrôles et la génération des types ne le lisent jamais.
- **Ports :** `ACCOUNTABLE_WEB_PORT` (5173) change celui de l'application, et `ACCOUNTABLE_API_PORT` (8000) celui de l'API avec `npm run dev:live`.
- Les données d'exemple ne sont ajoutées qu'à la création de la base. Une base que l'utilisateur a vidée reste vide.
- La réinitialisation fonctionne même si l'application tourne. Il suffit alors de rafraîchir la page.

## 2.10 Déploiement

- L'application est déployée sur le forfait gratuit de Render, sous la forme d'un seul service web, à son adresse `onrender.com`.
- `render.yaml` décrit le service. Les trois réglages de Supabase se saisissent dans Render et ne sont pas écrits dans ce fichier.
- Les migrations s'exécutent au démarrage (2.4).
- Le serveur écoute sur `0.0.0.0` et le port `PORT` fourni par Render. Ailleurs, il n'écoute que sur `127.0.0.1`.
- Cet ordinateur et Render utilisent la même base Supabase, par la connexion « Session pooler », car Render n'accepte que l'IPv4.
