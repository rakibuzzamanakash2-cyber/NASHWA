-- People who joined a campus. One campus per person; a student ID card
-- checked by an admin makes them a verified student there.
CREATE TABLE "campus_member" (
    "user_uid" VARCHAR(50) NOT NULL,
    "university_uid" VARCHAR(50) NOT NULL,
    "student_id" VARCHAR(100),
    "id_card_url" TEXT,
    "verify_status" VARCHAR(20) NOT NULL DEFAULT 'none',
    "reject_note" VARCHAR(200),
    "joined_at" TIMESTAMPTZ(6) DEFAULT CURRENT_TIMESTAMP,
    "verified_at" TIMESTAMPTZ(6),

    CONSTRAINT "campus_member_pkey" PRIMARY KEY ("user_uid"),
    CONSTRAINT "campus_member_verify_status_check" CHECK ("verify_status" IN ('none', 'pending', 'verified', 'rejected'))
);

CREATE INDEX "campus_member_by_university" ON "campus_member"("university_uid");
CREATE INDEX "campus_member_waiting" ON "campus_member"("joined_at") WHERE ("verify_status")::text = 'pending'::text;

ALTER TABLE "campus_member" ADD CONSTRAINT "campus_member_user_uid_fkey" FOREIGN KEY ("user_uid") REFERENCES "users"("uid") ON DELETE CASCADE ON UPDATE NO ACTION;
ALTER TABLE "campus_member" ADD CONSTRAINT "campus_member_university_uid_fkey" FOREIGN KEY ("university_uid") REFERENCES "partner_university"("university_uid") ON DELETE CASCADE ON UPDATE NO ACTION;
