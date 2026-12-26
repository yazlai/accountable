# Tableau de bord

Fait partie de la spécification d'Accountable. Résumé et index : `docs/spec.md`. Voir aussi : `accounts.md` pour les auteurs, `activities.md` pour les relances, `api.md` pour le contenu de la réponse.

## 1.2 Tableau de bord

C'est la page d'accueil. Un bouton « Nouvelle affaire » ouvre le formulaire. La période des graphiques couvre le mois en cours et les cinq précédents.

| Élément | Contenu |
|---|---|
| Quatre chiffres clés | Chiffre d'affaires gagné ce mois-ci ; affaires gagnées ce mois-ci ; valeur du pipeline ouvert ; chiffre d'affaires attendu |
| Graphique en courbes | Chiffre d'affaires gagné par mois |
| Graphique en barres | Nombre d'affaires gagnées par mois |
| Entonnoir | Valeur ayant atteint chaque étape, de Nouvelle à Gagnée, et sa part de la première |
| Relances | Toutes les relances non faites de l'équipe, avec leur auteur, par date, donc en retard d'abord, avec le nombre en retard. Une case les marque comme faites. Au-delà de huit, un bouton « Tout afficher » |
| Activité récente | Les dix dernières activités passées, changements d'étape compris, avec leur auteur et un lien vers le contact ou l'affaire |

**Calculs**

- *Gagné par mois :* affaires à l'étape Gagnée, classées selon le mois de leur date de conclusion. Un mois sans vente affiche 0.
- *Pipeline ouvert :* somme des valeurs des affaires Nouvelle, Qualifiée, Proposition et Négociation.
- *Chiffre d'affaires attendu :* somme de valeur × probabilité pour ces mêmes affaires.
- *Entonnoir :* une affaire compte pour son étape et toutes les précédentes. Une affaire Gagnée compte partout. Une affaire Perdue compte jusqu'à l'étape d'où elle a été perdue. Sont prises en compte les affaires ouvertes et celles conclues pendant la période.
