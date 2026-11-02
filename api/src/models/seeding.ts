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
