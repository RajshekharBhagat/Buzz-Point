import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { hivePath } from "@/lib/paths";

/** The way back to the hive from the pages inside it. */
const HiveCrumb = ({ hiveName }: { hiveName: string }) => (
  <Link
    href={hivePath(hiveName)}
    className="mb-2 inline-flex min-h-11 items-center gap-2 rounded-lg pr-3 font-bold hover:underline"
  >
    <ArrowLeft aria-hidden className="size-5" />
    h/{hiveName}
  </Link>
);

export default HiveCrumb;
