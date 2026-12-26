# Activités et relances

Fait partie de la spécification d'Accountable. Résumé et index : `docs/spec.md`. Voir aussi : `common.md` pour la saisie et la suppression, `data.md` et `api.md`.

## 1.7 Activités et relances

- **Champs :** type (Note, Appel ou E-mail), description, date et heure, date de relance facultative, faite ou non.
- Elles s'ajoutent depuis la page d'un contact ou d'une affaire, et se modifient ou se suppriment dans la chronologie.
- Une activité est rattachée à un contact ou à une affaire, jamais aux deux.
- Chaque changement d'étape d'une affaire crée une entrée automatique. Elle ne peut être ni modifiée ni supprimée, sauf avec son affaire.
- Une relance prévue aujourd'hui est à venir. Elle est en retard à partir du lendemain.
- La chronologie va de la plus récente à la plus ancienne.
- « Faite » n'existe que s'il y a une date de relance. Retirer la date retire aussi cette indication.
- Marquer une relance comme faite la retire du tableau de bord. Elle reste dans la chronologie, où l'on peut annuler ce choix.
