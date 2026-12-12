import pool from "@/database/pool";
import prisma from "@/database/prisma";

// Community boards: one for all of Nashwa and one per campus.

export const POST_KINDS = ["discussion", "question", "recommend", "looking_for", "shop_update"] as const;
export type PostKind = (typeof POST_KINDS)[number];

export const BODY_MAX = 2000;
export const COMMENT_MAX = 1000;
export const IMAGES_MAX = 4;
export const PAGE_SIZE = 15;

// How much one person can post, counted from the database so it holds on
// every server
export const POSTS_PER_DAY = 10;
export const COMMENTS_PER_DAY = 60;
// A shop may post updates, but the board must not turn into ads
export const SHOP_UPDATES_PER_WEEK = 2;

export interface BoardPost {
  post_uid: string;
  kind: PostKind;
  body: string;
  image_urls: string[];
  is_pinned: boolean;
  comment_count: number;
  reaction_count: number;
  created_at: string;
  author_uid: string;
  author_name: string;
  author_photo: string | null;
  author_verified: boolean;
  /** The author moderates this post's campus board */
  author_moderator: boolean;
  university_uid: string | null;
  campus_name: string | null;
  shop_uid: string | null;
  shop_name: string | null;
  shop_photo: string | null;
  product: { product_uid: string; title: string; price: string; image_url: string | null; shop_name: string } | null;
  reacted: boolean;
}

const POST_SELECT = `
  SELECT cp.post_uid, cp.kind, cp.body, cp.image_urls, cp.is_pinned, cp.comment_count, cp.reaction_count, cp.created_at,
         cp.author_uid, u.username AS author_name, u.profile_photo_url AS author_photo,
         (cm.verify_status = 'verified' AND cm.university_uid IS NOT DISTINCT FROM COALESCE(cp.university_uid, cm.university_uid)) AS author_verified,
         (cm.role = 'moderator' AND cm.university_uid = cp.university_uid) AS author_moderator,
         cp.university_uid, COALESCE(pu.short_name, pu.university_name) AS campus_name,
         cp.shop_uid, s.shop_name, s.profile_photo_url AS shop_photo,
         CASE WHEN p.product_uid IS NOT NULL AND p.status = 'active' THEN json_build_object(
           'product_uid', p.product_uid, 'title', p.title, 'price', p.price, 'shop_name', ps.shop_name,
           'image_url', (SELECT pi.image_url FROM product_image pi WHERE pi.product_uid = p.product_uid ORDER BY pi.position ASC, pi.id ASC LIMIT 1)
         ) END AS product,
         ($1::text IS NOT NULL AND EXISTS (SELECT 1 FROM community_reaction r WHERE r.post_uid = cp.post_uid AND r.user_uid = $1)) AS reacted
  FROM community_post cp
  JOIN users u ON u.uid = cp.author_uid
  LEFT JOIN campus_member cm ON cm.user_uid = cp.author_uid
  LEFT JOIN partner_university pu ON pu.university_uid = cp.university_uid
  LEFT JOIN shop s ON s.shop_uid = cp.shop_uid
  LEFT JOIN product p ON p.product_uid = cp.product_uid
  LEFT JOIN shop ps ON ps.shop_uid = p.shop_uid
`;

const toPost = (row: Record<string, unknown>): BoardPost => ({
  ...(row as unknown as BoardPost),
  author_verified: Boolean(row.author_verified),
  author_moderator: Boolean(row.author_moderator),
  image_urls: Array.isArray(row.image_urls) ? (row.image_urls as string[]) : [],
  created_at: new Date(row.created_at as string).toISOString(),
});

// A page of a board. board: a campus id, or null for the all-Nashwa board,
// which shows every campus's posts too. Pinned posts come first on page one.
export async function loadBoard(options: {
  board: string | null;
  viewerUid: string | null;
  kind?: PostKind | null;
  before?: string | null;
}): Promise<{ posts: BoardPost[]; hasMore: boolean }> {
  const values: unknown[] = [options.viewerUid];
  const add = (value: unknown) => {
    values.push(value);
    return `$${values.length}`;
  };
  const where = ["cp.status = 'visible'"];
  if (options.board) where.push(`cp.university_uid = ${add(options.board)}`);
  if (options.kind) where.push(`cp.kind = ${add(options.kind)}`);
  if (options.before) where.push(`cp.created_at < ${add(options.before)}::timestamptz`);
  // Pins matter on a campus board, and only on its first page
  const pinFirst = options.board && !options.before ? "cp.is_pinned DESC," : "";

  const res = await pool.query(
    `${POST_SELECT}
     WHERE ${where.join(" AND ")}
     ORDER BY ${pinFirst} cp.created_at DESC
     LIMIT ${PAGE_SIZE + 1}`,
    values,
  );
  const rows = res.rows.map(toPost);
  return { posts: rows.slice(0, PAGE_SIZE), hasMore: rows.length > PAGE_SIZE };
}

export async function loadPost(postUid: string, viewerUid: string | null): Promise<BoardPost | null> {
  const res = await pool.query(`${POST_SELECT} WHERE cp.post_uid = $2 AND cp.status = 'visible'`, [viewerUid, postUid]);
  return res.rows[0] ? toPost(res.rows[0]) : null;
}

export interface BoardComment {
  comment_uid: string;
  parent_uid: string | null;
  body: string;
  created_at: string;
  author_uid: string;
  author_name: string;
  author_photo: string | null;
  author_verified: boolean;
  author_moderator: boolean;
}

export async function loadComments(postUid: string): Promise<BoardComment[]> {
  const res = await pool.query(
    `SELECT c.comment_uid, c.parent_uid, c.body, c.created_at, c.author_uid,
            u.username AS author_name, u.profile_photo_url AS author_photo,
            COALESCE(cm.verify_status = 'verified', FALSE) AS author_verified,
            COALESCE(cm.role = 'moderator' AND cm.university_uid = p.university_uid, FALSE) AS author_moderator
     FROM community_comment c
     JOIN community_post p ON p.post_uid = c.post_uid
     JOIN users u ON u.uid = c.author_uid
     LEFT JOIN campus_member cm ON cm.user_uid = c.author_uid
     WHERE c.post_uid = $1 AND c.status = 'visible'
     ORDER BY c.created_at ASC
     LIMIT 500`,
    [postUid],
  );
  return res.rows.map((row) => ({ ...row, created_at: new Date(row.created_at).toISOString() }));
}

// Who may post where: anyone signed in on the all-Nashwa board; members on
// their own campus board. Returns an error message, or null when allowed.
export async function postingBlockedReason(userUid: string, board: string | null): Promise<string | null> {
  if (!board) return null;
  const member = await prisma.campusMember.findUnique({ where: { user_uid: userUid }, select: { university_uid: true } });
  if (member?.university_uid !== board) return "Join this campus to post on its board";
  return null;
}

// The approved shop a person can post shop updates as
export async function postingShop(userUid: string, activeShopUid: string | null): Promise<{ shop_uid: string } | null> {
  return prisma.shop.findFirst({
    where: {
      owner_uid: userUid,
      status: "approved",
      is_blocked: false,
      ...(activeShopUid ? { shop_uid: activeShopUid } : {}),
    },
    select: { shop_uid: true },
    orderBy: { created_at: "asc" },
  });
}

// Only photos uploaded to Nashwa's own image store
export function cleanImageUrls(value: unknown): string[] | null {
  if (value === undefined || value === null) return [];
  if (!Array.isArray(value) || value.length > IMAGES_MAX) return null;
  const cloud = process.env.CLOUDINARY_CLOUD_NAME;
  for (const url of value) {
    if (typeof url !== "string" || url.length > 500) return null;
    const ok = url.startsWith("https://res.cloudinary.com/") && (!cloud || url.startsWith(`https://res.cloudinary.com/${cloud}/`));
    if (!ok) return null;
  }
  return value as string[];
}

export const isPostKind = (value: unknown): value is PostKind =>
  typeof value === "string" && (POST_KINDS as readonly string[]).includes(value);
