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

describe("Svelte private names", () => {
  it("a private name in a script or an expression is one name, and a slash after it divides", () => {
    const srcs = [
      "<script>class A { #return = 1; f() { return this.#return / 2 } }</script>",
      '<script lang="ts">class A { #return = 1; f() { return this.#return / 2 } }</script>',
      "{a.b(this.#return / 2 / c)}",
    ];
    const read = (src: string) =>
      enrich(src)
        .filter((t) => t.value.includes("#") || t.type === "regex")
        .map((t) => `${t.type} ${t.value}`);
    expect(srcs.map(read)).toEqual([
      ["property #return", "property #return"],
      ["property #return", "property #return"],
      ["property #return"],
    ]);
  });
});
