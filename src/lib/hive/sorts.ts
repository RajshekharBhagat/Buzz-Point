export const SORTS = ["hot", "new", "top"] as const;
export type Sort = (typeof SORTS)[number];
export const SORT_LABELS: Record<Sort, string> = { hot: "Hot", new: "New", top: "Top" };
