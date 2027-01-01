# DevLivery

## Démarrage en développement

Le projet comprend trois services Docker :

- `client` : interface Next.js, accessible sur le port 3000.
- `api` : serveur Express, accessible sur le port 3001.
- `db` : base PostgreSQL 18, accessible aux conteneurs sur le réseau Docker.

### Prérequis

Pour démarrer les applications :

- Git.
- Docker démarré.
- Docker Compose, accessible avec la commande `docker compose`.

Node.js et pnpm sont fournis par les images Docker : leur installation sur l’ordinateur n’est pas nécessaire pour démarrer les applications.

Pour utiliser les outils de validation des commits, installer également **Node.js et pnpm 12.15.0 en local**. Voir la section « Validation des messages de commit ».

Toutes les commandes suivantes s’exécutent à la racine du dépôt, dans le dossier contenant `compose.yaml`.

### 1. Configurer l’environnement

Créer le fichier de configuration local depuis le modèle :

```bash
cp .env.example .env
```

Renseigner les variables dans `.env` :

```env
POSTGRES_DB=devlivery
POSTGRES_USER=devlivery
POSTGRES_PASSWORD=replace_me
DATABASE_URL="postgresql://devlivery:replace_me@db:5432/devlivery"
SESSION_SECRET=devlivery
STRIPE_SECRET_KEY=your_key_here
STRIPE_WEBHOOK_SECRET=your_webhook_secret_here
```

`SESSION_SECRET` sert à signer le cookie de session. La valeur `devlivery` suffit en local. En production, il faut une valeur longue et aléatoire, par exemple générée avec `openssl rand -hex 32`, et différente de celle du développement.

Remplacer `replace_me` par un mot de passe local dans les deux lignes concernées. Si le nom de base ou le compte change, mettre également à jour `DATABASE_URL`.

Dans cette URL, `db` désigne le service PostgreSQL du réseau Docker. Les caractères spéciaux du compte ou du mot de passe doivent être encodés pour une URL.

Le fichier `.env` est ignoré par Git. Seul `.env.example`, contenant des valeurs fictives, est versionné.

### 2. Construire et démarrer les services

```bash
docker compose up -d --build
```

Cette commande construit les images, installe leurs dépendances et démarre les services en arrière-plan. Le premier démarrage peut prendre quelques minutes.

Afficher leur état :

```bash
docker compose ps
```

Consulter les logs :

```bash
docker compose logs -f
```

`Ctrl+C` quitte l’affichage des logs sans arrêter les services.

### 3. Vérifier le fonctionnement

- Client : http://localhost:3000
- API : http://localhost:3001/health

L’API doit renvoyer :

```json
{"status":"ok"}
```

Pour vérifier la connexion de Prisma à PostgreSQL depuis le conteneur API :

```bash
echo 'SELECT 1;' | docker compose exec -T api pnpm exec prisma db execute --stdin
```

La commande doit afficher `Script executed successfully`.

Cette vérification utilise la CLI Prisma : elle ne prouve pas qu’une requête vers la base est exécutée par le code de l’API.

### Développer

Les dossiers suivants sont directement reliés aux conteneurs :

- `api/src`
- `client/src`
- `client/public`

Les modifications du code sont détectées par `tsx watch` pour l’API et par Next.js pour le client.

Après un changement de dépendances de l’API ou du client, ou de leurs Dockerfiles, reconstruire les images :

```bash
docker compose up -d --build
```

Une modification des outils de commit installés à la racine ne nécessite pas de reconstruire les images Docker.

### Arrêter et redémarrer

Arrêter les services et supprimer leurs conteneurs :

```bash
docker compose down
```

Les données PostgreSQL restent conservées dans le volume nommé `postgres_data`.

Redémarrer avec les images déjà construites :

```bash
docker compose up -d
```

Les variables `POSTGRES_DB`, `POSTGRES_USER` et `POSTGRES_PASSWORD` servent à la première initialisation de PostgreSQL. Les modifier ensuite dans `.env` ne modifie pas une base déjà enregistrée dans le volume.

### Dépannage : erreur Docker Bake

Si la construction échoue avec `additional privileges requested` et `--allow=fs.read`, construire directement les images :

```bash
docker build -t apo-devlivery-api ./api
docker build -t apo-devlivery-client ./client
docker compose up -d --no-build
```

Ces noms d’images correspondent au nom de projet Compose `apo-devlivery`, utilisé lorsque le dépôt est placé dans un dossier portant ce nom.

### Configuration actuelle

Cette configuration lance les serveurs de développement. La configuration du déploiement en production sur VPS sera documentée séparément.

## Conventions Git

Le code, les noms de branches, les messages de commit et les titres de pull requests sont en anglais. Le README et la documentation de projet restent en français.

### Commits

Utiliser le format Conventional Commits : `type(scope): description`.

- Types autorisés : `feat`, `fix`, `docs`, `chore`, `test`, `refactor`, `style`.
- Le `scope` est obligatoire et désigne un sujet ou une partie du projet, par exemple `auth`, `order`, `client`, `api`, `db` ou `docker`.
- La description est en anglais, à l’impératif, sans point final, de 72 caractères maximum.

Exemples :

```text
feat(order): add POST /orders route
fix(auth): correct the session cookie
chore(husky): validate commit messages
```

### Validation des messages de commit

Le dépôt utilise deux outils complémentaires :

- **Husky** configure les hooks Git, c’est-à-dire les scripts exécutés automatiquement à certaines étapes d’un commit.
- **commitlint** vérifie que le message respecte les règles configurées dans `commitlint.config.js`.

Ces outils s’exécutent sur l’ordinateur du développeur, là où Git est utilisé. Ils ne nécessitent pas que les conteneurs Docker soient démarrés.

#### Installation sur chaque ordinateur

Installer Node.js et pnpm **12.15.0**, puis vérifier leur disponibilité :

```bash
node --version
pnpm --version
```

Après avoir cloné le dépôt ou récupéré les changements introduisant Husky, installer les outils depuis la racine :

```bash
pnpm install
```

Cette commande installe les dépendances déclarées dans le `package.json` racine. Elle exécute également le script `prepare`, qui active Husky pour cette copie du dépôt.

Les dépendances de l’API et du client restent gérées séparément dans leurs environnements Docker.

Vérifier la configuration des hooks :

```bash
git config --get core.hooksPath
```

Le résultat attendu est :

```text
.husky/_
```

Chaque membre de l’équipe doit effectuer cette installation sur son ordinateur : un `git pull` récupère les fichiers de configuration, mais n’installe pas les dépendances et n’active pas les hooks à lui seul.

#### Fonctionnement

Lors d’un `git commit`, Git déclenche le hook `.husky/commit-msg`, qui transmet le message à commitlint.

La configuration vérifie notamment :

- que le type appartient à la liste autorisée ;
- que le scope est présent ;
- que la description est présente et ne dépasse pas 72 caractères ;
- que la description ne se termine pas par un point.

L’anglais et l’emploi de l’impératif restent vérifiés lors de la relecture.

Si le message est refusé, le commit n’est pas créé. Les modifications restent disponibles : corriger le message, puis relancer le commit.

Pour vérifier un message sans créer de commit :

```bash
echo "chore(husky): validate commit messages" | pnpm exec commitlint --verbose
```

#### Fichiers partagés avec l’équipe

Les fichiers suivants doivent être versionnés :

- `package.json` à la racine ;
- `pnpm-lock.yaml` à la racine ;
- `commitlint.config.js` ;
- `.husky/commit-msg` ;
- `.husky/pre-commit`, `.prettierrc` et `.prettierignore`.

Le dossier `node_modules/` et les fichiers internes générés dans `.husky/_/` ne doivent pas être versionnés.

Les hooks locaux peuvent être contournés. Pour rendre la validation obligatoire avant une fusion, il faut également prévoir un contrôle automatique sur les pull requests.

#### Mise en forme du code

**Prettier** met le code en forme (indentation, guillemets, points-virgules) et **lint-staged** ne l’applique qu’aux fichiers du commit en cours. Lors d’un `git commit`, le hook `.husky/pre-commit` reformate automatiquement les fichiers `.ts`, `.tsx`, `.js`, `.mjs`, `.json` et `.css` modifiés, puis les inclut dans le commit. Aucune commande supplémentaire n’est à lancer.

Pour formater un fichier à la main : `pnpm exec prettier --write chemin/du/fichier`. Les dossiers générés (`api/src/generated`, `dist`, `.next`) et `pnpm-lock.yaml` sont ignorés, voir `.prettierignore`.

### Branches et pull requests

- `main` correspond à la version de production. Elle reçoit les versions livrées depuis `dev`.
- `dev` est la branche commune de développement et d’intégration.
- Chaque branche de tâche est créée depuis `dev`, puis intégrée à `dev` par une pull request relue par un autre membre de l’équipe.
- Quand une version est prête à être livrée, une pull request de `dev` vers `main` est relue avant la mise en production.
- Ne pas intégrer directement ses changements dans `dev` ou `main`.

Les branches de tâche suivent le format `type/description-courte` : types `feat`, `fix`, `chore`, `docs` ; description en anglais, en kebab-case, de 2 à 4 mots, avec un mot du glossaire.

Exemples :

```text
feat/order-create
fix/login-cookie
chore/docker-bootstrap
```

Les titres des pull requests suivent le format Conventional Commits indiqué ci-dessus.

### Test unitaires et tests d'intégration

Un fichier de tests d'intégration a été rajouté pour `order.controllser.ts`. Afin de s'assurer que les commits fonctionnent, penser à mettre à jour le nouveau fichier d'environnement.

- Accéder au fichier `api/src/test/config` et y créer un fichier `.env.test` sur la base du modèle existant.
- Les tests unitaires sont désormais séparés des tests d'intégration, et `package.json a été mis à jor en conséquence`. La commande `pnpm test` lance tous les tests, et des commandes `test:unit` et `test:int` lancent soit l'un, soit l'autre.
- Les fichiers de test ont été renommés pour refléter les changements décrits plus haut.

## Commandes et propositions

Les commandes ouvertes et les demandes directes n'ont plus de délai de réponse ni d'expiration.
Seul le statut d'une proposition (`pending`, `accepted`, `declined`) détermine si une réponse est possible.
Les anciennes colonnes `deadline_at` et `expires_at` restent conservées pour ne pas supprimer de données ; elles ne sont plus utilisées par l'application.
La migration `20261112120000_remove_proposal_time_limit` rend `expires_at` facultatif.

- Une candidature ou une demande directe exige un développeur disponible qui maîtrise la stack demandée.
- La disponibilité est également vérifiée au moment de l'acceptation. Elle n'est pas modifiée automatiquement : plusieurs commandes restent possibles pour un développeur disponible.
- Le client peut annuler une commande uniquement lorsqu'elle est encore en recherche (`PATCH /api/orders/:id/cancel`). Les propositions en attente sont alors refusées.
- Le développeur affecté termine le travail (`PATCH /api/orders/:id/complete`), puis le client valide (`PATCH /api/orders/:id/validate`).
- Une commande clôturée reste consultable ; sa messagerie est en lecture seule.
- Le paiement est fictif (mode test de Stripe) : chaque commande est un forfait d'une heure. Une empreinte est prise quand le client choisit un développeur, puis débitée quand il confirme la fin du travail.
- Sans réponse du client, le débit est automatique 15 minutes après la lecture de la notification, ou 24 heures après la fin du travail.
- En local, lancer `stripe listen --forward-to localhost:3001/api/webhooks/stripe` : sans ce relais, les paiements ne font pas avancer les commandes. La carte de test est `4242 4242 4242 4242`.

Les pages de commandes et les tableaux de bord n'utilisent plus de rafraîchissement périodique.
Le socket envoie `order:updated` aux personnes concernées après un changement, et `orders:open-updated` aux développeurs lorsque la liste publique change.
`developer:updated` actualise les droits après un changement de disponibilité ou de profil.
Les données sont ensuite relues par l'API, qui conserve les vérifications d'accès.
Un retour sur l'onglet ou une reconnexion recharge également les données pour récupérer les changements manqués.
Après récupération de ces changements, appliquer les migrations et régénérer le client Prisma avant de relancer l'API, suivant les commandes Docker du projet.
