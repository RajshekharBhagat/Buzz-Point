"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useSeal } from "@/hooks/useSeal";
import { postPath } from "@/lib/paths";
import { Button } from "./ui/button";
import { Input } from "./ui/input";

interface SealFormProps {
  hive: { _id: string; name: string };
  /** in the order they were said */
  messageIds: string[];
  onClear: () => void;
}

// the limits of /api/hive/seal
const MESSAGES_MAX = 20;
const TITLE_MIN = 3;
const TITLE_MAX = 128;

const SealForm = ({ hive, messageIds, onClear }: SealFormProps) => {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const { seal, isPending, problem } = useSeal((postId) => {
    onClear();
    router.push(postPath(hive.name, postId), { scroll: false });
  });
  const ready = title.trim().length >= TITLE_MIN && messageIds.length <= MESSAGES_MAX;

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        if (ready && !isPending) seal({ hiveId: hive._id, title: title.trim(), messageIds });
      }}
      className="bg-ink p-3 text-white"
    >
      <div className="mb-2 flex items-center justify-between">
        <p role="status" className="font-bold">
          {messageIds.length} {messageIds.length === 1 ? "message" : "messages"} picked
          {messageIds.length > MESSAGES_MAX && `, ${MESSAGES_MAX} is the most`}
        </p>
        <Button type="button" variant="wax" onClick={onClear}>
          Clear
        </Button>
      </div>
      <div className="flex flex-col gap-2 sm:flex-row">
        <Input
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          aria-label="Title of the new post"
          placeholder="Give the post a title"
          maxLength={TITLE_MAX}
          autoComplete="off"
        />
        <Button type="submit" disabled={!ready} isLoading={isPending}>
          Seal into a post
        </Button>
      </div>
      {problem && <p role="alert" className="mt-2 font-semibold">{problem}</p>}
    </form>
  );
};

export default SealForm;
