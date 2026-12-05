import { describe, expect, test } from "vitest";
import { compile } from "./compiler";
import { tokenize } from "./tokenizer";
import { compound_compose } from "./compound_compose";
import { reclassify } from "./reclassifier";
import type { Grammar } from "./types";

// markdown-ish toy grammar with explicit open/close style markers.
const toy: Grammar = {
  name: "toy",
  states: {
    root: {
      rules: [
        { match: "**", token: "bold_open", state: "bold" },
        {
          range: [
            ["a", "z"],
            ["A", "Z"],
          ],
          token: "text",
        },
        { match: ["\n", " "], token: "whitespace" },
      ],
    },
    bold: {
      rules: [
        { match: "**", token: "bold_close", exit: true },
        { match: "*", token: "italic_open", state: "italic" },
        {
          range: [
            ["a", "z"],
            ["A", "Z"],
          ],
          token: "text",
        },
        { match: [" "], token: "whitespace" },
      ],
    },
    italic: {
      rules: [
        { match: "*", token: "italic_close", exit: true },
        {
          range: [
            ["a", "z"],
            ["A", "Z"],
          ],
          token: "text",
        },
        { match: [" "], token: "whitespace" },
      ],
    },
  },
};
const c = compile(toy);

const composer = compound_compose({
  auto_pop_on_newline: true,
  join_separator: " ",
  dedup_against_base: true,
  styles: [
    { open_type: "bold_open", close_type: "bold_close", style_name: "bold" },
    { open_type: "italic_open", close_type: "italic_close", style_name: "italic" },
  ],
});

function run(input: string) {
  const raw = tokenize(input, c);
  const out = reclassify([composer])(input, raw);
  const tokens: { type: string; value: string }[] = [];
  for (let i = 0; i < out.tokens.length / 3; i++) {
    tokens.push({
      type: out.token_types[out.tokens[i * 3]],
      value: input.slice(out.tokens[i * 3 + 1], out.tokens[i * 3 + 2]),
    });
  }
  return tokens;
}

const find = (tokens: { type: string; value: string }[], v: string) =>
  tokens.find((t) => t.value === v)?.type;

describe("compound_compose — single style", () => {
  test("bold text gets `bold` class composed", () => {
    const t = run("**hi**");
    expect(find(t, "hi")).toBe("bold text");
  });
});

describe("compound_compose — nested styles", () => {
  test("`**bold *italic***` composes nested classes", () => {
    const t = run("**a*b*c**");
    // a is inside bold only
    expect(find(t, "a")).toBe("bold text");
    // b is inside bold + italic
    expect(find(t, "b")).toBe("bold italic text");
    // c is back to bold only (italic closed)
    expect(find(t, "c")).toBe("bold text");
  });
});

describe("compound_compose — auto_pop_on_newline", () => {
  test("newline between tokens flushes style stack", () => {
    const t = run("**a\nb**");
    expect(find(t, "a")).toBe("bold text");
    // after newline, stack flushed -> b is plain text (closing ** matches nothing)
    expect(find(t, "b")).toBe("text");
  });
});

describe("compound_compose — dedup_against_base", () => {
  test("when base type matches an active style, it does not repeat", () => {
    // build a grammar emitting `bold` as a base type even inside bold.
    const toy2: Grammar = {
      name: "g",
      states: {
        root: {
          rules: [
            { match: "**", token: "bold_open", state: "b" },
            { range: [["a", "z"]], token: "text" },
          ],
        },
        b: {
          rules: [
            { match: "**", token: "bold_close", exit: true },
            { match: "X", token: "bold" },
            { range: [["a", "z"]], token: "text" },
          ],
        },
      },
    };
    const cc = compile(toy2);
    const composer2 = compound_compose({
      auto_pop_on_newline: false,
      join_separator: " ",
      dedup_against_base: true,
      styles: [{ open_type: "bold_open", close_type: "bold_close", style_name: "bold" }],
    });
    const raw = tokenize("**aXb**", cc);
    const out = reclassify([composer2])("**aXb**", raw);
    const types = [];
    for (let i = 0; i < out.tokens.length / 3; i++) {
      types.push({
        t: out.token_types[out.tokens[i * 3]],
        v: "**aXb**".slice(out.tokens[i * 3 + 1], out.tokens[i * 3 + 2]),
      });
    }
    expect(types.find((x) => x.v === "X")?.t).toBe("bold");
    expect(types.find((x) => x.v === "a")?.t).toBe("bold text");
  });
});

describe("compound_compose — an open of a style already open", () => {
  const paren: Grammar = {
    name: "paren",
    states: {
      root: {
        rules: [
          { match: "(", token: "group_open", state: "group" },
          { range: [["a", "z"]], token: "text" },
        ],
      },
      group: {
        rules: [
          { match: "(", token: "group_open", state: "group" },
          { match: ")", token: "group_close", exit: true },
          { range: [["a", "z"]], token: "text" },
        ],
      },
    },
  };
  const pc = compile(paren);
  type Pairs = (input: string, a: number, b: number, c: number, d: number, taken: number) => number;
  const types = (input: string, pairs?: Pairs) => {
    const composer = compound_compose({
      auto_pop_on_newline: true,
      join_separator: " ",
      dedup_against_base: true,
      styles: [{ open_type: "group_open", close_type: "group_close", style_name: "group", pairs }],
    });
    const out = reclassify([composer])(input, tokenize(input, pc));
    const list: string[] = [];
    for (let i = 0; i < out.tokens.length; i += 3) list.push(out.token_types[out.tokens[i]]);
    return list;
  };
  const NESTED = ["group", "group text", "group", "group text", "group", "group text", "group"];
  const CLOSED_DOWN = ["group", "group text", "group", "text", "", "text", ""];

  test("without a pairs check it closes down to the open frame", () => {
    expect(types("(a(b)c)")).toEqual(CLOSED_DOWN);
  });

  test("it nests when both frames surely pair, and names the style once", () => {
    expect(types("(a(b)c)", () => 1)).toEqual(NESTED);
  });

  test("it closes down when either frame does not surely pair", () => {
    expect(types("(a(b)c)", () => 0)).toEqual(CLOSED_DOWN);
    expect(types("(a(b)c)", (_, open) => (open === 0 ? 1 : 0))).toEqual(CLOSED_DOWN);
    expect(types("(a(b)c)", (_, open) => (open === 2 ? 1 : 0))).toEqual(CLOSED_DOWN);
  });

  test("the check gets the open and close markers of the open frame and the new one", () => {
    const calls: number[][] = [];
    types("(a(b)c)", (input, ...spans) => {
      expect(input).toBe("(a(b)c)");
      calls.push(spans);
      return 1;
    });
    expect(calls).toEqual([
      [2, 3, 4, 5, 0],
      [0, 1, 6, 7, 0],
    ]);
  });

  test("the check is asked once for each frame its line closes", () => {
    const calls: number[][] = [];
    const nested = types("(a(b)(c)d)", (_, ...spans) => (calls.push(spans), 1));
    expect(nested.filter((type) => type !== "group" && type !== "group text")).toEqual([]);
    expect(calls).toEqual([
      [2, 3, 4, 5, 0],
      [5, 6, 7, 8, 0],
      [0, 1, 9, 10, 0],
    ]);
  });

  test("a frame its line does not close never surely pairs, and the check is not asked", () => {
    const calls: number[][] = [];
    const check: Pairs = (_, ...spans) => (calls.push(spans), 1);
    expect(types("(a(b)c\n)", check).slice(0, 6)).toEqual(CLOSED_DOWN.slice(0, 6));
    expect(types("(a(b\n)c)", check).slice(0, 4)).toEqual(CLOSED_DOWN.slice(0, 4));
    expect(calls).toEqual([[2, 3, 4, 5, 0]]);
  });

  test("a close the grammar merged closes each frame that takes a part of it", () => {
    const calls: number[][] = [];
    const one: Pairs = (input, ...spans) => (
      calls.push(spans), input[spans[2] + spans[4]] === ")" ? 1 : 0
    );
    expect(types("(a(b))", one)).toEqual(["group", "group text", "group", "group text", "group"]);
    expect(calls).toEqual([
      [2, 3, 4, 6, 0],
      [0, 1, 4, 6, 1],
    ]);
    expect(types("(a(b))", (_, open) => (open === 2 ? 2 : 0))).toEqual([
      "group",
      "group text",
      "group",
      "text",
      "",
    ]);
  });

  const boxed: Grammar = {
    name: "boxed",
    states: {
      root: { rules: [{ match: "(", token: "group_open", state: "group" }] },
      group: {
        rules: [
          { match: "(", token: "group_open", state: "group" },
          { match: "[", token: "box_open", state: "box" },
          { match: ")", token: "group_close", exit: true },
          { match: "]", token: "box_close", exit: true },
          { range: [["a", "z"]], token: "text" },
        ],
      },
      box: {
        rules: [
          { match: "(", token: "group_open", state: "group" },
          { match: "]", token: "box_close", exit: true },
          { match: ")", token: "group_close", exit: true },
          { range: [["a", "z"]], token: "text" },
        ],
      },
    },
  };
  const bc = compile(boxed);
  const boxed_types = (input: string) => {
    const composer = compound_compose({
      auto_pop_on_newline: true,
      join_separator: " ",
      dedup_against_base: true,
      styles: [
        {
          open_type: "group_open",
          close_type: "group_close",
          style_name: "group",
          pairs: () => 1,
        },
        { open_type: "box_open", close_type: "box_close", style_name: "box" },
      ],
    });
    const out = reclassify([composer])(input, tokenize(input, bc));
    const list: string[] = [];
    for (let i = 0; i < out.tokens.length; i += 3) list.push(out.token_types[out.tokens[i]]);
    return list;
  };

  test("it nests in a frame of another style inside the open one", () => {
    expect(boxed_types("([(a)b])")).toEqual([
      "group",
      "group box",
      "group box",
      "group box text",
      "group box",
      "group box text",
      "group box",
      "group",
    ]);
  });
});
