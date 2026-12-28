import PostPanel from "@/components/PostPanel";
import { getPost } from "../../../getPost";

const Page = async ({ params }: { params: Promise<{ name: string; postId: string }> }) => {
  const { name, postId } = await params;
  return <PostPanel key={postId} post={await getPost(name, postId)} loadedAt={Date.now()} />;
};

export default Page;
