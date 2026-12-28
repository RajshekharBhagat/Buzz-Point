import { notFound } from "next/navigation";
import { getAuthSession } from "@/lib/auth";
import dbConnect from "@/lib/dbConnect";
import PostModel, { PopulatedPost } from "@/models/Post.model";
import VoteModel, { Vote } from "@/models/Vote.model";
import { isId } from "@/lib/validators/id";
import MaxWidthWrapper from "@/components/MaxWidthWrapper";
import PostDetail from "@/components/PostDetail";
import CommentSection from "@/components/CommentSection";

interface PageProps {
  params: Promise<{
    name: string;
    postId: string;
  }>;
}

const Page = async ({ params }: PageProps) => {
  const { name, postId } = await params;
  if (!isId(postId)) return notFound();
  
  await dbConnect();
  const session = await getAuthSession();

  // Fetch post with author and hive data
  const rawPost = await PostModel.findById(postId)
    .populate("author", "_id name username image")
    .populate("hive", "_id name")
    .lean() as any;

  if (!rawPost || (rawPost.hive as any)?.name !== name) {
    return notFound();
  }

  const vote = session?.user?.id
    ? await VoteModel.findOne({ post: postId, user: session.user.id }).select("type").lean<Pick<Vote, "type">>()
    : null;

  // Serialize ObjectIds to strings for Client Components
  const post: PopulatedPost = {
    _id: rawPost._id.toString(),
    title: rawPost.title,
    content: rawPost.content,
    createdAt: rawPost.createdAt,
    updatedAt: rawPost.updatedAt,
    author: {
      _id: (rawPost.author as any)._id.toString(),
      name: (rawPost.author as any).name,
      username: (rawPost.author as any).username,
      image: (rawPost.author as any).image,
    },
    hive: {
      _id: (rawPost.hive as any)._id.toString(),
      name: (rawPost.hive as any).name,
    },
    comments: (rawPost.comments as any[])?.map(id => id.toString()) || [],
    upVotes: rawPost.upVotes ?? 0,
    downVotes: rawPost.downVotes ?? 0,
    replyCount: rawPost.replyCount ?? 0,
    userVote: vote?.type ?? null,
  };

  return (
    <MaxWidthWrapper className="px-4 py-6">
      <div className="max-w-4xl mx-auto">
        <PostDetail post={post} />
        <CommentSection postId={postId} session={session} />
      </div>
    </MaxWidthWrapper>
  );
};

export default Page;