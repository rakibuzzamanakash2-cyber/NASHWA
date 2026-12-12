-- Campus moderators: trusted verified students who look after their campus board
ALTER TABLE "campus_member" ADD COLUMN "role" VARCHAR(20) NOT NULL DEFAULT 'member';
ALTER TABLE "campus_member" ADD CONSTRAINT "campus_member_role_check" CHECK ("role" IN ('member', 'moderator'));

-- Why a moderator or admin removed a post or comment
ALTER TABLE "community_post" ADD COLUMN "removed_reason" VARCHAR(200);
ALTER TABLE "community_comment" ADD COLUMN "removed_reason" VARCHAR(200);

-- Reports on posts and comments. Enough reports hide the item until a
-- moderator looks at it.
CREATE TABLE "community_report" (
    "report_uid" VARCHAR(50) NOT NULL,
    "reporter_uid" VARCHAR(50),
    "post_uid" VARCHAR(50) NOT NULL,
    "comment_uid" VARCHAR(50),
    "reason" VARCHAR(300) NOT NULL,
    "status" VARCHAR(20) NOT NULL DEFAULT 'pending',
    "created_at" TIMESTAMPTZ(6) DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "community_report_pkey" PRIMARY KEY ("report_uid"),
    CONSTRAINT "community_report_status_check" CHECK ("status" IN ('pending', 'resolved'))
);

-- one report per person per post, and per comment
CREATE UNIQUE INDEX "community_report_once_per_post" ON "community_report"("reporter_uid", "post_uid") WHERE "comment_uid" IS NULL;
CREATE UNIQUE INDEX "community_report_once_per_comment" ON "community_report"("reporter_uid", "comment_uid") WHERE "comment_uid" IS NOT NULL;
CREATE INDEX "community_report_open" ON "community_report"("post_uid") WHERE ("status")::text = 'pending'::text;

ALTER TABLE "community_report" ADD CONSTRAINT "community_report_reporter_uid_fkey" FOREIGN KEY ("reporter_uid") REFERENCES "users"("uid") ON DELETE SET NULL ON UPDATE NO ACTION;
ALTER TABLE "community_report" ADD CONSTRAINT "community_report_post_uid_fkey" FOREIGN KEY ("post_uid") REFERENCES "community_post"("post_uid") ON DELETE CASCADE ON UPDATE NO ACTION;
ALTER TABLE "community_report" ADD CONSTRAINT "community_report_comment_uid_fkey" FOREIGN KEY ("comment_uid") REFERENCES "community_comment"("comment_uid") ON DELETE CASCADE ON UPDATE NO ACTION;
