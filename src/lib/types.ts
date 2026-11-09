export type ProductCardVariant = "editorial" | "commerce";

type ProductFieldType =
  | "select"
  | "segmented"
  | "swatches"
  | "quantity"
  | "toggle"
  | "text"
  | "textarea"
  | "upload"
  | "multiSelectImages"
  | "imageChoice"
  | "modalFlow";

export interface VisibilityRule {
  fieldId: string;
  operator: "equals" | "notEquals" | "includes" | "greaterThan" | "truthy";
  value?: string | number | boolean;
}

export interface PricingRule {
  id: string;
  when: VisibilityRule[];
  adjustmentType: "fixed" | "perUnit";
  amount: number;
  label: string;
}

interface FieldOption {
  value: string;
  label: string;
  priceDelta?: number;
  color?: string;
  image?: string;
  gallery?: string[];
}

export interface ProductField {
  id: string;
  type: ProductFieldType;
  label: string;
  placeholder?: string;
  options?: FieldOption[];
  min?: number;
  max?: number;
  minSelections?: number;
  maxSelections?: number;
  required?: boolean;
  visibleWhen?: VisibilityRule[];
  helpText?: string;
}

export interface Product {
  adminEditHref?: string;
  slug: string;
  title: string;
  category: string;
  categorySlug: string;
  subtitle: string;
  description: string;
  price: number | null; // null = quote only
  images: string[];
  layout: "simple" | "options-panel" | "wizard" | "illustration";
  fields: ProductField[];
  pricingRules: PricingRule[];
  details: { label: string; value: string }[];
  shippingNote: string;
  related: string[];
  badge?: "custom" | "out-of-stock";
  inventoryManaged?: boolean;
  isAvailable?: boolean;
  availableQuantity?: number;
}

export interface CartCustomization {
  [fieldId: string]: string | number | boolean | string[] | Record<string, string>;
}

export interface CartItem {
  id: string;
  productSlug: string;
  title: string;
  image: string;
  unitPrice: number;
  quantity: number;
  customization: CartCustomization;
  breakdown: { label: string; amount: number }[];
}

export type ShopTagKind = "event" | "collection";

export interface ShopTag {
  kind: ShopTagKind;
  slug: string;
  name: string;
  description?: string;
  products: string[];
}

export interface ShopCategory {
  slug: string;
  name: string;
  description?: string;
  tabs: string[];
  variant: ProductCardVariant;
  products: string[];
}
