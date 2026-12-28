"use client";
import { useEffect, useState } from "react";
import { formatDistanceToNow } from "date-fns";
import DemoChat from "./DemoChat";
import DemoPanel from "./DemoPanel";
import HiveMapView from "./HiveMapView";
import { useSampleHive } from "./useSampleHive";

type Open = { chat: true } | { post: string } | null;

function Demo({ now }: { now: number }) {
  const [busy, setBusy] = useState(false);
  const [open, setOpen] = useState<Open>(null);
  const { posts, seal, ...hive } = useSampleHive(now, busy);
  const openId = open && "post" in open ? open.post : null;
  const post = openId ? posts.get(openId) : undefined;
  const mine = hive.view.posts.find((p) => p._id === openId);
  const voted = mine?.userVote === "upVote";
  const chatOpen = !!open && "chat" in open;

  return (
    <div className="flex h-full flex-col">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 bg-white px-3 py-1.5 sm:px-4">
        <p className="min-w-0 flex-1 text-sm">Everyone here is made up. What you do stays in your browser.</p>
        <button
          type="button"
          aria-pressed={busy}
          onClick={() => {
            setBusy(!busy);
            setOpen(null);
          }}
          className="h-11 rounded-md border-2 border-ink px-3 font-semibold aria-pressed:bg-ink aria-pressed:text-white"
        >
          Busy day
        </button>
        <button
          type="button"
          aria-pressed={chatOpen}
          onClick={() => setOpen(chatOpen ? null : { chat: true })}
          className="h-11 rounded-md border-2 border-ink px-3 font-semibold aria-pressed:bg-ink aria-pressed:text-white"
        >
          Chat
        </button>
      </div>
      <div className="relative min-h-0 flex-1">
        <HiveMapView {...hive} isLive isSample selectedId={openId} onOpen={(id) => setOpen({ post: id })} />
        {chatOpen && (
          <DemoChat
            onClose={() => setOpen(null)}
            onSeal={(title, text) => {
              const id = seal(title, text);
              hive.onMove(id);
              setOpen({ post: id });
            }}
          />
        )}
        {post && openId && (
          <DemoPanel
            title={post.title}
            note={`${post.author}, ${formatDistanceToNow(post.createdAt, { addSuffix: true })}`}
            onClose={() => setOpen(null)}
          >
            <p className="whitespace-pre-line">{post.text}</p>
            <button
              type="button"
              aria-pressed={voted}
              onClick={() => hive.onVote(openId, "upVote")}
              className="my-5 h-11 rounded-md border-2 border-hot px-4 font-semibold text-hot aria-pressed:bg-hot aria-pressed:text-white"
            >
              Upvote, {mine?.upVotes ?? 0}
            </button>
            {post.replies.map((reply, i) => (
              <p key={i} className="mb-4">
                <b className="block text-sm">{reply.author}</b>
                {reply.text}
              </p>
            ))}
          </DemoPanel>
        )}
      </div>
    </div>
  );
}

export default function DemoHive() {
  // the sample day ends when the page opens, so it can only be made in the browser
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => setNow(Date.now()), []);
  return now === null ? null : <Demo now={now} />;
}
