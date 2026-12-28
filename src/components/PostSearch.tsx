"use client";
import { Search } from "lucide-react";
import { useEffect, useState } from "react";
import { SEARCH_MAX } from "@/lib/search";
import { Input } from "./ui/input";

interface PostSearchProps {
  value: string;
  onChange: (text: string) => void;
  placeholder: string;
}

/** Searches shortly after the last key press. */
const PostSearch = ({ value, onChange, placeholder }: PostSearchProps) => {
  const [text, setText] = useState(value);

  // cleared from outside
  useEffect(() => {
    if (!value) setText("");
  }, [value]);

  useEffect(() => {
    if (text.trim() === value) return;
    const timer = setTimeout(() => onChange(text.trim()), 300);
    return () => clearTimeout(timer);
  }, [text, value, onChange]);

  return (
    <form
      role="search"
      className="relative flex-1"
      onSubmit={(event) => {
        event.preventDefault();
        onChange(text.trim());
      }}
    >
      <Search aria-hidden className="pointer-events-none absolute left-3 top-3 size-5" />
      <Input
        type="search"
        value={text}
        maxLength={SEARCH_MAX}
        onChange={(event) => setText(event.target.value)}
        aria-label={placeholder}
        placeholder={placeholder}
        autoComplete="off"
        className="border-2 border-ink pl-10 [&::-webkit-search-cancel-button]:brightness-0"
      />
    </form>
  );
};

export default PostSearch;
