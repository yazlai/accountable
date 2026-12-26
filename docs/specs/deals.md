# Affaires

Fait partie de la spécification d'Accountable. Résumé et index : `docs/spec.md`. Voir aussi : `accounts.md` pour les auteurs, `common.md` pour les tableaux, la saisie et la suppression, `pipeline.md`, `data.md` et `api.md`.

## 1.5 Affaires

- **Champs :** nom, organisation, contact principal, étape, valeur, probabilité, date de conclusion. La date s'appelle « Conclusion prévue » pour une affaire ouverte et « Conclue le » pour une affaire conclue.
- **Tableau :** nom, organisation, étape, valeur, probabilité, date de conclusion. Recherche sur le nom, l'organisation, le contact et l'étape. Tri initial par date de conclusion.
- **Page :** les champs, l'auteur de l'ajout (1.9), des liens vers l'organisation et le contact, et la chronologie.
- **Choix du contact :** les contacts de l'organisation choisie sont proposés en premier. Si l'organisation est vide, choisir un contact remplit la sienne. Le contact principal peut toutefois appartenir à une autre organisation que celle de l'affaire.

**Étapes**

| Étape | Probabilité habituelle | État |
|---|---|---|
| Nouvelle | 10 % | Ouverte |
| Qualifiée | 20 % | Ouverte |
| Proposition | 40 % | Ouverte |
| Négociation | 60 % | Ouverte |
| Gagnée | 100 % | Conclue |
| Perdue | 0 % | Conclue |

**Changement d'étape**, depuis le formulaire ou le pipeline :

1. La probabilité devient celle de la nouvelle étape. Dans le formulaire, elle peut ensuite être corrigée avant d'enregistrer, sauf pour une affaire conclue. Une probabilité saisie à la main est conservée jusqu'au prochain changement d'étape.
2. Un passage à Gagnée ou Perdue fixe la date de conclusion à aujourd'hui. Elle reste modifiable, mais elle est obligatoire et ne peut pas être dans le futur, sinon l'affaire manquerait dans les graphiques.
3. Une entrée « Passée de Proposition à Négociation » s'ajoute à la chronologie, au nom de la personne qui a changé l'étape.
4. Depuis le formulaire, l'affaire se place en haut de sa nouvelle colonne.
5. Une affaire rouverte garde sa date de conclusion, et un message propose « Modifier la date ». L'ancienne date prévue n'est pas mémorisée. Si la date gardée est passée, l'affaire s'affiche aussitôt « En retard ».

Une affaire créée directement à une étape prend la probabilité de cette étape et, si elle est conclue, la date du jour. Sa création n'ajoute aucune entrée à la chronologie.

**Retard.** Une affaire est en retard à partir du lendemain de sa date prévue. Une affaire ouverte sans date n'est jamais en retard. Une affaire en retard porte l'indication « En retard », avec une icône, dans le tableau, sur sa page et sur sa carte.
