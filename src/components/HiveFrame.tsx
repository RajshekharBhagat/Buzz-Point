"use client";
import * as Dialog from "@radix-ui/react-dialog";
import { useMediaQuery } from "@mantine/hooks";
import { usePathname, useRouter, useSearchParams, useSelectedLayoutSegment } from "next/navigation";

interface HiveFrameProps {
  children: React.ReactNode;
  /** the post opened from this hive, if any */
  panel: React.ReactNode;
  /** what stands beside the list while no post is open */
  about: React.ReactNode;
}

/**
 * The hive on the left. On the right a post, which covers the whole screen on phones.
 * The map takes the whole width, and a post opens on top of its list.
 */
const HiveFrame = ({ children, panel, about }: HiveFrameProps) => {
  const router = useRouter();
  const isWide = useMediaQuery("(min-width: 1024px)", true, { getInitialValueInEffect: true });
  // the router keeps the last panel after the address has moved on, so both are checked
  const postId = useSelectedLayoutSegment("panel");
  const pathname = usePathname();
  const isMap = useSearchParams().get("view") === "map" && !pathname.endsWith("/chatroom") && !pathname.endsWith("/submit");
  const isOpen = postId !== null && pathname.endsWith(`/post/${postId}`);

  return (
    <div
      className={
        isMap
          ? "relative h-[calc(100dvh-3.5rem)] min-h-[38rem]"
          : "mx-auto grid max-w-[1200px] grid-cols-1 gap-5 px-3 py-4 sm:px-5 lg:grid-cols-[minmax(0,1fr)_400px] xl:grid-cols-[minmax(0,1fr)_440px]"
      }
    >
      <div className={isMap ? "h-full" : "min-w-0"}>{children}</div>
      <aside
        aria-label={isOpen ? "Open post" : "About this hive"}
        onKeyDown={(event) => {
          if (event.key === "Escape" && isOpen && !event.defaultPrevented) router.back();
        }}
        className={
          isMap
            ? `absolute bottom-[6.5rem] right-4 top-[7.25rem] z-20 hidden w-[400px] ${isOpen ? "lg:block" : ""}`
            : "sticky top-[72px] hidden h-fit max-h-[calc(100dvh-88px)] lg:block"
        }
      >
        {isOpen && isWide ? (
          <div className={`overflow-hidden rounded-lg bg-white ${isMap ? "h-full" : "h-[calc(100dvh-88px)]"}`}>{panel}</div>
        ) : (
          about
        )}
      </aside>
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
