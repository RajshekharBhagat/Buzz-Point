import Image from "next/image";
import { Fragment } from "react";
import { Block, blocksOf, Inline, parseInline, plainText, webUrl } from "@/lib/postContent";
import UserAvatar from "./UserAvatar";

const link = "font-semibold underline decoration-2 underline-offset-2 [overflow-wrap:anywhere]";

const render = (nodes: Inline[]): React.ReactNode =>
  nodes.map((node, i) => {
    if (typeof node === "string") return <Fragment key={i}>{node}</Fragment>;
    const children = render(node.children);
    switch (node.tag) {
      case "br":
        return <br key={i} />;
      case "a":
        return node.href ? (
          <a key={i} href={node.href} target="_blank" rel="noopener noreferrer nofollow ugc" className={link}>
            {children}
          </a>
        ) : (
          <Fragment key={i}>{children}</Fragment>
        );
      case "code":
        return <code key={i} className="rounded bg-tint px-1 text-[0.9em]">{children}</code>;
      case "mark":
        return <mark key={i} className="bg-wax text-ink">{children}</mark>;
      default: {
        const Tag = node.tag;
        return <Tag key={i}>{children}</Tag>;
      }
    }
  });

const Text = ({ html }: { html: unknown }) => <>{render(parseInline(html))}</>;

function List({ items, ordered }: { items: any[]; ordered: boolean }) {
  const Tag = ordered ? "ol" : "ul";
  return (
    <Tag className={ordered ? "list-decimal pl-6" : "list-disc pl-6"}>
      {items.map((item, i) => (
        // older posts store a list item as plain text
        <li key={i} className="py-0.5">
          <Text html={typeof item === "string" ? item : item?.content ?? item?.text} />
          {Array.isArray(item?.items) && item.items.length > 0 && <List items={item.items} ordered={ordered} />}
        </li>
      ))}
    </Tag>
  );
}

// Embeds run someone else's page, so only well-known players are shown in place.
const PLAYERS = /^https:\/\/(www\.youtube(-nocookie)?\.com\/embed\/|player\.vimeo\.com\/|player\.twitch\.tv\/|codepen\.io\/)/;

function BlockView({ type, data }: Block) {
  switch (type) {
    case "paragraph":
      return <p><Text html={data.text} /></p>;
    case "header":
      return data.level > 3
        ? <h4 className="font-bold"><Text html={data.text} /></h4>
        : <h3 className="text-xl font-bold leading-snug"><Text html={data.text} /></h3>;
    case "quote": {
      const author = plainText(data.caption);
      return (
        <figure className="flex gap-3 rounded-lg bg-tint p-3">
          {author && <UserAvatar user={{ username: author }} className="h-9 w-8" />}
          <div className="min-w-0 flex-1">
            {author && <figcaption className="text-[15px] font-bold leading-tight">{author}</figcaption>}
            <blockquote><Text html={data.text} /></blockquote>
          </div>
        </figure>
      );
    }
    case "list":
      return Array.isArray(data.items) ? <List items={data.items} ordered={data.style === "ordered"} /> : null;
    case "code":
      return (
        <pre tabIndex={0} className="overflow-x-auto rounded-lg bg-ink p-4 text-sm leading-relaxed text-white">
          <code>{String(data.code ?? "")}</code>
        </pre>
      );
    case "table":
      return (
        <div tabIndex={0} role="region" aria-label="Table" className="overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <tbody>
              {(Array.isArray(data.content) ? data.content : []).map((row: unknown[], y: number) => (
                <tr key={y}>
                  {(Array.isArray(row) ? row : []).map((cell, x) => {
                    const Cell = data.withHeadings && y === 0 ? "th" : "td";
                    return <Cell key={x} className="border-2 border-ink px-3 py-2"><Text html={cell} /></Cell>;
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    case "image": {
      const src = webUrl(data.file?.url);
      if (!src) return null;
      const caption = plainText(data.caption);
      return (
        <figure>
          <Image src={src} alt={caption} width={1200} height={800} unoptimized className="h-auto w-full rounded-lg bg-tint" />
          {caption && <figcaption className="mt-1.5 text-sm text-soft">{caption}</figcaption>}
        </figure>
      );
    }
    case "embed":
    case "linkTool": {
      if (type === "embed" && PLAYERS.test(data.embed)) {
        return (
          <iframe src={data.embed} title={plainText(data.caption) || "Embedded player"} loading="lazy" allowFullScreen className="aspect-video w-full rounded-lg bg-ink" />
        );
      }
      const href = webUrl(data.source ?? data.link);
      if (!href) return null;
      return (
        <a href={href} target="_blank" rel="noopener noreferrer nofollow ugc" className="block rounded-lg border-2 border-ink p-4 hover:bg-tint">
          <span className="block font-bold">{plainText(data.meta?.title) || href}</span>
          {data.meta?.description && <span className="mt-1 line-clamp-2 block text-soft">{plainText(data.meta.description)}</span>}
          <span className="mt-1 block truncate text-sm text-soft">{new URL(href).hostname}</span>
        </a>
      );
    }
    default:
      return null;
  }
}

const EditorOutput = ({ content }: { content: any }) => (
  <div className="grid grid-cols-1 gap-4 text-[17px] leading-relaxed [overflow-wrap:anywhere]">
    {blocksOf(content).map((block, i) => (
      <BlockView key={block.id ?? i} {...block} />
    ))}
  </div>
);

export default EditorOutput;
