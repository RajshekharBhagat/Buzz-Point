import type { Metadata } from "next";
import CreateHiveForm from "@/components/CreateHiveForm";
import Notice from "@/components/Notice";
import SignInLink from "@/components/SignInLink";
import { getAuthSession } from "@/lib/auth";

export const metadata: Metadata = { title: "Start a hive" };

const Page = async () => {
  const session = await getAuthSession();
  return (
    <div className="mx-auto max-w-[860px] px-3 py-6 sm:px-5 sm:py-10">
      {session?.user ? (
        <>
          <h1 className="font-pixel text-[34px] leading-none sm:text-[44px]">Start a hive</h1>
          <p className="mb-5 mt-2">One subject, and a place for everyone who cares about it.</p>
          <CreateHiveForm />
        </>
      ) : (
        <Notice as="h1" title="Sign in to start a hive" action={<SignInLink>Sign in</SignInLink>}>
          Every hive belongs to the person who started it, so you need an account.
        </Notice>
      )}
    </div>
  );
};

export default Page;
