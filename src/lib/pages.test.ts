import { describe, expect, it } from "vitest";
import { heatColour } from "./hive/colour";
import { safeReturnPath } from "./paths";
import { parseInline, plainText, previewOf } from "./postContent";
import { titleFilter } from "./search";
import { uploadKey } from "./uploads";

describe("post content", () => {
  it("keeps simple formatting and drops everything else", () => {
    expect(parseInline('a <b>big <i>red</i></b> cat<img src=x onerror="alert(1)">')).toEqual([
      "a ",
      { tag: "b", children: ["big ", { tag: "i", children: ["red"] }] },
      " cat",
    ]);
  });

  it("only links to web addresses", () => {
    expect(parseInline('<a href="javascript:alert(1)">x</a>')).toEqual([{ tag: "a", children: ["x"] }]);
    expect(parseInline('<a href="https://a.test/?b=1&amp;c=2">x</a>')).toEqual([
      { tag: "a", href: "https://a.test/?b=1&c=2", children: ["x"] },
    ]);
  });

  it("survives broken input", () => {
    expect(plainText("1 < 2 &amp;&nbsp;&#51; </b><b>four")).toBe("1 < 2 & 3 four");
    expect(plainText(undefined)).toBe("");
    expect(previewOf(null)).toEqual({ text: "", image: undefined });
  });

  it("previews the first words and picture", () => {
    const blocks = [
      { type: "image", data: { file: { url: "https://a.test/cat.png" } } },
      { type: "paragraph", data: { text: "" } },
      { type: "paragraph", data: { text: "<b>Hello</b> there" } },
    ];
    expect(previewOf({ blocks })).toEqual({ text: "Hello there", image: "https://a.test/cat.png" });
  });
});

it("searches for exactly what was typed", () => {
  const { $regex, $options } = titleFilter("c++ (32 x 32)?");
  expect(new RegExp($regex, $options).test("My C++ (32 x 32)? sprite")).toBe(true);
  expect(new RegExp(titleFilter(".*").$regex).test("anything")).toBe(false);
});

it("returns only to this site after signing in", () => {
  expect(safeReturnPath("/h/pixelart?view=map")).toBe("/h/pixelart?view=map");
  for (const bad of ["//evil.test", "/\\evil.test", "https://evil.test", "/sign-in", "", null])
    expect(safeReturnPath(bad)).toBe("/");
});

it("colours from marigold to crimson", () => {
  expect(heatColour(-1)).toBe("rgb(245 176 8)");
  expect(heatColour(0.75)).toBe("rgb(232 62 62)");
  expect(heatColour(2)).toBe("rgb(205 20 72)");
});

describe("uploaded pictures", () => {
  it("recognises our uploads and nothing else", () => {
    expect(uploadKey("https://abc123.ufs.sh/f/Key_1-a.png")).toBe("Key_1-a.png");
    expect(uploadKey("https://utfs.io/f/key")).toBe("key");
    for (const other of ["https://evil.test/f/key", "http://utfs.io/f/key", "https://utfs.io/f/a/../b", "https://utfs.io.evil.test/f/key", null]) {
      expect(uploadKey(other)).toBeUndefined();
    }
  });
});
