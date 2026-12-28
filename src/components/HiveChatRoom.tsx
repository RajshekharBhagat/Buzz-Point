"use client";
import { useState } from "react";
import { useSession } from "next-auth/react";
import TextareaAutosize from "react-textarea-autosize";
import { useGetHiveByName } from "@/hooks/use-hive";
import { useHiveChat } from "@/hooks/useHiveLive";
import HiveMembers from "./HiveMembers";
import JoinButton from "./JoinButton";
import MessageBox from "./MessageBox";
import Notice from "./Notice";
import SealForm from "./SealForm";
import SignInLink from "./SignInLink";
import { Button } from "./ui/button";
import { Skeleton } from "./ui/skeleton";

interface HiveChatroomProps {
  hive: { _id: string; name: string };
}

export default function HiveChatroom({ hive }: HiveChatroomProps) {
  const { status } = useSession();
  const { data: details } = useGetHiveByName(hive.name);
  const isMember = status === "authenticated" && !!details?.isSubscribed;
  const { messages, isConnected, isLoading, send, problem } = useHiveChat(hive._id, isMember);
  const [input, setInput] = useState("");
  const [picked, setPicked] = useState<ReadonlySet<string>>(new Set());

  if (status === "unauthenticated") {
    return (
      <Notice title="Chat is for members" action={<SignInLink>Sign in</SignInLink>}>
        Sign in and join h/{hive.name} to read along and talk.
      </Notice>
    );
  }
  if (details && !isMember && status === "authenticated") {
    return (
      <Notice
        title="Join to chat"
        action={<JoinButton hiveId={hive._id} hiveName={hive.name} variant="default" />}
      >
        Members of h/{hive.name} can read along and talk.
      </Notice>
    );
  }

  const sendMessage = () => {
    const content = input.trim();
    if (!content || !isConnected || send.isPending) return;
    setInput("");
    // give the text back if it could not be sent
    send.mutate(content, { onError: () => setInput((current) => current || content) });
  };

  const toggle = (id: string) =>
    setPicked((now) => {
      const next = new Set(now);
      if (!next.delete(id)) next.add(id);
      return next;
    });
  const clear = () => setPicked(new Set());

  return (
    <div
      onKeyDown={(event) => event.key === "Escape" && picked.size > 0 && clear()}
      className="flex h-[calc(100dvh-140px)] min-h-[380px] flex-col overflow-hidden rounded-lg bg-white"
    >
      <div className="border-b border-border px-4 py-3">
        <div className="flex flex-wrap items-baseline justify-between gap-x-4">
          <h1 className="font-pixel text-[28px] leading-none">Chat</h1>
          <p className="text-sm text-soft">
            <HiveMembers hiveName={hive.name} />
          </p>
        </div>
        <p className="mt-1.5 text-[15px]">Good talk shouldn&apos;t scroll away. Pick messages and seal them into a post.</p>
      </div>
      {isLoading || !details ? (
        <div className="grid flex-1 content-end gap-3 p-4">
          <Skeleton className="h-10 w-2/3" />
          <Skeleton className="h-10 w-1/2" />
          <Skeleton className="h-10 w-3/5" />
        </div>
      ) : messages.length ? (
        <MessageBox messages={messages} picked={picked} onToggle={toggle} />
      ) : (
        <Notice title="Quiet in here" className="flex-1">Say something and you start the conversation.</Notice>
      )}
      {!isConnected && !isLoading && details && (
        <p role="status" className="bg-ink px-4 py-2 text-white">
          Connection lost. Trying again every few seconds.
        </p>
      )}
      {picked.size > 0 ? (
        <SealForm hive={hive} messageIds={messages.map((m) => m._id).filter((id) => picked.has(id))} onClear={clear} />
      ) : (
        <div className="border-t border-border p-3">
          <form
            onSubmit={(event) => {
              event.preventDefault();
              sendMessage();
            }}
            className="flex items-end gap-2"
          >
            <TextareaAutosize
              value={input}
              onChange={(event) => setInput(event.target.value)}
              onKeyDown={(event) => {
                if (event.key !== "Enter" || event.shiftKey || event.nativeEvent.isComposing) return;
                event.preventDefault();
                sendMessage();
              }}
              aria-label="Your message"
              placeholder={`Message h/${hive.name}`}
              maxLength={1000}
              maxRows={5}
              className="min-h-11 min-w-0 flex-1 resize-none rounded-lg border-[1.5px] border-input bg-white px-3 py-2.5 leading-[21px] placeholder:text-soft"
            />
            <Button type="submit" disabled={!input.trim() || !isConnected}>
              Send
            </Button>
          </form>
          {problem && <p role="alert" className="mt-2 font-semibold text-destructive">{problem}</p>}
        </div>
      )}
    </div>
  );
}
