import { MEDIA_BASE } from "@/lib/data/media";
export const PORTFOLIO_CATEGORIES = [
  "All",
  "Boxes & Packaging",
  "Digital Design",
  "Cards & Prints",
  "Journals",
] as const;

export type PortfolioCategory = (typeof PORTFOLIO_CATEGORIES)[number];

export type PortfolioItem = {
  id: number;
  title: string;
  image: string;
  width: number;
  height: number;
  categories: Exclude<PortfolioCategory, "All">[];
};

// The project order, names, imagery and intrinsic image dimensions mirror the
// captured get-inspired.html page. Categories make the original folder tabs
// functional without depending on its removed Livewire backend.
export const PORTFOLIO_ITEMS: PortfolioItem[] = [
  { id: 1, title: "#JP2025", image: "/images/01JX65CE0WHFZRHZY9T5986SR8.webp", width: 2672, height: 2791, categories: ["Boxes & Packaging"] },
  { id: 2, title: "O&S", image: `${MEDIA_BASE}/makartistry/site-content/01JX68B45134Y1EGD62VQFBS6P.webp`, width: 1170, height: 1750, categories: ["Digital Design"] },
  { id: 3, title: "Pearls & Prosecco", image: "/images/01JX68RBSP3GK9YPGB9APJXG67.webp", width: 2268, height: 4032, categories: ["Cards & Prints"] },
  { id: 4, title: "Rendoll", image: `${MEDIA_BASE}/makartistry/products/01JX69FZ22583ZQRHYR8RC1YC2.webp`, width: 3024, height: 3190, categories: ["Boxes & Packaging"] },
  { id: 5, title: "The Geng's Brunch", image: `${MEDIA_BASE}/makartistry/products/01JX6A6Z0M72D52MJ4PDT58CSG.webp`, width: 3024, height: 4032, categories: ["Cards & Prints"] },
  { id: 6, title: "Sarani Events", image: `${MEDIA_BASE}/makartistry/products/01JX6AM86DBVMMCXXJNN1DHAZQ.webp`, width: 3024, height: 4032, categories: ["Cards & Prints"] },
  { id: 7, title: "Kunbi Skin", image: `${MEDIA_BASE}/makartistry/products/01JX6B5MZEVRM3XHKEA6RR4YQH.webp`, width: 2268, height: 4032, categories: ["Digital Design"] },
  { id: 8, title: "Adama", image: `${MEDIA_BASE}/makartistry/products/01JX6BY7FJVA530JXN6FGZ3B4Z.webp`, width: 1170, height: 1276, categories: ["Digital Design"] },
  { id: 9, title: "#ForeverHM", image: `${MEDIA_BASE}/makartistry/products/01JXNNAS0WTZ561NRNE275HA70.webp`, width: 3024, height: 4032, categories: ["Boxes & Packaging"] },
  { id: 10, title: "Tuxedo Boxes", image: `${MEDIA_BASE}/makartistry/products/01JXNPJW588W59J4KSA7ZP5PD2.webp`, width: 3024, height: 4032, categories: ["Boxes & Packaging"] },
  { id: 11, title: "Adventure to forever", image: `${MEDIA_BASE}/makartistry/products/01JXNQDEH6SFEH1GZWSN5YSM6N.webp`, width: 724, height: 1086, categories: ["Journals"] },
  { id: 12, title: "Onyi's Shower", image: `${MEDIA_BASE}/makartistry/site-content/01JXNQRD0SV5NMCZJ0PNPMS1T6.webp`, width: 793, height: 991, categories: ["Cards & Prints"] },
  { id: 13, title: "Teni", image: `${MEDIA_BASE}/makartistry/products/01JXNSY71JME79VEATFYSWBVNC.webp`, width: 1250, height: 1600, categories: ["Journals"] },
  { id: 14, title: "Lagos x Dubai", image: `${MEDIA_BASE}/makartistry/site-content/01JXNSRXZXAHMD4XQ9ZJ9141HY.webp`, width: 2268, height: 4032, categories: ["Digital Design"] },
  { id: 15, title: "TOYA29", image: `${MEDIA_BASE}/makartistry/products/01JXR60ZQ5DDP71GRC77FCGA12.webp`, width: 2268, height: 4032, categories: ["Digital Design"] },
  { id: 16, title: "Chyder5", image: `${MEDIA_BASE}/makartistry/products/01JXWJTJBNSBTP8D4QGJJ9ZEPE.webp`, width: 3024, height: 4032, categories: ["Cards & Prints"] },
];
