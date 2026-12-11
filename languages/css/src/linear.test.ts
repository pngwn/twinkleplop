import { describe, expect, it } from "vitest";
import { tokenize } from "@twinkleplop/core";
import { grammar } from "./index.js";

// the tokenizer's reads of the input, a count of its work. core gets a stand-in
// for the string that counts each character a member reads, and a member that
// is a function it does not know throws with the member's name, so a change in
// how core reads cannot make the count miss reads
const steps = (input: string) => {
  let reads = 0;
  const members: Record<string, unknown> = {
    length: input.length,
    charCodeAt: (index: number) => {
      reads++;
      return input.charCodeAt(index);
    },
    codePointAt: (index: number) => {
      reads++;
      return input.codePointAt(index);
    },
    charAt: (index: number) => {
      reads++;
      return input.charAt(index);
    },
    startsWith: (search: string, from?: number) => {
      reads += search.length;
      return input.startsWith(search, from);
    },
    indexOf: (search: string, from = 0) => {
      const at = input.indexOf(search, from);
      reads += (at < 0 ? input.length : at + search.length) - from;
      return at;
    },
    lastIndexOf: (search: string, from = input.length) => {
      const at = input.lastIndexOf(search, from);
      reads += from - (at < 0 ? 0 : at) + 1;
      return at;
    },
    includes: (search: string, from = 0) => {
      const at = input.indexOf(search, from);
      reads += (at < 0 ? input.length : at + search.length) - from;
      return at >= 0;
    },
    // copies of text the tokenizer has read already
    substring: (start: number, end?: number) => input.substring(start, end),
    slice: (start?: number, end?: number) => input.slice(start, end),
  };
  const counted = new Proxy(members, {
    get(target, key) {
      if (typeof key === "string" && Object.hasOwn(target, key)) return target[key];
      if (typeof key === "string" && /^\d+$/.test(key)) {
        reads++;
        return input[Number(key)];
      }
      const value = Reflect.get(Object(input), key);
      if (typeof key === "symbol" || typeof value !== "function") return value;
      throw new Error(`core read the input through ${key}, which steps does not count`);
    },
  });
  tokenize(counted as unknown as string, grammar);
  return reads;
};

// a run of units between a start and an end. inside a block, each word of a run
// used to start the look-ahead that decides between a property and a selector
// again, and read on to the same `{`, `;` or `}`
describe("linear time", () => {
  const runs: Record<string, [string, string, string]> = {
    words_before_a_block: ["x { ", "a ", "{ } }"],
    words_before_a_semicolon: ["x { ", "a ", "; }"],
    words_before_a_close: ["x { ", "a ", "}"],
    words_to_the_end: ["x { ", "a ", ""],
    words_in_a_nested_block: ["x { y { ", "a ", "{ } } }"],
    dashed_words: ["x { ", "-a b-c d_e ", "{ } }"],
    selector_parts: ["x { ", "a.b c#d e::f g:h i>j k+l m~n o[p] * , ", "{ } }"],
    selector_parts_before_a_close: ["x { ", "a.b c#d i>j o[p] * , ", "}"],
    pseudo_class_arguments: ["x { ", "a:not(.b) c:is(d, e) ", "{ } }"],
    nested_pseudo_class_arguments: ["x { ", "a:not(:is(b)) ", "{ } }"],
    parent_selectors: ["x { ", '& a &.b &:is(c) &::d &[e="f"] &>g ', "{ } }"],
    parent_selectors_before_a_close: ["x { ", "& a &.b &[e] ", "}"],
    custom_names: ["x { ", "--a b ", "{ } }"],
    custom_names_before_a_close: ["x { ", "--a b ", "}"],
    comments: ["x { ", "a /* c */ ", "{ } }"],
    comments_before_a_close: ["x { ", "a /* c */ ", "}"],
    adjacent_comments: ["x { ", "a /* c *//* d */ ", "{ } }"],
    strings_in_attributes: ["x { ", "a &[b=\"c]\"] d &[e='f\\'g'] ", "{ } }"],
    class_and_id_parts: ["x { ", ".a:b #c:d .e::f :g ", "{ } }"],
    class_and_id_parts_before_a_semicolon: ["x { ", ".a #b :c ", "; }"],
    class_and_id_parts_before_a_close: ["x { ", ".a #b ", "}"],
    class_and_id_parts_to_the_end: ["x { ", ".a #b ", ""],
    colons: ["x { ", ":a ", "{ } }"],
    colons_before_a_semicolon: ["x { ", ":a ", "; }"],
    colons_to_the_end: ["x { ", ":a ", ""],
    escapes: ["x { ", "\\a ", "{ } }"],
    escapes_before_a_semicolon: ["x { ", "\\a ", "; }"],
    escapes_before_a_close: ["x { ", "\\a ", "}"],
    escapes_to_the_end: ["x { ", "\\a ", ""],
    escapes_in_words: ["x { ", "a\\b \\31 c ", "{ } }"],
    escaped_block_chars: ["x { ", "a\\;b \\{c ", "{ } }"],
    non_ascii_words: ["x { ", "é aé ", "{ } }"],
    non_ascii_words_before_a_semicolon: ["x { ", "é aé ", "; }"],
    non_ascii_words_to_the_end: ["x { ", "é aé ", ""],
  };
  for (const [name, [before, unit, after]] of Object.entries(runs)) {
    it(`grows linearly on ${name.replace(/_/g, " ")}`, () => {
      const base = steps(before + after);
      const run = (n: number) => steps(before + unit.repeat(n) + after) - base;
      const one = run(64);
      const four = run(256);
      const sixteen = run(1024);
      expect(four / one).toBeLessThan(4.2);
      expect(sixteen / one).toBeLessThan(16.5);
    });
  }
});
