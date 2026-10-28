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


