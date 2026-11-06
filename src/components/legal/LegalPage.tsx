import type { ArticleDoc, BlockNode } from "@/lib/blog-body";
import { ArticleBody } from "@/components/blog/ArticleBody";
import type { LegalContent } from "@/lib/data/content-defaults";

// Each Heading 2 starts a numbered section. Everything up to the next one belongs to it.
function toSections(doc: ArticleDoc) {
  const sections: { heading: string; blocks: BlockNode[] }[] = [];
  for (const node of doc.content) {
    if (node.type === "heading" && node.attrs.level === 2) {
      sections.push({ heading: (node.content ?? []).map((child) => (child.type === "text" ? child.text : " ")).join(""), blocks: [] });
    } else {
      if (sections.length === 0) sections.push({ heading: "", blocks: [] });
      sections[sections.length - 1].blocks.push(node);
    }
  }
  return sections;
}

export function LegalPage({ content }: { content: LegalContent }) {
  return (
    <div className="mx-auto max-w-[820px] px-5 py-16 md:px-8">
      <h1 className="font-display text-4xl font-medium">{content.title}</h1>
      <p className="mt-2 text-xs text-ink-muted">Last updated: {content.updated}</p>
      <div className="mt-10 space-y-8">
        {toSections(content.body).map((section, index) => (
          <section key={index}>
            {section.heading && (
              <h2 className="font-display text-xl font-medium">
                {index + 1}. {section.heading}
              </h2>
            )}
            <ArticleBody doc={{ type: "doc", content: section.blocks }} className="legal-body mt-3" />
          </section>
        ))}
      </div>
    </div>
  );
}
