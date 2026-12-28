import axios from "axios";
import dns from "dns";
import http from "http";
import https from "https";
import net from "net";

// Addresses that belong to this machine or a private network. Without this
// check, a link preview could be used to read internal services.
const blocked = new net.BlockList();
for (const [address, prefix] of [
  ["0.0.0.0", 8], ["10.0.0.0", 8], ["100.64.0.0", 10], ["127.0.0.0", 8],
  ["169.254.0.0", 16], ["172.16.0.0", 12], ["192.0.0.0", 24],
  ["192.168.0.0", 16], ["198.18.0.0", 15], ["224.0.0.0", 4], ["240.0.0.0", 4],
] as const) blocked.addSubnet(address, prefix, "ipv4");
for (const [address, prefix] of [
  // IPv4 addresses written as IPv6 are matched by the rules above
  ["::", 128], ["::1", 128], ["64:ff9b::", 96],
  ["2002::", 16], ["fc00::", 7], ["fe80::", 10], ["ff00::", 8],
] as const) blocked.addSubnet(address, prefix, "ipv6");

export function isPublicAddress(address: string) {
  const family = net.isIP(address);
  return family !== 0 && !blocked.check(address, family === 4 ? "ipv4" : "ipv6");
}

/** Throws unless this is a normal web address. Host names are checked again when they resolve. */
export function assertPublicUrl(value: string) {
  const url = new URL(value);
  if (url.protocol !== "http:" && url.protocol !== "https:") throw new Error("Only web links are allowed");
  const host = url.hostname.replace(/^\[|\]$/g, "");
  if (net.isIP(host) && !isPublicAddress(host)) throw new Error("Private address");
  return url;
}

// The connection uses exactly the addresses checked here, so a host name
// cannot answer with a public address first and a private one afterwards.
const lookup: net.LookupFunction = (hostname, options, callback) => {
  dns.lookup(hostname, { ...options, all: true }, (error, addresses) => {
    if (error) return callback(error, "", 0);
    if (!addresses.length || addresses.some((a) => !isPublicAddress(a.address))) {
      return callback(new Error("Private address"), "", 0);
    }
    if (options.all) return callback(null, addresses);
    callback(null, addresses[0].address, addresses[0].family);
  });
};

const pick = (html: string, pattern: RegExp) => html.match(pattern)?.[1]?.trim() ?? "";

export async function getLinkPreview(value: string) {
  const url = assertPublicUrl(value);
  const { data } = await axios.get<string>(url.href, {
    httpAgent: new http.Agent({ lookup }),
    httpsAgent: new https.Agent({ lookup }),
    proxy: false,
    timeout: 5000,
    maxRedirects: 3,
    maxContentLength: 2_000_000,
    responseType: "text",
    beforeRedirect: (options) => {
      assertPublicUrl(options.href);
    },
    headers: { "User-Agent": "Mozilla/5.0 (compatible; LinkPreview/1.0)" },
  });
  const html = String(data);
  const image = pick(html, /<meta property="og:image" content="(.*?)"/i);
  return {
    title: pick(html, /<title[^>]*>([\s\S]*?)<\/title>/i),
    description: pick(html, /<meta name="description" content="(.*?)"/i),
    image: { url: /^https?:\/\//i.test(image) ? image : "" },
  };
}
