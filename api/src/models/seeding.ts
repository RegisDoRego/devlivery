import { faker } from "@faker-js/faker/locale/fr";
import argon2 from "argon2";
import { prisma } from "./index.ts";

const STACK_NAMES = [
  "React",
  "Next.js",
  "Node.js",
  "Express",
  "TypeScript",
  "PostgreSQL",
  "Docker",
  "Vue.js",
];

const SPECIALITIES = ["front", "back", "fullstack", "mobile", "devops", "data"] as const;

const DEVELOPER_COUNT = 20;

async function main() {
  faker.seed(42);

  // 1. Vider les tables, des enfants vers les parents
  await prisma.developerSpeciality.deleteMany();
  await prisma.developerStack.deleteMany();
  await prisma.developerProfile.deleteMany();
  await prisma.user.deleteMany();

  // 2. Créer les stacks si elles n'existent pas encore
  await prisma.stack.createMany({
    data: STACK_NAMES.map((name) => ({ name })),
    skipDuplicates: true,
  });
  const stacks = await prisma.stack.findMany();

  // 3. Un mot de passe commun
  const password = await argon2.hash("Password123!");

  // 4. Les développeurs
  for (let i = 0; i < DEVELOPER_COUNT; i++) {
    const firstname = faker.person.firstName();
    const lastname = faker.person.lastName();

    const user = await prisma.user.create({
      data: {
        firstname,
        lastname,
        email: faker.internet
          .email({ firstName: firstname, lastName: lastname })
          .toLowerCase(),
        password,
      },
    });

    const profile = await prisma.developerProfile.create({
      data: {
        userId: user.id,
        priceHour: faker.number.int({ min: 30, max: 80 }),
        availability: faker.helpers.arrayElement(["available", "unavailable"]),
      },
    });

    const devStacks = faker.helpers.arrayElements(stacks, { min: 2, max: 4 });
    await prisma.developerStack.createMany({
      data: devStacks.map((stack) => ({
        developerId: profile.id,
        stackId: stack.id,
      })),
    });

    const devSpecialities = faker.helpers.arrayElements(SPECIALITIES, { min: 1, max: 2 });
    await prisma.developerSpeciality.createMany({
      data: devSpecialities.map((speciality) => ({
        developerId: profile.id,
        speciality,
      })),
    });
  }
   
  }

  console.log(`✅ Seed terminé : ${DEVELOPER_COUNT} développeurs créés avec succès.`);


main()
  .catch((error) => {
    console.error("❌ Erreur pendant le seed :", error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });