"use client";
import { useGetHiveByName, useSubscribeToHive, useUnSubscribeToHive } from "@/hooks/use-hive";
import { Button } from "./ui/button";

interface JoinButtonProps {
  hiveId: string;
  hiveName: string;
  variant?: "default" | "outline";
}

const JoinButton = ({ hiveId, hiveName, variant = "outline" }: JoinButtonProps) => {
  const { data: hive } = useGetHiveByName(hiveName);
  const { mutate: join, isPending: isJoining } = useSubscribeToHive(hiveId, hiveName);
  const { mutate: leave, isPending: isLeaving } = useUnSubscribeToHive(hiveId, hiveName);
  const isMember = !!hive?.isSubscribed;

  return (
    <Button
      variant={variant}
      onClick={() => (isMember ? leave() : join())}
      disabled={!hive || isJoining || isLeaving}
      className="min-w-[76px]"
    >
      {isMember ? "Leave" : "Join"}
    </Button>
  );
};

export default JoinButton;
