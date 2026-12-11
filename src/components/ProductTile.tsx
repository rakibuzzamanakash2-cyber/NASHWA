import Link from "next/link";
import ProductPhoto from "@/components/ProductPhoto";
import { taka } from "@/lib/taka";

interface ProductTileProps {
  product: {
    product_uid: string;
    title: string;
    price: string | number;
    shop_name: string;
    image_url: string | null;
  };
}

export default function ProductTile({ product }: ProductTileProps) {
  return (
    <Link href={`/product/${product.product_uid}`} className="card group overflow-hidden flex flex-col hover:border-brand transition-colors">
      <div className="relative aspect-square bg-[#eeecea]">
        <ProductPhoto src={product.image_url} alt={product.title} sizes="(max-width: 768px) 50vw, 25vw" />
      </div>
      <div className="px-3 py-2.5 flex flex-col">
        <p className="text-base font-bold leading-tight">{taka(product.price)}</p>
        <p className="mt-0.5 text-sm truncate group-hover:text-brand">{product.title}</p>
        <p className="text-2xs text-muted truncate">{product.shop_name}</p>
      </div>
    </Link>
  );
}

export const PRODUCT_GRID = "grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-2.5 md:gap-4";
