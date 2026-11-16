# Journal de bord — DevLivery

## 23 octobre 2026 — Squelette et démarrage Docker

### Organisation du dépôt

- Travail sur la branche `chore/docker-bootstrap`.
- Convention Git documentée dans le README : branches de tâche créées depuis `dev`, PR vers `dev`, puis `dev` vers `main` pour la production.
- Le dépôt contient deux applications : `client/` pour Next.js et `api/` pour Express.

### API

- Mise en place de l’API Express avec TypeScript et le script de développement `pnpm dev`.
- Ajout des middlewares Helmet et CORS.
- Création de `GET /health`, qui renvoie `{ "status": "ok" }`.
- L’API écoute sur le port `3001`.
- Ajout du Dockerfile et de `.dockerignore` pour construire l’image de l’API.

### Client

- Initialisation du client Next.js dans `client/`.
- Ajout du Dockerfile et de `.dockerignore`.
- Activation de Corepack dans l’image afin d’utiliser la version de pnpm déclarée par le projet.
- Le client est accessible sur le port `3000`.

### Docker et vérifications

- Construction de l’image de l’API et vérification de `http://localhost:3001/health`.
- Construction de l’image du client et vérification de `http://localhost:3000`.
- Création de `compose.yaml` avec les services `api` et `client`, et publication des ports `3001` et `3000`.
- `docker compose config` a validé la configuration.
- `docker compose up --build` a démarré les deux services ; le client et l’endpoint de santé ont répondu correctement.

### À poursuivre

- Ajouter PostgreSQL au Compose, puis mettre en place Prisma, le schéma et les migrations selon la conception.
- Configurer et vérifier les appels du client vers l’API.
- Continuer la configuration des variables d’environnement sans versionner de secrets.
- Préparer le déploiement sur VPS conformément aux cartes du sprint 1.
- Versions de pnpm alignées : `api/` et `client/` déclarent `12.15.0`.

-----------------------------------------------------------------------------------------------------------------------

## 26 Octobre 2026 ##

- Mise en place de l'environnement de travail en équipe.

## 27 Octobre 2026 Travail en pair programming Front (Régis et Angélique) et Back (Sebastien et Fabien). ##


- Création controller, router, lib et première route `POST auth/register`
- Création composants Footer, Header, stylisation de la page d'accueil

### A faire ###

- Terminer la page d'accueil avec le hero et le main, finalisation du CSS

-----------------------------------------------------------------------------------------------------------------------

## 28 octobre 2026 — Authentification, gestion des erreurs et premiers styles

### API (Sébastien et Fabien)

- Séparation de l'application Express et du point d'entrée du serveur, avec le routeur monté sous `/api` : le endpoint de santé devient `GET /api/health`.
- Ajout d'une vraie gestion des erreurs : classe `HttpClientError` et erreurs HTTP dédiées, middleware « route introuvable » et gestionnaire d'erreurs global, réponse claire en cas de JSON invalide.
- Fichiers de requêtes HTTP pour tester l'API à la main, dont le cas du JSON invalide.
- Contrôle des données d'inscription : prénom et nom nettoyés (`trim`) et limités à 100 caractères.
- Nouvelle route `POST /api/auth/login`.
- Premiers pas sur les sessions avec `cookie-session` (Fabien).

### Front (Régis et Angélique)

- Mise en forme des formulaires d'inscription et de connexion.
- Création de la section hero avec son filigrane en arrière-plan sur la page d'accueil.

### Pull requests fusionnées

- `#9` (`feat/auth`) et `#11` (`feat/api-login`).

## 29 octobre 2026 — Stacks, front et API connectés, tests et environnement de travail

### API

- Routes `GET /api/stacks` et `GET /api/stacks/:id` (router et controller) : une stack inconnue renvoie une erreur 404 `NotFoundError`.
- Correction d'un chemin dans le fichier de requêtes HTTP `api/requests/auth.http`.
- Sessions finalisées avec `express-session` : dossier `types/` pour typer `req.session.userId`, session branchée dans l'application et utilisée dans le controller (Fabien).

### Front

- Écriture de la fonction `POST` côté front puis connexion du front et de l'API (Régis) ; ajout de `fetch-login` et d'un `try/catch` dans `handleSubmit` pour la connexion (Fabien).
- Page d'accueil : style de la section principale et cartes développeurs avec le composant `DevProfile` ; création de la page `devList` (Angélique).

### Tests, scripts et dépôt

- Tests unitaires du controller des stacks (`node:test`, Prisma simulé, aucune base nécessaire) : avec ceux de `validators.ts`, 10 tests passent.
- Lancement des tests avec `pnpm test` depuis `api/`, ou `pnpm test:docker` pour les exécuter dans le conteneur.
- Correction des scripts de base de données, qui ne fonctionnaient pas : `db:migrate:dev` et `db:seed` s'appelaient eux-mêmes dans le conteneur, où Docker n'existe pas, et `db:migrate:reset` tournait sur la machine hôte, qui ne connaît pas le nom `db`. Les trois passent maintenant directement par `docker compose exec api`.
- `pnpm db:seed` remplit la table des stacks (React, Node.js, TypeScript) sans créer de doublons.
- Le dossier `.idea` n'est plus versionné : ses réglages sont propres à chaque poste (chemins de l'interpréteur Node, identifiants des sources de données) et provoquaient des conflits inutiles. Pour ne pas perdre sa source de données PostgreSQL, chacun sauvegarde `.idea` avant son prochain `git pull` puis le remet en place après (`cp -r .idea /tmp/idea-backup`, `git checkout -- .idea`, `git pull`, `cp -r /tmp/idea-backup/. .idea/`).
- Les dépendances ne sont installées que dans les conteneurs ; pour que l'IDE résolve les imports, lancer `pnpm install` dans `api/` et `client/` sur la machine hôte, notamment après un pull qui modifie un `package.json` ou un `pnpm-lock.yaml`.

### Pull requests fusionnées

- `#13`, `#14`, `#15`, `#17` et `#18`.

### A faire

- Chaque membre applique la procédure `.idea` ci-dessus avant son prochain pull.
- Documenter dans le README les commandes de test et de base de données.
- Ajouter des tests côté client.


