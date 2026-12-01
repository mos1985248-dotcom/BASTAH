-- Additive only; apply to test and verify before production release.
CREATE TABLE "terms_acceptances" (
  "user_id" TEXT NOT NULL,
  "terms_version" TEXT NOT NULL,
  "accepted_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "terms_acceptances_pkey" PRIMARY KEY ("user_id", "terms_version"),
  CONSTRAINT "terms_acceptances_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
ALTER TABLE "terms_acceptances" ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE "terms_acceptances" FROM PUBLIC;
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN
    EXECUTE 'REVOKE ALL ON TABLE "terms_acceptances" FROM anon';
  END IF;
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN
    EXECUTE 'REVOKE ALL ON TABLE "terms_acceptances" FROM authenticated';
  END IF;
END $$;
