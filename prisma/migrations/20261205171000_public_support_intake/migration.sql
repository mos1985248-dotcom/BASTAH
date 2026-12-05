BEGIN;

ALTER TABLE "support_tickets"
  ADD COLUMN "guestPhone" TEXT,
  ADD COLUMN "guestContactVerifiedAt" TIMESTAMP(3),
  ADD COLUMN "replyChannel" TEXT,
  ADD COLUMN "replyEmail" TEXT,
  ADD COLUMN "replyPhone" TEXT,
  ADD COLUMN "requesterName" TEXT,
  ADD COLUMN "orderReference" TEXT,
  ADD COLUMN "source" TEXT,
  ADD COLUMN "consentAt" TIMESTAMP(3),
  ADD COLUMN "transcriptConsentAt" TIMESTAMP(3);

ALTER TABLE "support_tickets"
  DROP CONSTRAINT "support_tickets_account_or_guest_check",
  ADD CONSTRAINT "support_tickets_account_or_guest_check" CHECK (
    ("userId" IS NOT NULL AND "guestEmail" IS NULL AND "guestPhone" IS NULL)
    OR ("userId" IS NULL AND (("guestEmail" IS NOT NULL) <> ("guestPhone" IS NOT NULL)))
  ),
  ADD CONSTRAINT "support_tickets_reply_channel_check" CHECK (
    ("replyChannel" IS NULL AND "replyEmail" IS NULL AND "replyPhone" IS NULL)
    OR ("replyChannel" IS NOT NULL AND (
      ("replyChannel" = 'email' AND "replyPhone" IS NULL AND (
        ("userId" IS NOT NULL AND "replyEmail" IS NOT NULL)
        OR ("userId" IS NULL AND "guestEmail" IS NOT NULL AND "replyEmail" IS NULL)
      ))
      OR ("replyChannel" = 'phone' AND "replyEmail" IS NULL AND (
        ("userId" IS NOT NULL AND "replyPhone" IS NOT NULL)
        OR ("userId" IS NULL AND "guestPhone" IS NOT NULL AND "replyPhone" IS NULL)
      ))
    ))
  ),
  ADD CONSTRAINT "support_tickets_source_check" CHECK (
    "source" IS NULL OR "source" IN ('munira', 'public_support')
  );

COMMIT;
