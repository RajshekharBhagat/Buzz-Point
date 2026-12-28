import { Types } from "mongoose";
import { z } from "zod";
import type { Sort } from "./sorts";

const FIELD = { hot: "hotKey", new: "createdAt", top: "score" } as const;

export const sortBy = (sort: Sort) => ({ [FIELD[sort]]: -1, _id: -1 }) as Record<string, -1>;

/**
 * A cursor says where the last page ended, so new posts arriving above do not
 * push old ones onto the next page a second time, as page numbers would.
 */
export function cursorAfter(sort: Sort, post: Record<string, unknown> & { _id: unknown }) {
  const value = post[FIELD[sort]];
  return `${value instanceof Date ? value.getTime() : value ?? "none"}_${post._id}`;
}

export const cursorSchema = z
  .string()
  .regex(/^(none|-?\d+(\.\d+)?)_[a-f\d]{24}$/i)
  .transform((text) => {
    const [value, id] = text.split("_");
    return { value: value === "none" ? null : Number(value), id: new Types.ObjectId(id) };
  });

/** Matches everything that comes after the cursor. */
export function afterCursor(sort: Sort, { value, id }: z.infer<typeof cursorSchema>) {
  const field = FIELD[sort];
  if (value === null) return { [field]: null, _id: { $lt: id } }; // posts without a value come last
  const at = sort === "new" ? new Date(value) : value;
  return { $or: [{ [field]: { $lt: at } }, { [field]: at, _id: { $lt: id } }, { [field]: null }] };
}
