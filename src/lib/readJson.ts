/**
 * Reads a small JSON body. Returns null when it is not JSON or is too big.
 * The rest of a big body is received but not kept: the sender only listens for
 * the answer after sending everything. Vercel itself stops at 4.5 MB.
 */
export async function readJson(req: Request, maxBytes = 8_000): Promise<unknown> {
  const reader = req.body?.getReader();
  if (!reader) return null;
  const chunks: Uint8Array[] = [];
  let size = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size <= maxBytes) chunks.push(value);
    }
    return size > maxBytes ? null : JSON.parse(Buffer.concat(chunks).toString("utf8"));
  } catch {
    return null;
  }
}
