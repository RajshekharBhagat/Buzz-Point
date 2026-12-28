"use client";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  useDeletePostById,
  useIsPostSaved,
  useSavePostById,
  useUnsavePostById,
} from "@/hooks/use-post";
import { Bookmark, BookmarkX, MoreHorizontal, MoreVertical, Trash2 } from "lucide-react";
import { useSession } from "next-auth/react";
import { usePathname } from "next/navigation";
import { useState } from "react";

interface PostOptionsProps {
  postId: string;
  author: string;
  hiveName?: string;
}

const PostOptions = ({ postId, author, hiveName }: PostOptionsProps) => {
  const { data: session } = useSession();
  const pathname = usePathname();
  const isUserPost = session?.user.id === author;

  // asked only when the menu opens, not once for every post in the feed
  const [open, setOpen] = useState(false);
  const { data: isSaved } = useIsPostSaved(postId, open && !!session?.user);
  const { mutate: deletePost, isPending: isDeletePending } = useDeletePostById(postId);
  const { mutate: savePost, isPending: isSavePending } =
    useSavePostById(postId);
  const { mutate: unSavePost, isPending: isUnsavePending } =
    useUnsavePostById(postId);

  return (
    <DropdownMenu open={open} onOpenChange={setOpen}>
      <DropdownMenuTrigger aria-label="Post options">
        <MoreVertical className="size-4 text-muted-foreground" />
      </DropdownMenuTrigger>
      {session?.user && (
        <DropdownMenuContent align="end" className="w-[10rem] bg-white text-xs">
          {isSaved ? (
            <DropdownMenuItem onClick={() => unSavePost()}>
              <BookmarkX className="mr-2 size-3" />
              Unsave
            </DropdownMenuItem>
          ) : (
            <DropdownMenuItem onClick={() => savePost()}>
              <Bookmark className="mr-2 size-3" />
              Save
            </DropdownMenuItem>
          )}
          {isUserPost && (
            <DropdownMenuItem
              onClick={() => deletePost()}
              className="text-red-500 focus:text-red-500"
            >
              <Trash2 className="mr-2 size-3" />
              Delete
            </DropdownMenuItem>
          )}
          
        </DropdownMenuContent>
      )}
    </DropdownMenu>
  );
};

export default PostOptions;
