"use client";

import { useHiveOnline } from "@/hooks/useHiveLive";
import { useSession } from "next-auth/react";

interface Props {
  hiveId: string;
}

export default function OnlineUsers({ hiveId }: Props) {
  const { status } = useSession();
  const { data: count } = useHiveOnline(hiveId, status === "authenticated");

  return (
    <div className="flex justify-between gap-x-4 py-3">
      <dt className="text-gray-500">Online</dt>
      <dd className="text-gray-700">{count ?? "–"}</dd>
    </div>
  );
}
