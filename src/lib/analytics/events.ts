// The names the site records. The ecommerce ones are GA4's own reserved names, spelled exactly, so
// Google's built-in Monetisation reports fill themselves in without any configuration. The rest are
// ours: they answer the questions GA4 cannot model, chiefly why a product or a checkout was left.

export const ECOMMERCE_EVENTS = [
  "view_item_list",
  "select_item",
  "view_item",
  "add_to_cart",
  "remove_from_cart",
  "view_cart",
  "begin_checkout",
  "add_shipping_info",
  "purchase",
] as const;

export const DIAGNOSTIC_EVENTS = [
  "page_view",
  /** A product page was open long enough to read, and nothing was added. Carries what they did. */
  "product_left",
  /** The buyer changed an option. Several of these with no add_to_cart means the price put them off. */
  "product_option_changed",
  /** The page said the product was unavailable. A buyer cannot buy what is out of stock. */
  "product_unavailable_seen",
  /** The product has no price and asks for a quote. Those convert differently and should not be
   *  counted against products that can be bought outright. */
  "product_quote_only_seen",
  /** Checkout was left without an order. Carries the last field touched and any error shown. */
  "checkout_left",
  /** The order was refused: out of stock, rate limited, a network fault, or bad details. */
  "checkout_error",
  /** Shipping was added to the total in front of the buyer. */
  "shipping_revealed",
] as const;

export type AnalyticsEventName = (typeof ECOMMERCE_EVENTS)[number] | (typeof DIAGNOSTIC_EVENTS)[number];

export const EVENT_NAMES: readonly string[] = [...ECOMMERCE_EVENTS, ...DIAGNOSTIC_EVENTS];

/** One line of a cart or order, in the shape GA4 wants. Prices are naira, as the shop shows them. */
export type AnalyticsItem = {
  item_id: string;
  item_name: string;
  item_category?: string;
  price?: number;
  quantity?: number;
};

export type AnalyticsPayload = {
  /** The product this is about, so a product's funnel can be read without opening `meta`. */
  productSlug?: string;
  /** Naira. Stored as kobo. */
  value?: number;
  quantity?: number;
  items?: AnalyticsItem[];
  currency?: string;
  transaction_id?: string;
  [key: string]: unknown;
};

/** Why a buyer might have stopped, as far as a browser can tell. Read on the admin dashboard. */
export const LEAVE_REASONS = {
  price_shown: "Saw the price and left",
  shipping_shown: "Left after shipping was added",
  unavailable: "Product was unavailable",
  quote_only: "Price on request, no quote started",
  error_shown: "An error was shown",
  configured_no_add: "Chose options but never added to cart",
  started_details: "Started filling in their details and stopped",
  glanced: "Left within a few seconds",
  read_no_add: "Read the page and left",
} as const;

export type LeaveReason = keyof typeof LEAVE_REASONS;
