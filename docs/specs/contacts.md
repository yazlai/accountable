# Contacts

Fait partie de la spécification d'Accountable. Résumé et index : `docs/spec.md`. Voir aussi : `accounts.md` pour les auteurs, `common.md` pour les tableaux, la saisie et la suppression, `data.md` et `api.md`.

## 1.4 Contacts

- **Champs :** nom, e-mail, téléphone, intitulé de poste, organisation, statut (Prospect par défaut, Qualifié ou Client).
- **Tableau :** nom, organisation, poste, e-mail, téléphone, statut. Recherche sur le nom, l'organisation, le poste, l'e-mail et le téléphone. Tri initial par nom.
- **Filtre :** Tous, Prospects, Qualifiés, Clients. Il se combine avec la recherche.
- **Page :** les champs, l'auteur de l'ajout (1.9), l'organisation, les affaires dont il est le contact principal, et la chronologie. Celle-ci réunit ses activités et celles de ces affaires, avec le nom de l'affaire. Un bouton ajoute une affaire, le contact et son organisation déjà choisis.
