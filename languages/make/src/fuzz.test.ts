import { describe, expect, it, vi } from "vitest";
import fs from "node:fs";
import path from "node:path";

// the reads of every input the tokenizer looks at, a count of its work:
// while `counting` is on, core's tokenize gets a stand-in for the string
// that counts each character a member reads
const counter = vi.hoisted(() => ({ counting: false, reads: 0 }));

vi.mock("@twinkleplop/core", async (original) => {
  const core = await original<typeof import("@twinkleplop/core")>();
  return {
    ...core,
    tokenize: (
      input: string,
      ...rest: Parameters<typeof core.tokenize> extends [string, ...infer R] ? R : never
    ) =>
      core.tokenize(
        counter.counting && typeof input === "string" ? counted(input) : input,
        ...rest,
      ),
  };
});

import { tokenize as core_tokenize } from "@twinkleplop/core";
import { grammar, language, tokenize } from "./index.js";

const read = tokenize();

// a stand-in for `input` that counts each character a member reads. A member
// that is a function it does not know throws with the member's name, so a
// change in how the code reads cannot make the count miss reads
function counted(input: string): string {
  const members: Record<string, unknown> = {
    length: input.length,
    charCodeAt: (index: number) => {
      counter.reads++;
      return input.charCodeAt(index);
    },
    codePointAt: (index: number) => {
      counter.reads++;
      return input.codePointAt(index);
    },
    charAt: (index: number) => {
      counter.reads++;
      return input.charAt(index);
    },
    startsWith: (search: string, from?: number) => {
      counter.reads += search.length;
      return input.startsWith(search, from);
    },
    indexOf: (search: string, from = 0) => {
      const at = input.indexOf(search, from);
      counter.reads += (at < 0 ? input.length : at + search.length) - from;
      return at;
    },
    lastIndexOf: (search: string, from = input.length) => {
      const at = input.lastIndexOf(search, from);
      counter.reads += from - (at < 0 ? 0 : at) + 1;
      return at;
    },
    includes: (search: string, from = 0) => {
      const at = input.indexOf(search, from);
      counter.reads += (at < 0 ? input.length : at + search.length) - from;
      return at >= 0;
    },
    // copies, each counted as read once
    substring: (start: number, end?: number) => {
      const text = input.substring(start, end);
      counter.reads += text.length;
      return text;
    },
    slice: (start?: number, end?: number) => {
      const text = input.slice(start, end);
      counter.reads += text.length;
      return text;
    },
  };
  return new Proxy(members, {
    get(target, key) {
      if (typeof key === "string" && Object.hasOwn(target, key)) return target[key];
      if (typeof key === "string" && /^\d+$/.test(key)) {
        counter.reads++;
        return input[Number(key)];
      }
      const value = Reflect.get(Object(input), key);
      if (typeof key === "symbol" || typeof value !== "function") return value;
      throw new Error(`the input was read through ${key}, which steps does not count`);
    },
  }) as unknown as string;
}

const steps = (input: string) => {
  counter.reads = 0;
  counter.counting = true;
  try {
    read(counted(input));
  } finally {
    counter.counting = false;
  }
  return counter.reads;
};

// seeded, so a failure names the input that made it
function random(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const B = "\\";
const LONE_HIGH = String.fromCharCode(0xd800);
const LONE_LOW = String.fromCharCode(0xdc00);

const PIECES = [
  ...["$(", "${", "$", "$$", "$@", "$<", "$^", "$*", "$(@D)", "$)", "(", ")", "{", "}", ","],
  ...[":", "::", "&:", "|", ";", "=", ":=", "::=", ":::=", "?=", "+=", "!=", "%", "#", B],
  ...[`${B}#`, `${B}:`, `${B}${B}`, `${B}\n`, `${B}\r\n`, "\n", "\n", "\n\t", "\t", " ", " "],
  ...["  ", "\r\n", "\f", "@", "-", "+", "'", '"', "a", "A_1", "x.o", "%.c", ".PHONY", ".WAIT"],
  ...["ifeq ", "ifneq ", "ifdef ", "ifndef ", "else", "endif", "include ", "-include ", "vpath "],
  ...["export ", "unexport ", "override ", "private ", "define ", "endef", "undefine ", "load "],
  ...["patsubst ", "subst ", "call ", "shell ", "eval ", "foreach ", "if ", "info ", "filter "],
  ...[".RECIPEPREFIX", ">", "\n> ", "é", "😀", LONE_HIGH, LONE_LOW, "\0"],
];

function generate(rand: () => number, size: number, pieces = PIECES) {
  let out = "";
  for (let i = 0; i < size; i++) out += pieces[Math.floor(rand() * pieces.length)];
  return out;
}

const decode = (html: string) =>
  html
    .replace(/<[^>]*>/g, "")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, "&");

// the rendered HTML is spans only, each opened span closed, and no `<`, `>`
// or `&` of the input left bare
const well_formed = (html: string) => {
  let depth = 0;
  for (const tag of html.match(/<[^>]*>|[<>]/g) ?? []) {
    if (tag === "<" || tag === ">") return false;
    if (/^<span class="[\w -]*">$/.test(tag)) depth++;
    else if (tag === "</span>" && depth > 0) depth--;
    else if (!/^<\/?(pre|code)\b[^<]*>$/.test(tag)) return false;
  }
  return depth === 0 && !/&(?!(lt|gt|quot|#39|amp);)/.test(html);
};

const test_dir = path.join(import.meta.dirname, "..", "test");
const FIXTURES = fs
  .readdirSync(test_dir)
  .filter((f) => f.endsWith(".mk"))
  .sort()
  .map((f) => fs.readFileSync(path.join(test_dir, f), "utf8"));

// a fixture with slices cut, doubled, moved and pieces dropped in
function mutate(rand: () => number, input: string) {
  let out = input;
  for (let n = 1 + Math.floor(rand() * 8); n > 0; n--) {
    const at = Math.floor(rand() * (out.length + 1));
    const size = Math.floor(rand() * 40);
    const kind = Math.floor(rand() * 4);
    if (kind === 0) out = out.slice(0, at) + out.slice(at + size);
    else if (kind === 1)
      out = out.slice(0, at) + out.slice(at, at + size).repeat(2) + out.slice(at + size);
    else if (kind === 2) out = out.slice(0, at) + generate(rand, 1 + (size % 4)) + out.slice(at);
    else {
      const from = Math.floor(rand() * out.length);
      out = out.slice(0, at) + out.slice(from, from + size) + out.slice(at);
    }
  }
  return out;
}

function check_tokens(label: string, input: string) {
  const result = read(input);
  let end = 0;
  for (let t = 0; t < result.tokens.length; t += 3) {
    const start = result.tokens[t + 1];
    const stop = result.tokens[t + 2];
    const type = result.token_types[result.tokens[t]];
    if (start < end || stop <= start || stop > input.length || type === undefined) {
      throw new Error(`${label}: token ${t / 3} [${start}, ${stop}) in ${JSON.stringify(input)}`);
    }
    end = stop;
  }
}

const render = language();

function check_render(label: string, input: string) {
  const html = render(input);
  expect([label, decode(html)]).toEqual([label, input]);
  expect([label, well_formed(html)]).toEqual([label, true]);
  expect([label, render(input)]).toEqual([label, html]);
}

const tokens_of = ({ tokens, token_types }: ReturnType<typeof read>) =>
  Array.from({ length: tokens.length / 3 }, (_, i) => [
    token_types[tokens[3 * i]],
    tokens[3 * i + 1],
    tokens[3 * i + 2],
  ]);

// the tokens of `tail` read after `head`, moved back to start at 0
const tail_tokens = (head: string, tail: string) =>
  tokens_of(read(head + tail))
    .filter(([, start]) => (start as number) >= head.length)
    .map(([type, start, end]) => [
      type,
      (start as number) - head.length,
      (end as number) - head.length,
    ]);

describe("fuzz", () => {
  it("never throws, keeps every character once, renders well formed and the same twice", () => {
    for (let seed = 1; seed <= 2000; seed++) {
      const input = generate(random(seed), 1 + (seed % 150));
      check_tokens(`seed ${seed}`, input);
      check_render(`seed ${seed}`, input);
    }
  });

  it("ends every input of two pieces and of two pieces after a rule", () => {
    for (const a of PIECES) {
      for (const b of PIECES) {
        check_tokens(JSON.stringify([a, b]), a + b);
        check_tokens(JSON.stringify(["x:\n", a, b]), `x:\n${a}${b}`);
        check_tokens(JSON.stringify(["define x\n", a, b]), `define x\n${a}${b}`);
      }
    }
  });

  it("does the same on mutated fixtures", () => {
    for (let seed = 1; seed <= 800; seed++) {
      const input = mutate(random(seed), FIXTURES[seed % FIXTURES.length]);
      check_tokens(`seed ${seed}`, input);
      check_render(`seed ${seed}`, input);
    }
  });

  it("does the same on every prefix of every fixture", () => {
    for (const fixture of FIXTURES) {
      for (let k = 0; k <= fixture.length; k++) {
        check_tokens(`prefix ${k}`, fixture.slice(0, k));
        expect(decode(render(fixture.slice(0, k)))).toBe(fixture.slice(0, k));
      }
    }
  });

  it("does the same on deep nesting, long lines and lone surrogates", () => {
    const inputs = [
      "$(".repeat(20000),
      "$(".repeat(20000) + ")".repeat(20000),
      "${".repeat(20000) + "}".repeat(20000),
      "x = " + "$(".repeat(20000) + ")".repeat(20000) + "\ny = 1",
      "$(x " + "(".repeat(20000) + ")".repeat(20000) + ")\ny = 1",
      "ifeq (" + "(".repeat(20000) + ")".repeat(20000) + ",a)\ny = 1",
      ")".repeat(20000),
      "define x\n".repeat(20000),
      "define x\n".repeat(20000) + "endef\n".repeat(20000) + "y = 1",
      "a: " + ":".repeat(20000),
      "a:\n" + "\tb\n".repeat(20000),
      "$".repeat(20001),
      "#".repeat(20000),
      `${B}`.repeat(20001),
      `${B}\n`.repeat(20000),
      "x = " + "a".repeat(200000),
      "a".repeat(200000) + " = 1",
      "a".repeat(200000) + ": b",
      "a ".repeat(100000) + ": b",
      "a ".repeat(100000),
      "export ".repeat(30000) + "a = 1",
      "export ".repeat(30000) + "a b",
      "override ".repeat(30000) + "a b: c",
      "x: " + "export ".repeat(30000) + "a = 1",
      "x: " + "export ".repeat(30000) + "a b",
      "# " + "a".repeat(200000),
      "\t".repeat(200000) + "x",
      " ".repeat(200000) + "x = 1",
      "ifeq " + " ".repeat(200000) + "x",
      "$(patsubst " + "a,".repeat(50000),
      "$(call " + "a,".repeat(50000),
      LONE_HIGH.repeat(1000) + `$(${LONE_LOW}) ${LONE_HIGH}: ${LONE_LOW}\n\t$${LONE_HIGH}`,
    ];
    for (const input of inputs) {
      check_tokens(input.slice(0, 20), input);
      expect(decode(render(input))).toBe(input);
    }
  });
});

describe("no color past the end", () => {
  // the first line is an assignment, which reads the same after any line that does not run on
  const tail =
    "\nX := $(patsubst %.c,%.o,$(SRC)) # c\nall: a | b ; @echo $@\n\t$(CC) -o $@ $^\n" +
    "ifeq ($(A),b)\nendif\n.PHONY: all\n";
  // a line runs on into the next only through a continuation, a define or a new recipe prefix
  const one_line = PIECES.filter(
    (p) =>
      !/[\n\r\\]/.test(p) &&
      !/define|\.RECIPEPREFIX/.test(p) &&
      p !== LONE_HIGH &&
      p !== LONE_LOW &&
      p !== "\0",
  );

  // a construct with a random body on one line, then the tail: the tail must read as it reads
  // alone
  const cases: Record<string, (body: string) => string> = {
    lines: (b) => b,
    lines_after_a_rule: (b) => `a: b\n${b}`,
    references: (b) => `x = $(${b}`,
    brace_references: (b) => `x = \${${b}`,
    function_calls: (b) => `$(patsubst ${b}`,
    nested_calls: (b) => `x: $(call f,$(foreach v,${b}`,
    substitutions: (b) => `x = $(y:${b}`,
    conditionals: (b) => `ifeq (${b}`,
    quoted_conditionals: (b) => `ifneq "${b}`,
    defines: (b) => `define x\n${b}\nendef`,
    nested_defines: (b) => `define x\ndefine y\n${b}\nendef\nendef`,
    target_variables: (b) => `a: ${b}`,
    recipes: (b) => `a:\n\t${b}`,
    comments: (b) => `# ${b}`,
    exports: (b) => `export ${b}`,
    includes: (b) => `-include ${b}`,
  };
  for (const [name, wrap] of Object.entries(cases)) {
    it(`gives the text after random ${name.replace(/_/g, " ")} back as alone`, () => {
      for (let seed = 1; seed <= 400; seed++) {
        const body = generate(random(seed), 1 + (seed % 40), one_line);
        if (name.includes("defines") && /endef/.test(body)) continue;
        expect(JSON.stringify([seed, body, tail_tokens(wrap(body), tail)])).toEqual(
          JSON.stringify([seed, body, tail_tokens("", tail)]),
        );
      }
    });
  }
});

// as text streams in, the tokens before stable_end never change and
// stable_end never moves back
describe("streaming", () => {
  it("keeps the text before stable_end as it is while more text comes", () => {
    const inputs = [
      ...FIXTURES,
      ...Array.from({ length: 60 }, (_, i) => generate(random(9000 + i), 40)),
    ];
    for (const input of inputs) {
      const full = tokens_of(core_tokenize(input, grammar));
      let last = 0;
      for (let k = 1; k <= input.length; k += 1 + (input.length >> 7)) {
        const part = core_tokenize(input.slice(0, k), grammar, null, true);
        const stable = part.stable_end!;
        expect([input.slice(0, k), stable >= last]).toEqual([input.slice(0, k), true]);
        last = stable;
        const before = tokens_of(part).filter(([, , end]) => (end as number) <= stable);
        expect([input.slice(0, k), before]).toEqual([
          input.slice(0, k),
          full.slice(0, before.length),
        ]);
      }
    }
  });
});

describe("linear time", () => {
  // [before, unit, after]: a run of the unit between the two
  const runs: Record<string, [string, string, string]> = {
    assignments: ["", "CFLAGS += -O2 $(X)\n", ""],
    rules: ["", "a.o: a.c | dir ; @cc\n", ""],
    recipes: ["a:\n", "\t@$(CC) -c $< -o $@ $$x\n", ""],
    open_references: ["", "$(", ""],
    open_braces: ["", "${", ""],
    closed_references: ["", "$(a $(b) c)", ""],
    references_in_a_name: ["", "$(a)", " = 1"],
    references_in_a_target: ["", "$(a)", ": b"],
    references_without_an_end: ["x ", "$(a)", ""],
    closers: ["", ")", ""],
    dollars: ["", "$", ""],
    double_dollars: ["", "$$", ""],
    open_function_calls: ["", "$(patsubst a,", ""],
    function_names: ["", "$(patsubst", ""],
    calls: ["", "$(call f,", ""],
    parentheses_in_a_call: ["$(shell ", "(", ""],
    colons: ["a", ":", ""],
    words_before_a_colon: ["", "a ", ": b"],
    words_without_a_colon: ["", "a ", ""],
    words_after_a_colon: ["a: ", "b ", ""],
    semicolons: ["", "a;", ""],
    escaped_colons: ["", "a\\:", ""],
    assignment_operators: ["", "a = ", ""],
    blanks_after_a_name: ["a", " ", "= 1"],
    blanks_after_a_word: ["include", " ", "x"],
    modifiers: ["", "export ", "a = 1"],
    modifiers_without_assignment: ["", "export ", "a b"],
    override_words: ["", "override ", "a b: c"],
    target_variable_modifiers: ["a: ", "export ", "b = 1"],
    target_variable_words: ["a: ", "export ", "b c"],
    special_targets: ["", ".PHONY ", ": a"],
    waits: ["a: ", ".WAIT ", ""],
    conditionals: ["", "ifeq ($(a),b)\n", ""],
    open_conditionals: ["", "ifeq (", ""],
    quoted_conditionals: ["", 'ifneq "a" "', ""],
    else_chains: ["", "else ifdef a\n", ""],
    elses: ["", "else ", ""],
    directive_words: ["", "include ", ""],
    defines: ["", "define a\nb $(c)\nendef\n", ""],
    open_defines: ["", "define a\n", ""],
    endefs: ["define a\n", "endef x\n", ""],
    define_words: ["define a\n", "define", ""],
    comments: ["", "# a \\\n", ""],
    continuations: ["x = ", "a \\\n", ""],
    recipe_continuations: ["a:\n\techo ", "a \\\n\t", ""],
    backslashes: ["", "\\", ""],
    recipe_prefixes: [".RECIPEPREFIX = >\na:\n", "> echo\n", ""],
    prefix_changes: ["", ".RECIPEPREFIX := >\n.RECIPEPREFIX =\n", ""],
    tabs: ["", "\t", ""],
    newlines: ["", "\n", ""],
    recipe_lines: ["a:\n", "\t\n", ""],
  };
  // the work a run of n more units adds, from n units on to 2n, and from 2n
  // to 4n: twice as much when the work is linear, four times when quadratic
  const growth = (text: (n: number) => string, n: number) => {
    const one = steps(text(n));
    const two = steps(text(2 * n));
    const four = steps(text(4 * n));
    return (four - two) / (two - one);
  };

  for (const [name, [before, unit, after]] of Object.entries(runs)) {
    it(`grows linearly on ${name.replace(/_/g, " ")}`, () => {
      const ratio = growth((n) => before + unit.repeat(n) + after, 1024);
      expect([name, ratio]).toEqual([name, expect.closeTo(2, 0.2)]);
    });
  }

  it("grows linearly on 600 seeded units", () => {
    for (let seed = 1; seed <= 600; seed++) {
      const rand = random(seed);
      const unit = generate(rand, 1 + Math.floor(rand() * 6));
      const ratio = growth((n) => unit.repeat(n), 256);
      expect([seed, unit, ratio < 2.3]).toEqual([seed, unit, true]);
    }
  });

  it("reads a bounded number of times a character on random input", () => {
    for (let seed = 1; seed <= 200; seed++) {
      const input = generate(random(seed), 2000);
      expect([seed, steps(input) / input.length < 40]).toEqual([seed, true]);
    }
  });
});
