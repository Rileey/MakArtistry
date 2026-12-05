"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { Check, Pencil, Share2, ShoppingCart } from "lucide-react";
import type { CartCustomization, Product, ProductField } from "@/lib/types";
import { computePrice, rulesMatch, validateConfiguration } from "@/lib/pricing";
import { formatNaira } from "@/lib/data/products";
import { useCart } from "@/components/cart/CartContext";
import { track } from "@/lib/analytics/track";
import { noteAdded, noteError, noteOptionChange } from "@/lib/analytics/product-visit";
import { isProductAvailable, productAvailableQuantity } from "@/lib/inventory";
import {
  ColourWheelField,
  MultiSelectImagesField,
  QuantityField,
  SegmentedField,
  SelectField,
  SwatchesField,
  TextareaField,
  TextField,
  ToggleField,
  UploadField,
} from "./fields";
import { Accordion } from "./Accordion";
import { useProductImages } from "./ProductImages";
import { IllustrationModal, type IllustrationConfig } from "./IllustrationModal";

function FieldRenderer({
  field,
  value,
  onChange,
  error,
  onOpenModal,
  illustration,
  eagerImage,
  note,
}: {
  field: ProductField;
  eagerImage?: string;
  note?: string;
  value: CartCustomization[string];
  onChange: (v: CartCustomization[string]) => void;
  error?: string;
  onOpenModal: () => void;
  illustration?: IllustrationConfig;
}) {
  switch (field.type) {
    case "select":
      return <SelectField field={field} value={value} onChange={onChange} error={error} />;
    case "segmented":
      return <SegmentedField field={field} value={value} onChange={onChange} error={error} />;
    case "swatches":
      return <SwatchesField field={field} value={value} onChange={onChange} error={error} />;
    case "quantity":
      return <QuantityField field={field} value={value} onChange={onChange} error={error} />;
    case "toggle":
      return <ToggleField field={field} value={value} onChange={onChange} error={error} note={note} />;
    case "text":
      return <TextField field={field} value={value} onChange={onChange} error={error} />;
    case "textarea":
      return <TextareaField field={field} value={value} onChange={onChange} error={error} />;
    case "upload":
      return <UploadField field={field} value={value} onChange={onChange} error={error} />;
    case "colourWheel":
      return <ColourWheelField field={field} value={value} onChange={onChange} error={error} />;
    case "multiSelectImages":
      return <MultiSelectImagesField field={field} value={value} onChange={onChange} error={error} eagerImage={eagerImage} />;
    case "modalFlow":
      return (
        <div>
          <button
            onClick={onOpenModal}
            className={`flex w-full items-center justify-between border px-4 py-3 text-sm transition-colors ${
              illustration
                ? "border-mauve bg-mauve-pale text-mauve-deep"
                : "border-line bg-surface hover:border-line-strong"
            }`}
          >
            <span className="flex items-center gap-2">
              {illustration ? (
                <>
                  <Check className="h-4 w-4" strokeWidth={2} />
                  Custom Illustration Added
                </>
              ) : (
                <>
                  <Pencil className="h-4 w-4" strokeWidth={1.5} />
                  {field.label}
                </>
              )}
            </span>
            <span className="text-xs underline">{illustration ? "Edit" : "Start"}</span>
          </button>
          {error && <p className="mt-1 text-xs text-red-600" role="alert">{error}</p>}
        </div>
      );
    default:
      return null;
  }
}

export function Configurator({ product }: { product: Product }) {
  const { addItem } = useCart();
  const available = isProductAvailable(product);
  const availableQuantity = productAvailableQuantity(product);
  // The + button stops at the stock left, not only at the product's own maximum.
  const withinStock = (field: ProductField): ProductField =>
    availableQuantity === null ? field : { ...field, max: Math.max(field.min ?? 1, Math.min(field.max ?? Infinity, availableQuantity)) };
  const [config, setConfig] = useState<CartCustomization>({
    quantity: product.fields.find((f) => f.type === "quantity")?.min ?? 1,
    // A field the admin gave a default opens already chosen, so the page shows a real variant.
    ...Object.fromEntries(product.fields.filter((f) => f.defaultValue !== undefined).map((f) => [f.id, f.defaultValue!])),
  });
  const [illustration, setIllustration] = useState<IllustrationConfig | undefined>();
  const [modalOpen, setModalOpen] = useState(false);
  const [showErrors, setShowErrors] = useState(false);
  const [addState, setAddState] = useState<"idle" | "adding" | "added">("idle");
  const productImages = useProductImages();

  // What a switch costs, told to the buyer only once they turn it on.
  const feeNote = (field: ProductField) => {
    const rule = product.pricingRules.find(({ when }) => when.length === 1 && when[0].fieldId === field.id && when[0].operator === "truthy");
    if (!rule?.amount) return undefined;
    const opens = product.fields.some(({ visibleWhen }) => visibleWhen?.some(({ fieldId }) => fieldId === field.id));
    return rule.adjustmentType === "perUnit"
      ? `Adds ${formatNaira(rule.amount)} per item${opens ? " once you choose an option below" : ""}.`
      : `Adds ${formatNaira(rule.amount)} to your order${opens ? " once you choose an option below" : ""}.`;
  };
  // A colour with its own photos shows them in the gallery and the cart.
  const photosFor = (chosen: CartCustomization) => {
    const photos = product.fields.flatMap((field) => field.options?.find((option) => option.value === chosen[field.id])?.gallery ?? []);
    return photos.length ? photos : null;
  };

  const visibleFields = useMemo(
    () => product.fields.filter((f) => rulesMatch(f.visibleWhen, config)),
    [product.fields, config]
  );

  const price = useMemo(() => computePrice(product, config), [product, config]);

  const issues = useMemo(() => {
    const base = validateConfiguration(product, config);
    const needsIllustration =
      config.cardDesign === "custom-illustration" && !illustration;
    if (needsIllustration) {
      base.push({ fieldId: "illustration", message: "Please complete your custom illustration" });
    }
    return base;
  }, [product, config, illustration]);

  const errorFor = (id: string) =>
    showErrors ? issues.find((i) => i.fieldId === id)?.message : undefined;

  function set(fieldId: string, value: CartCustomization[string]) {
    const next = { ...config, [fieldId]: value };
    setConfig(next);
    if (product.fields.find(({ id }) => id === fieldId)?.options?.some(({ gallery }) => gallery?.length)) productImages.show(photosFor(next));
    // Whether the choice made the order dearer than the price on the shelf is the one thing worth
    // knowing about an option change: a run of these with no add to cart is a price objection.
    const chosen = computePrice(product, next);
    noteOptionChange(product.price != null && chosen.unitPrice > product.price);
    track("product_option_changed", { productSlug: product.slug, field: fieldId, unitPrice: chosen.unitPrice });
  }

  async function addToCart() {
    if (issues.length > 0) {
      setShowErrors(true);
      noteError();
      return;
    }
    setAddState("adding");
    const customization: CartCustomization = { ...config };
    if (illustration) {
      customization.illustration = {
        type: illustration.type,
        brief: illustration.brief,
        notes: illustration.notes,
      };
    }
    // Server-side authoritative validation + pricing
    try {
      const res = await fetch("/api/product-config/validate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slug: product.slug, config: customization }),
      });
      if (!res.ok) {
        setAddState("idle");
        setShowErrors(true);
        noteError();
        return;
      }
      const verified = await res.json();
      addItem({
        productSlug: product.slug,
        title: product.title,
        image: photosFor(config)?.[0] ?? product.images[0],
        unitPrice: verified.unitPrice,
        quantity: verified.quantity,
        customization,
        breakdown: verified.breakdown,
      });
      noteAdded();
      track("add_to_cart", {
        productSlug: product.slug,
        currency: "NGN",
        value: verified.unitPrice * verified.quantity,
        quantity: verified.quantity,
        items: [{ item_id: product.slug, item_name: product.title, item_category: product.category, price: verified.unitPrice, quantity: verified.quantity }],
      });
      setAddState("added");
      setTimeout(() => setAddState("idle"), 2000);
    } catch {
      setAddState("idle");
      noteError();
    }
  }

  const isPanel = product.layout === "options-panel";

  // An option can carry its own description details and shipping copy; otherwise the product's show.
  const chosenOption = product.optionDetails?.[String(config.size ?? "")];
  const details = chosenOption?.details.length ? chosenOption.details : product.details;
  const shippingNote = chosenOption?.shippingNote || product.shippingNote;

  const body = (
    <>
      {isPanel && (
        <div className="mb-5 flex items-center justify-between border-b border-line pb-4">
          <h2 className="font-display text-lg font-medium">Options</h2>
          <button className="flex items-center gap-1.5 text-xs text-ink-soft hover:text-mauve">
            Share
            <Share2 className="h-3.5 w-3.5" strokeWidth={1.5} />
          </button>
        </div>
      )}

      <div className="space-y-6">
        <AnimatePresence initial={false}>
          {visibleFields.map((field) => (
            <motion.div
              key={field.id}
              initial={{ opacity: 0, height: 0, y: -8 }}
              animate={{ opacity: 1, height: "auto", y: 0 }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.28 }}
              className="overflow-visible"
            >
              <FieldRenderer
                field={field.type === "quantity" ? withinStock(field) : field}
                value={config[field.id]}
                onChange={(v) => set(field.id, v)}
                error={errorFor(field.id)}
                onOpenModal={() => setModalOpen(true)}
                illustration={illustration}
                eagerImage={product.images[0]}
                note={field.type === "toggle" ? feeNote(field) : undefined}
              />
              {field.helpText && <p className="mt-1.5 text-xs text-ink-soft">{field.helpText}</p>}
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      {product.price != null && (
        <div className="mt-6 flex items-baseline justify-between border-t border-line pt-4">
          <span className="text-sm text-ink-soft">Subtotal</span>
          <motion.span
            key={price.subtotal}
            initial={{ opacity: 0.4, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2 }}
            className="font-display text-2xl font-medium"
            aria-live="polite"
          >
            {formatNaira(price.subtotal)}
          </motion.span>
        </div>
      )}
      {product.price != null && price.quantity > 1 && (
        <p className="mt-1 text-right text-xs text-ink-muted">
          {formatNaira(price.unitPrice)} each
        </p>
      )}

      <button
        onClick={addToCart}
        disabled={!available || addState === "adding"}
        className="mt-5 flex h-12 w-full items-center justify-center gap-2 bg-mauve text-sm font-medium text-white transition-colors duration-200 hover:bg-mauve-hover disabled:opacity-70"
      >
        {!available ? (
          "Currently unavailable"
        ) : addState === "adding" ? (
          "Adding…"
        ) : addState === "added" ? (
          <>
            <Check className="h-4 w-4" /> Added to Cart
          </>
        ) : (
          <>
            <ShoppingCart className="h-4 w-4" strokeWidth={1.5} />
            Add to Cart
          </>
        )}
      </button>
      {available && availableQuantity !== null && (
        <p className="mt-2 text-center text-xs text-ink-muted">
          {availableQuantity} available
        </p>
      )}
      {showErrors && issues.length > 0 && (
        <p className="mt-2 text-center text-xs text-red-600" role="alert">
          {issues[0].message}
        </p>
      )}

      <p className="mt-4 text-center text-xs text-ink-muted">
        Need more options?{" "}
        <Link href="/custom-order" className="text-mauve underline">
          Create a custom order
        </Link>
      </p>

      <div className="mt-6">
        <Accordion title="Description">
          <p>{product.description}</p>
          <dl className="mt-3 grid grid-cols-1 gap-x-6 gap-y-1.5 sm:grid-cols-2">
            {details.map((d) => (
              <div key={d.label} className="flex gap-2 text-xs">
                <dt className="font-medium">{d.label}:</dt>
                <dd className="text-ink-muted">{d.value}</dd>
              </div>
            ))}
          </dl>
        </Accordion>
        {shippingNote && (
          <Accordion title="Shipping">
            <p>{shippingNote}</p>
          </Accordion>
        )}
      </div>
    </>
  );

  return (
    <>
      {isPanel ? (
        <div className="border border-line bg-surface px-6 py-7 sm:px-8">{body}</div>
      ) : (
        <div>{body}</div>
      )}
      <IllustrationModal
        open={modalOpen}
        initial={illustration}
        onClose={() => setModalOpen(false)}
        onSave={setIllustration}
      />
    </>
  );
}
