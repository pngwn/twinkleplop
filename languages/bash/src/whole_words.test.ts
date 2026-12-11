import { describe, expect, it } from "vitest";
import { tokenize as make_language } from "./index.js";

const language = make_language();

function get_tokens(input: string) {
  const result = language(input);
  const tokens = [];
  for (let i = 0; i < result.tokens.length / 3; i++) {
    const type = result.token_types[result.tokens[i * 3]];
    const start = result.tokens[i * 3 + 1];
    const end = result.tokens[i * 3 + 2];
    tokens.push({ type, start, end, match: input.substring(start, end) });
  }
  return tokens;
}

describe("a keyword is a whole shell word", () => {
  const read = (input: string) =>
    get_tokens(input)
      .map((t) => [t.type, t.match])
      .filter(([, text]) => text.trim());
  const typed = (input: string, ...types: string[]) =>
    read(input)
      .filter(([type]) => types.includes(type))
      .map(([, text]) => text);

  it.each([
    ["for-each arg"],
    ["if-up eth0"],
    ["done-ish"],
    ["x-done"],
    ["echo-all a"],
    ["run true-x"],
    ["sh ./test.sh"],
    ["ls /usr/bin/test"],
    ["cp done.txt b"],
  ])("%j has no keyword, builtin or boolean", (input) => {
    expect(typed(input, "keyword", "builtin", "boolean")).toEqual([]);
  });

  it("does not read a colon inside a word as the null builtin", () => {
    expect(typed("curl https://example.com", "builtin")).toEqual([]);
  });

  it("does not close a conditional on `]]` followed by a dash", () => {
    const tokens = read("[[ a ]]-x -f b ]]");
    expect(tokens).toContainEqual(["operator", "-f"]);
    expect(tokens.at(-1)).toEqual(["keyword", "]]"]);
  });

  it("does not close a heredoc on its delimiter followed by a dash", () => {
    const input = "cat <<EOF\nEOF-x\nEOF\necho after";
    expect(read(input).slice(2)).toEqual([
      ["keyword", "EOF"],
      ["string", "\nEOF-x\n"],
      ["keyword", "EOF"],
      ["builtin", "echo"],
      ["identifier", "after"],
    ]);
  });

  it("does not open a heredoc on a longer delimiter", () => {
    expect(typed("cat <<EOF-x\nbody\nEOF-x", "keyword")).toEqual([]);
  });

  it("still reads whole words next to blanks and operators", () => {
    expect(
      typed(
        "for x in a; do (true|echo x&&:)>f; done\nif [[ -f x ]]; then false; fi",
        "keyword",
        "builtin",
        "boolean",
      ),
    ).toEqual([
      "for",
      "in",
      "do",
      "true",
      "echo",
      ":",
      "done",
      "if",
      "[[",
      "]]",
      "then",
      "false",
      "fi",
    ]);
  });
});
