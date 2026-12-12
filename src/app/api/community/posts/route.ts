import { NextRequest, NextResponse } from "next/server";
import prisma from "@/database/prisma";
import { authMe } from "@/app/(authentication)/lib/authMe";
import { findCampus } from "@/lib/campus";
import {
  BODY_MAX, POSTS_PER_DAY, SHOP_UPDATES_PER_WEEK,
  cleanImageUrls, isPostKind, loadBoard, postingBlockedReason, postingShop,
} from "@/lib/community";
import { NEW_ACCOUNT_POSTS_PER_DAY, isNewAccount } from "@/lib/communityModeration";

const DAY = 24 * 60 * 60 * 1000;

// GET ?board=<campus id or "all">&kind=&before=<ISO date> — a page of a board
export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const boardParam = searchParams.get("board") || "all";
  const kindParam = searchParams.get("kind");
  const before = searchParams.get("before");
  if (before && Number.isNaN(Date.parse(before))) {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
  const { user } = await authMe();
  try {
    const page = await loadBoard({
      board: boardParam === "all" ? null : boardParam.slice(0, 50),
      viewerUid: user?.uid ?? null,
      kind: isPostKind(kindParam) ? kindParam : null,
      before,
    });
    return NextResponse.json(page);
  } catch (error) {
    console.error("Community GET error:", error);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}

// POST { board, kind, body, imageUrls?, productUid? } — write a post
export async function POST(req: NextRequest) {
  if (req.headers.get("x-requested-with") !== "XMLHttpRequest") {
    return NextResponse.json({ error: "Security check failed." }, { status: 403 });
  }
  const { user, activeShopUid } = await authMe();
  if (!user) return NextResponse.json({ error: "Please log in first." }, { status: 401 });

  const input = await req.json().catch(() => null);
  if (!input || typeof input !== "object") return NextResponse.json({ error: "Invalid request." }, { status: 400 });

  const kind = isPostKind(input.kind) ? input.kind : "discussion";
  const body = typeof input.body === "string" ? input.body.trim() : "";
  if (!body) return NextResponse.json({ error: "Write something first" }, { status: 400 });
  if (body.length > BODY_MAX) return NextResponse.json({ error: "Keep the post under 2000 characters" }, { status: 400 });
  const imageUrls = cleanImageUrls(input.imageUrls);
  if (!imageUrls) return NextResponse.json({ error: "Up to 4 photos, uploaded here" }, { status: 400 });

  try {
    let board: string | null = null;
    if (typeof input.board === "string" && input.board !== "all") {
      const campus = await findCampus(input.board);
      if (!campus) return NextResponse.json({ error: "Institution not found" }, { status: 404 });
      board = campus.university_uid;
    }
    const blocked = await postingBlockedReason(user.uid, board);
    if (blocked) return NextResponse.json({ error: blocked }, { status: 403 });

    const since = new Date(Date.now() - DAY);
    const [today, fresh] = await Promise.all([
      prisma.communityPost.count({ where: { author_uid: user.uid, created_at: { gte: since } } }),
      isNewAccount(user.uid),
    ]);
    if (today >= (fresh ? NEW_ACCOUNT_POSTS_PER_DAY : POSTS_PER_DAY)) {
      return NextResponse.json({ error: "You've posted a lot today. Please try again tomorrow." }, { status: 429 });
    }

    let shopUid: string | null = null;
    if (kind === "shop_update") {
      const shop = await postingShop(user.uid, activeShopUid);
      if (!shop) return NextResponse.json({ error: "Only approved shops can post shop updates" }, { status: 403 });
      const thisWeek = await prisma.communityPost.count({
        where: { shop_uid: shop.shop_uid, kind: "shop_update", created_at: { gte: new Date(Date.now() - 7 * DAY) } },
      });
      if (thisWeek >= SHOP_UPDATES_PER_WEEK) {
        return NextResponse.json({ error: "A shop can post 2 updates a week. Try again in a few days." }, { status: 429 });
      }
      shopUid = shop.shop_uid;
    }

    let productUid: string | null = null;
    if (typeof input.productUid === "string" && input.productUid) {
      const product = await prisma.product.findFirst({
        where: { product_uid: input.productUid, status: "active" },
        select: { product_uid: true, shop_uid: true },
      });
      if (!product) return NextResponse.json({ error: "Product not found" }, { status: 404 });
      // a shop update can only show the shop's own product
      if (shopUid && product.shop_uid !== shopUid) {
        return NextResponse.json({ error: "Pick one of your shop's products" }, { status: 400 });
      }
      productUid = product.product_uid;
    }

    const post = await prisma.communityPost.create({
      data: {
        post_uid: crypto.randomUUID(),
        author_uid: user.uid,
        university_uid: board,
        shop_uid: shopUid,
        kind,
        body,
        image_urls: imageUrls,
        product_uid: productUid,
      },
      select: { post_uid: true },
    });
    return NextResponse.json({ success: true, postUid: post.post_uid });
  } catch (error) {
    console.error("Community POST error:", error);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
