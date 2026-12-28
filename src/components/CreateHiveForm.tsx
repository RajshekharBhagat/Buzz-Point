"use client";
import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import axios, { AxiosError } from "axios";
import { useRouter } from "next/navigation";
import { useCustomToast } from "@/hooks/use-custom-toast";
import { hivePath } from "@/lib/paths";
import { CreateHivePayload } from "@/lib/validators/hive";
import Bee from "./Bee";
import Hex from "./Hex";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Textarea } from "./ui/textarea";

const NAME_MIN = 3;
const NAME_MAX = 21;

/** Names are part of the address, so only letters, numbers and dashes. */
const asName = (text: string) =>
  text.toLowerCase().replace(/\s+/g, "-").replace(/[^a-z0-9-]/g, "").slice(0, NAME_MAX);

const CreateHiveForm = () => {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [problem, setProblem] = useState("");
  const router = useRouter();
  const { loginToast } = useCustomToast();

  const { mutate: createHive, isPending } = useMutation({
    mutationFn: async () => {
      const payload: CreateHivePayload = { name, description: description.trim() || undefined };
      await axios.post("/api/hive/createHive", payload);
    },
    onSuccess: () => router.push(hivePath(name)),
    onError: (error) => {
      const status = error instanceof AxiosError ? error.response?.status : undefined;
      if (status === 401) return loginToast();
      setProblem(status === 409 ? `h/${name} already exists. Try another name.` : "The hive wasn't made. Please try again.");
    },
  });

  return (
    <div className="grid overflow-hidden rounded-lg bg-white md:grid-cols-[1fr_300px]">
      <form
        onSubmit={(event) => {
          event.preventDefault();
          if (name.length < NAME_MIN) return setProblem(`The name needs at least ${NAME_MIN} letters.`);
          setProblem("");
          createHive();
        }}
        className="p-5 sm:p-8"
      >
        <label htmlFor="hive-name" className="font-bold">
          Name
        </label>
        <div className="mt-1.5 flex">
          <span aria-hidden className="grid h-11 place-items-center rounded-l-lg bg-ink px-3 font-bold text-white">h/</span>
          <Input
            id="hive-name"
            value={name}
            onChange={(event) => {
              setName(asName(event.target.value));
              setProblem("");
            }}
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
            aria-invalid={!!problem}
            aria-describedby="hive-name-help hive-name-problem"
            className="rounded-l-none"
          />
        </div>
        <p id="hive-name-help" className="mt-1.5 text-sm text-soft">
          {NAME_MIN} to {NAME_MAX} letters, numbers or dashes. It can&apos;t be changed later.
        </p>
        <p id="hive-name-problem" role="alert" className="mt-1 text-sm font-semibold text-destructive">
          {problem}
        </p>
        <label htmlFor="hive-about" className="mt-4 block font-bold">
          What is it about?
        </label>
        <Textarea
          id="hive-about"
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          maxLength={200}
          rows={3}
          className="mt-1.5"
        />
        <div className="mt-6 flex justify-end gap-2">
          <Button type="button" variant="outline" onClick={() => router.back()}>
            Cancel
          </Button>
          <Button type="submit" isLoading={isPending} disabled={isPending}>
            Start the hive
          </Button>
        </div>
      </form>
      <div aria-hidden className="hidden flex-col items-center justify-center gap-3 bg-tint p-6 text-center md:flex">
        <Hex colour="hsl(var(--wax))" className="h-44 w-40">
          <Bee name={name} className="w-24" />
        </Hex>
        <p className="max-w-full font-pixel text-[26px] leading-tight [overflow-wrap:anywhere]">h/{name || "your-hive"}</p>
      </div>
    </div>
  );
};

export default CreateHiveForm;
