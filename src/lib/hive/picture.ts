import { hash } from "./random";

export const PICTURES = [
  "ghosthat", "ghost", "mushroom", "potion", "cat", "canyon", "city", "tide", "sea", "ridge", "dusk",
] as const;
export type Picture = (typeof PICTURES)[number];

// the first match wins, so the more specific words come first
const WORDS: [RegExp, ...Picture[]][] = [
  [/\bghosts?\b.*\bhat\b/, "ghosthat"],
  [/\bghosts?\b/, "ghost"],
  [/\bmushrooms?\b/, "mushroom"],
  [/\bpotions?\b/, "potion"],
  [/\b(cats?|kittens?)\b/, "cat"],
  [/\b(canyon|desert|cliffs?)\b/, "canyon"],
  [/\b(ridges?|mountains?|hills?|valley)\b/, "ridge"],
  [/\b(tide|beach|shore|coast)\b/, "tide"],
  [/\b(sea|harbour|harbor|ocean|lighthouse|lake)\b/, "sea"],
  [/\b(water|waves?|rivers?)\b/, "tide", "sea"],
  [/\b(city|rooftops?|night shift|skyline|street|windows?)\b/, "city"],
  [/\b(night|moon|stars?)\b/, "city", "sea"],
  [/\b(dusk|sunset|sunrise|dawn|last light)\b/, "dusk"],
  [/\b(clouds?|sky|skies)\b/, "dusk", "ridge", "canyon", "tide"],
];

/**
 * The picture for a cell, chosen from the words of the title, or null to show the title itself.
 * A question always shows its words. The number at the end varies the picture.
 */
export function pictureOf(title: string, id: string): string | null {
  const text = title.toLowerCase();
  if (text.includes("?")) return null;
  const found = WORDS.find(([words]) => words.test(text));
  if (!found) return null;
  const [, ...choices] = found;
  const n = hash(id);
  return `${choices[n % choices.length]}#${(n >>> 3) % 7}`;
}
