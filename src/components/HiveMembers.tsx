"use client";
import { useSession } from "next-auth/react";
import { useGetHiveByName } from "@/hooks/use-hive";
import { useHiveOnline } from "@/hooks/useHiveLive";

/** "12 members, 3 here now". Only members can see, and count towards, who is here. */
const HiveMembers = ({ hiveName, showOnline = true }: { hiveName: string; showOnline?: boolean }) => {
  const { status } = useSession();
  const { data: hive } = useGetHiveByName(hiveName);
  const isMember = status === "authenticated" && !!hive?.isSubscribed;
  const { data: online } = useHiveOnline(hive?._id ?? "", isMember && showOnline);

  if (!hive) return <span className="invisible">Members</span>;
  return (
    <span>
      {hive.subscribersCount} {hive.subscribersCount === 1 ? "member" : "members"}
      {showOnline && isMember && online !== undefined && `, ${online} here now`}
    </span>
  );
};

export default HiveMembers;
