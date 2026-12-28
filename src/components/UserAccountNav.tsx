"use client";
import Link from "next/link";
import { signOut } from "next-auth/react";
import { userPath } from "@/lib/paths";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "./ui/dropdown-menu";
import UserAvatar from "./UserAvatar";

interface UserAccountNavProps {
  user: { name?: string; username?: string; image?: string };
}

const UserAccountNav = ({ user }: UserAccountNavProps) => (
  <DropdownMenu modal={false}>
    <DropdownMenuTrigger className="flex min-h-11 min-w-11 items-center justify-end gap-2.5 rounded-lg font-semibold">
      <span className="hidden max-w-[180px] truncate sm:block">{user.name}</span>
      <span className="sr-only sm:hidden">Your account</span>
      <UserAvatar user={user} className="h-10 w-9" />
    </DropdownMenuTrigger>
    <DropdownMenuContent align="end" className="w-60">
      {user.username && (
        <>
          <DropdownMenuItem asChild>
            <Link href={userPath(user.username)}>Your posts</Link>
          </DropdownMenuItem>
          <DropdownMenuItem asChild>
            <Link href={`${userPath(user.username)}/saved`}>Saved posts</Link>
          </DropdownMenuItem>
        </>
      )}
      <DropdownMenuItem asChild>
        <Link href="/h/create">Start a hive</Link>
      </DropdownMenuItem>
      <DropdownMenuSeparator />
      <DropdownMenuItem onSelect={() => signOut({ callbackUrl: "/" })}>Sign out</DropdownMenuItem>
    </DropdownMenuContent>
  </DropdownMenu>
);

export default UserAccountNav;
