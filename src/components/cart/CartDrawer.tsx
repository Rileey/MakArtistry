"use client";

import Image from "next/image";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { Minus, Plus, Trash2, X } from "lucide-react";
import { useEffect } from "react";
import { useCart } from "./CartContext";
import { track } from "@/lib/analytics/track";
import { cartItems } from "@/lib/analytics/cart";
import { formatNaira } from "@/lib/data/products";
import { HEX_COLOUR } from "@/lib/colours";
import { cartImageSrc } from "@/lib/cart-image";

// A chosen colour is a hex code, which says nothing as words. It is taken out of the text and shown
// as the colour itself, which is the only honest way to print one.
function summarize(customization: Record<string, unknown>): { text: string; colours: string[] } {
  const parts: string[] = [];
  const colours: string[] = [];
  for (const [k, v] of Object.entries(customization)) {
    if (k === "quantity" || k === "terms" || k === "purpose" || k === "notes" || k === "color" || k.startsWith("reference") || v === false || v === "" || v == null) continue;
    if (v === true) parts.push(k.replace(/([A-Z])/g, " $1").toLowerCase());
    else if (Array.isArray(v)) parts.push(`${v.length} games`);
    else if (typeof v === "string" && HEX_COLOUR.test(v)) colours.push(v);
    else if (typeof v === "string") parts.push(v.replace(/-/g, " "));
  }
  return { text: parts.slice(0, 3).join(" · "), colours: colours.slice(0, 4) };
}

function CartChoices({ text, colours }: { text: string; colours: string[] }) {
  if (!text && colours.length === 0) return null;
  return (
    <p className="mt-0.5 flex items-center gap-1.5 text-xs text-ink-muted">
      {text && <span className="min-w-0 truncate">{text}</span>}
      {colours.map((colour) => (
        <span
          key={colour}
          title={colour.toUpperCase()}
          aria-label={`Colour ${colour.toUpperCase()}`}
          className="size-3.5 shrink-0 rounded-full border border-line"
          style={{ backgroundColor: colour }}
        />
      ))}
    </p>
  );
}

export function CartDrawer() {
  const { items, isOpen, close, removeItem, updateQuantity, subtotal } = useCart();

  // Opening the cart is the step between adding something and starting checkout, so it is the
  // place the funnel loses people quietly. Recorded once per opening, not on every change.
  useEffect(() => {
    if (isOpen) track("view_cart", { currency: "NGN", value: subtotal, items: cartItems(items) });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only the opening itself is the event
  }, [isOpen]);

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[60] bg-[rgba(35,31,30,0.48)]"
            onClick={close}
          />
          <motion.aside
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", stiffness: 320, damping: 34 }}
            className="fixed right-0 top-0 z-[70] flex h-dvh w-full max-w-md flex-col bg-canvas"
            role="dialog"
            aria-modal="true"
            aria-label="Shopping cart"
          >
            <div className="flex items-center justify-between border-b border-line px-6 py-5">
              <h2 className="font-display text-xl font-medium">Shopping Cart</h2>
              <button aria-label="Close shopping cart" onClick={close}>
                <X className="h-5 w-5" strokeWidth={1.5} />
              </button>
            </div>

            {items.length === 0 ? (
              <div className="flex flex-1 flex-col items-center justify-center gap-4 px-6">
                <p className="text-ink-muted">Your cart is empty</p>
                <Link
                  href="/shop"
                  onClick={close}
                  className="bg-mauve px-6 py-2.5 text-sm font-medium text-white transition-colors hover:bg-mauve-hover"
                >
                  Shop All
                </Link>
              </div>
            ) : (
              <>
                <ul className="flex-1 divide-y divide-line overflow-y-auto px-6">
                  <AnimatePresence initial={false}>
                    {items.map((item) => (
                      <motion.li
                        key={item.id}
                        layout
                        exit={{ opacity: 0, x: 32 }}
                        className="flex gap-4 py-5"
                      >
                        <div className="relative h-20 w-20 shrink-0 overflow-hidden bg-canvas-soft">
                          {cartImageSrc(item.image) && <Image src={cartImageSrc(item.image)!} alt="" fill className="object-cover" sizes="80px" />}
                        </div>
                        <div className="flex min-w-0 flex-1 flex-col">
                          <div className="flex items-start justify-between gap-2">
                            <Link
                              href={`/shop/${item.productSlug}`}
                              onClick={close}
                              className="font-display text-sm font-medium hover:text-mauve"
                            >
                              {item.title}
                            </Link>
                            <button
                              aria-label={`Remove ${item.title}`}
                              onClick={() => {
                                track("remove_from_cart", {
                                  productSlug: item.productSlug,
                                  currency: "NGN",
                                  value: item.unitPrice * item.quantity,
                                  quantity: item.quantity,
                                  items: cartItems([item]),
                                });
                                removeItem(item.id);
                              }}
                              className="text-ink-muted transition-colors hover:text-mauve"
                            >
                              <Trash2 className="h-4 w-4" strokeWidth={1.5} />
                            </button>
                          </div>
                          <CartChoices {...summarize(item.customization)} />
                          <div className="mt-auto flex items-center justify-between pt-2">
                            <div className="flex items-center border border-line">
                              <button
                                aria-label="Decrease quantity"
                                className="px-2 py-1 disabled:opacity-40"
                                disabled={item.quantity <= 1}
                                onClick={() => updateQuantity(item.id, item.quantity - 1)}
                              >
                                <Minus className="h-3 w-3" />
                              </button>
                              <span className="w-8 text-center text-sm">{item.quantity}</span>
                              <button
                                aria-label="Increase quantity"
                                className="px-2 py-1"
                                onClick={() => updateQuantity(item.id, item.quantity + 1)}
                              >
                                <Plus className="h-3 w-3" />
                              </button>
                            </div>
                            <span className="text-sm font-medium text-mauve">
                              {formatNaira(item.unitPrice * item.quantity)}
                            </span>
                          </div>
                        </div>
                      </motion.li>
                    ))}
                  </AnimatePresence>
                </ul>
                <div className="border-t border-line px-6 py-5">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-ink-soft">Subtotal</span>
                    <span className="font-display text-lg font-medium">{formatNaira(subtotal)}</span>
                  </div>
                  <p className="mt-1 text-xs text-ink-muted">
                    Shipping calculated at checkout
                  </p>
                  <Link
                    href="/checkout"
                    onClick={close}
                    className="mt-4 block w-full bg-mauve py-3 text-center text-sm font-medium text-white transition-colors hover:bg-mauve-hover"
                  >
                    Checkout
                  </Link>
                </div>
              </>
            )}
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
