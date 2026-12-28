export const SEARCH_MAX = 80;

/** A MongoDB filter for titles that contain exactly what was typed, in any case. */
export const titleFilter = (text: string) => ({
  $regex: text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
  $options: "i",
});
