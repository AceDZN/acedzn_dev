/* eslint-disable @next/next/no-img-element -- Authored images can have different sources and aspect ratios. */
import type { BlogContentBlock } from "@/lib/blog";

// Keep the complete text in the route HTML, including when scripts are disabled.
export function BlogContentRenderer({ blocks }: { blocks: BlogContentBlock[] }) {
  return blocks.map((block, index) => {
    switch (block.type) {
      case "heading": {
        const Heading = block.level === 4 ? "h4" : block.level === 3 ? "h3" : "h2";
        return <Heading key={index}>{block.content}</Heading>;
      }
      case "paragraph":
        return <p key={index}>{block.content}</p>;
      case "list": {
        const List = block.ordered ? "ol" : "ul";
        return <List key={index}>{block.items?.map((item, i) => <li key={i}>{item}</li>)}</List>;
      }
      case "code":
        return <pre key={index} dir="auto"><code>{block.content}</code></pre>;
      case "quote":
        return <blockquote key={index}>{block.content}{block.author && <cite>{block.author}</cite>}</blockquote>;
      case "image":
        return <figure key={index}>
          <img loading="lazy" src={block.src} alt={block.alt ?? ""} />
          {block.caption && <figcaption>{block.caption}</figcaption>}
        </figure>;
      case "embed": {
        const url = block.embedUrl ?? (block.embedId && `https://x.com/AceDZN/status/${block.embedId}`);
        return url && <a key={index} href={url} target="_blank" rel="noopener noreferrer">
          {block.platform === "linkedin" ? "LinkedIn" : "X"}
        </a>;
      }
    }
  });
}
