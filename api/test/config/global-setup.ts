import { execSync } from "node:child_process"; // Permet de lancer des commandes de terminal
import type { Server } from "node:http"; // Permet de lancer un serveur http
import { after, before, beforeEach, type TestContext } from "node:test";
import { app } from "../../src/app.ts";
import { prisma } from "../../src/models/index.ts";

// ================================================================================
// Objectif de ce fichier : mettre en place l'environnement des tests d'intégration

// === AVANT le lancement des tests ===
// Création d'une BDD de test (devliverytest)
// Chargement des variables d'environnement (.env.test) à l'aide du flag --env-file
// Création des tables dans la BDD de test (run les migrations)
// Lancement du serveur Express

// === Entre chaque test ===
// On vide les tables

// === APRES les tests ===
// Déconnexion du client BDD Prisma
// Arrêt du serveur serveur Express de test
// Suppression de la BDD de test
// ================================================================================

// Serveur HTTP (de test)
let server: Server;

// Hook before : s'exécute une fois avant l'ensemble des tests
// Cross-platform wait
const wait = (ms: any) => new Promise((resolve) => setTimeout(resolve, ms));

before(async () => {
  try {
    execSync(`docker rm -f devliverytest`, { stdio: "ignore" });
  } catch {
    // Container doesn't exist, continue
  }

  // Docker run command remains the same
  execSync(
    `docker run -d --name devliverytest -p ${process.env.POSTGRES_PORT}:5432 -e POSTGRES_USER=${process.env.POSTGRES_USER} -e POSTGRES_PASSWORD=${process.env.POSTGRES_PASSWORD} -e POSTGRES_DB=${process.env.POSTGRES_DB} postgres:18`,
  );

  // Attendre que PostgreSQL accepte les connexions (l'initialisation de postgres:18 prend quelques secondes)
  await waitForDatabase();

  // Appliquer les migrations versionnées (même schéma qu'en production)
  execSync(`pnpm exec prisma migrate deploy`, { stdio: "inherit" });

  server = app.listen(process.env.PORT);
});

// Hook beforeEach : s'exécute une fois avant chaque test
beforeEach(async (t) => {
  (t as TestContext).mock.method(console, "info", () => {});

  await truncateTables();
});

// Hook after : s'exécute une fois après l'ensemble des tests
after(async () => {
  // On éteint le serveur HTTP
  server.close();

  // On déconnecte la connexion à la BDD
  await prisma.$disconnect();

  // On éteint la base de données de test
  execSync(`docker rm -f devliverytest`);
});

// Interroge pg_isready jusqu'à ce que la BDD de test soit prête
async function waitForDatabase(retries = 30, delayMs = 500) {
  for (let attempt = 0; attempt < retries; attempt++) {
    try {
      execSync(
        `docker exec devliverytest pg_isready -h localhost -U ${process.env.POSTGRES_USER} -d ${process.env.POSTGRES_DB}`,
        { stdio: "ignore" },
      );
      return;
    } catch {
      await wait(delayMs);
    }
  }
  throw new Error("Test database did not become ready in time");
}

// Sert à vider les tables
async function truncateTables() {
  // https://stackoverflow.com/questions/3327312/how-can-i-drop-all-the-tables-in-a-postgresql-database
  await prisma.$executeRawUnsafe(`
    DO $$ DECLARE
      r RECORD;
    BEGIN
      FOR r IN (SELECT tablename FROM pg_tables WHERE schemaname = 'public') LOOP
        EXECUTE 'TRUNCATE TABLE "' || r.tablename || '" RESTART IDENTITY CASCADE';
      END LOOP;
    END $$;
  `);
}
