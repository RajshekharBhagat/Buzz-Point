export const num = (n: number) => Math.round(n).toLocaleString("en");

export const plural = (n: number, one: string, many = `${one}s`) => `${num(n)} ${n === 1 ? one : many}`;

export function ago(then: number, now: number) {
  const minutes = Math.floor(Math.max(0, now - then) / 60_000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes} min ago`;
  if (minutes < 1440) return `${Math.floor(minutes / 60)} h ago`;
  const days = Math.floor(minutes / 1440);
  if (days < 30) return `${plural(days, "day")} ago`;
  if (days < 365) return `${plural(Math.floor(days / 30), "month")} ago`;
  return `${plural(Math.floor(days / 365), "year")} ago`;
}

let format: Intl.DateTimeFormat | undefined;

export function clock(at: number) {
  format ??= new Intl.DateTimeFormat(undefined, { hour: "2-digit", minute: "2-digit" });
  return format.format(at);
}
