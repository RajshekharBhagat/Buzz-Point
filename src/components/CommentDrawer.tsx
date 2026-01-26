"use client";

import { Session } from "next-auth";
import { MessageSquare } from "lucide-react";
import {
  Drawer,
  DrawerContent,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from "./ui/drawer";
import CommentSection from "./CommentSection";
import CommentForm from "./CommentForm";

interface CommentDrawerProps {
  postId: string;
  session: Session | null;
  commentCount: number;
  children: React.ReactNode;
}

const CommentDrawer = ({ postId, session, commentCount, children }: CommentDrawerProps) => {
  return (
    <Drawer>
      <DrawerTrigger asChild>
        {children}
      </DrawerTrigger>
      <DrawerContent className="max-h-[100vh] md:max-h-[85vh] h-full flex flex-col">
        <DrawerHeader className="flex-shrink-0">
          <DrawerTitle className="flex text-sm items-center gap-2 text-left">
            <MessageSquare className="size-6 md:size-5" />
            Comments ({commentCount})
          </DrawerTitle>
        </DrawerHeader>

        {/* Comments List - Scrollable */}
        <div className="flex-1 px-4 overflow-y-auto min-h-0 pb-4">
          <CommentSection
            postId={postId}
            session={session}
            showHeader={false}
            showCommentForm={false}
          />
        </div>

        {/* Fixed Comment Form at Bottom */}
        {session && (
          <div className="flex-shrink-0 border-t border-border bg-background p-4">
            <CommentForm postId={postId} session={session} />
          </div>
        )}
      </DrawerContent>
    </Drawer>
  );
};

export default CommentDrawer;