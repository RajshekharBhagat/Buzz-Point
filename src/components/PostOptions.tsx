"use client";
import { useState } from "react";
import { Bookmark, BookmarkX, Link2, MoreHorizontal, Trash2 } from "lucide-react";
import { useSession } from "next-auth/react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useDeletePostById, useIsPostSaved, useSavePostById, useUnsavePostById } from "@/hooks/use-post";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";

interface PostOptionsProps {
  postId: string;
  /** the post's own page */
  href: string;
  author?: string;
  className?: string;
  /** the open post has to close when it is deleted */
  onDeleted?: () => void;
}

const PostOptions = ({ postId, href, author, className, onDeleted }: PostOptionsProps) => {
  const { data: session } = useSession();
  const { toast } = useToast();
  // asked only when the menu opens, not once for every post in the feed
  const [open, setOpen] = useState(false);
  const [sure, setSure] = useState(false);
  const { data: isSaved } = useIsPostSaved(postId, open && !!session?.user);
  const { mutate: deletePost } = useDeletePostById(postId);
  const { mutate: savePost } = useSavePostById(postId);
  const { mutate: unSavePost } = useUnsavePostById(postId);

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(new URL(href, window.location.origin).href);
      toast({ title: "Link copied" });
    } catch {
      toast({ title: "The link wasn't copied", variant: "destructive" });
    }
  };

  return (
    <DropdownMenu
      modal={false}
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        setSure(false);
      }}
    >
      <DropdownMenuTrigger
        aria-label="Post options"
        className={cn("grid size-11 shrink-0 place-items-center rounded-lg hover:bg-tint", className)}
      >
        <MoreHorizontal aria-hidden className="size-5" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-52">
        <DropdownMenuItem onSelect={copyLink}>
          <Link2 aria-hidden />
          Copy link
        </DropdownMenuItem>
        {session?.user && (
          <DropdownMenuItem disabled={isSaved === undefined} onSelect={() => (isSaved ? unSavePost() : savePost())}>
            {isSaved ? <BookmarkX aria-hidden /> : <Bookmark aria-hidden />}
            {isSaved ? "Remove from saved" : "Save"}
          </DropdownMenuItem>
        )}
        {!!author && session?.user.id === author && (
          <DropdownMenuItem
            className="font-semibold text-destructive focus:text-destructive"
            onSelect={(event) => {
              if (sure) return deletePost(undefined, { onSuccess: onDeleted });
              event.preventDefault(); // keep the menu open and ask once more
              setSure(true);
            }}
          >
            <Trash2 aria-hidden />
            {sure ? "Delete for good?" : "Delete"}
          </DropdownMenuItem>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
};

export default PostOptions;
