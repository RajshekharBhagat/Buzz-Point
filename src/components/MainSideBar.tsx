'use client';
import { HomeIcon } from "lucide-react";
import Link from "next/link";
import React from "react";
import { buttonVariants } from "./ui/button";
import TopHives from "./TopHives";

const MainSideBar = () => {
  return (
    <div className="lg:sticky lg:top-0 h-fit flex flex-col gap-4 md:px-2">
      <div className="bg-card border border-border md:rounded-lg shadow-sm">
        <div className="bg-primary/5 px-3 py-3 border-b border-border">
          <p className="flex items-center font-semibold gap-1.5 text-sm">
            <HomeIcon className="w-4 h-4" />
            Home
          </p>
        </div>
        <div className="px-3 py-3 text-sm leading-6 space-y-3">
          <p className="text-muted-foreground">
            Your personal BuzzPoint homepage. Come here to check in with your
            favorite communities.
          </p>
          <Link
            href={"h/create"}
            className={buttonVariants({ className: "w-full" })}
          >
            Create a new Hive
          </Link>
        </div>
      </div>
    <TopHives />
    </div>
  );
};

export default MainSideBar;
