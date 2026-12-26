# Pipeline

Fait partie de la spécification d'Accountable. Résumé et index : `docs/spec.md`. Voir aussi : `deals.md` pour les étapes et leurs changements, `data.md` et `api.md`.

## 1.6 Pipeline

- Six colonnes, dans l'ordre des étapes, chacune avec son nom, son nombre d'affaires, sa valeur totale et son chiffre d'affaires attendu.
- En haut, la valeur totale et le chiffre d'affaires attendu des affaires ouvertes seulement.
- Une carte montre le nom, l'organisation, la valeur, la probabilité, la date et, le cas échéant, le retard. Un clic ouvre l'affaire.
- Une carte se dépose n'importe où dans une colonne, même vide, et y reste après un rafraîchissement. La déplacer dans sa propre colonne ne change que sa place.
- Les totaux changent dès le dépôt. Si l'enregistrement échoue, la carte et les totaux reviennent à leur état précédent, avec un message.
- Un bouton dans chaque colonne ouvre le formulaire avec l'étape déjà choisie. La nouvelle affaire se place en haut de la colonne.
- Le déplacement est aussi possible au clavier, par la poignée de la carte : Espace pour la prendre et la déposer, les flèches pour la déplacer, Échap pour annuler. Les lecteurs d'écran l'annoncent.
