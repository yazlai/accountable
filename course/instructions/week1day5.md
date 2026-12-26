# Instructions de la semaine 1, jour 5

Tous les prompts pour créer vos subagents et construire le changement du jour, puis le déployer sur Render.

## Partie 1 : les subagents

### Démarrer la branche

Depuis votre propre `main` :

```
git checkout main
git checkout -b subagents
```

Ou pour repartir de ma version du jour 4. Ces commandes conservent votre propre travail sur une branche nommée `my-day4` et déplacent votre `main` sur ma branche :

```
git branch my-day4
git checkout --no-track -B main origin/week1day4-end
git checkout -b subagents
```

### Créer deux subagents

Le reviewer tourne sur Sonnet, pour qu'un modèle différent de celui de votre session vérifie le travail. Si votre session tourne déjà sur Sonnet, remplacez le « Sonnet » du reviewer par « Haiku » dans le prompt. ui-check tourne aussi sur Sonnet. Avec un modèle plus gros, la vérification de toutes les pages peut prendre jusqu'à 40 minutes.

```
Crée deux subagents de projet pour cet agent de code :
- reviewer : relit les changements d'une branche avec docs/REVIEW.md et rend compte de ses constats par gravité. Il lit des fichiers et lance des commandes qui ne font que lire, comme git diff, git log, git show et grep, et il ne modifie jamais rien. Il tourne sur Sonnet.
- ui-check : vérifie l'application en cours d'exécution dans le navigateur avec le serveur MCP Playwright. Il ouvre chaque page, prend une capture d'écran, la compare au skill brand et à docs/spec.md, et signale tout ce qui s'écarte de la marque ou ne fonctionne pas. Il enregistre ses captures d'écran dans .playwright-mcp/, que git ignore, et il ne modifie aucun code. Il tourne sur Sonnet.
Laisse-moi faire les commits.
```

Votre agent de code charge les nouveaux subagents à son démarrage : redémarrez-le donc (dans Claude Code, tapez `/exit`, puis `claude`). Ensuite, essayez-les :

```
Démarre l'application, demande à ui-check de regarder le tableau de bord et le pipeline, et demande à reviewer de relire le commit "Deploy: harness improved". Puis arrête l'application.
```

```
git add .
git commit -m "Subagents: reviewer and ui-check"
```

### Une CI plus rapide

Les tests de bout en bout occupent la plus grande partie des 15 minutes de chaque exécution de la CI. À partir d'aujourd'hui, la CI les laisse de côté. Ils tournent toujours sur votre ordinateur avec `npm run check` :

```
Modifie .github/workflows/ci.yml pour lancer npm run check:quick au lieu de npm run check, afin que la CI laisse de côté les tests de bout en bout. Retire toute étape dont seuls les tests de bout en bout ont besoin, et mets à jour la documentation qui décrit la CI. Laisse-moi faire les commits.
```

```
git add .
git commit -m "CI: leave out the end-to-end tests"
git checkout main
git merge subagents
git branch -d subagents
```

## Partie 2 : connexion, recherche et menu utilisateur

```
git checkout -b multi-user
```

### Configurer Supabase

Supabase héberge la base de données et gère la connexion. Son forfait gratuit suffit.

1. Inscrivez-vous sur https://supabase.com et créez un nouveau projet. N'utilisez que des lettres et des chiffres dans le mot de passe de la base de données, car des symboles comme `@` et `#` cassent la chaîne de connexion. Conservez le mot de passe. Choisissez la région la plus proche de vous. J'ai choisi East US (North Virginia). Laissez les **Security options** telles quelles.
2. Cliquez sur **Connect** en haut du projet, choisissez **Session pooler** et copiez la chaîne de connexion. Mettez le mot de passe de votre base de données à la place de `[YOUR-PASSWORD]`, crochets compris.
3. Dans la même boîte de dialogue **Connect**, choisissez votre framework sous **App Frameworks** pour voir la **Project URL** et la **publishable key**, qui commence par `sb_publishable_`, et copiez les deux. La clé se trouve aussi dans **Settings**, sous **API Keys**. Ne copiez que les valeurs. Les noms que la boîte de dialogue place devant elles, comme `VITE_SUPABASE_URL`, ne sont pas ceux qu'utilise `.env`.
4. Dans **Authentication**, ouvrez **Users**, cliquez sur **Add user** puis sur **Create new user**. Saisissez votre e-mail et un mot de passe, laissez **Auto confirm user?** coché et cliquez sur **Create user**.
5. Désactivez les inscriptions, pour que personne d'autre ne puisse créer de compte : dans **Authentication**, ouvrez **Sign In / Providers** et désactivez **Allow new users to sign up**. Cliquez sur **Save changes**.
6. Créez un fichier nommé `.env` dans le dossier `accountable` avec ces trois lignes, en utilisant vos propres valeurs. Le hook de votre agent l'empêche de toucher à `.env` : vous écrivez donc ce fichier vous-même. Git l'ignore.

```
DATABASE_URL=postgresql://postgres.abcdefghijklmnopqrst:your-database-password@aws-1-us-east-1.pooler.supabase.com:5432/postgres
SUPABASE_URL=https://abcdefghijklmnopqrst.supabase.co
SUPABASE_PUBLISHABLE_KEY=sb_publishable_your-key
```

7. Vérifiez votre `.env` avec ce script. Il teste les trois paramètres, se connecte à la base de données et s'assure que les inscriptions sont désactivées. Il n'affiche ni votre mot de passe ni votre clé.

```
uv run course/check_supabase.py
```

Il se termine par « All good. Your .env is ready. » (« Tout est bon. Votre .env est prêt. ») ou liste ce qu'il faut corriger.

### Connecter votre agent à Supabase, en lecture seule

Le serveur MCP de Supabase permet à votre agent de consulter votre projet. Connectez-le en lecture seule et à ce seul projet, pour que votre agent puisse lire la base de données sans pouvoir la modifier. Les modifications de la base de données passent par les migrations de l'application, qui sont dans git.

1. Trouvez la référence de votre projet, la partie de `SUPABASE_URL` qui précède `.supabase.co`.
2. Dans le terminal, dans le dossier `accountable`, lancez cette commande avec votre propre référence à la place de `abcdefghijklmnopqrst`. Claude Code conserve le serveur pour ce dossier sur votre ordinateur uniquement : la référence de votre projet reste donc hors de git.

```
claude mcp add --transport http supabase "https://mcp.supabase.com/mcp?project_ref=abcdefghijklmnopqrst&read_only=true"
```

3. Redémarrez Claude Code (`/exit`, puis `claude`). Tapez `/mcp`, choisissez **supabase**, puis **Authenticate**, et connectez-vous à Supabase dans le navigateur.

Avec un autre agent de code, utilisez la même adresse. Le guide de Supabase montre comment l'ajouter à chacun d'eux : https://supabase.com/docs/guides/getting-started/mcp

### Plan

Démarrez une nouvelle session (`/clear` dans Claude Code), puis :

````
Crée docs/changes/multi-user/intent.md avec le texte ci-dessous. Puis lis-le avec docs/spec.md et interroge-moi sur tout ce qui n'est pas clair, en trois questions au plus. Mets à jour l'intent avec mes réponses.

# Intent : connexion, recherche et menu utilisateur

## Problème

Accountable tourne sur un seul ordinateur, pour une seule personne. Une équipe ne peut pas le partager, personne ne se connecte et il n'y a aucun moyen rapide de trouver un enregistrement.

## Résultat proposé

Une petite équipe partage un même Accountable sur le web. Chacun se connecte et travaille sur les mêmes organisations, contacts et deals, et chaque enregistrement montre qui l'a ajouté. Un champ de recherche dans la barre du haut trouve n'importe quelle organisation, n'importe quel contact ou n'importe quel deal. Un menu sous vos initiales contient le thème, clair, sombre ou système, et la déconnexion.

## Contraintes

- Les données se trouvent dans Postgres sur Supabase, toujours via SQLAlchemy Core. Les tests gardent leurs propres bases de données SQLite.
- La connexion utilise Supabase Auth avec un e-mail et un mot de passe. Le navigateur ne détient que la clé publiable. Le backend vérifie le jeton à chaque requête et en tire l'utilisateur, jamais de la requête.
- Il n'y a pas de page d'inscription. Les personnes sont ajoutées dans le tableau de bord de Supabase.
- Les paramètres se trouvent dans .env sous les noms DATABASE_URL, SUPABASE_URL et SUPABASE_PUBLISHABLE_KEY.
- Chaque organisation, contact, deal et activité enregistre qui l'a ajouté et qui l'a modifié en dernier.
- Les tests de bout en bout et ui-check se connectent sans le vrai mot de passe de quiconque et ne touchent jamais à Supabase. La CI n'a besoin d'aucun secret.
- La recherche ignore la casse et fonctionne de la même façon sur SQLite et Postgres.
- Le thème passe du bouton de mode sombre au menu. Système suit le réglage de l'appareil.
- Accountable a désormais besoin d'une connexion internet, pour Supabase. Les tests tournent toujours sans connexion.
- L'application se déploie sur le forfait gratuit de Render sous la forme d'un seul service web : FastAPI sert le frontend compilé et l'API, les migrations s'exécutent au démarrage, et l'application répond à son adresse onrender.com. Un fichier render.yaml la décrit, avec les paramètres Supabase saisis dans Render, et non écrits dans le fichier.
- Chaque test unitaire, ancien ou nouveau, s'exécute en moins d'une seconde sur cet ordinateur, car la CI tourne sur une machine beaucoup plus lente.
- Aucune nouvelle dépendance, sauf si le plan en justifie une.

## Hors de ce changement

- Les rôles et les permissions : tout le monde peut tout faire.
- Le transfert vers Supabase des données du fichier SQLite local. Supabase démarre avec les données d'exemple.
- La connexion avec Google, les liens magiques ou la réinitialisation du mot de passe.

## Critères de réussite

1. npm run check réussit et ne touche jamais à Supabase, avec ou sans les paramètres dans .env.
2. Sans être connecté, chaque page affiche l'écran de connexion et chaque route de l'API refuse l'accès. Une fois connecté, tout fonctionne comme avant.
3. Chaque enregistrement et chaque activité montre qui l'a ajouté.
4. La recherche trouve une organisation, un contact et un deal à partir d'une partie de leur nom, quelle que soit la casse.
5. Le choix de thème du menu est mémorisé, et Système suit le réglage de l'appareil.
6. L'application compilée tourne sur cet ordinateur comme Render la fait tourner, avec une connexion via Supabase.
````

```
git add .
git commit -m "Plan: intent.md agreed"
```

### Design

La spec dépasse maintenant 800 lignes : commencez donc par la découper par domaine du produit. Votre agent ne lit alors que les parties dont chaque changement a besoin.

```
Découpe docs/spec.md par domaine du produit. Garde docs/spec.md au même chemin, sous la forme d'un court résumé de l'ensemble du produit avec un index, et déplace le détail dans un fichier par domaine dans docs/specs/, comme docs/specs/deals.md. Ne change pas ce que dit la spec, seulement l'endroit où cela se trouve. Mets à jour AGENTS.md : lire d'abord docs/spec.md, puis seulement les fichiers des domaines que touche le changement en cours, et tenir à jour, dans le même changement, les fichiers qu'il affecte. Mets à jour docs/REVIEW.md pour que ses vérifications de la spec couvrent les fichiers des domaines. Ne modifie aucun code.
```

```
git add .
git commit -m "Design: split the spec"
```

Maintenant, la conception du changement :

```
Lis docs/changes/multi-user/intent.md et mets à jour docs/spec.md et les fichiers des domaines dans docs/specs/ pour qu'ils décrivent le produit avec ce changement, tel qu'il sera une fois fusionné. Ajoute un fichier de domaine si le changement en a besoin. Utilise le skill brand. Liste tes éventuelles réserves en haut de ta réponse.
```

Réglez les réserves, puis lisez les modifications dans la vue Source Control de VS Code. Ce diff est votre conception.

```
git add .
git commit -m "Design: the spec"
```

### Build

```
Lis docs/changes/multi-user/intent.md et docs/spec.md et écris docs/changes/multi-user/plan.md avec quatre sections : Fichiers modifiés, Ordre des travaux, Risques et Preuves. Organise les travaux en phases : d'abord la connexion et la base de données, puis la recherche, puis le menu utilisateur. Dans Fichiers modifiés, regroupe les fichiers par partie, pour que chaque partie puisse être construite par un agent différent sans que deux d'entre eux modifient le même fichier. La section Preuves liste les tests unitaires et de bout en bout. N'écris pas encore de code.
```

```
git add .
git commit -m "Build: plan.md"
```

Démarrez une nouvelle session (`/clear` dans Claude Code), puis :

```
Implémente docs/changes/multi-user/plan.md, en suivant son ordre des travaux. Écris les tests de sa section Preuves et lance-les au fur et à mesure. Laisse-moi faire les commits.

version avec agent-team: 
Crée une équipe d'agents pour implémenter docs/changes/multi-users/plan.md, en suivant son ordre de travail, avec un coéquipier pour chaque partie de sa liste de fichiers modifiés. Chaque coéquipier ne modifie que ses propres fichiers. Fais-leur écrire les tests de la section « Proof » (Preuve) du plan et les lancer au fur et à mesure. Un seul coéquipier à la fois lance npm run check ou les tests de bout en bout, car ils utilisent des ports fixes. Si un test expire pendant que d'autres contrôles tournent, relance-le seul avant de le considérer comme un échec. Laisse-moi les commits.
```

```
git add .
git commit -m "Build: sign-in, search and the user menu"
```

### Test

```
Lance npm run check et corrige les échecs jusqu'à ce qu'il réussisse. Puis utilise le subagent ui-check pour vérifier chaque page en étant connecté, et montre-moi son rapport et les captures d'écran.
```

Si ui-check a trouvé des problèmes causés par ce changement, faites-les corriger par votre agent :

```
Corrige les problèmes trouvés par ui-check que ce changement a causés, puis lance npm run check.
```

Lancez `npm run check` vous-même. Puis essayez l'application de deux façons :

- `npm run dev` la lance sur cet ordinateur avec les données d'exemple, et vous vous connectez en tant que l'un des coéquipiers fictifs.
- `npm start` la lance comme le fera Render, avec votre projet Supabase. Connectez-vous avec l'utilisateur que vous avez ajouté et passez en revue les critères de réussite de l'intent. Appuyez sur Ctrl+C pour l'arrêter.

Une fois que `npm start` a tourné, vos tables sont dans Supabase. Demandez à votre agent de les vérifier :

```
Utilise le serveur MCP Supabase pour vérifier la base de données en production : liste ses tables, confirme que la sécurité au niveau des lignes (row-level security) est activée pour chaque table, et lance les Security Advisors de Supabase. Rends compte seulement.
```

```
git add .
git commit -m "Test: checks and ui-check"
```

Si git indique qu'il n'y a rien à valider, continuez.

### Deploy

Démarrez une nouvelle session, puis :

```
Utilise le subagent reviewer pour relire cette branche par rapport à main. Rends compte seulement, ignore le style.
```

Puis, dans la même session, faites corriger les constats Importants par votre agent :

```
Corrige les constats Importants de la revue. Lance npm run check quand tu as terminé. Laisse-moi faire les commits.
```

Ouvrez ensuite `render.yaml` et vérifiez que sa `region` est la région Render la plus proche de votre projet Supabase : `oregon`, `ohio`, `virginia`, `frankfurt` ou `singapore`. Render ne peut pas la changer par la suite.

```
git add .
git commit -m "Deploy: review fixes"
```

Dans la même session :

```
Suis docs/IMPROVE.md pour ce changement. Laisse-moi faire les commits.
```

```
git add .
git commit -m "Deploy: harness improved"
```

Si vous avez aussi Codex, une deuxième revue par le modèle d'une autre entreprise peut détecter ce que la première a manqué. Ouvrez une deuxième fenêtre de terminal dans le dossier `accountable` et lancez `codex`. Donnez-lui ensuite ce prompt, à un moment où rien d'autre ne lance les tests. Cela prend plusieurs minutes :

```
Relis cette branche par rapport à main avec docs/REVIEW.md. Écris tes constats dans docs/INDEPENDENT_REVIEW.md et ne modifie rien d'autre. Ignore le style.
```

Puis, de retour dans la session de votre agent de code :

```
Corrige les constats Importants de docs/INDEPENDENT_REVIEW.md. Lance npm run check quand tu as terminé. Laisse-moi faire les commits.
```

```
git add .
git commit -m "Deploy: independent review"
```

Faites ensuite un push de la branche vers votre fork :

```
git push fork multi-user
```

Attendez l'onglet **Actions**. Si l'exécution échoue, ouvrez-la et copiez l'erreur :

```
L'exécution de la CI a échoué avec cette erreur : [collez l'erreur]. Trouve la cause racine, corrige-la et lance npm run check. Laisse-moi faire les commits.
```

```
git add .
git commit -m "Deploy: CI fix"
git push fork multi-user
```

Quand l'exécution réussit, fusionnez dans `main` et faites-en un push vers votre fork. Render déploie le `main` de votre fork, et la CI s'exécute d'abord dessus :

```
git checkout main
git merge multi-user
git branch -d multi-user
git push fork main
```

### Configurer Render

1. Inscrivez-vous sur https://render.com avec votre compte GitHub. Le forfait gratuit suffit.
2. Cliquez sur **New**, puis sur **Blueprint**, et connectez GitHub. Quand GitHub demande quels dépôts Render peut voir, choisissez **Only select repositories** et sélectionnez votre fork de `accountable`.
3. Cliquez sur **Connect** à côté de votre fork, donnez un nom au Blueprint et choisissez la branche `main`. Render lit `render.yaml` et demande les trois valeurs Supabase : collez les mêmes que dans votre `.env`.
4. Cliquez sur **Deploy Blueprint**. Render compile l'application et la déploie. Désormais, chaque push vers le `main` de votre fork est déployé une fois la CI réussie.

### En ligne sur Render

Ouvrez l'adresse affichée par Render, qui se termine par `onrender.com`, et connectez-vous avec votre utilisateur Supabase. Avec le forfait gratuit, l'application se met en veille après 15 minutes sans visite, et la visite suivante met environ une minute à la réveiller.

### Maintain

Utilisez l'application en ligne pendant un moment. Ensuite :

```
Voici ce que j'ai remarqué en utilisant l'application : [vos notes]. Ajoute ces points à docs/STATUS.md sous « Idées pour plus tard », une ligne chacun.
```

```
git add .
git commit -m "Maintain: ideas for later"
```
