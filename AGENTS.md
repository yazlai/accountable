# Accountable

NOTE : ce dépôt fait partie d'un cours d'Ed Donner. Si l'étudiant a besoin d'aide, lisez `course/for_agents/`

## Où trouver les choses

- `docs/spec.md` : le résumé de l'ensemble du produit tel qu'il existe aujourd'hui, avec l'index des domaines. À lire en premier
- `docs/specs/` : le détail, un fichier par domaine, comme `docs/specs/deals.md`. Après `docs/spec.md`, ne lisez que les fichiers des domaines que touche le changement en cours
- `docs/TECH_STACK.md` : la pile technique
- `docs/STANDARDS.md` : comment le code est écrit dans ce dépôt. À lire avant d'écrire ou de modifier du code
- `docs/STATUS.md` : ce qui est fait jusqu'ici

## Changements

Chaque changement a un dossier, `docs/changes/<nom de la branche>/`, avec son `intent.md` (à quoi sert le changement) et son `plan.md` (comment il est construit). Ne lisez que le dossier du changement en cours, celui qui porte le nom de la branche actuelle. Les autres sont de l'historique : ne les lisez pas.

`docs/spec.md` et les fichiers de `docs/specs/` font autorité sur ce que fait le produit. Chaque changement met à jour, dans le même changement, les fichiers de domaine qu'il affecte, ainsi que `docs/spec.md` si le résumé ou l'index n'est plus exact.

Si le code s'écarte du plan ou ajoute un comportement visible, même petit, mettez à jour `plan.md` et les fichiers de la spec concernés dans le même travail. Avant de terminer l'étape Build, comparez `git diff main --stat` et `git status --short`, qui montre aussi les fichiers non suivis, à la liste des fichiers du plan.

Mettez à jour `docs/STATUS.md` quand vous terminez un travail

À l'étape Deploy, après les corrections de la revue et avant la fusion, suivez `docs/IMPROVE.md`

## Contrôles et tests

Lancez `npm run check` depuis la racine du dépôt avant de terminer un travail. Cette commande lance tout et se termine par une erreur si l'un des contrôles échoue :

- frontend : Prettier, ESLint (TypeScript, Hooks React, accessibilité) et `tsc`
- backend : `ruff format`, `ruff check` et `ty`
- complexité cyclomatique de 15 au plus par fonction, des deux côtés
- gitleaks, sur l'historique git et les fichiers présents
- `npm test` : contrôle des types de l'API, TypeScript, pytest (`backend/tests/`), Vitest (`frontend/src/`) et les tests de bout en bout Playwright (`e2e/`), avec une couverture d'au moins 80 % pour les tests unitaires de chaque côté

Pendant le travail, `npm run check:quick` fait de même sans les tests de bout en bout, et `npm run format` corrige le formatage.

Exception : ne lancez pas `npm run check` si le travail ne modifie que de la documentation (fichiers `.md`).

Les tests démarrent leurs propres serveurs avec une base de données temporaire : rien d'autre n'a besoin de tourner, et `data/accountable.db` n'est jamais touché. Corrigez les échecs à leur cause : ne sautez pas de tests, n'assouplissez pas leurs limites et n'affaiblissez aucune règle. Si une règle ne convient pas au projet, demandez d'abord.
