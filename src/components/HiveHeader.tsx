import Link from "next/link";
import { hivePath } from "@/lib/paths";
import { cn } from "@/lib/utils";
import HiveMembers from "./HiveMembers";
import JoinButton from "./JoinButton";
import ViewSwitch from "./ViewSwitch";
import { buttonVariants } from "./ui/button";

export type HiveView = "list" | "map";

interface HiveHeaderProps {
  hive: { _id: string; name: string };
  view: HiveView;
}

const HiveHeader = ({ hive, view }: HiveHeaderProps) => {
  const path = hivePath(hive.name);
  const isMap = view === "map";
  return (
    <header className={isMap ? "bg-white px-3 py-1.5 sm:px-4" : "mb-4"}>
      {/* the map shows the name and the people itself, and needs the height */}
      <div className={isMap ? "sr-only" : "flex items-start justify-between gap-3"}>
        <div className="min-w-0">
          <h1 className="font-pixel text-[34px] leading-none [overflow-wrap:anywhere] sm:text-[44px]">h/{hive.name}</h1>
          <p className="mt-1.5">
            <HiveMembers hiveName={hive.name} />
          </p>
        </div>
        {!isMap && <JoinButton hiveId={hive._id} hiveName={hive.name} />}
      </div>
      <div className={cn("flex flex-wrap gap-2", !isMap && "mt-3")}>
        <ViewSwitch
          className={cn("flex-1 sm:flex-none", isMap ? "bg-tint" : "bg-white")}
          views={[
            { label: "Map", href: `${path}?view=map`, isCurrent: isMap },
            { label: "List", href: path, isCurrent: !isMap },
          ]}
        />
        <Link href={`${path}/chatroom`} className={buttonVariants({ variant: "secondary", className: "h-12 sm:ml-auto" })}>
          Chat
        </Link>
        <Link href={`${path}/submit`} className={buttonVariants({ className: cn("h-12", isMap && "max-sm:hidden") })}>
          New post
        </Link>
      </div>
    </header>
  );
};

export default HiveHeader;
