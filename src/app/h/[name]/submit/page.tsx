import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Editor from "@/components/Editor";
import HiveCrumb from "@/components/HiveCrumb";
import Notice from "@/components/Notice";
import SignInLink from "@/components/SignInLink";
import { getAuthSession } from "@/lib/auth";
import { getHive } from "../getHive";

export const metadata: Metadata = { title: "New post" };

const Page = async ({ params }: { params: Promise<{ name: string }> }) => {
  const [hive, session] = await Promise.all([params.then(({ name }) => getHive(name)), getAuthSession()]);
  if (!hive) notFound();
  return (
    <>
      <HiveCrumb hiveName={hive.name} />
      {session?.user ? (
        <>
          <h1 className="mb-4 font-pixel text-[34px] leading-none sm:text-[44px]">New post</h1>
          <Editor hive={{ _id: hive._id, name: hive.name }} />
        </>
      ) : (
        <Notice as="h1" title="Sign in to post" action={<SignInLink>Sign in</SignInLink>}>
          Posts carry their writer&apos;s name, so you need an account to write one in h/{hive.name}.
        </Notice>
      )}
    </>
  );
};

export default Page;
