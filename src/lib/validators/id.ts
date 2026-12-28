import { z } from "zod";

export const objectId = z.string().regex(/^[a-f\d]{24}$/i, "Invalid id");

/** True only for a string that MongoDB can use as an id. */
export const isId = (value: unknown): value is string =>
  objectId.safeParse(value).success;
