import { randomInt } from "crypto";
import UserModel from "@/models/User.model";

/** A free username made from the display name. Never from the email address: usernames are public. */
export async function createUsername(name: string) {
  const base = name.toLowerCase().replace(/[^a-z0-9]+/g, "").slice(0, 16) || "bee";
  for (;;) {
    const username = `${base}${randomInt(1000, 100000)}`;
    if (!(await UserModel.exists({ username }))) return username;
  }
}
