import { MEDIA_BASE } from "@/lib/data/media";
import type { ArticleDoc, BlockNode, InlineNode } from "@/lib/blog-body";
import { PORTFOLIO_ITEMS } from "@/lib/data/portfolio";
import { digitalDesignCards } from "@/lib/data/products";

// The wording the site shipped with. The database takes over once a collection has rows,
// and the import copies these values across unchanged.

const bold = (text: string): InlineNode => ({ type: "text", text, marks: [{ type: "bold" }] });
const plain = (text: string): InlineNode => ({ type: "text", text });
const paragraph = (...content: InlineNode[]): BlockNode => ({ type: "paragraph", content });
const doc = (...content: BlockNode[]): ArticleDoc => ({ type: "doc", content });
const hardBreak: InlineNode = { type: "hardBreak" };

const TESTIMONIALS_SOURCE = [
  {
    name: "Chisom",
    company: "Creative Director",
    avatar: `${MEDIA_BASE}/makartistry/site-content/chisom.jpg`,
    quote:
      "Mak Artistry transformed our event stationery into works of art. Every guest asked where we got them and the attention to detail is unmatched.",
  },
  {
    name: "Bukky",
    company: "Event Host",
    avatar: `${MEDIA_BASE}/makartistry/site-content/Bukky.jpeg`,
    quote:
      "From the first sketch to the final delivery, the team understood exactly what we wanted. The custom pieces became part of the memory.",
  },
  {
    name: "Ore",
    company: "Lifestyle Client",
    avatar: `${MEDIA_BASE}/makartistry/site-content/Ore.jpeg`,
    quote:
      "Beautifully made, carefully packaged and very personal. The finished pieces felt thoughtful without ever feeling overdone.",
  },
  {
    name: "Harmony",
    company: "Harmony Luxe events - Event planning Company",
    avatar: `${MEDIA_BASE}/makartistry/site-content/harmony.jpg`,
    quote:
      "Their creative touches make every event feel unforgettable. We know we can count on them for those perfect details every single time.",
  },
  {
    name: "Julia",
    company: "Brand Client",
    avatar: `${MEDIA_BASE}/makartistry/site-content/julia.png`,
    quote:
      "The team brought our brand story into every printed detail. It was refined, warm and exactly the kind of experience we wanted guests to remember.",
  },
];

const FAQS_SOURCE = [
  {
    c: "General",
    q: "How long does it take to get my order done?",
    a: "An average of 3-15 working days is ideal, but this may vary based on factors like Product, scope of work, design and timeline of your order.",
  },
  {
    c: "General",
    q: "What are your product & services?",
    a: "Boxes & Packaging , Cards & Prints, Journals & Notepads, Digital designs and Creative services",
  },
  {
    c: "General",
    q: "What is your minimum order quantity (MOQ)?",
    a: "A quantity of one (1) for most of our products, but there are exceptions like Paper bags, flyers etc. with a higher MOQ.",
  },
  {
    c: "Products",
    q: "Can I buy a ready made product?",
    a: "Yes you can. The shop section of our website has products you can shop and even customize to your preference.",
  },
  {
    c: "Products",
    q: "Do you offer discounts on bulk orders?",
    a: "Yes we do. The higher the quantity ordered, the lower the price offered, this varies based on a combination of things",
  },
  {
    c: "Services",
    q: "Can I get a custom order?",
    a: "We offer custom order services. If you have a preference that is not available on our website, fill out our custom order form and we can create it just for you! (The more detailed, the better)",
  },
  {
    c: "Shipping",
    q: "Do you ship internationally?",
    a: "Yes we do, the price varies majorly based on location, weight and height.",
  },
  {
    c: "Design",
    q: "Do you offer custom design services?",
    a: "Yes we do. Graphics design like logos and E-invites, wedding & single illustrations, concept art and more.",
  },
  {
    c: "General",
    q: "How do I place an order?",
    a: "Orders can be placed directly through our website by selecting the desired product and customization options. For more specific inquiries or custom orders, feel free to reach out to us through our get a quote section / contact page, WhatsApp and social media.",
  },
  {
    c: "General",
    q: "How do I talk to a representative?",
    a: "You can reach us on WhatsApp (+234 706 935 6045), Social Media and Email. All our information is on our contact us page.",
  },
];

const HOME_FAQ_ORDER = [
  "What is your minimum order quantity (MOQ)?",
  "What are your product & services?",
  "Do you ship internationally?",
  "Can I get a custom order?",
  "How do I talk to a representative?",
];

const TEAM_SOURCE = [
  {
    name: "Julia Ilolo",
    role: "Production & Operations Manager",
    image: `${MEDIA_BASE}/makartistry/site-content/julia.png`,
  },
  {
    name: "Ilemobola Kara",
    role: "Design & Content Strategist",
    image: `${MEDIA_BASE}/makartistry/site-content/ile.png`,
  },
  {
    name: "Eloho Umolo",
    role: "Marketing Manager",
    image: `${MEDIA_BASE}/makartistry/products/elogo.png`,
  },
];

const legalDoc = (sections: { heading: string; body: string }[]): ArticleDoc =>
  doc(...sections.flatMap(({ heading, body }): BlockNode[] => [{ type: "heading", attrs: { level: 2 }, content: [plain(heading)] }, paragraph(plain(body))]));

export const FAQ_CATEGORIES = ["General", "Products", "Services", "Shipping", "Design"] as const;

export type FaqItem = { id: string; categories: string[]; question: string; answer: string; showOnHome: boolean; homeOrder: number };
export type TestimonialItem = { id: string; name: string; company: string; quote: string; avatar: string };
export type PortfolioEntry = { id: string; title: string; image: string; width: number; height: number; categories: string[]; description?: string; gallery?: string[]; client?: string; clientLogo?: string; showShopNow?: boolean; shopHref?: string };
export type DigitalCard = { id: string; title: string; description: string; image: string; href: string };
export type TeamMember = { id: string; name: string; role: string; image: string };
export type LegalContent = { title: string; updated: string; body: ArticleDoc };

export const defaultFaqs: FaqItem[] = FAQS_SOURCE.map((faq, index) => ({
  id: String(index),
  categories: [faq.c],
  question: faq.q,
  answer: faq.a,
  showOnHome: HOME_FAQ_ORDER.includes(faq.q),
  homeOrder: Math.max(HOME_FAQ_ORDER.indexOf(faq.q), 0),
}));
export const defaultTestimonials: TestimonialItem[] = TESTIMONIALS_SOURCE.map((item, index) => ({ id: String(index), ...item }));
export const defaultPortfolio: PortfolioEntry[] = PORTFOLIO_ITEMS.map((item) => ({ ...item, id: String(item.id), categories: [...item.categories] }));
export const defaultDigitalCards: DigitalCard[] = digitalDesignCards.map((card, index) => ({ id: String(index), ...card }));
export const defaultTeam: TeamMember[] = TEAM_SOURCE.map((member, index) => ({ id: String(index), ...member }));

export const defaultLegal: Record<string, LegalContent> = {
  "privacy-policy": { title: "Privacy Policy", updated: "December 2026", body: legalDoc([
        {
          heading: "Information We Collect",
          body: "We collect the details you provide when placing an order, requesting a quote or contacting us — your name, email address, phone number, delivery address and order specifications. We do not collect payment card details directly; payments are processed by our payment providers.",
        },
        {
          heading: "How We Use Your Information",
          body: "Your information is used to produce and deliver your orders, respond to enquiries, and — only if you subscribe — send occasional newsletters. We never sell your personal data to third parties.",
        },
        {
          heading: "Data Retention",
          body: "Order records are retained for accounting and warranty purposes. You may request deletion of your personal data at any time by contacting us.",
        },
        {
          heading: "Cookies & Measurement",
          body: "We count how the shop is used so we can improve it, and nothing is recorded until you accept the notice that appears when you first visit. If you accept, we store a random identifier that lasts for that visit only — it is not linked to your name, your email address or any account. We record which pages you open, which products you look at, what you add to your basket and whether an order is placed. We also record the country you are connecting from, whether you are on a phone, tablet or computer, and the name of the website that sent you to us. We never store your IP address, and we never see the full address of the page you came from or anything you typed into a search engine. These records are deleted automatically after six months.",
        },
        {
          heading: "Google Analytics",
          body: "The same information is also sent to Google Analytics, which helps us understand our audience. It is loaded with Google Consent Mode, so it records nothing at all until you accept, and advertising and personalisation signals are switched off permanently — your activity is never used to target advertising to you. Google also notes some actions automatically, such as how far down a page you scroll and links you follow away from the shop.",
        },
        {
          heading: "Changing Your Mind",
          body: "You can change or withdraw your answer at any time using the Cookie choices link at the bottom of every page. Declining costs you nothing: the shop works exactly the same either way, and we simply stop counting.",
        },
        {
          heading: "Contact",
          body: "Questions about this policy? Email us or call +234 706 935 6045 and we'll be happy to help.",
        },
      ]) },
  "shipping-policy": { title: "Shipping Policy", updated: "June 2026", body: legalDoc([
        {
          heading: "Production Times",
          body: "Ready-made items ship within 1–2 working days. Custom orders enter production after design approval and typically take 3–10 working days depending on complexity — each product page lists its production time.",
        },
        {
          heading: "Delivery",
          body: "We deliver nationwide across Nigeria within 2–4 working days after production. A flat shipping fee applies at checkout. Same-week delivery within Lagos is usually possible.",
        },
        {
          heading: "Pick-up",
          body: "Studio pick-up in Gbagada, Lagos is available by appointment at no charge — select pick-up in your order notes.",
        },
        {
          heading: "Damaged Items",
          body: "Every piece is inspected and packed by hand. If your order arrives damaged, send us a photo within 48 hours and we will replace it at no cost.",
        },
      ]) },
  "terms-of-service": { title: "Terms of Service", updated: "June 2026", body: legalDoc([
        {
          heading: "Orders & Quotes",
          body: "Quotes are valid for 14 days. Custom orders enter production only after written design approval; once production begins, orders cannot be cancelled.",
        },
        {
          heading: "Intellectual Property",
          body: "Designs created by Mak Artistry remain our intellectual property until full payment is received, after which agreed usage rights transfer to you. We may photograph finished work for our portfolio unless you request otherwise.",
        },
        {
          heading: "Customer Materials",
          body: "By uploading images or designs you confirm you have the right to use them. You indemnify Mak Artistry against claims arising from materials you supply.",
        },
        {
          heading: "Liability",
          body: "Our liability for any order is limited to the amount paid for that order. Colours may vary slightly between screen and print.",
        },
      ]) },
};

export const defaultOurStory = {
  title: "Our Story",
  introHeading: "The Art Within",
  intro: doc(paragraph(bold("Design for Life's Greatest Moments."), plain("  From weddings to milestones or just everyday living. we create the visual heartbeat of your event, brand and lifestyle. Designing and printing high-end  invitations, event branding, stationery and digital art that set the tone for your vision to meet the world."))),
  whatHeading: "What We Do",
  what: doc(paragraph(
    bold("We Design:"), plain(" Turning your ideas into beautiful designs. "), hardBreak,
    bold("We Curate:"), plain(" Selecting the perfect blend of art, words, and materials to tell your story. "), hardBreak,
    bold("We Print:"), plain(" Bringing art to life on high-quality stationery, packaging and more. "), hardBreak, hardBreak,
    bold("Our Products:"), plain(" High-quality stationery, packaging, and digital art that set the tone for your vision to meet the world."),
  )),
  whatImage: "/images/sec1a.png",
  whyHeading: "Why we do it",
  why: doc(paragraph(plain("You know, the world is this incredibly beautiful place, just brimming with art all around us. But with the hustle and bustle of our fast-paced lives, we often miss out on the magic it can bring into our daily routines. That's why I started Mak – to help weave art into our lives, something I fondly call \"Everyday Art.\""))),
  whyImage: "/images/sec1b.png",
  brandHeading: "Behind the Brand",
  greetingHeading: "Nice to meet you!",
  greeting: doc(paragraph(plain("I'm a digital artist who believes that great design should command attention, whether it's glowing on a screen or textured in your hands. My process is a bit of a paradox: I live in a world of pixels and hex codes, but I'm obsessed with how those designs feel in the real world. Makartistry is my way of making sure 'digital' doesn't mean 'distant.' I'm the person who will spend hours perfecting a single curve on a screen just so it sits perfectly on your desk later. "), bold("I don’t just create art; I design the pieces you actually want to live with."))),
  signature: "Kara Mosopefoluwa. (Founder & Creative Director)",
  statOneValue: "14+",
  statOneLabel: "Years of Experience",
  statTwoValue: "600+",
  statTwoLabel: "Happy Clients",
  portrait: `${MEDIA_BASE}/makartistry/site-content/5C7A4470b.JPG`,
  quoteLineOne: "Art isn't just for galleries.",
  quoteLineTwo: "It's for everyday life",
  quoteAuthor: "Kara Mosopefoluwa",
  quoteRole: "Creative Director",
  ctaTitle: "Love Our Work?",
  ctaButton: "Shop Now.",
};
export type OurStoryContent = typeof defaultOurStory;

export type ValueItem = { id: string; title: string; text: string; icon: string };
export type ClientLogo = { id: string; alt: string; image: string; className: string };

export const defaultValues: ValueItem[] = [
  { id: "0", icon: "/images/foq.svg", title: "Flexible Orders", text: "Scale Your Ideas: Bespoke Solutions, Any Quantity" },
  { id: "1", icon: "/images/custom.svg", title: "Custom Made", text: "Custom Crafted, Personally Inspired: Your Story, Our Design" },
  { id: "2", icon: "/images/creativity.svg", title: "Creativity", text: "Design That Dares to Differ" },
];

// className keeps each logo's original sizing. New logos get a standard size.
export const defaultClientLogos: ClientLogo[] = [
  { id: "0", image: `${MEDIA_BASE}/makartistry/site-content/Samsung.png`, alt: "Samsung", className: "h-8 md:h-10" },
  { id: "1", image: `${MEDIA_BASE}/makartistry/site-content/uac.png`, alt: "UAC", className: "h-12 md:h-14 grayscale" },
  { id: "2", image: `${MEDIA_BASE}/makartistry/site-content/eugene.png`, alt: "Eugene", className: "hidden h-5 md:block lg:h-6" },
  { id: "3", image: `${MEDIA_BASE}/makartistry/site-content/Mangzcode.png`, alt: "Mangzcode", className: "hidden h-14 md:block lg:h-20" },
  { id: "4", image: `${MEDIA_BASE}/makartistry/site-content/deola.png`, alt: "Deola", className: "h-12 md:h-14" },
  { id: "5", image: `${MEDIA_BASE}/makartistry/site-content/sarani.png`, alt: "Sarani", className: "hidden h-24 invert grayscale sm:block lg:h-44" },
  { id: "6", image: `${MEDIA_BASE}/makartistry/site-content/Zph.png`, alt: "ZPH", className: "hidden h-14 lg:block" },
];

export const defaultHomeText = {
  title: "Homepage text",
  productsHeading: "Our Products",
  stepsHeading: "Make it personal in 4 simple steps",
  stepsIntro: "Infuse your story into everyday art, handcrafted just for you.",
  stepsButton: "Get Started",
  testimonialsHeading: "What our Customers Say",
  testimonialsIntro: "Discover what our clients say about their creative journeys with us!",
  faqHeading: "Ask us anything",
  faqIntro: "Find answers to frequently asked questions.",
  faqPromptBefore: "Every order is unique, so don't hesitate to",
  faqLinkText: "contact us",
  faqPromptAfter: "if you have any more questions.",
  ctaTitle: "Got A Project In Mind?",
  ctaDescription: "From Custom Designs To Bespoke Stationery, We love bring Unique Ideas To Life. For your event, brand or lifestyle; Let's make it happen.",
  ctaButton: "Let's create.",
  blogHeading: "Inside Our Mind",
  blogIntro: "Step \u2018inside our mind\u2019 for insights, inspiration, and the creative stories behind our work",
};

export const defaultShopText = {
  title: "Shop page text",
  customTitle: "Custom Order",
  customLineOne: "Seeking something uniquely crafted to your specifications?",
  customLineTwo: "We welcome requests beyond the scope of our standard offerings.",
  customButton: "Get a Quote",
  digitalHeading: "Digital Design",
  digitalIntro: "From unique wedding logos to captivating custom illustrations and brand-centric logos, unlock a realm of artistic expression that enhances your visual identity, creating a memorable and lasting impression.",
  digitalButton: "View Options",
  needMoreHeading: "Need More?",
  quote: "Life is our greatest masterpiece; add a touch of art to make it truly special.",
  quoteAuthor: "Kara Akinjofunla",
  quoteRole: "Creative Director, Mak Artistry",
};

export const defaultInspiredText = {
  title: "Get Inspired text",
  gridHeading: "View our portfolio",
  quoteRole: "",
  quoteLineOne: "Design is not just about making something visually appealing",
  quoteLineTwo: "but also making it meaningful.",
  quoteAuthor: "Dieter Rams",
};

export const defaultFaqText = {
  title: "FAQ page text",
  heading: "Have Questions?",
  intro: "Order Status, Turnaround Times, Product Descriptions, Shipping and more!",
};

export const defaultBlogText = { title: "Blog page text", listHeading: "Our Latest News" };

export const defaultContactText = {
  title: "Contact page text",
  intro: "Fill up the form and our team will reach out to you within 24 hours.",
  ctaTitle: "Create A Custom Order",
  ctaLineOne: "From Custom Designs To Bespoke Stationery, We love bring Unique Ideas To Life.",
  ctaLineTwo: "For your event, brand or lifestyle.",
  ctaButton: "Let's create.",
};

export const defaultSiteDetails = {
  title: "Contact details and footer",
  phone: "+234 706 935 6045",
  phoneLink: "tel:+2347069356045",
  email: "hello@makartistry.com",
  contactAddress: "Gbagada, Lagos, Nigeria",
  footerAddress: "3 Residence Rd, Gbagada Lagos, Nigeria",
  mapsUrl: "https://www.google.com/maps/search/?api=1&query=3%20Residence%20Rd%2C%20Gbagada%20Lagos",
  instagram: "https://www.instagram.com/mak.artistry/",
  x: "https://x.com/mak_artistry?s=11",
  facebook: "https://facebook.com/makartistryco",
  tiktok: "https://www.tiktok.com/@mak.artistry?_t=8sIvZqRPDsM&_r=1",
  pinterest: "https://www.pinterest.com/makartistry/",
  newsletterText: "Subscribe to our newsletter. Be the first to know about exclusive offers",
  contactIntro: "Feel free to get in touch with us",
  copyright: "2025 Mak Artistry. All Rights Reserved.",
};
export type SiteDetails = typeof defaultSiteDetails;

export const defaultProductPageText = { title: "Product page text", relatedHeading: "You may also like", relatedLayout: "commerce" };

export const defaultDigitalProductText = {
  title: "Event Logo and Digital Art",
  enquiryText: "Ready to explore endless creativity? Click the button below to start customizing your vibrant digital art. Answer a few questions to let your imagination soar!",
  enquiryNote: "Note: This form is an enquiry to understand your unique requirements. After submission, our team will reach out shortly with the final cost and to confirm the specifics of your request.",
  confirmText: "Confirmation: Please review your selections below. If everything looks good, proceed to add the item to your cart. If you need to make any changes, click on the step. Keep in mind that this is your final selection before adding to cart.",
  quoteConfirmText: "Confirmation: Please review your selections below and tell us how to reach you. If you need to make any changes, click on the step.",
  quoteDoneTitle: "Request received",
  quoteDoneText: "Our design team will review your brief and reach out within 24 hours with a quote.",
};

export const defaultDigitalIllustrationText = {
  title: "Digital illustration",
  heading: "Digital Illustration",
  intro: "Elevate your story with our bespoke illustrations. Each stroke captures the essence of your narrative, turning moments into visual poetry",
  chooseHeading: "Select Digital Illustration type",
  chooseIntro: "After choosing your preferred Illustration Type, you'll be guided to share details about your design vision, purpose, and any reference images. Let's bring your story to life with our bespoke illustrations!",
  tourOneTitle: "1. Explore Samples",
  tourOneText: "Swipe left or right to explore different images for each Illustration Type. Find the style that resonates with your vision.",
  tourTwoTitle: "2. Press Next to Continue",
  tourTwoText: "Once you've found your preferred Illustration Type, tap \"Next\" to proceed to the next step. We're excited to create something unique for you!",
  customizeHeading: "Customize Illustration",
  stepOne: "Select Your Illustration Type",
  stepTwo: "Define Your design",
  stepThree: "Customize your Illustration",
  confirmText: "Confirmation: Please review your selections below. If everything looks good, proceed to add the item to your cart. If you need to make any changes, click on the step. Keep in mind that this is your final selection before adding to cart.",
  examplesLink: "Check out our examples for guidance on the kind of images we'd love you to share.",
  examplesTitle: "Examples",
  examplesText: "Swipe right to see examples of images we would require when uploading references for your custom illustration.",
  exampleOne: `${MEDIA_BASE}/makartistry/site-content/6kYZqLQorMXLjQtiKZ7xSmc3b9QmpxeFMD4PT4NF.png`,
  exampleTwo: `${MEDIA_BASE}/makartistry/products/illustration-example-crisp.webp`,
  exampleThree: `${MEDIA_BASE}/makartistry/site-content/01JYDWN00NG7C5HBJ6H7JR3QE3.webp`,
  cancelTitle: "Cancel Customization?",
  cancelText: "If you navigate away, your choices will be cancelled and you'll need to begin the process again. Stay with us to keep your selections.",
};

export const pageDefaults: Record<string, Record<string, unknown>> = {
  "digital-illustration": defaultDigitalIllustrationText,
  "digital-product": defaultDigitalProductText,
  "product-page": defaultProductPageText,
  "our-story": defaultOurStory,
  ...defaultLegal,
  home: defaultHomeText,
  shop: defaultShopText,
  "get-inspired": defaultInspiredText,
  faq: defaultFaqText,
  blog: defaultBlogText,
  contact: defaultContactText,
  "site-details": defaultSiteDetails,
};
