import { describe, it, expect } from "vitest";
import { compile } from "./compiler";
import { tokenize } from "./tokenizer";
import type { Grammar } from "./types";

describe("Boundary flag", () => {
  it("should match keywords only at word boundaries", () => {
    const grammar: Grammar = {
      name: "test",
      states: {
        main: {
          rules: [
            {
              match: "set",
              boundary: true,
              token: "keyword",
            },
            {
              match: "get",
              boundary: true,
              token: "keyword",
            },
            {
              match: ["_", "$"],
              token: "identifier",
              state: "identifier",
            },
            {
              range: [
                ["a", "z"],
                ["A", "Z"],
              ],
              token: "identifier",
              state: "identifier",
            },
            {
              match: [" ", "\t", "\n"],
            },
          ],
        },
        identifier: {
          rules: [
            {
              range: [
                ["a", "z"],
                ["A", "Z"],
                ["0", "9"],
              ],
              token: "identifier",
            },
            {
              match: ["_", "$"],
              token: "identifier",
            },
            {
              any: true,
              exit: true,
            },
          ],
        },
      },
    };

    const compiled = compile(grammar);

    // Test cases where boundary should prevent matching
    const test_cases = [
      {
        input: "setTimeout",
        expected: [{ type: "identifier", text: "setTimeout" }],
        description: "should not match 'set' in 'setTimeout'",
      },
      {
        input: "getter",
        expected: [{ type: "identifier", text: "getter" }],
        description: "should not match 'get' in 'getter'",
      },
      {
        input: "set timeout",
        expected: [
          { type: "keyword", text: "set" },
          { type: "identifier", text: "timeout" },
        ],
        description: "should match 'set' when followed by space",
      },
      {
        input: "get",
        expected: [{ type: "keyword", text: "get" }],
        description: "should match 'get' at end of input",
      },
      {
        input: "set()",
        expected: [{ type: "keyword", text: "set" }],
        description: "should match 'set' when followed by parenthesis",
      },
      {
        input: "get;",
        expected: [{ type: "keyword", text: "get" }],
        description: "should match 'get' when followed by semicolon",
      },
      {
        input: "setThing getThing",
        expected: [
          { type: "identifier", text: "setThing" },
          { type: "identifier", text: "getThing" },
        ],
        description: "should not match keywords at start of identifiers",
      },
    ];

    for (const test of test_cases) {
      const result = tokenize(test.input, compiled);
      const tokens = [];

      for (let i = 0; i < result.tokens.length / 3; i++) {
        const type = result.token_types[result.tokens[i * 3]];
        const start = result.tokens[i * 3 + 1];
        const end = result.tokens[i * 3 + 2];
        const text = test.input.slice(start, end);
        if (type) {
          // Skip whitespace tokens
          tokens.push({ type, text });
        }
      }

      expect(tokens, test.description).toEqual(test.expected);
    }
  });

  it("should work with arrays of keywords", () => {
    const grammar: Grammar = {
      name: "test",
      states: {
        main: {
          rules: [
            {
              match: ["if", "in", "do", "for"],
              boundary: true,
              token: "keyword",
            },
            {
              range: [
                ["a", "z"],
                ["A", "Z"],
              ],
              token: "identifier",
              state: "identifier",
            },
            {
              match: [" ", "\t", "\n"],
            },
          ],
        },
        identifier: {
          rules: [
            {
              range: [
                ["a", "z"],
                ["A", "Z"],
                ["0", "9"],
              ],
              token: "identifier",
            },
            {
              any: true,
              exit: true,
            },
          ],
        },
      },
    };

    const compiled = compile(grammar);

    const test_cases = [
      {
        input: "innerHTML",
        expected: [{ type: "identifier", text: "innerHTML" }],
        description: "should not match 'in' in 'innerHTML'",
      },
      {
        input: "forEach",
        expected: [{ type: "identifier", text: "forEach" }],
        description: "should not match 'for' in 'forEach'",
      },
      {
        input: "doSomething",
        expected: [{ type: "identifier", text: "doSomething" }],
        description: "should not match 'do' in 'doSomething'",
      },
      {
        input: "ifStatement",
        expected: [{ type: "identifier", text: "ifStatement" }],
        description: "should not match 'if' in 'ifStatement'",
      },
      {
        input: "if in do for",
        expected: [
          { type: "keyword", text: "if" },
          { type: "keyword", text: "in" },
          { type: "keyword", text: "do" },
          { type: "keyword", text: "for" },
        ],
        description: "should match all keywords when properly bounded",
      },
    ];

    for (const test of test_cases) {
      const result = tokenize(test.input, compiled);
      const tokens = [];

      for (let i = 0; i < result.tokens.length / 3; i++) {
        const type = result.token_types[result.tokens[i * 3]];
        const start = result.tokens[i * 3 + 1];
        const end = result.tokens[i * 3 + 2];
        const text = test.input.slice(start, end);
        if (type) {
          // Skip whitespace tokens
          tokens.push({ type, text });
        }
      }

      expect(tokens, test.description).toEqual(test.expected);
    }
  });

  it("should not affect non-boundary matches", () => {
    const grammar: Grammar = {
      name: "test",
      states: {
        main: {
          rules: [
            {
              match: "++",
              token: "operator",
            },
            {
              match: "+",
              token: "operator",
            },
            {
              match: "set",
              // No boundary flag - should match anywhere
              token: "keyword",
            },
            {
              range: [
                ["a", "z"],
                ["A", "Z"],
              ],
              token: "identifier",
              state: "identifier",
            },
          ],
        },
        identifier: {
          rules: [
            {
              range: [
                ["a", "z"],
                ["A", "Z"],
                ["0", "9"],
              ],
              token: "identifier",
            },
            {
              any: true,
              exit: true,
            },
          ],
        },
      },
    };

    const compiled = compile(grammar);

    // Without boundary flag, 'set' should match even in 'setTimeout'
    const result = tokenize("setTimeout++", compiled);
    const tokens = [];

    for (let i = 0; i < result.tokens.length / 3; i++) {
      const type = result.token_types[result.tokens[i * 3]];
      const start = result.tokens[i * 3 + 1];
      const end = result.tokens[i * 3 + 2];
      const text = "setTimeout++".slice(start, end);
      tokens.push({ type, text });
    }

    expect(tokens).toEqual([
      { type: "keyword", text: "set" },
      { type: "identifier", text: "Timeout" },
      { type: "operator", text: "++" },
    ]);
  });
});

describe("a boundary rule ends where a name does", () => {
  // a state that reads names one char at a time beside its keywords, so a
  // keyword rule is tried at every char of a name
  const compiled = compile({
    name: "test",
    states: {
      main: {
        rules: [
          { match: ["in", "return", "x"], boundary: true, token: "keyword" },
          {
            range: [
              ["a", "z"],
              ["A", "Z"],
              ["0", "9"],
            ],
            token: "identifier",
          },
          { match: ["_", "$"], token: "identifier" },
          { match: " " },
          { any: true, token: "identifier" },
        ],
      },
    },
  });

  const keywords = (input: string) => {
    const result = tokenize(input, compiled);
    const out: string[] = [];
    for (let i = 0; i < result.tokens.length / 3; i++) {
      if (result.token_types[result.tokens[i * 3]] !== "keyword") continue;
      out.push(input.slice(result.tokens[i * 3 + 1], result.tokens[i * 3 + 2]));
    }
    return out;
  };

  it.each([
    ["returné", []],
    ["inϰ", []],
    ["in𝑥", []],
    ["in\u200db", []],
    ["in\u0301", []],
    ["xé", []],
    ["in_", []],
    ["in$", []],
    ["in9", []],
    ["a in b", ["in"]],
    ["(return)", ["return"]],
    ["in\u00a0b", ["in"]],
    ["in→", ["in"]],
    ["in😀", ["in"]],
    ["x", ["x"]],
    ["x+x", ["x", "x"]],
    // the char before is the grammar's to rule out, as a number suffix
    // (rust's `42u8`) is a boundary rule right after a name char
    ["9in", ["in"]],
  ])("%j reads keywords %j", (input, expected) => {
    expect(keywords(input)).toEqual(expected);
  });
});

describe("a state's word chars end a boundary rule", () => {
  // the same keyword rule in a state that says `-` continues a name and in
  // one that does not, as a grammar built from two languages has
  const keyword_rules = [
    { match: ["true", "in"], boundary: true, token: "keyword" },
    { range: [["a", "z"]] as [string, string][], token: "identifier" },
    { match: "-", token: "operator" },
    { match: " " },
  ];
  const compiled = compile({
    name: "test",
    states: {
      main: {
        word_chars: "-",
        rules: [{ match: "|", token: "punctuation", state: "other" }, ...keyword_rules],
      },
      other: { rules: [{ match: "|", token: "punctuation", exit: true }, ...keyword_rules] },
    },
  });

  const keywords = (input: string) => {
    const result = tokenize(input, compiled);
    const out: string[] = [];
    for (let i = 0; i < result.tokens.length / 3; i++) {
      if (result.token_types[result.tokens[i * 3]] !== "keyword") continue;
      out.push(input.slice(result.tokens[i * 3 + 1], result.tokens[i * 3 + 2]));
    }
    return out;
  };

  it.each([
    ["true-x", []],
    ["in-", []],
    ["a in b", ["in"]],
    ["-true", ["true"]],
    ["true_x", []],
    ["true", ["true"]],
    ["|true-x|", ["true"]],
    ["|in-|", ["in"]],
    ["|in-| true-x", ["in"]],
  ])("%j reads keywords %j", (input, expected) => {
    expect(keywords(input)).toEqual(expected);
  });
});
