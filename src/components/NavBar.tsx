import React from "react";
import MaxWidthWrapper from "./MaxWidthWrapper";
import Image from "next/image";
import Link from "next/link";
import { buttonVariants } from "./ui/button";
import UserAccountNav from "./UserAccountNav";
import { getAuthSession } from "@/lib/auth";

const NavBar = async() => {
  const session = await getAuthSession();
  return (
    <nav className="fixed w-[100dvw] border-b-2 rounded-md bg-white border-blue-500 top-0 h-fit z-50">
      <MaxWidthWrapper className="flex items-center justify-between gap-2 py-1 md:py-2 px-4">
        <div className="relative">
          <Link href="/" className="">
           <h1 className="text-sm md:text-lg lg:text-2xl font-bold text-blue-500">BuzzPoint</h1>
          </Link>
        </div>
        {session?.user ? (
          <UserAccountNav user={session.user} />
        ): (
          <Link href="/sign-in" className={buttonVariants()}>
          Sign in
        </Link>
        )}
      </MaxWidthWrapper>
    </nav>
  );
};

export default NavBar;
