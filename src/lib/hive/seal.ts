import { createHash } from "crypto";

type Quote = { text: string; author: string };

const ENTITIES: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };

/** Post text is rendered as HTML, so what people typed in chat must not be able to be HTML. */
export const escapeHtml = (text: string) => text.replace(/[&<>"']/g, (c) => ENTITIES[c]);

/** An EditorJS document with one quote per message. */
export const sealedContent = (quotes: Quote[], time: number) => ({
  time,
  version: "2.30.8",
  blocks: quotes.map(({ text, author }) => ({
    type: "quote",
    data: { text: escapeHtml(text).replace(/\r?\n/g, "<br>"), caption: escapeHtml(author), alignment: "left" },
  })),
});

/**
 * The id of the sealed post. The same person sealing the same messages under
 * the same title always gets the same id, so the database itself refuses a second one.
 */
export const sealId = (userId: string, hiveId: string, title: string, messageIds: string[]) =>
  createHash("sha256")
    .update(JSON.stringify([userId, hiveId, title, [...messageIds].sort()]))
    .digest("hex")
    .slice(0, 24);
