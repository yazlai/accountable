# Règles communes et écrans

Fait partie de la spécification d'Accountable. Résumé et index : `docs/spec.md`. Voir aussi : `accounts.md` pour la connexion et le menu utilisateur, `search.md` pour la recherche globale, `design.md` pour l'apparence.

## 1.1 Règles communes

**Navigation.** Cinq sections : Tableau de bord, Organisations, Contacts, Affaires, Pipeline. La section active est visible. Chaque page a sa propre adresse, et le bouton Retour du navigateur fonctionne. Le titre de l'onglet nomme la page. Une adresse inconnue affiche « Cette page n'existe pas. » avec un lien vers le tableau de bord. Sans connexion, chaque adresse affiche l'écran de connexion (1.9).

**Barre du haut.** Présente sur chaque page, elle porte la recherche globale (1.10) à gauche et le menu utilisateur (1.9) à droite.

**Thème.** Le menu utilisateur propose Clair, Sombre ou Système, et marque le choix actuel. Il change le mode de toute l'application, sans recharger la page ni perdre une saisie.

- Système suit le réglage de l'appareil, y compris quand il change pendant l'utilisation.
- Le thème est clair tant que la personne n'a rien choisi, quel que soit le réglage de l'appareil.
- Le choix est conservé après un rafraîchissement, un redémarrage et une déconnexion, dans le même navigateur. La page s'affiche directement dans le bon mode, sans passer par l'autre.
- L'écran de connexion suit aussi le thème.
- Les graphiques, les fenêtres, les menus, les listes, les champs de date et les messages suivent le mode.

**Tableaux** (Organisations, Contacts, Affaires).

- Un champ de recherche filtre pendant la frappe, sans tenir compte des majuscules ni des accents. Chaque mot tapé doit se trouver dans l'un des champs cherchés.
- Un clic sur un en-tête trie par ordre croissant, puis décroissant. Une flèche indique le tri. Les valeurs vides sont toujours en dernier. Les étapes et les statuts suivent leur ordre métier, pas l'ordre alphabétique.
- Un bouton ajoute un enregistrement. Chaque ligne propose Modifier et Supprimer. Un clic sur le nom ouvre la page de l'enregistrement.
- Le nombre de résultats est affiché. Tous les enregistrements sont sur une seule page, sans pagination.

**Formulaires.** L'ajout et la modification s'ouvrent dans une fenêtre. En cas d'erreur, la fenêtre reste ouverte, la saisie est conservée et chaque message apparaît à côté de son champ.

- Un clic à côté de la fenêtre ne la ferme pas. Elle ne se ferme pas non plus pendant un enregistrement ou une suppression, pour qu'un échec y soit toujours signalé.
- Une modification n'envoie que les champs changés depuis l'ouverture du formulaire, pour ne pas écraser les autres.
- Un message temporaire confirme chaque ajout, modification ou suppression.
- Seuls sont obligatoires le nom d'un enregistrement, la description et la date d'une activité, et la date de conclusion d'une affaire conclue.

| Saisie | Règle | Message |
|---|---|---|
| Nom | Obligatoire, espaces de début et de fin retirés | « Saisissez un nom. » |
| Nom trop long | 200 caractères au plus | « Le nom ne peut pas dépasser 200 caractères. » |
| E-mail | Vide ou au bon format | « Saisissez un e-mail valide, par exemple nom@entreprise.fr. » |
| Site web | Vide ou adresse `http` ou `https` ; `https://` est ajouté s'il manque | « Saisissez une adresse web valide. » |
| Valeur | Positive ou nulle, 0 € si le champ est vide, deux décimales au plus, virgule ou point acceptés | « La valeur doit être positive ou nulle. » |
| Valeur trop grande | 999 999 999,99 € au plus | « La valeur ne peut pas dépasser 999 999 999,99 €. » |
| Probabilité | Nombre entier de 0 à 100 | « La probabilité doit être comprise entre 0 et 100. » |
| Date de conclusion | Obligatoire et pas dans le futur pour une affaire Gagnée ou Perdue | « Indiquez une date de conclusion, au plus tard aujourd'hui. » |
| Description d'activité | Obligatoire | « Saisissez une description. » |
| Date d'une activité | Obligatoire, maintenant par défaut | « Indiquez la date et l'heure. » |
| Autre date | Vide ou complète | « Indiquez une date valide. » |

**Suppression.** Une fenêtre nomme l'enregistrement et annonce les conséquences, avec les nombres réels :

| Suppression | Conséquence annoncée et appliquée |
|---|---|
| Organisation | « Ses 3 contacts et 2 affaires seront conservés, sans organisation. » |
| Contact | « Ses 2 affaires seront conservées, sans contact principal. Ses 4 activités seront supprimées. » |
| Affaire | « Ses 5 activités seront supprimées. » Le nombre comprend les changements d'étape. |
| Activité | « Cette activité sera supprimée. » |

Sans enregistrement lié, la fenêtre indique « Aucun autre enregistrement n'est concerné. »

**Formats.** Montants : 1 234,56 €. Dates : 22/12/2026. Heures : 14:30. « Aujourd'hui », les dates et les heures suivent le fuseau de Paris, quels que soient les réglages du serveur et de l'appareil. Les graphiques et les totaux sont arrondis à l'euro. Les champs de date sont ceux du navigateur et suivent sa langue.

**États.** Chaque écran prévoit le chargement, l'absence de données (avec un bouton d'ajout si utile), une recherche sans résultat, un enregistrement introuvable et un serveur injoignable. Une modification qui échoue est signalée et n'est jamais affichée comme enregistrée.

## 1.8 Exigences générales

- L'interface est entièrement en français, en mode clair ou en mode sombre (1.1).
- Chaque écran s'affiche en moins d'une seconde avec les données d'exemple, du clic au contenu visible. Cette limite vaut pour une application réveillée, pas pour le premier accès après une mise en veille.
- Les données survivent au rafraîchissement et au redémarrage.
- L'application a besoin d'internet, pour Supabase. Les polices et les icônes sont livrées avec elle. Les tests fonctionnent sans internet.
- L'interface est conçue pour une largeur de 1280 px et plus, et reste utilisable à 1024 px. Le pipeline peut défiler horizontalement.
- Tout est utilisable au clavier, avec un focus visible. Une information n'est jamais donnée par la couleur seule. Le texte courant a un contraste d'au moins 4,5:1, dans les deux modes.
- Aucune erreur n'apparaît dans la console du navigateur, sauf les messages de Chrome pour une saisie refusée (422), un enregistrement introuvable (404), une connexion refusée par Supabase ou une session expirée (401).

## 2.6 Écrans

| Adresse | Écran |
|---|---|
| `/` | Tableau de bord |
| `/organisations`, `/organisations/:id` | Tableau, page |
| `/contacts`, `/contacts/:id` | Tableau, page |
| `/affaires`, `/affaires/:id` | Tableau, page |
| `/pipeline` | Pipeline |

L'écran de connexion n'a pas d'adresse propre : il remplace l'écran demandé tant que personne n'est connecté.

Après chaque modification, les données concernées sont rechargées, tableau de bord compris. Elles le sont aussi quand la fenêtre redevient active, pour que les retards soient justes le lendemain et que les changements des autres personnes apparaissent.
