"use client";
import React, { FC } from "react";
import { Loader2 } from "lucide-react";
import { useSubscribeToHive, useUnSubscribeToHive } from "@/hooks/use-hive";

interface SubscribeUnsubscribeToggleProps {
  hiveId: string;
  isSubscribed: boolean;
  hiveName: string;
}

const SubscribeUnsubscribeToggle: FC<SubscribeUnsubscribeToggleProps> = ({
  hiveId,
  hiveName,
  isSubscribed,
}) => {
  const { mutate: subscribe, isPending: isSubLoading } = useSubscribeToHive(hiveId, hiveName);
  const { mutate: unsubscribe, isPending: isUnsubLoading } = useUnSubscribeToHive(hiveId, hiveName);
  const isPending = isSubLoading || isUnsubLoading;

  const baseStyles =
    "inline-flex items-center justify-center gap-1.5 min-w-[4rem] h-8 px-3 rounded-md text-xs font-medium transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-1 disabled:pointer-events-none disabled:opacity-60 select-none";

  return isSubscribed ? (
    <button
      type="button"
      onClick={() => unsubscribe()}
      disabled={isPending}
      className={`${baseStyles} border border-red-200 bg-white text-red-700 hover:bg-red-50 hover:border-slate-300 active:bg-slate-100`}
    >
      {isUnsubLoading ? (
        <Loader2 className="h-3.5 w-3.5 animate-spin shrink-0" aria-hidden />
      ) : null}
      <span>{isUnsubLoading ? "Leaving…" : "Leave"}</span>
    </button>
  ) : (
    <button
      type="button"
      onClick={() => subscribe()}
      disabled={isPending}
      className={`${baseStyles} bg-blue-600 text-white shadow-sm hover:bg-blue-700 active:bg-blue-800`}
    >
      {isSubLoading ? (
        <Loader2 className="h-3.5 w-3.5 animate-spin shrink-0" aria-hidden />
      ) : null}
      <span>{isSubLoading ? "Joining…" : "Join"}</span>
    </button>
  );
};

export default SubscribeUnsubscribeToggle;
