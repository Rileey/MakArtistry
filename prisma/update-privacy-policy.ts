import { PrismaClient } from "@prisma/client";
import { defaultLegal } from "../src/lib/data/content-defaults";

// Brings the saved Privacy Policy into step with the analytics the site now runs. It takes the new
// sections from the code default, so there is one source of wording, and inserts them just before
// Contact. Sections already present are left exactly as the shop wrote them.

const prisma = new PrismaClient();
const ADDED = ["Cookies & Measurement", "Google Analytics", "Changing Your Mind"];

type Node = { type: string; content?: { text?: string }[] };
const headingText = (node: Node) => (node.type === "heading" ? (node.content ?? []).map((c) => c.text ?? "").join("") : null);

async function main() {
  const where = { collection_key: { collection: "page", key: "privacy-policy" } };
  const row = await prisma.contentItem.findUnique({ where });
  if (!row) {
    console.log("No saved Privacy Policy; the page already shows the updated default.");
    return;
  }

  const saved = row.data as { title: string; updated: string; body: { type: string; content: Node[] } };
  const fresh = defaultLegal["privacy-policy"].body.content as Node[];

  // Each new section is its heading plus the paragraph that follows it.
  const incoming: Node[] = [];
  fresh.forEach((node, index) => {
    if (ADDED.includes(headingText(node) ?? "")) incoming.push(node, fresh[index + 1]);
  });

  const already = new Set(saved.body.content.map(headingText).filter(Boolean));
  const missing = incoming.filter((node, index) => {
    const heading = headingText(incoming[index % 2 === 0 ? index : index - 1]);
    return heading ? !already.has(heading) : false;
  });
  if (missing.length === 0) {
    console.log("The saved policy already covers analytics; nothing changed.");
    return;
  }

  const at = saved.body.content.findIndex((node) => headingText(node) === "Contact");
  const cut = at === -1 ? saved.body.content.length : at;
  const body = { ...saved.body, content: [...saved.body.content.slice(0, cut), ...missing, ...saved.body.content.slice(cut)] };

  await prisma.contentItem.update({ where, data: { data: { ...saved, updated: "December 2026", body } } });
  console.log(`Added ${missing.length / 2} sections before Contact and dated the policy December 2026.`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
