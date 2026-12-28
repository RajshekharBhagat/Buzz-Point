"use client";
import { useSession } from "next-auth/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useToast } from "@/hooks/use-toast";
import { useGetUserByUsername } from "@/hooks/useUser";
import { userPath } from "@/lib/paths";
import { cn } from "@/lib/utils";
import { Button } from "./ui/button";
import UserAvatar from "./UserAvatar";

interface UserHeaderProps {
  user: { username: string; name: string; image?: string };
}

const UserHeader = ({ user }: UserHeaderProps) => {
  const { data: session } = useSession();
  const { data: counts } = useGetUserByUsername(user.username);
  const { toast } = useToast();
  const pathname = usePathname();
  const path = userPath(user.username);
  const isMe = session?.user.username === user.username;

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.origin + path);
      toast({ title: "Profile link copied" });
    } catch {
      toast({ title: "The link wasn't copied", variant: "destructive" });
    }
  };

  const facts = [
    ["Posts", counts?.totalPosts],
    ["Replies", counts?.totalComments],
  ] as const;

  return (
    <header>
      <div className="flex flex-wrap items-center gap-x-5 gap-y-4">
        <UserAvatar user={user} className="h-[104px] w-24 bg-white" />
        <div className="min-w-0 flex-1 basis-48">
          <h1 className="font-pixel text-[34px] leading-none [overflow-wrap:anywhere] sm:text-[44px]">{user.name}</h1>
          <p className="mt-1.5 [overflow-wrap:anywhere]">u/{user.username}</p>
        </div>
        <dl className="flex gap-6">
          {facts.map(([label, count]) => (
            <div key={label} className="flex flex-col-reverse">
              <dt>{label}</dt>
              <dd className="text-2xl font-bold tabular-nums leading-tight">{count ?? "–"}</dd>
            </div>
          ))}
        </dl>
        <Button variant="outline" onClick={copyLink}>
          Copy link
        </Button>
      </div>
      {isMe && (
        <nav aria-label="Your pages" className="mt-5 flex gap-1">
          {[
            { label: "Your posts", href: path },
            { label: "Saved posts", href: `${path}/saved` },
          ].map(({ label, href }) => (
            <Link
              key={href}
              href={href}
              aria-current={pathname === href ? "page" : undefined}
              className={cn(
                "grid min-h-11 flex-1 place-items-center rounded-lg border-2 border-ink px-4 font-semibold sm:flex-none",
                pathname === href ? "bg-ink text-white" : "hover:bg-white"
              )}
            >
              {label}
            </Link>
          ))}
        </nav>
      )}
    </header>
  );
};

export default UserHeader;
