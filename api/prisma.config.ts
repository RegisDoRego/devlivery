import dotenv from 'dotenv';
dotenv.config({ path: '../.env' });

import { defineConfig, env } from 'prisma/config';

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: {
    seed: 'tsx src/models/seeding.ts',
  },
  datasource: {
    url: env('DATABASE_URL'),
  },
});