"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { hivePath } from "@/lib/paths";
import AllHives from "./AllHives";
import HiveMembers from "./HiveMembers";
import JoinButton from "./JoinButton";
import PlaceBar from "./PlaceBar";
import Toolbar from "./Toolbar";
import { buttonVariants } from "./ui/button";

interface HiveHeaderProps {
  hive: { _id: string; name: string };
  isMap: boolean;
  /** the list of posts, also while a post is open beside it */
  isList: boolean;
}

/** The top of every page of a hive. The map has its own line with the name, because its button zooms out. */
const HiveHeader = ({ hive, isMap, isList }: HiveHeaderProps) => {
  const path = hivePath(hive.name);
  const isChat = usePathname().endsWith("/chatroom");
  return (
    <>
      <Toolbar
        views={[
          { label: "Map", href: `${path}?view=map`, isCurrent: isMap },
          { label: "List", href: path, isCurrent: isList },
          { label: "Chat", href: `${path}/chatroom`, isCurrent: isChat },
        ]}
      >
        <Link href={`${path}/submit`} className={buttonVariants({ className: "ml-auto h-12" })}>
          New post
        </Link>
      </Toolbar>
      {!isMap && (
        <PlaceBar
          as={isList ? "h1" : "p"}
          title={isList ? `h/${hive.name}` : <Link href={path} className="hover:underline">h/{hive.name}</Link>}
          before={<AllHives />}
          after={<JoinButton hiveId={hive._id} hiveName={hive.name} />}
        >
          <HiveMembers hiveName={hive.name} />
        </PlaceBar>
      )}
    </>
  );
};

export default HiveHeader;
