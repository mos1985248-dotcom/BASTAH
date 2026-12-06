BEGIN;
ALTER TABLE "stores" ADD COLUMN "isDemo" BOOLEAN NOT NULL DEFAULT false;
UPDATE "stores" SET "isDemo" = true
WHERE "slug" IN ('متجر-نكهة-البيت-vnlhm', 'تمور-القصيم-6iy7y', 'متجر-جنى-d9lg1', 'فن-القهوة-9kirg');
COMMIT;
