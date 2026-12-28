import type { Metadata } from "next";
import { redirect } from "next/navigation";
import Notice from "@/components/Notice";
import PostFeed from "@/components/PostFeed";
import SignInLink from "@/components/SignInLink";
import { getAuthSession } from "@/lib/auth";
import { userPath } from "@/lib/paths";
import { getUser } from "../getUser";

export const metadata: Metadata = { title: "Saved posts" };

const Page = async ({ params }: { params: Promise<{ username: string }> }) => {
  const [user, session] = await Promise.all([params.then(({ username }) => getUser(username)), getAuthSession()]);
  if (!session?.user) {
    return (
      <Notice title="Saved posts are private" action={<SignInLink>Sign in</SignInLink>}>
        Sign in to see yours.
      </Notice>
    );
  }
  // everyone has only their own
  if (session.user.username && session.user.username !== user?.username) {
    redirect(`${userPath(session.user.username)}/saved`);
  }
  return <PostFeed type="saved" />;
};

export default Page;
