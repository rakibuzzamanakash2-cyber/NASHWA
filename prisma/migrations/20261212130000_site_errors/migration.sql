-- Errors the live site ran into. The same error is one row with a count, so
-- the list stays short. Admins see them in the admin panel and get an email.
CREATE TABLE "site_error" (
    "fingerprint" VARCHAR(64) NOT NULL,
    "source" VARCHAR(20) NOT NULL,
    "message" TEXT NOT NULL,
    "stack" TEXT,
    "route" VARCHAR(300),
    "method" VARCHAR(10),
    "digest" VARCHAR(100),
    "count" INTEGER NOT NULL DEFAULT 1,
    "first_seen" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "last_seen" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "last_emailed_at" TIMESTAMPTZ(6),
    "fixed_at" TIMESTAMPTZ(6),

    CONSTRAINT "site_error_pkey" PRIMARY KEY ("fingerprint"),
    CONSTRAINT "site_error_source_check" CHECK ("source" IN ('server', 'browser'))
);

CREATE INDEX "site_error_recent" ON "site_error"("last_seen" DESC);
