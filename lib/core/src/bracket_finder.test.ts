import { describe, expect, it } from "vitest";
import { make_bracket_finder } from "./scan";

const PUNCT = 0;
const OTHER = 1;

// one token per char, punctuation for brackets, so token index = char index
function tokens_of(input: string): Uint32Array {
  const tokens = new Uint32Array(input.length * 3);
  for (let i = 0; i < input.length; i++) {
    tokens[i * 3] = "()[]{}".includes(input[i]) ? PUNCT : OTHER;
    tokens[i * 3 + 1] = i;
    tokens[i * 3 + 2] = i + 1;
  }
  return tokens;
}

function close_by_walk(input: string, open: number): number {
  let depth = 0;
  for (let p = open; p < input.length; p++) {
    if ("([{".includes(input[p])) depth++;
    else if (")]}".includes(input[p]) && --depth === 0) return p;
  }
  return -1;
}

function closes_of(input: string, finder: ReturnType<typeof make_bracket_finder>): number[] {
  const out: number[] = [];
  for (let p = 0; p < input.length; p++) {
    if (!"([{".includes(input[p])) continue;
    out.push(finder.find(p, 0) ? finder.close_token : -1);
  }
  return out;
}

describe("bracket finder", () => {
  const input = "a(b[c]d)e{(f]g(h" + "x".repeat(10) + "(i)j)";
  const expected = [...input].flatMap((ch, p) =>
    "([{".includes(ch) ? [close_by_walk(input, p)] : [],
  );

  it("finds every close by walking while the walk budget lasts", () => {
    expect(closes_of(input, make_bracket_finder(input, tokens_of(input), PUNCT))).toEqual(expected);
  });

  it("finds the same closes from the table once the walk budget is spent", () => {
    const tokens = tokens_of(input);
    const finder = make_bracket_finder(input, tokens, PUNCT);
    // each find from the unclosed `{` at 9 walks to the end of the input
    for (let i = 0; i < 4; i++) expect(finder.find(9, 0)).toBe(false);
    expect(closes_of(input, finder)).toEqual(expected);
  });

  it("finds the close of a bracket inside a token of several brackets", () => {
    const input = "f(()";
    const tokens = new Uint32Array([OTHER, 0, 1, PUNCT, 1, 4]);
    const finder = make_bracket_finder(input, tokens, PUNCT);
    expect(finder.find(1, 1)).toBe(true);
    expect([finder.close_token, finder.close_offset]).toEqual([1, 2]);
    expect(finder.find(1, 0)).toBe(false);
  });
});
