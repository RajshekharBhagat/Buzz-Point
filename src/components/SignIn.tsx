import Link from "next/link";
import { Suspense } from "react";
import Bee from "./Bee";
import UserAuthForm from "./UserAuthForm";

interface SignInProps {
  mode?: "sign-in" | "sign-up";
  titleId?: string;
}

export default function SignIn({ mode = "sign-in", titleId }: SignInProps) {
  const joining = mode === "sign-up";
  return (
    <div className="w-full bg-white p-6 sm:p-8">
      <div aria-hidden className="mb-6 flex items-end gap-3">
        <Bee edge name="maya" className="w-16" />
        <Bee edge name="kofi" className="mb-4 w-10" />
        <Bee edge name="lena" className="w-7" />
      </div>
      <h1 id={titleId} className="font-pixel text-[34px] leading-none">
        {joining ? "Join the hive" : "Welcome back"}
      </h1>
      <p className="mb-6 mt-3 text-soft">
        {joining
          ? "Vote, reply, chat and start hives of your own. Google signs you in, so there is no new password."
          : "Sign in to vote, reply and chat."}
      </p>
      <Suspense>
        <UserAuthForm />
      </Suspense>
      <p className="mt-4 text-[15px]">
        {joining ? "Already have an account?" : "New to BuzzPoint?"}{" "}
        <Link
          href={joining ? "/sign-in" : "/sign-up"}
          className="inline-flex min-h-11 items-center font-semibold underline decoration-2 underline-offset-4"
        >
          {joining ? "Sign in" : "Create an account"}
        </Link>
      </p>
    </div>
  );
}
