"use client";
import * as Dialog from "@radix-ui/react-dialog";
import { useMediaQuery } from "@mantine/hooks";
import { usePathname, useRouter, useSearchParams, useSelectedLayoutSegment } from "next/navigation";
import { cn } from "@/lib/utils";
import { fill, frame, main, side } from "./BesideList";
import HiveHeader from "./HiveHeader";

interface HiveFrameProps {
  hive: { _id: string; name: string };
  children: React.ReactNode;
  /** the post opened from this hive, if any */
  panel: React.ReactNode;
  /** what stands beside the list while no post is open */
  about: React.ReactNode;
}

/**
 * Every page of a hive has the same top. Below it the page is on the left, and on the right a post,
 * which covers the whole screen on phones. The map takes the whole width, and a post opens on top of its list.
 */
const HiveFrame = ({ hive, children, panel, about }: HiveFrameProps) => {
  const router = useRouter();
  const isWide = useMediaQuery("(min-width: 1024px)", true, { getInitialValueInEffect: true });
  // the router keeps the last panel after the address has moved on, so both are checked
  const postId = useSelectedLayoutSegment("panel");
  const pathname = usePathname();
  const isOpen = postId !== null && pathname.endsWith(`/post/${postId}`);
  // /h/name is the hive itself; chat, a new post and a post opened by its link are pages of their own
  const isHive = isOpen || !pathname.split("/")[3];
  const isMap = useSearchParams().get("view") === "map" && isHive;
  const isChat = pathname.split("/")[3] === "chatroom";

  return (
    <div className={isMap || isChat ? fill : undefined}>
      <HiveHeader hive={hive} isMap={isMap} isList={isHive && !isMap} />
      <div className={isMap ? "contents" : cn(frame, isChat && "min-h-0 flex-1 grid-rows-[minmax(0,1fr)]")}>
        <div className={isMap ? "min-h-0 flex-1" : main}>{children}</div>
        <aside
          aria-label={isOpen ? "Open post" : "About this hive"}
          onKeyDown={(event) => {
            if (event.key === "Escape" && isOpen && !event.defaultPrevented) router.back();
          }}
          className={
            isMap ? `absolute bottom-4 right-4 top-[7.25rem] z-20 hidden w-[400px] ${isOpen ? "lg:block" : ""}` : side
          }
        >
          {isOpen && isWide ? (
            <div className={`overflow-hidden rounded-lg bg-white ${isMap ? "h-full" : "h-[calc(100dvh-188px)]"}`}>{panel}</div>
          ) : (
            about
          )}
        </aside>
      </div>
      <Dialog.Root open={isOpen && !isWide} onOpenChange={(open) => !open && router.back()}>
        <Dialog.Portal>
          <Dialog.Content
            aria-describedby={undefined}
            onOpenAutoFocus={(event) => event.preventDefault()}
            onCloseAutoFocus={(event) => event.preventDefault()}
            onInteractOutside={(event) => event.preventDefault()}
            className="fixed inset-0 z-50 bg-white"
          >
            <Dialog.Title className="sr-only">Post</Dialog.Title>
            {panel}
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </div>
  );
};

export default HiveFrame;
