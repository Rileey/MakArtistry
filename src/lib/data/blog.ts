import { MEDIA_BASE } from "@/lib/data/media";
import type { ArticleDoc } from "@/lib/blog-body";

type BlogSection = {
  heading: string;
  body: string[];
  image?: string;
  items?: string[];
};

export type BlogArticle = {
  adminEditHref?: string;
  slug: string;
  title: string;
  subtitle?: string;
  category: string;
  image: string;
  coverAlt: string;
  readTime: string;
  intro: string;
  sections: BlogSection[];
  doc?: ArticleDoc;
  author: { name: string; image?: string };
  publishedLabel: string;
  /** ISO timestamps for search engines; the fallback articles carry no real dates. */
  publishedAt?: string;
  updatedAt?: string;
};

export const hardcodedBlogCards = [
  {
    id: "the-idea-of-handmade",
    title: "The Idea of handmade",
    category: "Let's Talk About It",
    age: "3 months ago",
    image: "/images/01JWXN19NV4VB518KCBX9BJ7EM.webp",
    excerpt: "Have you ever picked up something and just felt the story behind it? That's the magic of handmade, a feeling that's been...",
    featured: true,
  },
  {
    id: "your-imagination-illustrated",
    title: "Your Imagination, Illustrated",
    category: "The Process",
    age: "3 months ago",
    image: `${MEDIA_BASE}/makartistry/blog/01JYDWN00NG7C5HBJ6H7JR3QE3.webp`,
    excerpt: "A Look Inside Our Custom Digital illustration Process. We know ordering custom art can feel a little daunting, but we're here...",
  },
  {
    id: "beyond-i-dont-like-it-the-art-of-feedback",
    title: "Beyond 'I Don't Like It'",
    category: "Let's Talk About It",
    age: "3 months ago",
    image: `${MEDIA_BASE}/makartistry/blog/01JYDVNQZMD73EBQTWP6HGSYZD.webp`,
    excerpt: "Feedback can shape the work when it is specific, thoughtful, and connected to the story you want the design to tell.",
  },
] as const;

const author = { name: "Mosope Kara", image: `${MEDIA_BASE}/makartistry/site-content/5C7A4470b.JPG` };

export const hardcodedBlogArticles: BlogArticle[] = [
  {
    slug: "beyond-i-dont-like-it-the-art-of-feedback",
    title: "Beyond 'I Don't Like It'",
    subtitle: "The Art Of Feedback",
    category: "Let's Talk About It",
    image: `${MEDIA_BASE}/makartistry/blog/01JYDVNQZMD73EBQTWP6HGSYZD.webp`,
    coverAlt: "A colorful Mak Artistry design composition",
    readTime: "4 min read",
    intro: "",
    author,
    publishedLabel: "Published 3 months ago",
    sections: [
      { heading: "Hey creative collaborators!", body: ["You've got a vision and we're ready to bring it to life. Whether it's a custom illustration, a sleek menu design, or those dapper groomsmen boxes, the journey from idea to final masterpiece is always a team effort. Think of it like a fantastic dance – it truly takes two to tango!", "That's why today, we want to chat about one of the most crucial steps in our collaborative process: Giving Feedback. It's where your voice truly shapes the project, and when done right, it makes all the difference in getting you that 'wow!' result."] },
      { heading: `The Feedback Fumble: Why "I Don't Like It" Isn't Quite Enough`, body: [`We've all been there. You see a design, and your gut reaction is... "Nah, not feeling it." While your instincts are super important, just saying "I don't like it" is a bit like telling your tailor, "This shirt doesn't fit," without saying where it's tight or loose.`, "The goal is to get to your dream result efficiently and enjoy the creative journey together."], items: ["Guessing Games: We might try several rounds of changes that still don't hit the mark.", "Frustration: For both you and us!", "Delays: The quicker we get precise feedback, the faster we can deliver your perfect design."] },
      { heading: "Feedback That Fuels Creativity: Simple Steps to Supercharge Your Input", body: ["Good feedback is like a well-aimed arrow – it hits the target and guides us precisely. Here's how you can give feedback that truly helps us make magic:"], items: ["Be Specific, Not Just General: point to the exact element and explain what feels off.", "Refer Back to the Brief: connect your feedback to the initial goals or feeling we discussed.", "Describe the Feeling or Effect You Want: tell us the emotion or reaction you want the design to evoke.", "Suggest, But Stay Open to Our Expertise: your idea might be perfect, or it might spark an even better solution.", "Consolidate Your Feedback: one clear list helps avoid conflicting instructions.", "Be Timely & Trust the Process: timely feedback keeps the project moving smoothly."] },
      { heading: "The Payoff: Why Great Feedback is Game-Changing", body: ["When we truly collaborate on feedback, everyone wins:"], items: ["Faster Turnarounds: less back-and-forth means your project gets completed quicker.", "Better Results: your final design will be exactly what you envisioned, and then some!", "Stronger Relationships: it builds trust and a smoother working dynamic.", "Creative Growth: understanding your specific needs helps us grow as designers."] },
    ],
  },
  {
    slug: "your-imagination-illustrated",
    title: "Your Imagination, Illustrated",
    category: "The Process",
    image: `${MEDIA_BASE}/makartistry/blog/01JYDWN00NG7C5HBJ6H7JR3QE3.webp`,
    coverAlt: "A custom digital illustration by Mak Artistry",
    readTime: "7 min read",
    intro: "We know ordering custom art can feel a little daunting, but we're here to make the process as fun and seamless as possible. Think of us as your artistic partners!",
    author,
    publishedLabel: "Published 3 months ago",
    sections: [
      { heading: "A Look Inside Our Custom Digital illustration Process", body: ["Let's walk through how we turn your spark of an idea into a finished masterpiece, with your input guiding us every step of the way."] },
      { heading: "Your Vision, Our Blueprint: What We Need From You", body: ["The magic truly begins with you! The more information you share, the better we can capture the essence of what you're looking for."], image: `${MEDIA_BASE}/makartistry/site-content/6kYZqLQorMXLjQtiKZ7xSmc3b9QmpxeFMD4PT4NF.png`, items: ["Good Quality Reference Images of Yourselves or Subjects: clear photos from different angles help us understand your features perfectly.", "Poses, Outfits & Overall Mood: tell us the expression, styling, accessories, and feeling you want to evoke.", "Color Theme/Palette: warm tones, cool tones, vibrant or muted; let us know your preferences.", "Any Other Information You'd Like Us to Know: a special memory, hidden detail, props, or the story behind the illustration."] },
      { heading: "Bringing It to Life, Step by Step: Our Creation & Approval Process", body: ["Once we have your approved vision blueprint, we get to work bringing it to life, involving you at key stages to ensure we're perfectly aligned."], image: `${MEDIA_BASE}/makartistry/site-content/C2LNQqtFnfdujkhZbph7dZyNeCE0Gfh4oWXqxHtW.png`, items: ["The Sketch Stage & Your Approval: we map out the core composition, character poses, and overall layout.", "Color Stage & Your Approval: we apply the base colors to each component and confirm the palette.", "Shading Stage & Your Approval: we add depth, light, mood, and detail.", "Final Touches & Your Final Approval: we refine the details and present the finished illustration."] },
      { heading: "And that's pretty much it!", body: ["We love bringing your ideas to life through our custom digital illustrations. It's a fun, collaborative journey from that initial spark in your mind to a finished piece that's totally yours."], image: `${MEDIA_BASE}/makartistry/site-content/CEA4Rlem2kohlUqUWKow48XJXajtFIxXnWvCz40r.png` },
    ],
  },
];

export const hardcodedBlogCategories = ["All Posts", "Let's Talk About It", "The Process"] as const;
