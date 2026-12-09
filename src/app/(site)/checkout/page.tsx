"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { Check } from "lucide-react";
import { useCart } from "@/components/cart/CartContext";
import { formatNaira } from "@/lib/data/products";
import { useCheckoutAnalytics } from "@/lib/analytics/use-checkout";
import { cartImageSrc } from "@/lib/cart-image";

const SHIPPING_FLAT = 2500;

/** Read on the dashboard, so these are the words the shop owner will see, not the form's keys. */
const FIELD_LABELS: Record<"email" | "firstName" | "lastName" | "phone" | "address" | "city" | "state", string> = {
  email: "Email address",
  firstName: "First name",
  lastName: "Last name",
  phone: "Phone",
  address: "Address",
  city: "City",
  state: "State",
};

const inputCls =
  "w-full border border-line bg-surface px-3 py-2.5 text-sm placeholder:text-ink-muted focus:border-mauve focus:outline-none";

export default function CheckoutPage() {
  const { items, subtotal, clear } = useCart();
  const [form, setForm] = useState({
    email: "",
    firstName: "",
    lastName: "",
    phone: "",
    address: "",
    city: "",
    state: "Lagos",
  });
  const [state, setState] = useState<"idle" | "submitting" | "error">("idle");
  const [problem, setProblem] = useState<string | null>(null);
  const [confirmed, setConfirmed] = useState<{ orderNumber: string; total: number } | null>(null);
  const { fieldTouched, noteError, notePurchase, noteShippingSubmitted } = useCheckoutAnalytics({
    items,
    subtotal,
    shipping: SHIPPING_FLAT,
  });

  function set(key: keyof typeof form, value: string) {
    setForm((f) => ({ ...f, [key]: value }));
    fieldTouched(FIELD_LABELS[key]);
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setState("submitting");
    noteShippingSubmitted();
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          items: items.map((i) => ({
            productSlug: i.productSlug,
            quantity: i.quantity,
            customization: i.customization,
          })),
        }),
      });
      if (!res.ok) {
        // Stock and rate limit refusals have nothing to do with what was typed.
        const body = (await res.json().catch(() => ({}))) as { error?: string };
        setProblem(res.status === 409 || res.status === 429 ? body.error ?? null : null);
        noteError(res.status === 409 ? "out_of_stock" : res.status === 429 ? "too_many_tries" : "details_rejected");
        setState("error");
        return;
      }
      const data = (await res.json()) as { orderNumber: string; total: number };
      notePurchase(data.orderNumber, data.total);
      setConfirmed(data);
      clear();
    } catch {
      noteError("network");
      setState("error");
    }
  }

  if (confirmed) {
    return (
      <div className="mx-auto max-w-lg px-5 py-24 text-center">
        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-mauve-pale text-mauve">
          <Check className="h-7 w-7" strokeWidth={2} />
        </span>
        <h1 className="mt-5 font-display text-3xl font-medium">Thank you for your order!</h1>
        <p className="mt-3 text-sm text-ink-soft">
          Order <span className="font-medium text-mauve">{confirmed.orderNumber}</span> confirmed —
          total {formatNaira(confirmed.total)}. A confirmation email is on its way.
        </p>
        <Link
          href="/shop"
          className="mt-8 inline-block bg-mauve px-6 py-2.5 text-sm font-medium text-white transition-colors hover:bg-mauve-hover"
        >
          Continue Shopping
        </Link>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-lg px-5 py-24 text-center">
        <h1 className="font-display text-3xl font-medium">Checkout</h1>
        <p className="mt-3 text-sm text-ink-muted">Your cart is empty</p>
        <Link
          href="/shop"
          className="mt-8 inline-block bg-mauve px-6 py-2.5 text-sm font-medium text-white transition-colors hover:bg-mauve-hover"
        >
          Shop All
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[1100px] px-5 py-12 md:px-8">
      <h1 className="font-display text-4xl font-medium">Checkout</h1>
      <div className="mt-10 grid grid-cols-1 gap-12 lg:grid-cols-[1fr_minmax(340px,0.8fr)]">
        <form method="post" onSubmit={submit} className="space-y-5">
          <h2 className="font-display text-lg font-medium">Shipping details</h2>
          <div>
            <label htmlFor="o-email" className="mb-1.5 block text-sm font-medium">Email Address</label>
            <input id="o-email" type="email" required value={form.email} onChange={(e) => set("email", e.target.value)} className={inputCls} />
          </div>
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <div>
              <label htmlFor="o-first" className="mb-1.5 block text-sm font-medium">First Name</label>
              <input id="o-first" required value={form.firstName} onChange={(e) => set("firstName", e.target.value)} className={inputCls} />
            </div>
            <div>
              <label htmlFor="o-last" className="mb-1.5 block text-sm font-medium">Last Name</label>
              <input id="o-last" required value={form.lastName} onChange={(e) => set("lastName", e.target.value)} className={inputCls} />
            </div>
          </div>
          <div>
            <label htmlFor="o-phone" className="mb-1.5 block text-sm font-medium">Phone</label>
            <input id="o-phone" type="tel" required value={form.phone} onChange={(e) => set("phone", e.target.value)} className={inputCls} />
          </div>
          <div>
            <label htmlFor="o-address" className="mb-1.5 block text-sm font-medium">Address</label>
            <input id="o-address" required value={form.address} onChange={(e) => set("address", e.target.value)} className={inputCls} />
          </div>
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <div>
              <label htmlFor="o-city" className="mb-1.5 block text-sm font-medium">City</label>
              <input id="o-city" required value={form.city} onChange={(e) => set("city", e.target.value)} className={inputCls} />
            </div>
            <div>
              <label htmlFor="o-state" className="mb-1.5 block text-sm font-medium">State</label>
              <input id="o-state" required value={form.state} onChange={(e) => set("state", e.target.value)} className={inputCls} />
            </div>
          </div>

          {state === "error" && (
            <p className="text-sm text-red-600" role="alert">
              {problem ?? "We couldn’t place your order — please check your details and try again."}
            </p>
          )}

          <button
            type="submit"
            disabled={state === "submitting"}
            className="mt-2 w-full bg-mauve py-3 text-sm font-medium text-white transition-colors hover:bg-mauve-hover disabled:opacity-60"
          >
            {state === "submitting" ? "Placing order…" : `Place Order — ${formatNaira(subtotal + SHIPPING_FLAT)}`}
          </button>
          <p className="text-center text-xs text-ink-muted">
            Demo checkout — no payment is processed.
          </p>
        </form>

        <aside className="h-fit border border-line bg-surface p-6">
          <h2 className="border-b border-line pb-3 font-display text-lg font-medium">
            Order Summary
          </h2>
          <ul className="divide-y divide-line">
            {items.map((item) => (
              <li key={item.id} className="flex gap-3 py-4">
                <div className="relative h-14 w-14 shrink-0 overflow-hidden bg-canvas-soft">
                  {cartImageSrc(item.image) && <Image src={cartImageSrc(item.image)!} alt="" fill sizes="56px" className="object-cover" />}
                </div>
                <div className="flex-1 text-sm">
                  <p className="font-medium">{item.title}</p>
                  <p className="text-xs text-ink-muted">Qty {item.quantity}</p>
                </div>
                <span className="text-sm text-mauve">
                  {formatNaira(item.unitPrice * item.quantity)}
                </span>
              </li>
            ))}
          </ul>
          <dl className="space-y-2 border-t border-line pt-4 text-sm">
            <div className="flex justify-between">
              <dt className="text-ink-soft">Subtotal</dt>
              <dd>{formatNaira(subtotal)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-ink-soft">Shipping</dt>
              <dd>{formatNaira(SHIPPING_FLAT)}</dd>
            </div>
            <div className="flex justify-between border-t border-line pt-2 font-display text-base font-medium">
              <dt>Total</dt>
              <dd>{formatNaira(subtotal + SHIPPING_FLAT)}</dd>
            </div>
          </dl>
        </aside>
      </div>
    </div>
  );
}
