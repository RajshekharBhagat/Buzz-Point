import type { Metadata } from "next";
import Link from "next/link";
import Bee from "@/components/Bee";
import Hex from "@/components/Hex";
import { heatColour } from "@/lib/hive/colour";
import { buttonVariants } from "@/components/ui/button";

export const metadata: Metadata = { title: "Not found" };

/** How warm each cell around the empty one is. */
const ROWS = [[0.1, 0.5, 0.3], [0.9, null], [0.35, 0.7, 0.05]];

export default function NotFound() {
  return (
    <div className="mx-auto flex max-w-[1000px] flex-col items-start gap-10 px-5 py-10 md:flex-row md:items-center md:py-20">
      <div aria-hidden>
        {ROWS.map((cells, y) => (
          <div key={y} className={y % 2 ? "-mt-[22px] ml-[50px] flex" : "-mt-[22px] flex first:mt-0"}>
            {cells.map((warmth, x) => (
              <Hex key={x} colour={warmth === null ? "#fff" : heatColour(warmth)} ring={warmth === null} className="h-[104px] w-[100px]">
                {warmth === null && <Bee edge name="lost" className="w-16" />}
              </Hex>
            ))}
          </div>
        ))}
      </div>
      <div>
        <h1 className="font-pixel text-[44px] leading-none sm:text-[60px]">An empty cell</h1>
        <p className="mb-6 mt-4 max-w-[44ch] text-lg">
          There is nothing at this address. The hive, post or person may be gone, or the link has a typo.
        </p>
        <Link href="/" className={buttonVariants({ size: "lg" })}>
          See what&apos;s buzzing
        </Link>
      </div>
    </div>
  );
}
