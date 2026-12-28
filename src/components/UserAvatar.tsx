import Image from "next/image";
import { cn } from "@/lib/utils";
import Bee from "./Bee";

interface UserAvatarProps {
  user?: { name?: string; username?: string; image?: string } | null;
  /** on a white cell */
  onWhite?: boolean;
  className?: string;
}

const HEXAGON = "polygon(50% 0, 100% 25%, 100% 75%, 50% 100%, 0 75%, 0 25%)";

/** A picture in a cell, or this person's own bee. The name is always written next to it. */
const UserAvatar = ({ user, onWhite, className }: UserAvatarProps) => (
  <span
    className={cn("relative grid h-11 w-10 shrink-0 select-none place-items-center", onWhite ? "bg-white" : "bg-wax", className)}
    style={{ clipPath: HEXAGON }}
  >
    {user?.image ? (
      <Image fill src={user.image} alt="" sizes="96px" referrerPolicy="no-referrer" className="object-cover" />
    ) : (
      <Bee name={user?.username ?? user?.name} edge={onWhite} className="w-[88%]" />
    )}
  </span>
);

export default UserAvatar;
