"use client";
import { useEffect } from "react";
import Link from "next/link";
import Notice from "@/components/Notice";
import { Button, buttonVariants } from "@/components/ui/button";

export default function ErrorPage({ error, reset }: { error: Error; reset: () => void }) {
  useEffect(() => console.error(error), [error]);
  return (
    <div className="mx-auto max-w-[760px] px-3 py-10 sm:px-5 sm:py-16">
      <Notice as="h1" title="This page broke" action={<><Button onClick={reset}>Try again</Button><Link href="/" className={buttonVariants({ variant: "outline" })}>All hives</Link></>}>
        Something went wrong on our side. Trying again often helps.
      </Notice>
    </div>
  );
}
