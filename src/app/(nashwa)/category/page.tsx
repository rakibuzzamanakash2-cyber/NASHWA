import PageShell, { EmptyState } from "@/components/PageShell";
import ProductTile, { PRODUCT_GRID } from "@/components/ProductTile";
import Link from "next/link";
import pool from "@/database/pool";
import { CATEGORIES } from "@/lib/categories";
import { getT } from "@/i18n/server";
import { categoryName } from "@/i18n/category";

// The browser tab title, in the visitor's language
export async function generateMetadata() {
  const t = await getT();
  return { title: `${t.titles.categories} - Nashwa`, description: "Browse products from student shops by category." };
}

export const dynamic = "force-dynamic";

type ProductRow = {
  product_uid: string;
  title: string;
  price: string;
  shop_name: string;
  image_url: string | null;
};

export default async function CategoryPage({
  searchParams,
}: {
  searchParams: Promise<{ name?: string }>;
}) {
  const t = await getT();
  const { name } = await searchParams;
  const selected = CATEGORIES.find((category) => category === name) ?? null;

  const countRes = await pool.query(
    `SELECT p.category, COUNT(*)::int AS total
     FROM product p
     JOIN shop s ON s.shop_uid = p.shop_uid
     WHERE p.status = 'active' AND s.status = 'approved' AND s.is_blocked = FALSE
     GROUP BY p.category`,
  );
  const totals = new Map<string, number>(countRes.rows.map((row) => [row.category, row.total]));

  // No category chosen yet: show the newest products from all of them
  const productRes = await pool.query(
      `SELECT p.product_uid, p.title, p.price, s.shop_name,
              (SELECT pi.image_url FROM product_image pi WHERE pi.product_uid = p.product_uid ORDER BY pi.position ASC, pi.id ASC LIMIT 1) AS image_url
       FROM product p
       JOIN shop s ON s.shop_uid = p.shop_uid
       WHERE ($1::text IS NULL OR p.category = $1) AND p.status = 'active' AND s.status = 'approved' AND s.is_blocked = FALSE
       ORDER BY p.created_at DESC
       LIMIT 60`,
      [selected],
    );
  const products: ProductRow[] = productRes.rows;

  return (
    <PageShell title={selected ? categoryName(t, selected) : t.lists.categories} text={selected ? undefined : t.lists.categoriesText}>
      <nav aria-label={t.a11y.categories} className="flex gap-2 overflow-x-auto custom-scrollbar -mx-2 px-2 pb-1 md:mx-0 md:px-0 md:flex-wrap">
        {CATEGORIES.map((category) => (
          <Link
            key={category}
            href={`/category?name=${encodeURIComponent(category)}`}
            aria-current={category === selected ? "page" : undefined}
            className={`${category === selected ? "order-first md:order-none" : ""} shrink-0 px-3.5 py-1.5 text-sm border rounded-full transition-colors ${
              category === selected
                ? "bg-brand border-brand text-white font-semibold"
                : "bg-white border-line hover:border-brand hover:text-brand"
            }`}
          >
            {categoryName(t, category)} <span className={category === selected ? "" : "text-muted"}>{totals.get(category) ?? 0}</span>
          </Link>
        ))}
      </nav>

      {selected && products.length === 0 && (
        <EmptyState title={t.lists.noInCategory(categoryName(t, selected))} text={t.lists.noInCategoryText} />
      )}

      {products.length > 0 && (
        <div className={PRODUCT_GRID}>
          {products.map((product) => (
            <ProductTile key={product.product_uid} product={product} />
          ))}
        </div>
      )}
    </PageShell>
  );
}
