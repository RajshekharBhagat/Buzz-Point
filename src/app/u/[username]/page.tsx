import { notFound } from "next/navigation";
import PostFeed from "@/components/PostFeed";
import { getUser } from "./getUser";

const Page = async ({ params }: { params: Promise<{ username: string }> }) => {
  const user = await getUser((await params).username);
  if (!user) notFound();
  return <PostFeed key={user.username} type="user-posts" username={user.username} />;
};

export default Page;
