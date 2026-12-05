"use client";

import Image from "next/image";
import Link from "next/link";
import { ShoppingCart } from "lucide-react";
import type { Product, ProductCardVariant } from "@/lib/types";
import { formatNaira } from "@/lib/data/products";
import { useCart } from "@/components/cart/CartContext";
import { isProductAvailable } from "@/lib/inventory";
import { track } from "@/lib/analytics/track";
import { PublicEditLink } from "@/components/admin/PublicEditControls";

export function ProductCard({
  product,
  variant = "editorial",
  eager = false,
  sizes = "(max-width: 640px) 80vw, (max-width: 1024px) 40vw, 280px",
}: {
  product: Product;
  variant?: ProductCardVariant;
  eager?: boolean;
  sizes?: string;
}) {
  const { addItem } = useCart();
  const href = `/shop/${product.slug}`;
  const available = isProductAvailable(product);
  const asItem = { item_id: product.slug, item_name: product.title, item_category: product.category, price: product.price ?? undefined };

  // Which card in a listing was clicked, so a product that is shown often and never opened can be
  // told apart from one nobody is shown at all.
  const select = () => track("select_item", { productSlug: product.slug, items: [asItem] });

  function quickAdd(e: React.MouseEvent) {
    e.preventDefault();
    if (product.price == null || !available) return;
    track("add_to_cart", { productSlug: product.slug, currency: "NGN", value: product.price, quantity: 1, items: [{ ...asItem, quantity: 1 }] });
    addItem({
      productSlug: product.slug,
      title: product.title,
      image: product.images[0],
      unitPrice: product.price,
      quantity: 1,
      customization: {},
      breakdown: [{ label: product.title, amount: product.price }],
    });
  }

  if (variant === "commerce") {
    return (
      <div className="group relative flex h-full flex-col border border-line bg-surface transition-colors duration-300 hover:border-line-strong">
        <PublicEditLink
          capability={product.adminEditHref?.includes("/new") ? "productsCreate" : "productsUpdate"}
          href={product.adminEditHref ?? "/admin/products"}
          label={`Edit ${product.title}`}
        />
        <Link href={href} onClick={select} className="relative block aspect-square overflow-hidden bg-canvas-soft">
          <Image
            src={product.images[0]}
            loading={eager ? "eager" : undefined}
            alt={product.title}
            fill
            sizes={sizes}
            className="object-cover transition-transform duration-500 group-hover:scale-[1.035]"
          />
        </Link>
        <div className="flex flex-1 flex-col items-center gap-1 px-4 pb-5 pt-4 text-center">
          <Link href={href} onClick={select} className="font-display text-base font-medium hover:text-mauve">
            {product.title}
          </Link>
          <p className="text-xs text-ink-muted">{product.subtitle}</p>
          <p className="text-sm font-medium text-mauve">
            {product.price == null ? "Request Quote" : formatNaira(product.price)}
          </p>
          <button
            onClick={quickAdd}
            disabled={!available}
            className="mt-3 flex w-full items-center justify-center gap-2 border border-ink px-3 py-2 text-xs font-medium transition-colors duration-200 hover:bg-charcoal hover:text-white disabled:cursor-not-allowed disabled:border-line-strong disabled:text-ink-muted disabled:hover:bg-transparent"
          >
            <ShoppingCart className="h-3.5 w-3.5" strokeWidth={1.5} />
            {!available ? "Unavailable" : product.price == null ? "Get a Quote" : "Add to Cart"}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="group relative">
      <PublicEditLink
        capability={product.adminEditHref?.includes("/new") ? "productsCreate" : "productsUpdate"}
        href={product.adminEditHref ?? "/admin/products"}
        label={`Edit ${product.title}`}
      />
      <Link href={href} onClick={select} className="block">
        <div className="relative aspect-[1.1/1] overflow-hidden rounded-md bg-canvas-soft">
        <Image
          src={product.images[0]}
            loading={eager ? "eager" : undefined}
          alt={product.title}
          fill
          sizes={sizes}
          className="object-cover transition-transform duration-500 group-hover:scale-[1.035]"
        />
        </div>
        <h3 className="mt-3 font-display text-base font-medium transition-transform duration-300 group-hover:-translate-y-0.5">
          {product.title}
        </h3>
        <p className="mt-0.5 text-xs text-ink-muted">{product.subtitle}</p>
        <p className="mt-1 text-sm font-medium text-mauve">
          {product.price == null ? "Request Quote" : formatNaira(product.price)}
        </p>
      </Link>
    </div>
  );
}
