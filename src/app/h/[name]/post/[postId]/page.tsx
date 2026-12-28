import type { Metadata } from "next";
import { notFound } from "next/navigation";
import CommentForm from "@/components/CommentForm";
import CommentSection from "@/components/CommentSection";
import HiveCrumb from "@/components/HiveCrumb";
import PostDetail from "@/components/PostDetail";
import { previewOf } from "@/lib/postContent";
import { getPost } from "../../getPost";

interface PageProps {
  params: Promise<{ name: string; postId: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { name, postId } = await params;
  const post = await getPost(name, postId);
  return post ? { title: post.title, description: previewOf(post.content).text } : {};
}

const Page = async ({ params }: PageProps) => {
  const { name, postId } = await params;
  const post = await getPost(name, postId);
  if (!post) notFound();

  return (
    <>
      <HiveCrumb hiveName={post.hive.name} />
      <article className="rounded-lg bg-white p-4 sm:p-6">
        <PostDetail post={post} loadedAt={Date.now()} />
        <div className="my-5">
          <CommentForm postId={post._id} />
        </div>
        <CommentSection postId={post._id} />
      </article>
    </>
  );
};

export default Page;
