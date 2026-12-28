import { createHmac } from "crypto";

/** The part of an address that one household shares: all of IPv4, the first half of IPv6. */
export function networkOf(address: string) {
  const ip = address.trim().toLowerCase().replace(/^::ffff:(?=\d+\.)/, "");
  if (!ip.includes(":")) return ip;
  const [head, tail] = ip.split("::");
  const left = head ? head.split(":") : [];
  const right = tail ? tail.split(":") : [];
  const zeros = tail === undefined ? 0 : Math.max(0, 8 - left.length - right.length);
  return [...left, ...Array(zeros).fill("0"), ...right]
    .slice(0, 4)
    .map((part) => part.replace(/^0+(?=.)/, ""))
    .join(":");
}

/** A name for the network a request came from. The address itself is never stored and cannot be read back. */
export function networkKey(headers: Headers, secret: string) {
  // set by Vercel, which replaces whatever the visitor sent
  const address = headers.get("x-forwarded-for")?.split(",")[0] ?? "unknown";
  return createHmac("sha256", secret).update(`network:${networkOf(address)}`).digest("base64url").slice(0, 22);
}
