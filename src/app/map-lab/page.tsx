"use client";
import { useEffect, useState } from "react";
import HiveMapView from "@/components/hive/HiveMapView";
import { useSampleHive } from "@/components/hive/useSampleHive";

function Lab({ now }: { now: number }) {
  const [busy, setBusy] = useState(false);
  const [open, setOpen] = useState<string | null>(null);
  const { posts, ...hive } = useSampleHive(now, busy);
  // the server sends aliases, and nobody for votes
  const alias = async () => {
    const data = await hive.loadReplay();
    return { ...data, events: data.events.map((e) => ({ ...e, actor: e.kind.endsWith("vote") ? "" : e.actor.slice(-3), again: true })) };
  };
  const post = open ? posts.get(open) : null;
  return (
    <div className="flex h-[calc(100dvh-3.5rem)] flex-col">
      <div className="flex h-11 items-center gap-3 bg-white px-4 text-sm">
        <button id="busy" aria-pressed={busy} onClick={() => { setBusy(!busy); setOpen(null); }} className="h-11 font-semibold underline">
          Busy day {busy ? "on" : "off"}
        </button>
        {post && <button id="close" onClick={() => setOpen(null)} className="truncate">Close {post.title}</button>}
      </div>
      <div className="min-h-0 flex-1">
        <HiveMapView {...hive} loadReplay={alias} isLive isSample selectedId={open} onOpen={setOpen} />
      </div>
    </div>
  );
}

export default function MapLab() {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => setNow(Date.now()), []);
  return now && <Lab now={now} />;
}
