import type { Metadata } from "next";
import SignIn from "@/components/SignIn";

export const metadata: Metadata = { title: "Create an account" };

// Google creates the account on first sign-in, so both pages share one form.
export default function Page() {
  return <SignIn mode="sign-up" />;
}
