// Integration tests for the Svelte language pipeline — full reclassifier
// including JS/CSS embedding for script/style blocks AND JS embedding for
// `{expression}` interpolations and block expression bodies.

import { describe, expect, it } from "vitest";
import { tokenize as make_language } from "./index.js";

const language = make_language();

function enrich(src: string) {
  const result = language(src);
  const out = [];
  for (let i = 0; i < result.tokens.length / 3; i++) {
    out.push({
      type: result.token_types[result.tokens[i * 3]],
      value: src.slice(result.tokens[i * 3 + 1], result.tokens[i * 3 + 2]),
      start: result.tokens[i * 3 + 1],
      end: result.tokens[i * 3 + 2],
    });
  }
  return out;
}

function type_of(tokens: ReturnType<typeof enrich>, value: string) {
  return tokens.find((t) => t.value === value)?.type;
}

describe("Svelte language — script embedding", () => {
  it("tokenizes <script> body as JavaScript", () => {
    const src = "<script>let count = 0; const inc = () => count++;</script>";
    const tokens = enrich(src);
    // No raw_script leftovers.
    expect(tokens.some((t) => t.type === "raw_script")).toBe(false);
    // JS keywords and function-variable detection fired inside.
    expect(type_of(tokens, "let")).toBe("keyword");
    expect(type_of(tokens, "const")).toBe("keyword");
    expect(type_of(tokens, "inc")).toBe("function"); // function-variable rule
  });
});

describe("Svelte language — style embedding", () => {
  it("tokenizes <style> body as CSS", () => {
    const src = "<style>.btn { color: red; }</style>";
    const tokens = enrich(src);
    expect(tokens.some((t) => t.type === "raw_style")).toBe(false);
    expect(type_of(tokens, ".btn")).toBe("selector_class");
    expect(type_of(tokens, "color")).toBe("property");
  });
});

describe("Svelte language — `{expression}` interpolations", () => {
  it("tokenizes `{name}` as JS identifier", () => {
    const src = "<p>Hello {name}!</p>";
    const tokens = enrich(src);
    // No raw_svelte_expression leftovers.
    expect(tokens.some((t) => t.type === "raw_svelte_expression")).toBe(false);
    // The identifier is tokenized as JS.
    expect(type_of(tokens, "name")).toBe("identifier");
  });

  it("tokenizes complex expressions", () => {
    const src = "{count === 1 ? 'one' : 'many'}";
    const tokens = enrich(src);
    expect(type_of(tokens, "count")).toBe("identifier");
    expect(tokens.some((t) => t.type === "operator" && t.value === "===")).toBe(true);
    // Strings inside the ternary are tokenized.
    expect(tokens.some((t) => t.type === "string")).toBe(true);
  });

  it("tokenizes attribute expression values", () => {
    const src = "<button onclick={handler}>Click</button>";
    const tokens = enrich(src);
    expect(type_of(tokens, "onclick")).toBe("attr_name");
    // `handler` is tokenized as JS identifier.
    expect(type_of(tokens, "handler")).toBe("identifier");
  });

  it("nested object literal in expression: {fn({a: 1})}", () => {
    const src = "{fn({a: 1})}";
    const tokens = enrich(src);
    // `fn` is a function (probe mode detected the call).
    expect(type_of(tokens, "fn")).toBe("function");
    expect(type_of(tokens, "a")).toBe("property");
    expect(type_of(tokens, "1")).toBe("number");
  });

  it("template literal inside an expression: {`hi ${x}`}", () => {
    const src = "<p>{`hi ${x}`}</p>";
    const tokens = enrich(src);
    // `x` is an identifier inside the template literal interpolation.
    expect(type_of(tokens, "x")).toBe("identifier");
    // Template tokens are present.
    expect(tokens.some((t) => t.type === "template")).toBe(true);
  });

  it("block comment inside an expression closes as a comment: {a /* b */}", () => {
    const src = "<p>{count /* résumé */}</p>";
    const tokens = enrich(src);
    expect(type_of(tokens, "count")).toBe("identifier");
    const comment = tokens
      .filter((t) => t.type === "comment")
      .map((t) => t.value)
      .join("");
    expect(comment).toBe("/* résumé */");
  });

  it("a comment right after `{` keeps the braces an expression", () => {
    for (const src of ["<p>{/* a */ b / 2}</p>", "<p>{// a\nb / 2}</p>"]) {
      const braces = enrich(src).filter((t) => t.value === "{" || t.value === "}");
      expect(braces.map((t) => t.type)).toEqual(["expression", "expression"]);
    }
    const block = enrich("{#if a}b{/if}").filter((t) => t.value === "/");
    expect(block.map((t) => t.type)).toEqual(["punctuation"]);
  });

  it("the as of an each block stays a keyword after a line break", () => {
    const as_of = (src: string) =>
      enrich(src)
        .filter((t) => t.value === "as")
        .map((t) => t.type);
    for (const br of ["\n", "\n  // c\n", "\n  /* c */\n", "\u2028"]) {
      expect(as_of(`{#each xs${br} as item}{item}{/each}`)).toEqual(["keyword"]);
      expect(as_of(`{#each f(a)${br}as { as }, i (i)}{as}{/each}`)).toEqual([
        "keyword",
        "identifier",
        "identifier",
      ]);
      expect(as_of(`{#each as / 2${br}as item}{item}{/each}`)).toEqual(["identifier", "keyword"]);
    }
    // the key holds a `}` in a regex, which ends the head early, and a name spelled as after it
    expect(as_of(`{#each xs as item (/(}|')/g.test(s) +"{)$" > as)}{item}{/each}`)).toEqual([
      "keyword",
      "identifier",
    ]);
  });
});

describe("Svelte language — non-ascii content", () => {
  it("keeps an HTML comment whole", () => {
    const src = "<!-- café — naïve ✓ -->\n<p>x</p>";
    const tokens = enrich(src);
    const comment = tokens
      .filter((t) => t.type === "comment")
      .map((t) => t.value)
      .join("");
    expect(comment).toBe("<!-- café — naïve ✓ -->");
    expect(tokens.filter((t) => t.start < 23).every((t) => t.type === "comment")).toBe(true);
  });
});

describe("Svelte language — block expressions", () => {
  it("tokenizes `{#if expr}` body as JS", () => {
    const src = "{#if count > 0}yes{/if}";
    const tokens = enrich(src);
    // The block keyword (without sigil) is a svelte-block token.
    expect(tokens.some((t) => t.type === "svelte_block" && t.value === "if")).toBe(true);
    // `#` is a punctuation token.
    expect(tokens.some((t) => t.type === "punctuation" && t.value === "#")).toBe(true);
    // The expression is tokenized as JS.
    expect(type_of(tokens, "count")).toBe("identifier");
    expect(type_of(tokens, "0")).toBe("number");
    expect(tokens.some((t) => t.type === "operator" && t.value === ">")).toBe(true);
  });

  it("tokenizes `{#each items as item}` body as JS", () => {
    const src = "{#each items as item, i (item.id)}{/each}";
    const tokens = enrich(src);
    expect(type_of(tokens, "items")).toBe("identifier");
    // `as` is a JS keyword.
    expect(type_of(tokens, "as")).toBe("keyword");
    expect(type_of(tokens, "item")).toBe("identifier");
  });

  it("tokenizes `{@const}` directive body as JS", () => {
    const src = "{@const doubled = count * 2}";
    const tokens = enrich(src);
    // `@const` tokenizes as `@` (punctuation) + `const` (svelte-block).
    expect(tokens.some((t) => t.type === "svelte_block" && t.value === "const")).toBe(true);
    expect(tokens.some((t) => t.type === "punctuation" && t.value === "@")).toBe(true);
    expect(type_of(tokens, "doubled")).toBe("identifier");
    expect(type_of(tokens, "count")).toBe("identifier");
    expect(type_of(tokens, "2")).toBe("number");
  });
});

describe("Svelte language — `svelte:*` elements", () => {
  it("splits `svelte:component` into svelte-element + : + tag-name", () => {
    const src = "<svelte:component this={X}/>";
    const tokens = enrich(src);
    expect(tokens.some((t) => t.type === "keyword" && t.value === "svelte")).toBe(true);
    expect(tokens.some((t) => t.type === "tag_name" && t.value === "component")).toBe(true);
    // The `:` between them is punctuation.
    expect(tokens.some((t) => t.type === "punctuation" && t.value === ":")).toBe(true);
    // And no lingering combined `svelte:component` tag-name.
    expect(tokens.some((t) => t.type === "tag_name" && t.value === "svelte:component")).toBe(false);
  });

  it("leaves `notsvelte:options` alone", () => {
    const src = "<notsvelte:options foo={x}/>";
    const tokens = enrich(src);
    expect(tokens.some((t) => t.type === "tag_name" && t.value === "notsvelte:options")).toBe(true);
    expect(tokens.some((t) => t.type === "keyword")).toBe(false);
  });
});

describe("Svelte language — full component", () => {
  it("composes HTML + JS + CSS + interpolations", () => {
    const src = `<script>
  let name = "world";
  const greet = () => \`Hello, \${name}!\`;
</script>

<style>
  h1 { color: blue; }
</style>

<h1 class="greeting">Hello {name}!</h1>
{#if name}
  <p>{greet()}</p>
{/if}`;
    const tokens = enrich(src);
    // No raw leftovers — everything sub-tokenized.
    expect(tokens.some((t) => t.type === "raw_script")).toBe(false);
    expect(tokens.some((t) => t.type === "raw_style")).toBe(false);
    expect(tokens.some((t) => t.type === "raw_svelte_expression")).toBe(false);
    // Tokens from all four sub-languages present.
    const types = new Set(tokens.map((t) => t.type));
    // Svelte-specific
    expect(types.has("svelte_block")).toBe(true);
    // HTML structure
    expect(types.has("tag_name")).toBe(true);
    expect(types.has("attr_name")).toBe(true);
    // JS from script block and interpolations
    expect(types.has("keyword")).toBe(true);
    expect(types.has("identifier")).toBe(true);
    expect(types.has("function")).toBe(true); // function-variable fired
    // CSS from style block
    expect(types.has("property")).toBe(true);
  });
});

describe("Svelte language — strings end at the line break", () => {
  it("an unclosed string in a script does not color the next line", () => {
    const src = "<script>\nconst a = 'oops;\nconst b = 1;\n</script>";
    const tokens = enrich(src);
    expect(tokens.filter((t) => t.type === "string").map((t) => t.value)).toEqual(["'oops;"]);
    expect(tokens.filter((t) => t.value === "const").map((t) => t.type)).toEqual([
      "keyword",
      "keyword",
    ]);
  });

  // positions differ between the two inputs, so compare type and text
  const from = (src: string, cut: number) =>
    enrich(src)
      .filter((t) => t.start >= cut)
      .map((t) => [t.type, t.value]);

  it.each([
    ["<p>{'oops", "}</p>"],
    ['<p>{"oops', "}</p>"],
    ["<button onclick={() => f('oops", ")}>x</button>"],
    ["{#if a === 'oops", "}x{/if}"],
  ])("an unclosed string in %j does not hold the expression open", (first, second) => {
    const quote = first.includes('"') ? '"' : "'";
    for (const eol of ["\n", "\r\n"]) {
      const rest = `${eol}${second}\n<p>hi</p>`;
      const open = `${first}${rest}`;
      const closed = `${first}${quote}${rest}`;
      expect(from(open, first.length)).toEqual(from(closed, first.length + 1));
    }
  });

  it.each([
    ['<p>{`a "b\nc" d`}</p>'],
    ["<p class={`x 'y\nz' w`}>q</p>"],
    ["<p>{`Don't\nstop`}</p>"],
    ['<p>{`a \\` "b\nc" d`}</p>'],
    ["<p>{`a ${\"}\"} 'b\nc' d`}</p>"],
    ["{#if `a 'b\nc'`}x{/if}"],
  ])("a template literal in %j closes where its backtick does", (src) => {
    for (const eol of ["\n", "\r\n"]) {
      const head = src.replaceAll("\n", eol);
      const close = head.lastIndexOf("`") + 1;
      const tail = `${eol}<p>{y}</p>`;
      // the same with a plain `x` for the template literal
      const plain = `${head.slice(0, head.indexOf("`"))}x`;
      expect(from(head + tail, close)).toEqual(
        from(plain + head.slice(close) + tail, plain.length),
      );
    }
  });

  it.each([
    ["<p>{", "s.replace(/`/g, '')", "}</p>"],
    ["<p>{", "s.replace(/'/g, '')", "}</p>"],
    ["<p>{", 's.replace(/"/g, "")', "}</p>"],
    ["<p>{", "s.split(/[`/}]/)", "}</p>"],
    ["<p>{", "f(a, /\\`/)", "}</p>"],
    ["<p>{", "a ? /`/ : /'/", "}</p>"],
    ["<p>{", "!/`/.test(s)", "}</p>"],
    ["<p>{", "() => { return /`/.test(s) }", "}</p>"],
    ["<p>{", "typeof /'/", "}</p>"],
    ["<p class={", "/'/.test(s) ? 'a' : 'b'", "}>q</p>"],
    ["{#if ", "/`/.test(s)", "}x{/if}"],
    ["<a href={", "x + !/a{/.test(s)", "}>x</a>"],
    ["<p>{", "x - /}/.source.length", "}</p>"],
    ["<p>{", "a / 2", "}</p>"],
    ["<p>{", "(a + b) / 2 / c", "}</p>"],
    ["<p>{", "list[0] / 2", "}</p>"],
    ["<p>{", "count++ / 2", "}</p>"],
    ["<p>{", "'a'.length / 2", "}</p>"],
    ["<p>{", "a.in / 2", "}</p>"],
    ["<p>{", "π / 2", "}</p>"],
    ["<p>{", "of / 2", "}</p>"],
    ["<p>{", "a + of / 2", "}</p>"],
    ["<p>{", "x.map((of) => of / 2)", "}</p>"],
    ["{#each xs as of}{", "of / 2", "}{/each}"],
    ["<p>{", "xéin / 2", "}</p>"],
    ["<p>{", "x😀in / 2", "}</p>"],
    ["<p>{", "a! / 2", "}</p>"],
    ["<p>{", "1.5 / 2 /* c */ / 3", "}</p>"],
    ["<button onclick={", "() => { if (ok) /`/.test(s) }", "}>x</button>"],
    ["<p>{", "() => { with (o) /`/.test(s) }", "}</p>"],
    ["<p>{", "() => { if (s === ')') /`/.test(s) }", "}</p>"],
    ["<p>{", "() => { a()\n if (ok) /`/.test(s) }", "}</p>"],
    ["<p>{", "() => { if (a) {} if (ok) /`/.test(s) }", "}</p>"],
    ["<p>{", "() => { if (a) x(); else if (b) /`/.test(s) }", "}</p>"],
    ["<p>{", "(ok) / 2 / '}'.length", "}</p>"],
    ["<p>{", "iff / 2 / x", "}</p>"],
    ["<p>{", "a.for / 2 / x", "}</p>"],
    ["<p>{", "f(x) / 2 / y", "}</p>"],
    ["<p>{", "x as Foo<Bar> / 2", "}</p>"],
    ["<p>{", "f<T> / 2", "}</p>"],
    ["<p>{", "f<T>(x) / 2 / y", "}</p>"],
    ["<p>{", "(x) => /'/.test(x)", "}</p>"],
    ["<p>{", "a >= /'/.source.length", "}</p>"],
    ["<p>{", "x, /a/ / 2", "}<b>{z}</b>"],
    ["<p>{", "x, /a/gi / 2", "}<b>{z}</b>"],
    ["<p>{", "x, /'/ / 2 / '}'.length", "}<b>{z}</b>"],
    ["<p>{", "x. if (a) / 2", "}</p>"],
    ["<p>{", "x.\nif (a) / 2", "}</p>"],
    ["<p>{", "a. return / 2", "}</p>"],
    ["<p>{", "a. typeof / 2", "}</p>"],
    ["<p>{", "x?. for (y) / 2", "}</p>"],
    ["<p>{", "a.\twith (b) / 2", "}</p>"],
    ["<p>{", "this.#if(a) / 2", "}</p>"],
    ["<p>{", "this.#return / 2", "}</p>"],
    ["<p>{", "a./* c */return / 2", "}</p>"],
    ["<p>{", "a./* c */if(b) / 2", "}</p>"],
    ["<p>{", "a.\n// c\nreturn / 2", "}</p>"],
    ["<p>{", "a?./* c */in / 2", "}</p>"],
    ["<p>{", "a > /`/.test(b)", "}</p>"],
    ["<p>{", "a +-/`/.test(b)", "}</p>"],
    ["<p>{", "a -+/`/.test(b)", "}</p>"],
    ["<div class={", "a > /`/.test(b)", "}>q</div>"],
    ["{#if a}{@const v = ", "a > /`/.test(b)", "}{/if}"],
    ["<p>{", "() => { if (x) {} /`/.test(s) }", "}</p>"],
    ["<p>{", "() => { if (x) {}\n /`/.test(s) }", "}</p>"],
    ["<p>{", "() => { if (x) {} /* c */ /`/.test(s) }", "}</p>"],
    ["<p>{", "{ a: 1 }.a > /`/.test(b)", "}</p>"],
    ["<p>{", "a\n> /`/.test(b)", "}</p>"],
    ["<p>{", "a++ / `a\nb`.length", "}</p>"],
    ["<p>{", "{ a: 1 }.a / `a\n${b}\nc`.length", "}</p>"],
    ["<p>{", "a > b /\n`a\nb`.length", "}</p>"],
    ["<p>{", "a-- > /`/.test(b)", "}</p>"],
    ["<p>{", "a > /'/.test(b) ||\n c > /'/.test(d)", "}</p>"],
    ["<p>{", 'a > /"/.test(b) ||\n c > /"/.test(d)', "}</p>"],
    ["<p>{", "a > /x{2}/.test(b)", "}</p>"],
    ["<p>{", "a > /=`/.test(b)", "}</p>"],
    ["<p>{", "a > /(`)/.test(b)", "}</p>"],
    ["<p>{", "a > /if(`)/.test(b)", "}</p>"],
    ["<p>{", "a > /a.if`/.test(b)", "}</p>"],
    ["<p>{", "a > /a`/.test(b) / 2", "}</p>"],
    ["<p>{", "() => { if (a) b; else /`/.test(s) }", "}</p>"],
    ["<p>{", "() => { do /`/.test(s); while (a) }", "}</p>"],
    ["<p>{", "() => { for await (const x of y) /`/.test(s) }", "}</p>"],
    ["<p>{", "() => { for (const x of /`/g.exec(s)) x }", "}</p>"],
    ["<p>{", "() => { if (a > /`/.test(b)) /`/.test(s) }", "}</p>"],
    ["<p>{", "() => { if (a > /[(]/.test(b)) /`/.test(s) }", "}</p>"],
    ["<p>{", "() => { if (a > /[)]/.test(b)) /`/.test(s) }", "}</p>"],
    ["<p>{", "() => { if (a > /\\(/.test(b)) /`/.test(s) }", "}</p>"],
    ["<p>{", "() => { if (a > /(a)/.test(b)) /`/.test(s) }", "}</p>"],
  ])("a regex or a division in %j%j%j ends where it should", (open, body, close) => {
    for (const eol of ["\n", "\r\n"]) {
      const tail = `${eol}<div>hi</div>${eol}<p>{a}</p>`;
      // the same with a plain `x` for the expression
      expect(from(open + body + close + tail, (open + body).length)).toEqual(
        from(`${open}x${close}${tail}`, open.length + 1),
      );
    }
  });

  const MEMBER_HOSTS = [
    ["<p>{", "}</p>"],
    ["<p class={", "}>q</p>"],
    ['<p class="a {', '} b">q</p>'],
    ["{#if a}{@const y = ", "}{/if}"],
    ["{@html ", "}"],
    ["<button onclick={() => { ", " }}>x</button>"],
    ["<p>{() => ", "}</p>"],
    ["<p>{`a ${", "} b`}</p>"],
  ];
  const MEMBERS = [
    "x. if (a) / 2",
    "x.\nif (a) / 2",
    "x.\r\nif (a) / 2",
    "a. return / 2",
    "a. typeof / 2",
    "x?. for (y) / 2",
    "a.\twith (b) / 2",
    "this.#if(a) / 2",
    "this.#return / 2",
    "this. #in / 2",
    "a./* c */return / 2",
    "a./* c */if(b) / 2",
    "a.\n// c\nreturn / 2",
    "a?./* c */in / 2",
    "a. /* c */ // d\n typeof / 2",
  ];
  it.each(MEMBER_HOSTS.flatMap(([open, close]) => MEMBERS.map((body) => [open, body, close])))(
    "a member named like a keyword in %j%j%j does not hold the expression open",
    (open, body, close) => {
      for (const eol of ["\n", "\r\n"]) {
        const tail = `${eol}<p>{tail}</p>${eol}<p>{a}</p>`;
        expect(from(open + body + close + tail, (open + body + close).length)).toEqual(
          from(`${open}x${close}${tail}`, open.length + 1 + close.length),
        );
      }
    },
  );

  it("an escaped line break keeps a template string open, in crlf too", () => {
    for (const eol of ["\n", "\r\n"]) {
      const src = `<p>{'a\\${eol}b'}</p>`;
      const strings = enrich(src).filter((t) => t.type === "string" || t.type === "string_escape");
      expect(strings.map((t) => t.value).join("")).toBe(`'a\\${eol}b'`);
    }
  });
});

describe("Svelte language — expressions read ahead", () => {
  // every char but a space is in a token, and the expression braces are the
  // first `{` and the last `}`
  const read = (src: string) => {
    const tokens = enrich(src);
    const covered = new Array(src.length).fill(false);
    for (const t of tokens) for (let i = t.start; i < t.end; i++) covered[i] = true;
    const gaps = [...src].filter((c, i) => !covered[i] && !/\s/.test(c)).join("");
    const braces = tokens.filter((t) => t.type === "expression").map((t) => [t.start, t.value]);
    return { gaps, braces };
  };

  it.each([
    ['<p>{""`/` + ({ l: f(// `\n) })}</p>'],
    ["<p>{''`/` + f(// `\n)}</p>"],
    ['<p>{""`a` + ({ b: "`" })}</p>'],
  ])("a string that tags a template literal in %j closes at the last `}`", (src) => {
    const close = src.lastIndexOf("}");
    expect(read(src)).toEqual({
      gaps: "",
      braces: [
        [3, "{"],
        [close, "}"],
      ],
    });
  });

  const SPACES = [" ", "﻿", " ", "　", " "];

  it("a space outside ascii is a space, not part of a name", () => {
    const close = (sp: string) => {
      const src = `<p>{x =${sp}/}/.test(s)}</p>`;
      return read(src).braces.map(([at]) => at);
    };
    expect(SPACES.map(close)).toEqual(SPACES.map(() => [3, 19]));
  });
});

describe("Svelte language — braces and template holes in an expression", () => {
  // positions differ between the two inputs, so compare type and text
  const from = (src: string, cut: number) =>
    enrich(src)
      .filter((t) => t.start >= cut)
      .map((t) => [t.type, t.value]);

  it.each([
    // #214
    ["<p>{", '`${/"/}`', "}</p>"],
    ["<p>{", "`${/'/}`", "}</p>"],
    ["<p>{", "`a ${s.replace(/`/g, '')} b`", "}</p>"],
    ["<p>{", '`${`${/"/}`}`', "}</p>"],
    // #216
    ["<p>{", "`}${a}`", "}</p>"],
    ["<p>{", "`${a}}`", "}</p>"],
    ["<p>{", "`{${a}`", "}</p>"],
    ["<p>{", "`a ${b ? '\"' : `}`} c`", "}</p>"],
    ["<p class={", "`a ${b} }`", "}>q</p>"],
    ['<p class="x {', "`${/'/}`", '} y">q</p>'],
    ["{#if ", "`}${a}` === b", "}x{/if}"],
    // a nested `{` and a regex or template literal after it
    ["<p>{", 'f({ a: /"/ })', "}</p>"],
    ["<p>{", "f({ a: 1 }, /'/)", "}</p>"],
    ["<p>{", "() => { return `}` }", "}</p>"],
    ["<p>{", "{ a: `{` }.a", "}</p>"],
    ["<p>{", "xs.map((x) => ({ k: `}${x}` }))", "}</p>"],
    ["<button onclick={", "() => { s = s.replace(/'/g, '') }", "}>x</button>"],
    ["{#each ", 'xs.filter((x) => { return /"/.test(x) }) as x', "}{x}{/each}"],
  ])("the expression in %j%j%j ends at its own `}`", (open, body, close) => {
    for (const eol of ["\n", "\r\n"]) {
      const tail = `${eol}<div>hi</div>${eol}<p>{a}</p>`;
      // the same with a plain `x` for the expression
      expect(from(open + body + close + tail, (open + body).length)).toEqual(
        from(`${open}x${close}${tail}`, open.length + 1),
      );
    }
  });

  it.each([
    ["{#each xs as x}", "{/each}"],
    ["{#if a}", "{:else}"],
    ["{a}", "{b}"],
    ['<p class="{a}', '{b}">q</p>'],
  ])(
    "the `}` of %j and the `{` after it are two tokens, as with a line break between (#215)",
    (a, b) => {
      const pairs = (src: string) =>
        enrich(src)
          .filter((t) => t.value.trim() !== "")
          .map((t) => [t.type, t.value]);
      expect(pairs(a + b)).toEqual(pairs(`${a}\n${b}`));
    },
  );
});

describe("Svelte language — as after a line break in a typescript script", () => {
  it("as stays a keyword after a line break in a mapped type key, a type-only import or export name, and export as namespace", () => {
    const kind = (src: string) => type_of(enrich(`<script lang="ts">${src}</script>`), "as");
    const read = (br: string) => [
      kind(`type M<T> = { [K in keyof T${br}as K]: T[K] };`),
      kind(`import { type A${br}as B } from "m";`),
      kind(`export { type A${br}as B };`),
      kind(`export${br}as namespace Foo;`),
    ];
    const breaks = ["\n", "\r\n", "\n  // c\n", "/* a\n */"];
    expect(breaks.map(read)).toEqual(
      breaks.map(() => ["keyword", "keyword", "keyword", "keyword"]),
    );
  });
});
