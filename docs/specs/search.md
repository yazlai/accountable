# Recherche globale

Fait partie de la spécification d'Accountable. Résumé et index : `docs/spec.md`. Voir aussi : `common.md` pour la recherche dans les tableaux et la barre du haut, `design.md` pour l'apparence.

## 1.10 Recherche globale

Un champ de recherche, à gauche de la barre du haut, trouve une organisation, un contact ou une affaire depuis n'importe quelle page.

- La recherche porte sur le nom seulement. Elle suit la règle des tableaux (1.1) : pendant la frappe, sans tenir compte des majuscules ni des accents, et chaque mot tapé doit se trouver dans le nom. « helene » trouve « Hélène ».
- Les résultats sont groupés : Organisations, Contacts, Affaires. Chaque groupe en montre cinq au plus, avec le nombre total s'il y en a davantage. Un groupe sans résultat n'apparaît pas.
- Un contact ou une affaire montre aussi son organisation, pour distinguer deux noms identiques.
- Un clic sur un résultat ouvre la page de l'enregistrement et ferme les résultats.
- Au clavier : les flèches parcourent les résultats, Entrée ouvre celui qui est choisi et Échap ferme la liste. Les lecteurs d'écran annoncent le champ et les résultats.
- Le chargement, l'absence de résultat (« Aucun résultat ») et un serveur injoignable sont signalés sous le champ.
