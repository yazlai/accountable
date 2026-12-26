# Architecture, code et commandes

Fait partie de la spécification d'Accountable. Résumé et index : `docs/spec.md`. Voir aussi : `docs/TECH_STACK.md` pour la pile technique.

## 2.2 Architecture

```
Navigateur  →  Vite, port 5173 (React)  →  /api  →  FastAPI, port 8000  →  SQLite
```

- Vite sert l'interface compilée, ou le code en cours avec `npm run dev:live`.
- Vite transmet les appels `/api` au backend : le navigateur ne connaît qu'une adresse.
- Le backend détient les règles métier : probabilités, dates de conclusion, historique, retards et calculs du tableau de bord.
- Le frontend affiche, trie et cherche. Il calcule aussi les totaux du pipeline, pour qu'ils changent dès le dépôt d'une carte.
- Le mode clair ou sombre est un réglage d'affichage, gardé dans le stockage local du navigateur. Il ne passe ni par l'API ni par la base. Si ce stockage est indisponible, l'application démarre en mode clair et le bouton fonctionne quand même.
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
| Lancement des deux serveurs | concurrently |
| Types de l'API | openapi-typescript |
| Contrôle des contrastes et de l'accessibilité | axe, dans Playwright |

La recherche et le tri se font dans le navigateur : les volumes sont faibles, et les accents y sont mieux gérés que dans SQLite.

## 2.3 Organisation du code

```
package.json            commandes npm
pyproject.toml, uv.lock
scripts/                installation, lancement, tests, données d'exemple, types de l'API
backend/                API, règles métier, base, données d'exemple, tests
frontend/               application React, tests
e2e/                    tests Playwright
data/accountable.db     données de l'utilisateur, hors de git
```

## 2.7 Commandes

| Commande | Effet |
|---|---|
| `npm run dev` | Installe ce qui manque, compile l'interface, démarre l'application et affiche l'adresse à ouvrir |
| `npm run dev:live` | Pour développer : la page suit chaque changement du code |
| `npm test` | Lance tous les tests |
| `npm run api-types` | Régénère les types du frontend, après un changement de l'API |
| `npm run seed` | Demande de taper « oui », puis remet les données d'exemple. `npm run seed -- --yes` évite la question |

- **Prérequis :** Node.js 24 ou plus, et uv, qui installe Python 3.12. S'il manque uv ou si un port est occupé, un message en français dit quoi faire.
- **Internet** n'est nécessaire qu'à la première installation, puis quand les dépendances changent.
- **Réglages :** les variables `ACCOUNTABLE_WEB_PORT` (5173), `ACCOUNTABLE_API_PORT` (8000) et `ACCOUNTABLE_DB` (`data/accountable.db`) changent les ports et l'emplacement de la base.
- Les données d'exemple ne sont ajoutées qu'à la création de la base. Une base que l'utilisateur a vidée reste vide.
- La réinitialisation fonctionne même si l'application tourne. Il suffit alors de rafraîchir la page.
