# Consignes communes aux agents — DevLivery

Ces consignes concernent tout le dépôt. Lire le README avant de proposer des changements, en particulier le démarrage Docker et les conventions Git. Les demandes explicites de l’utilisateur priment sur les guides génériques des skills.

## Architecture et outils

- `client/` : Next.js et TypeScript ; `api/` : Express et TypeScript ; `db` : PostgreSQL 18 dans Docker Compose.
- Express est le seul back-end et le seul service applicatif qui accède à la base. Ne pas ajouter de routes API ou de server actions Next.js sans décision explicite de l’équipe.
- Utiliser pnpm `12.15.0` pour `api/` et `client/` (champ `packageManager` identique). Conserver les lockfiles ; ne pas introduire de lockfile npm ou Yarn.
- Respecter l’architecture de la conception. L’hébergement prévu est un VPS avec Docker Compose ; ne pas provisionner de service cloud pour remplacer la base existante.

## Prisma et PostgreSQL

- Le projet utilise Prisma ORM 7. Respecter les versions du manifeste et du lockfile ; ne pas installer `prisma@latest` ni migrer vers Prisma 8 sans demande explicite.
- Consulter la documentation Prisma 7 : https://www.prisma.io/docs/orm/v7.
- Configuration CLI : `api/prisma7.config.ts` ; schéma : `api/prisma/schema.prisma` ; migrations : `api/prisma/migrations`.
- Le client est généré dans `api/src/generated/prisma` : ne pas éditer ni versionner ce code généré. Adapter les imports au chemin réel du projet.
- Depuis le conteneur API, PostgreSQL est joignable sous le nom `db`, port `5432`. Les exemples utilisant `localhost` doivent être adaptés au contexte d’exécution.
- Conserver les migrations dans Git et vérifier la base ciblée avant toute commande qui modifie son schéma. Une suppression de données, une réinitialisation ou une suppression du volume exige l’accord explicite de l’utilisateur.
- Ne pas appliquer automatiquement les exemples qui désactivent la vérification des certificats TLS, notamment `rejectUnauthorized: false`.

## Environnement et développement

- Suivre les commandes du README. Le Compose actuel lance les serveurs de développement ; ne pas le présenter comme une configuration de production.
- Le `.env` à la racine fournit les valeurs utilisées par Compose, qui transmet `DATABASE_URL` au service API. Ne jamais afficher, committer ou recopier des secrets dans les réponses.
- Mettre à jour `.env.example` avec des valeurs fictives lorsqu’une variable nécessaire est ajoutée.
- Les montages de `api/src`, `client/src` et `client/public` permettent le rechargement automatique. Une modification des dépendances ou du Dockerfile nécessite une reconstruction de l’image.
- Expliquer les changements et leurs vérifications. Distinguer une connexion vérifiée par la CLI Prisma d’une requête réellement exécutée par le code de l’API.

## Skills et conventions

- Les skills locaux sont facultatifs et ignorés par Git. Lorsqu’ils sont présents, les références pertinentes sont `prisma-cli`, `prisma-client-api` et `prisma-orm-setup` dans `api/.agents/skills/`.
- Respecter Prisma 7 et Docker même lorsqu’un skill générique propose Prisma 8 ou une base hébergée. Ne pas installer ou synchroniser d’autres skills automatiquement.
- Ne pas supposer que ces dossiers locaux existent chez les autres membres de l’équipe ; utiliser les fichiers du projet et la documentation officielle lorsqu’ils sont absents.
- Code, branches, commits et titres de PR en anglais ; README et documentation de projet en français. Suivre les conventions du README.
- `main` est la production, `dev` l’intégration ; les branches de tâche partent de `dev` et y reviennent par une PR relue par un pair.
- Signaler les étapes cohérentes à committer et proposer un message Conventional Commits. Respecter la demande de l’utilisateur lorsqu’il souhaite effectuer lui-même les modifications ou les opérations Git.
