import fs from "node:fs";
import path from "node:path";
import { describe, it, expect, test } from "vitest";
import { verify } from "@twinkleplop/core/compile";
import { tokenize as make_language, raw_grammar } from "./index.js";

const language = make_language();

const test_path = path.join(import.meta.dirname, "..", "test");
const test_files = fs.readdirSync(test_path);

const input_files = test_files
  .filter((file) => file.endsWith(".sh"))
  .map((file) => [file, fs.readFileSync(path.join(test_path, file), "utf-8")]);

const output_modules = import.meta.glob("../test/*.js", {
  eager: true,
}) as Record<string, { test: string }>;

const output_files = Object.entries(output_modules)
  .filter((module) => !module[0].includes("index.js"))
  .map((module) => [path.basename(module[0]), module[1].test]);

input_files.sort((a, b) => a[0].localeCompare(b[0]));
output_files.sort((a, b) => a[0].localeCompare(b[0]));

function get_tokens(input: string) {
  const result = language(input);
  const tokens = [];
  for (let i = 0; i < result.tokens.length / 3; i++) {
    const type = result.token_types[result.tokens[i * 3]];
    const start = result.tokens[i * 3 + 1];
    const end = result.tokens[i * 3 + 2];
    const match = input.substring(start, end);
    tokens.push({ type, start, end, match });
  }
  return tokens;
}

describe("Bash Grammar", () => {
  test("verify", () => {
    const issues = verify(raw_grammar);
    expect(issues).toEqual([]);
  });

  for (let i = 0; i < input_files.length; i++) {
    const test_name = input_files[i][0].replace(".sh", "");
    it(`should tokenize ${test_name}`, () => {
      const tokens = get_tokens(input_files[i][1]);
      expect(tokens).toEqual(output_files[i][1]);
    });
  }
});

describe("Bash fidelity — function-call promotion", () => {
  function tokens_of(input: string, options?: Parameters<typeof make_language>[0]) {
    const lang = make_language(options);
    const result = lang(input);
    const out: { type: string; value: string }[] = [];
    for (let i = 0; i < result.tokens.length / 3; i++) {
      out.push({
        type: result.token_types[result.tokens[i * 3]],
        value: input.slice(result.tokens[i * 3 + 1], result.tokens[i * 3 + 2]),
      });
    }
    return out;
  }
  const pick = (tokens: ReturnType<typeof tokens_of>, value: string): string | undefined =>
    tokens.find((t) => t.value === value)?.type;

  it("function definition `name()` promotes name to function", () => {
    const tokens = tokens_of("log_error() { echo bad; }");
    expect(pick(tokens, "log_error")).toBe("function");
  });

  it("plain command call stays identifier (no parens)", () => {
    // shell call sites don't require parens; `ls` here is a plain
    // identifier, not a parenthesized call.
    const tokens = tokens_of("ls -la");
    expect(pick(tokens, "ls")).toBe("identifier");
  });

  it("reserved word in front of `(` is not promoted (keyword wins first)", () => {
    // `if` as an identifier would be caught by promote_keywords first,
    // so it's already a `keyword` token by the time function_calls runs.
    const tokens = tokens_of("if (x); then echo y; fi");
    expect(pick(tokens, "if")).toBe("keyword");
  });

  it("fidelity='low' leaves function definition as identifier", () => {
    const tokens = tokens_of("log_error() { echo bad; }", {
      fidelity: "low",
    });
    expect(pick(tokens, "log_error")).toBe("identifier");
  });

  it("fidelity allowlist excluding 'function' leaves as identifier", () => {
    const tokens = tokens_of("log_error() { echo bad; }", {
      fidelity: ["keyword"],
    });
    expect(pick(tokens, "log_error")).toBe("identifier");
  });
});

describe("heredocs", () => {
  const read = (input: string) =>
    get_tokens(input)
      .map((t) => [t.type, input.slice(t.start, t.end)])
      .filter(([, text]) => text.trim());

  it("reads an unquoted body as a string with expansions", () => {
    const input = "cat <<EOF\nhi $name\nEOF\necho after";
    expect(read(input)).toEqual([
      ["identifier", "cat"],
      ["operator", "<<"],
      ["keyword", "EOF"],
      ["string", "\nhi "],
      ["variable", "$name"],
      ["keyword", "EOF"],
      ["builtin", "echo"],
      ["identifier", "after"],
    ]);
  });

  it.each([["'EOF'"], ['"EOF"'], ["\\EOF"]])("keeps the body literal after %s", (delim) => {
    const input = `cat <<${delim}\nhi $name\nEOF\necho after`;
    expect(read(input)).toEqual([
      ["identifier", "cat"],
      ["operator", "<<"],
      ["keyword", delim],
      ["string", "\nhi $name\n"],
      ["keyword", "EOF"],
      ["builtin", "echo"],
      ["identifier", "after"],
    ]);
  });

  it("reads the rest of the opening line as commands", () => {
    const input = "cat <<-END | grep x # note\n\tbody\n\tEND\necho after";
    expect(read(input).slice(2, 7)).toEqual([
      ["keyword", "END"],
      ["punctuation", "|"],
      ["identifier", "grep"],
      ["identifier", "x"],
      ["comment", "# note"],
    ]);
    expect(read(input).slice(-3)).toEqual([
      ["keyword", "END"],
      ["builtin", "echo"],
      ["identifier", "after"],
    ]);
  });

  it("does not close on the delimiter word mid-line", () => {
    const input = "cat <<EOF\nread to EOF here\nEOF\necho after";
    expect(read(input)[3]).toEqual(["string", "\nread to EOF here\n"]);
  });

  it("leaves unlisted delimiters and here-strings alone", () => {
    expect(read("cat <<FOO\nbody\nFOO")).toEqual([
      ["identifier", "cat"],
      ["operator", "<<"],
      ["identifier", "FOO"],
      ["identifier", "body"],
      ["identifier", "FOO"],
    ]);
    expect(read('cat <<< "$x"').slice(0, 2)).toEqual([
      ["identifier", "cat"],
      ["operator", "<<<"],
    ]);
  });

  it("tokenizes the tail after 300 heredocs", () => {
    const unit = "x=$(cat <<EOF | tr a b\n$y $(z)\nEOF\n)\ncat <<'END'\n$q\nEND\n";
    const input = `${unit.repeat(300)}echo "after"`;
    expect(read(input).slice(-3)).toEqual([
      ["keyword", "END"],
      ["builtin", "echo"],
      ["string", '"after"'],
    ]);
  });
});

describe("backslash escapes outside quotes", () => {
  const read = (input: string) =>
    get_tokens(input)
      .map((t) => [t.type, input.slice(t.start, t.end)])
      .filter(([, text]) => text.trim());

  it("an escaped quote does not open a string", () => {
    expect(read('echo it\\"s\necho done')).toEqual([
      ["builtin", "echo"],
      ["identifier", "it"],
      ["string_escape", '\\"'],
      ["identifier", "s"],
      ["builtin", "echo"],
      ["keyword", "done"],
    ]);
    expect(read("echo it\\'s\necho done").map(([type]) => type)).not.toContain("string");
  });

  it("an escaped dollar is not a variable", () => {
    expect(read("echo \\$HOME")).toEqual([
      ["builtin", "echo"],
      ["string_escape", "\\$"],
      ["identifier", "HOME"],
    ]);
  });

  it.each([
    ["\\ls -l", ["ls", "-", "l"]],
    ["\\rm -f a", ["rm", "-", "f", "a"]],
    ["foo\\bar", ["foo", "bar"]],
    ["a\\1", ["a", "1"]],
    ["x\\é y", ["x", "y"]],
  ])(
    "a backslash before a letter, a digit or a non-ascii char in %j is no escape",
    (input, words) => {
      expect(read(input).map(([, text]) => text)).toEqual(words);
      expect(read(input)[0][0]).toBe("identifier");
    },
  );

  it("a backslash before an astral char does not split it", () => {
    const input = "echo \\😀 ok";
    for (const token of get_tokens(input)) {
      for (const at of [token.start, token.end]) {
        const code = input.charCodeAt(at);
        expect(code >= 0xdc00 && code <= 0xdfff, `token edge at ${at}`).toBe(false);
      }
    }
    expect(read(input).at(-1)).toEqual(["identifier", "ok"]);
  });

  it.each([["\\ "], ["\\*"], ["\\;"], ["\\|"], ["\\_"], ["\\~"], ["\\\\"]])(
    "a backslash before %j, a space or a char that is no letter or digit, is an escape",
    (pair) => {
      expect(read(`echo a${pair}b`)).toEqual([
        ["builtin", "echo"],
        ["identifier", "a"],
        ["string_escape", pair],
        ["identifier", "b"],
      ]);
    },
  );

  it("a backslash before the line break is still a line continuation, in crlf too", () => {
    for (const eol of ["\n", "\r\n"]) {
      expect(read(`echo a \\${eol}b`)).toEqual([
        ["builtin", "echo"],
        ["identifier", "a"],
        ["operator", `\\${eol}`],
        ["identifier", "b"],
      ]);
    }
  });
});

describe("a lone dollar in double quotes", () => {
  const read = (input: string) =>
    get_tokens(input)
      .map((t) => [t.type, input.slice(t.start, t.end)])
      .filter(([, text]) => text.trim());

  it.each([['echo "a$"'], ['grep "^foo$" x'], ['echo "a$\'"'], ['echo "$"']])(
    "a `$` before the closing quote in %j does not open a string",
    (line) => {
      const input = `${line}\necho done`;
      expect(read(input).slice(-2)).toEqual([
        ["builtin", "echo"],
        ["keyword", "done"],
      ]);
    },
  );

  it.each([['"^foo$"'], ['"a$ b"'], ['"$"'], ['"a$\'"']])(
    "a lone `$` in %j is string text",
    (quoted) => {
      const input = `echo ${quoted}`;
      expect(read(input)).toEqual([
        ["builtin", "echo"],
        ["string", quoted],
      ]);
    },
  );

  it("a `$` before `[` stays an operator, as the old `$[ ]` arithmetic", () => {
    expect(read('echo "$[1+2]" "a$[x]b"')).toEqual([
      ["builtin", "echo"],
      ["string", '"'],
      ["operator", "$"],
      ["string", '[1+2]"'],
      ["string", '"a'],
      ["operator", "$"],
      ["string", '[x]b"'],
    ]);
  });
});

describe("backslash escapes in double quotes", () => {
  it("a backslash before the line break is an escape, in crlf too", () => {
    for (const eol of ["\n", "\r\n"]) {
      const input = `echo "a \\${eol}b"`;
      const escapes = get_tokens(input)
        .filter((t) => t.type === "string_escape")
        .map((t) => input.slice(t.start, t.end));
      expect(escapes).toEqual([`\\${eol}`]);
    }
  });
});
