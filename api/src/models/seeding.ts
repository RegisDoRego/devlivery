import { fakerFR as faker } from "@faker-js/faker";
import argon2 from "argon2";
import { prisma } from "./index.js";
import { Availability, Speciality } from "../generated/prisma/client.ts";

faker.seed(42);

await prisma.stack.createMany({
  data: [
    { name: "React" },
    { name: "Node.js" },
    { name: "TypeScript" },
    { name: "Next.js" },
    { name: "Express" },
    { name: "Docker" },
    { name: "PostgreSQL" },
    { name: "Vue.js" },
  ],
  skipDuplicates: true,
});

const stacks = await prisma.stack.findMany();
// One shared password for every fake developer
const password = await argon2.hash("P@ssword123");

for (let i = 1; i <= 20; i++) {
  const email = `dev${i}@devlivery.test`;

  await prisma.user.upsert({
    where: { email },
    update: {},
    create: {
      firstname: faker.person.firstName(),
      lastname: faker.person.lastName(),
      email,
      password,
      developerProfile: {
        create: {
          priceHour: faker.number.float({
            min: 25,
            max: 150,
            fractionDigits: 2,
          }),
          availability: faker.helpers.enumValue(Availability),
          specialities: {
            create: faker.helpers
              .arrayElements(Object.values(Speciality), { min: 1, max: 2 })
              .map((speciality) => ({ speciality })),
          },
          stacks: {
            create: faker.helpers
              .arrayElements(stacks, { min: 1, max: 3 })
              .map((stack) => ({ stackId: stack.id })),
          },
        },
      },
    },
  });
}

await prisma.$disconnect();

/*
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

  console.log(`✅ Seed terminé : ${DEVELOPER_COUNT} développeurs créés avec succès.`);*/
