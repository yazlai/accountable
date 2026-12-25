# Améliorer le harness

À exécuter à l'étape Deploy, après les corrections de la revue et avant la fusion.

1. Regarde ce qui s'est mal passé sur ce changement : les constats de la revue, ce que la personne a corrigé et ce que les contrôles ont détecté. Sources : la conversation, `git log main..HEAD` et les écarts entre `plan.md` et `git diff main --stat`. Si une source manque, comme une revue faite dans une autre session, demande-la à la personne.
2. Compare ces erreurs à la liste « Vues une fois » ci-dessous. Note-y une erreur nouvelle. Pour une erreur qui s'est produite deux fois, retire-la de la liste et ajoute la correction à AGENTS.md ou à docs/REVIEW.md, ou suggère une modification de docs/STANDARDS.md que la personne fera elle-même. Si un outil peut la détecter, ajoute-la plutôt aux contrôles.
3. Retire tout ce qui est périmé dans AGENTS.md, `docs/` (sauf `docs/changes/`), les hooks et les contrôles. Vérifie dans le code avant de retirer.
4. Améliore ce fichier, pour que le prochain passage produise un meilleur changement. Garde cette étape en dernier.

## Vues une fois

- `dark-mode` : le mode clair a été comparé à des images de référence gardées hors du dépôt. La revue n'a pas pu vérifier ce résultat.
