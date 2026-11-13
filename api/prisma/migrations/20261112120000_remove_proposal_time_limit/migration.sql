-- Les propositions ne sont plus limitées dans le temps.
-- Les anciennes dates restent conservées, mais ne sont plus utilisées.
ALTER TABLE "proposals" ALTER COLUMN "expires_at" DROP NOT NULL;
