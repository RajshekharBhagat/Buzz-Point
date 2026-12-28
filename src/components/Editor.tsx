"use client";
import { useEffect, useRef, useState } from "react";
import type EditorJS from "@editorjs/editorjs";
import { useIsMutating, useMutation, useQueryClient } from "@tanstack/react-query";
import axios, { AxiosError } from "axios";
import { useRouter } from "next/navigation";
import TextareaAutosize from "react-textarea-autosize";
import { useCustomToast } from "@/hooks/use-custom-toast";
import { useGetHiveByName } from "@/hooks/use-hive";
import { useToast } from "@/hooks/use-toast";
import { hivePath } from "@/lib/paths";
import { uploadFiles } from "@/lib/uploadthing";
import { PostCreationRequestType, PostValidator } from "@/lib/validators/post";
import JoinButton from "./JoinButton";
import { Button } from "./ui/button";

interface EditorProps {
  hive: { _id: string; name: string };
}

const TITLE_MAX = 128;

async function uploadByFile(file: File) {
  try {
    const [uploaded] = await uploadFiles("imageUploader", { files: [file] });
    return uploaded?.ufsUrl ? { success: 1, file: { url: uploaded.ufsUrl } } : { success: 0 };
  } catch (error) {
    console.error("Upload failed: ", error);
    return { success: 0 };
  }
}

async function loadEditor(holder: HTMLElement) {
  const [Editor, Header, Embed, Table, List, Code, LinkTool, InlineCode, ImageTool] = await Promise.all([
    import("@editorjs/editorjs"),
    import("@editorjs/header"),
    // @ts-ignore - these three have no types
    import("@editorjs/embed"),
    // @ts-ignore
    import("@editorjs/table"),
    import("@editorjs/list"),
    import("@editorjs/code"),
    // @ts-ignore
    import("@editorjs/link"),
    import("@editorjs/inline-code"),
    import("@editorjs/image"),
  ]).then((modules) => modules.map((module: any) => module.default));

  return () =>
    new Editor({
      holder,
      placeholder: "Write your post. The + adds pictures, lists and tables.",
      inlineToolbar: true,
      minHeight: 120,
      data: { blocks: [] },
      tools: {
        header: { class: Header, config: { levels: [3, 4], defaultLevel: 3 } },
        linkTool: { class: LinkTool, config: { endpoint: "/api/link" } },
        image: { class: ImageTool, config: { uploader: { uploadByFile } } },
        list: List,
        code: Code,
        InlineCode,
        embed: Embed,
        table: Table,
      },
    }) as EditorJS;
}

const Editor = ({ hive }: EditorProps) => {
  const { loginToast } = useCustomToast();
  const { toast } = useToast();
  const router = useRouter();
  const queryClient = useQueryClient();
  const { data: details } = useGetHiveByName(hive.name);
  const holder = useRef<HTMLDivElement>(null);
  const editor = useRef<EditorJS | null>(null);
  const [title, setTitle] = useState("");
  const [problem, setProblem] = useState("");
  // the page shows you as a member a moment before the server knows
  const isJoining = useIsMutating({ mutationKey: ["join", hive.name] }) > 0;
  const mustJoin = isJoining || (!!details && !details.isSubscribed);

  useEffect(() => {
    let gone = false;
    (async () => {
      const create = await loadEditor(holder.current!);
      if (gone) return;
      const made = create();
      await made.isReady;
      if (gone) made.destroy();
      else editor.current = made;
    })();
    return () => {
      gone = true;
      editor.current?.destroy();
      editor.current = null;
    };
  }, []);

  const { mutate: createPost, isPending } = useMutation({
    mutationFn: async () => {
      const content = await editor.current?.save();
      const post: PostCreationRequestType = { title: title.trim(), content, hiveId: hive._id };
      await axios.post("/api/post/create", post);
    },
    onError: (error) => {
      const response = error instanceof AxiosError ? error.response : undefined;
      if (response?.status === 401) return loginToast();
      toast({
        title: "Your post wasn't published",
        description: response?.status === 400 ? "Join this hive first." : "It is still here. Please try again.",
        variant: "destructive",
      });
    },
    onSuccess: () => {
      queryClient.removeQueries({ queryKey: ["infinite-posts"] }); // the lists don't have it yet
      router.push(`${hivePath(hive.name)}?sort=new`);
      toast({ title: "Your post is in the hive" });
    },
  });

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        const checked = PostValidator.shape.title.safeParse(title.trim());
        setProblem(checked.success ? "" : checked.error.issues[0].message);
        if (checked.success && !isPending && !mustJoin) createPost();
      }}
      className="rounded-lg bg-white"
    >
      <div className="p-4 sm:p-6">
        <label htmlFor="post-title" className="font-bold">
          Title
        </label>
        <TextareaAutosize
          id="post-title"
          value={title}
          onChange={(event) => {
            setTitle(event.target.value.replace(/\n/g, " "));
            setProblem("");
          }}
          onKeyDown={(event) => {
            if (event.key !== "Enter" || event.nativeEvent.isComposing) return;
            event.preventDefault();
            editor.current?.focus();
          }}
          maxLength={TITLE_MAX}
          aria-invalid={!!problem}
          aria-describedby="post-title-help"
          className="mt-1.5 block min-h-[52px] w-full resize-none rounded-lg border-[1.5px] border-input px-3 py-2.5 text-xl font-bold leading-[30px]"
        />
        <p id="post-title-help" className="mt-1.5 flex justify-between gap-4 text-sm">
          <span role="alert" className="font-semibold text-destructive">{problem}</span>
          <span className="text-soft">
            {title.length} of {TITLE_MAX}
          </span>
        </p>
        <p id="post-text" className="mt-4 font-bold">
          Text
        </p>
        <div
          ref={holder}
          role="group"
          aria-labelledby="post-text"
          className="post-editor mt-1.5 min-h-[180px] rounded-lg border-[1.5px] border-input px-3 py-2 outline-offset-2 outline-ink focus-within:outline focus-within:outline-[3px]"
        />
      </div>
      <div className="flex flex-wrap items-center justify-end gap-3 border-t border-border p-4 sm:px-6">
        {mustJoin && (
          <>
            <p className="mr-auto">{isJoining ? "Joining…" : `Only members can post in h/${hive.name}.`}</p>
            <JoinButton hiveId={hive._id} hiveName={hive.name} />
          </>
        )}
        <Button type="submit" disabled={mustJoin} isLoading={isPending}>
          Publish
        </Button>
      </div>
    </form>
  );
};

export default Editor;
