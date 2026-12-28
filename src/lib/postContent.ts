/** Post text comes from the editor as HTML. It is read into this tree and never inserted as HTML. */
export type Inline = string | { tag: InlineTag; href?: string; children: Inline[] };
type InlineTag = "b" | "i" | "u" | "code" | "mark" | "a" | "br";

const TAGS: Record<string, InlineTag> = {
  b: "b", strong: "b", i: "i", em: "i", u: "u", code: "code", mark: "mark", a: "a", br: "br",
};
const ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: "\u00a0" };

const decode = (text: string) =>
  text.replace(/&(#x[\da-f]+|#\d+|[a-z]+);/gi, (whole, name: string) => {
    if (name[0] !== "#") return ENTITIES[name.toLowerCase()] ?? whole;
    const code = /^#x/i.test(name) ? parseInt(name.slice(2), 16) : parseInt(name.slice(1), 10);
    return code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : whole;
  });

/** The address if it is a normal web link, otherwise nothing. */
export function webUrl(value: unknown) {
  try {
    const url = new URL(String(value));
    return url.protocol === "https:" || url.protocol === "http:" ? url.href : undefined;
  } catch {
    return undefined;
  }
}

export function parseInline(html: unknown): Inline[] {
  const root: Inline[] = [];
  const open: { tag: InlineTag; children: Inline[] }[] = [];
  const into = () => open[open.length - 1]?.children ?? root;

  for (const [token, close, name, rest] of String(html ?? "").matchAll(/<(\/?)([a-z][a-z0-9]*)\b([^>]*)>|[^<]+|</gi)) {
    if (!name) {
      into().push(decode(token));
      continue;
    }
    const tag = TAGS[name.toLowerCase()];
    if (!tag) continue;
    if (tag === "br") into().push({ tag, children: [] });
    else if (close) {
      const from = open.findLastIndex((node) => node.tag === tag);
      if (from !== -1) open.length = from;
    } else {
      const href = tag === "a" ? webUrl(decode(/href\s*=\s*["']([^"']*)["']/i.exec(rest)?.[1] ?? "")) : undefined;
      const node = { tag, children: [], ...(href && { href }) };
      into().push(node);
      open.push(node);
    }
  }
  return root;
}

export const plainText = (html: unknown): string => {
  const read = (nodes: Inline[]): string =>
    nodes.map((node) => (typeof node === "string" ? node : node.tag === "br" ? " " : read(node.children))).join("");
  return read(parseInline(html)).replace(/\s+/g, " ").trim();
};

export type Block = { id?: string; type: string; data: any };

export const blocksOf = (content: any): Block[] =>
  Array.isArray(content?.blocks) ? content.blocks.filter((block: any) => block?.type && block.data) : [];

/** The first words and the first picture, for a row in a list. */
export function previewOf(content: any) {
  const blocks = blocksOf(content);
  const text = blocks
    .filter((block) => ["paragraph", "header", "quote"].includes(block.type))
    .map((block) => plainText(block.data.text))
    .find(Boolean);
  const image = blocks.find((block) => block.type === "image");
  return { text: text?.slice(0, 280) ?? "", image: webUrl(image?.data.file?.url) };
}
