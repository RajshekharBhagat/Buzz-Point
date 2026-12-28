"use client";
import * as Dialog from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import SignIn from "./SignIn";

export default function SignInModal() {
  const router = useRouter();
  // the router keeps this mounted when a link inside it opens another page
  const open = usePathname() === "/sign-in";
  return (
    <Dialog.Root open={open} onOpenChange={(next) => !next && router.back()}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-ink/70" />
        <Dialog.Content
          aria-describedby={undefined}
          className="fixed left-1/2 top-1/2 z-50 max-h-[calc(100dvh-24px)] w-[calc(100%-24px)] max-w-[440px] -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-lg bg-white"
        >
          <Dialog.Title className="sr-only">Sign in</Dialog.Title>
          <SignIn />
          <Dialog.Close className="absolute right-3 top-3 grid size-11 place-items-center rounded-lg hover:bg-tint">
            <X className="size-6" aria-hidden />
            <span className="sr-only">Close</span>
          </Dialog.Close>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
