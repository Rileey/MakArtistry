import type { ArticleDoc, BlockNode, InlineNode, ListNode } from "@/lib/blog-body";

function Inline({ nodes = [], strongClassName }: { nodes?: InlineNode[]; strongClassName?: string }) {
  return nodes.map((node, index) => {
    if (node.type === "hardBreak") return <br key={index} />;
    const marks = new Set(node.marks?.map(({ type }) => type));
    let text: React.ReactNode = node.text;
    if (marks.has("italic")) text = <em>{text}</em>;
    if (marks.has("bold")) text = <strong className={strongClassName}>{text}</strong>;
    return <span key={index}>{text}</span>;
  });
}

function List({ node }: { node: ListNode }) {
  const Tag = node.type === "orderedList" ? "ol" : "ul";
  return (
    <Tag>
      {node.content.map((item, index) => (
        <li key={index}>
          {item.content.map((child, childIndex) => child.type === "paragraph" ? <p key={childIndex}><Inline nodes={child.content} /></p> : <List key={childIndex} node={child} />)}
        </li>
      ))}
    </Tag>
  );
}

function Block({ node }: { node: BlockNode }) {
  switch (node.type) {
    case "paragraph":
      return <p><Inline nodes={node.content} /></p>;
    case "heading": {
      const Tag = `h${node.attrs.level}` as const;
      return <Tag><Inline nodes={node.content} /></Tag>;
    }
    case "image":
      // eslint-disable-next-line @next/next/no-img-element -- stored URLs may be on hosts next/image does not allow.
      return <img src={node.attrs.src} alt={node.attrs.alt ?? ""} loading="lazy" />;
    default:
      return <List node={node} />;
  }
}

export function ArticleBody({ doc, className = "" }: { doc: ArticleDoc; className?: string }) {
  return <div className={`article-body ${className}`}>{doc.content.map((node, index) => <Block key={index} node={node} />)}</div>;
}

// For short brand copy that keeps its own page styling instead of the article type.
export function RichParagraphs({ doc, className, strongClassName, trailing }: { doc: ArticleDoc; className?: string; strongClassName?: string; trailing?: React.ReactNode }) {
  const blocks = doc.content.filter((node): node is Extract<BlockNode, { type: "paragraph" | "heading" }> => node.type === "paragraph" || node.type === "heading");
  return blocks.map((node, index) => (
    <p key={index} className={className}>
      <Inline nodes={node.content} strongClassName={strongClassName} />
      {index === blocks.length - 1 && trailing}
    </p>
  ));
}
