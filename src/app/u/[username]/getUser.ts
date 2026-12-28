import { cache } from "react";
import dbConnect from "@/lib/dbConnect";
import UserModel from "@/models/User.model";

/** Public details of the person in the address, or null. Never the email. */
export const getUser = cache(async (usernameInUrl: string) => {
  let username: string;
  try {
    username = decodeURIComponent(usernameInUrl);
  } catch {
    return null;
  }
  await dbConnect();
  const user = await UserModel.findOne({ username }).select("name image").lean();
  return user && { username, name: user.name, image: user.image };
});
