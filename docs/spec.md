# Spécification d'Accountable

Ce document résume Accountable tel qu'il existe aujourd'hui : le problème auquel il répond, ce qu'il est et ses limites. Le détail se trouve dans un fichier par domaine, dans `docs/specs/` : ce que fait le produit (partie 1) et comment il est conçu (partie 2). L'index est à la fin.

L'ensemble, ce document et les fichiers de `docs/specs/`, est la référence du produit. Tout changement du produit met à jour les fichiers concernés, et le code ne fait rien qui n'y soit décrit.

La pile technique est détaillée dans `docs/TECH_STACK.md`, et la charte graphique dans la compétence `brand` (`.claude/skills/brand/SKILL.md`). Des commentaires du code renvoient aux numéros de section, par exemple « spec 1.5 » : ne les changez pas. L'index dit dans quel fichier se trouve chaque section.

## Problème

Une petite entreprise suit ses clients et ses ventes dans des tableurs, des boîtes mail et la tête des gens. Personne ne peut voir d'un coup d'œil avec quelles entreprises nous travaillons, qui sont nos contacts, ce qu'il y a dans le pipeline commercial, ce qui s'est passé en dernier avec un client ou ce qu'il faut faire ensuite.

## Produit

Accountable est un CRM commercial complet pour une petite équipe, qui l'utilise tous les jours sur le web. Chacun se connecte et travaille sur les mêmes données. Il doit paraître soigné, moderne et professionnel, et être un plaisir à utiliser. Il est appelé à devenir un système de gestion d'entreprise complet, ERP compris.

Il gère quatre types d'enregistrement :

- **Organisation :** une entreprise avec laquelle nous travaillons. Elle a plusieurs contacts et plusieurs affaires.
- **Contact :** une personne avec qui nous traitons. Un prospect est un contact ayant le statut Prospect ; il n'y a pas de liste de prospects séparée.
- **Affaire :** une vente potentielle, avec son étape, sa valeur et sa probabilité de conclusion.
- **Activité :** une note, un appel ou un e-mail lié à un contact ou à une affaire, avec une relance facultative.

Chaque enregistrement montre qui l'a ajouté. Un champ de recherche, présent sur chaque page, trouve une organisation, un contact ou une affaire par son nom.

### Hors du produit

- Rôles et permissions : toute personne connectée peut tout faire.
- Page d'inscription, connexion avec Google, liens magiques, réinitialisation du mot de passe. Les comptes se gèrent dans le tableau de bord de Supabase.
- Historique complet de qui a fait quoi. L'auteur de la dernière modification est enregistré, sans être montré.
- Reprise des données de l'ancien fichier local `data/accountable.db`.
- Mise en page pour téléphones.
- Fonctionnalités d'IA.
- Intégrations e-mail, agenda ou téléphone.
- Devises autres que l'euro, interface dans une autre langue que le français.
- Rapports au-delà du tableau de bord.
- Étiquettes, champs personnalisés, modification des étapes du pipeline.
- Import ou export de données.

### Limites connues

- **Pas de sauvegarde.** Accountable ne sauvegarde pas les données, qui se trouvent dans une seule base Supabase.
- **Mise en veille.** Le forfait gratuit de Render arrête l'application quand personne ne l'utilise. Le premier accès peut alors prendre environ une minute.
- **Pause de Supabase.** Un projet gratuit resté inutilisé est mis en pause. Il faut le relancer dans le tableau de bord de Supabase.
- **Une seule base.** L'application lancée sur un ordinateur avec les réglages de l'équipe travaille sur les mêmes données que l'application en ligne.
- **Compte supprimé.** Il garde l'accès jusqu'à l'expiration de son jeton, une heure par défaut.
- **Modifications simultanées.** Si deux personnes changent le même champ, la dernière l'emporte, sans avertissement.

---

## 1. Exigences

| Section | Fichier | Contenu |
|---|---|---|
| 1.1 Règles communes | `docs/specs/common.md` | Navigation, barre du haut, thème, tableaux, formulaires et messages de saisie, suppression, formats, états |
| 1.2 Tableau de bord | `docs/specs/dashboard.md` | Chiffres clés, graphiques, entonnoir, relances, activité récente, calculs |
| 1.3 Organisations | `docs/specs/organizations.md` | Champs, tableau, page |
| 1.4 Contacts | `docs/specs/contacts.md` | Champs, tableau, filtre par statut, page |
| 1.5 Affaires | `docs/specs/deals.md` | Champs, tableau, page, choix du contact, étapes et changements d'étape, retard |
| 1.6 Pipeline | `docs/specs/pipeline.md` | Colonnes, totaux, cartes, glisser-déposer, clavier |
| 1.7 Activités et relances | `docs/specs/activities.md` | Champs, chronologie, changements d'étape automatiques, relances |
| 1.8 Exigences générales | `docs/specs/common.md` | Langue, rapidité, persistance, internet, largeurs, accessibilité, console |
| 1.9 Comptes et auteurs | `docs/specs/accounts.md` | Connexion, déconnexion, menu utilisateur, nom et initiales, auteur des enregistrements |
| 1.10 Recherche globale | `docs/specs/search.md` | Champ de la barre du haut, résultats, clavier |

## 2. Conception

| Section | Fichier | Contenu |
|---|---|---|
| 2.1 Application de la charte | `docs/specs/design.md` | Polices, couleurs des deux modes, graphiques, surfaces, ton, disposition |
| 2.2 Architecture | `docs/specs/architecture.md` | Serveur, rôles du backend et du frontend, bibliothèques |
| 2.3 Organisation du code | `docs/specs/architecture.md` | Dossiers du dépôt |
| 2.4 Données | `docs/specs/data.md` | Tables, colonnes, auteurs, règles de la base, migrations |
| 2.5 API | `docs/specs/api.md` | Adresses, codes, contenu des réponses, erreurs, authentification, sécurité |
| 2.6 Écrans | `docs/specs/common.md` | Adresse de chaque écran, rechargement des données |
| 2.7 Commandes | `docs/specs/architecture.md` | Commandes npm, prérequis, réglages |
| 2.8 Données d'exemple | `docs/specs/data.md` | Contenu des données d'exemple |
| 2.9 Vérification | `docs/specs/testing.md` | Preuve de chaque exigence, tests sans Supabase |
| 2.10 Déploiement | `docs/specs/architecture.md` | Render, `render.yaml` |
