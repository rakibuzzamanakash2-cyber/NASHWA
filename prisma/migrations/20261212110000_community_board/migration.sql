-- Community board posts. university_uid empty means the board for all of
-- Nashwa; otherwise the post is on that campus's board.
CREATE TABLE "community_post" (
    "post_uid" VARCHAR(50) NOT NULL,
    "author_uid" VARCHAR(50) NOT NULL,
    "university_uid" VARCHAR(50),
    "shop_uid" VARCHAR(50),
    "kind" VARCHAR(20) NOT NULL DEFAULT 'discussion',
    "body" TEXT NOT NULL,
    "image_urls" JSONB NOT NULL DEFAULT '[]',
    "product_uid" VARCHAR(50),
    "status" VARCHAR(20) NOT NULL DEFAULT 'visible',
    "is_pinned" BOOLEAN NOT NULL DEFAULT false,
    "comment_count" INTEGER NOT NULL DEFAULT 0,
    "reaction_count" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMPTZ(6) DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "community_post_pkey" PRIMARY KEY ("post_uid"),
    CONSTRAINT "community_post_kind_check" CHECK ("kind" IN ('discussion', 'question', 'recommend', 'looking_for', 'shop_update')),
    CONSTRAINT "community_post_status_check" CHECK ("status" IN ('visible', 'hidden', 'removed'))
);

CREATE INDEX "community_post_board" ON "community_post"("university_uid", "created_at" DESC) WHERE ("status")::text = 'visible'::text;
CREATE INDEX "community_post_by_author" ON "community_post"("author_uid", "created_at" DESC);
CREATE INDEX "community_post_by_shop" ON "community_post"("shop_uid", "created_at" DESC);

ALTER TABLE "community_post" ADD CONSTRAINT "community_post_author_uid_fkey" FOREIGN KEY ("author_uid") REFERENCES "users"("uid") ON DELETE CASCADE ON UPDATE NO ACTION;
ALTER TABLE "community_post" ADD CONSTRAINT "community_post_university_uid_fkey" FOREIGN KEY ("university_uid") REFERENCES "partner_university"("university_uid") ON DELETE CASCADE ON UPDATE NO ACTION;
ALTER TABLE "community_post" ADD CONSTRAINT "community_post_shop_uid_fkey" FOREIGN KEY ("shop_uid") REFERENCES "shop"("shop_uid") ON DELETE SET NULL ON UPDATE NO ACTION;
ALTER TABLE "community_post" ADD CONSTRAINT "community_post_product_uid_fkey" FOREIGN KEY ("product_uid") REFERENCES "product"("product_uid") ON DELETE SET NULL ON UPDATE NO ACTION;

-- Comments, with one level of replies (parent_uid)
CREATE TABLE "community_comment" (
    "comment_uid" VARCHAR(50) NOT NULL,
    "post_uid" VARCHAR(50) NOT NULL,
    "author_uid" VARCHAR(50) NOT NULL,
    "parent_uid" VARCHAR(50),
    "body" TEXT NOT NULL,
    "status" VARCHAR(20) NOT NULL DEFAULT 'visible',
    "created_at" TIMESTAMPTZ(6) DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "community_comment_pkey" PRIMARY KEY ("comment_uid"),
    CONSTRAINT "community_comment_status_check" CHECK ("status" IN ('visible', 'hidden', 'removed'))
);

CREATE INDEX "community_comment_by_post" ON "community_comment"("post_uid", "created_at");

ALTER TABLE "community_comment" ADD CONSTRAINT "community_comment_post_uid_fkey" FOREIGN KEY ("post_uid") REFERENCES "community_post"("post_uid") ON DELETE CASCADE ON UPDATE NO ACTION;
ALTER TABLE "community_comment" ADD CONSTRAINT "community_comment_author_uid_fkey" FOREIGN KEY ("author_uid") REFERENCES "users"("uid") ON DELETE CASCADE ON UPDATE NO ACTION;
ALTER TABLE "community_comment" ADD CONSTRAINT "community_comment_parent_uid_fkey" FOREIGN KEY ("parent_uid") REFERENCES "community_comment"("comment_uid") ON DELETE CASCADE ON UPDATE NO ACTION;

-- One "helpful" per person per post
CREATE TABLE "community_reaction" (
    "post_uid" VARCHAR(50) NOT NULL,
    "user_uid" VARCHAR(50) NOT NULL,
    "created_at" TIMESTAMPTZ(6) DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "community_reaction_pkey" PRIMARY KEY ("post_uid", "user_uid")
);

ALTER TABLE "community_reaction" ADD CONSTRAINT "community_reaction_post_uid_fkey" FOREIGN KEY ("post_uid") REFERENCES "community_post"("post_uid") ON DELETE CASCADE ON UPDATE NO ACTION;
ALTER TABLE "community_reaction" ADD CONSTRAINT "community_reaction_user_uid_fkey" FOREIGN KEY ("user_uid") REFERENCES "users"("uid") ON DELETE CASCADE ON UPDATE NO ACTION;
