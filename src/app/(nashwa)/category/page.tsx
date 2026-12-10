import Image from "next/image";
import Link from "next/link";
import pool from "@/database/pool";
import { CATEGORIES } from "@/lib/categories";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Categories - Nashwa",
  description: "Browse products from student shops by category.",
};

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

  let products: ProductRow[] = [];
  if (selected) {
    const productRes = await pool.query(
      `SELECT p.product_uid, p.title, p.price, s.shop_name,
              (SELECT pi.image_url FROM product_image pi WHERE pi.product_uid = p.product_uid ORDER BY pi.position ASC, pi.id ASC LIMIT 1) AS image_url
       FROM product p
       JOIN shop s ON s.shop_uid = p.shop_uid
       WHERE p.category = $1 AND p.status = 'active' AND s.status = 'approved' AND s.is_blocked = FALSE
       ORDER BY p.created_at DESC
       LIMIT 60`,
      [selected],
    );
    products = productRes.rows;
  }

  return (
    <div className="flex-1 min-h-0 overflow-y-auto custom-scrollbar">
      <div className="mx-auto max-w-5xl bg-white border border-[#eaeaea] rounded-2xl p-6 flex flex-col gap-6">
        <header className="border-b border-[#f0f0f0] pb-4">
          <h1 className="text-2xl font-bold text-[#1a1a1a]">Categories</h1>
          <p className="mt-1 text-xs text-[#787878]">Choose a category to see its products.</p>
        </header>

        <nav className="flex flex-wrap gap-2">
          {CATEGORIES.map((category) => (
            <Link
              key={category}
              href={`/category?name=${encodeURIComponent(category)}`}
              className={`px-4 py-2 text-xs border rounded-full transition-colors ${
                category === selected
                  ? "bg-[#BA5B55] border-[#BA5B55] text-white"
                  : "border-[#eaeaea] text-[#1a1a1a] hover:border-[#BA5B55] hover:text-[#BA5B55]"
              }`}
            >
              {category} ({totals.get(category) ?? 0})
            </Link>
          ))}
        </nav>

        {selected && products.length === 0 && (
          <p className="py-12 text-center text-sm text-[#787878]">No products in {selected} yet.</p>
        )}

        {products.length > 0 && (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {products.map((product) => (
              <Link
                key={product.product_uid}
                href={`/product/${product.product_uid}`}
                className="border border-[#eaeaea] rounded-xl overflow-hidden hover:border-[#BA5B55] transition-colors"
              >
                <div className="relative aspect-square bg-[#f4f4f4]">
                  {product.image_url ? (
                    <Image src={product.image_url} alt={product.title} fill sizes="25vw" className="object-cover" />
                  ) : (
                    <span className="absolute inset-0 flex items-center justify-center text-xs text-[#787878]">No photo</span>
                  )}
                </div>
                <div className="p-3 text-xs">
                  <p className="font-semibold text-[#1a1a1a] truncate">{product.title}</p>
                  <p className="text-[#787878] truncate">{product.shop_name}</p>
                  <p className="mt-1 font-bold text-[#BA5B55]">৳{Number(product.price).toFixed(0)}</p>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
