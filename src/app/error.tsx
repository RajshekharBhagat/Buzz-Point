"use client";
import { useEffect } from "react";
import Notice from "@/components/Notice";
import { Button } from "@/components/ui/button";

export default function ErrorPage({ error, reset }: { error: Error; reset: () => void }) {
  useEffect(() => console.error(error), [error]);
  return (
    <div className="mx-auto max-w-[760px] px-3 py-10 sm:px-5 sm:py-16">
      <Notice as="h1" title="This page broke" action={<Button onClick={reset}>Try again</Button>}>
        Something went wrong on our side. Trying again often helps.
      </Notice>
    </div>
  );
}
