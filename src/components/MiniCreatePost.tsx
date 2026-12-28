"use client";

import { PlusIcon } from "lucide-react";
import { Session } from "next-auth";
import { usePathname, useRouter } from "next/navigation";

interface MiniCreatePostProps {
  session: Session | null;
}

const MiniCreatePost = ({ session }: MiniCreatePostProps) => {
  const router = useRouter();
  const pathname = usePathname();

  return (
    <button
      type="button"
      onClick={() => router.push(pathname + "/submit")}
      className="inline-flex items-center gap-1.5 h-8 px-3 rounded-md text-xs font-medium text-slate-700 bg-slate-100 border border-slate-200/80 hover:bg-slate-200 hover:border-slate-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-1 active:bg-slate-300/80 transition-all duration-200 select-none"
    >
      <PlusIcon className="h-3.5 w-3.5 shrink-0" aria-hidden />
      <span>Create post</span>
    </button>
  );
};

export default MiniCreatePost;
