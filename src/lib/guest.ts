import { Types } from "mongoose";
import { cookies } from "next/headers";
import { getAuthSession } from "./auth";
import { guestName, readGuest, signGuest } from "./guestToken";

export const GUEST_COOKIE = "buzz-guest";
const MAX_AGE_S = 30 * 24 * 60 * 60;

/** Whoever is asking: a signed-in member, or a visitor with a made-up name. */
export type Viewer = { id: string; name: string; guest: boolean };

function secret() {
  const value = process.env.NEXTAUTH_SECRET;
  if (!value) throw new Error("NEXTAUTH_SECRET is not set");
  return value;
}

/** The member or guest behind this request, or null for someone without a valid cookie. */
export async function getViewer(): Promise<Viewer | null> {
  const user = (await getAuthSession())?.user;
  if (user?.id) return { id: user.id, name: user.username ?? user.name, guest: false };
  const guest = readGuest((await cookies()).get(GUEST_COOKIE)?.value, secret());
  return guest && { ...guest, guest: true };
}

/** Like getViewer, but gives a new visitor a guest cookie. Only works inside a route handler. */
export async function getOrCreateViewer(): Promise<Viewer> {
  const viewer = await getViewer();
  if (viewer) return viewer;
  const guest = { id: new Types.ObjectId().toHexString(), name: guestName() };
  (await cookies()).set(GUEST_COOKIE, signGuest(guest, secret()), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: MAX_AGE_S,
  });
  return { ...guest, guest: true };
}
