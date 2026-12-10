import fs from "node:fs";
import path from "node:path";
import { tokenize as core_tokenize } from "@twinkleplop/core";
import { verify } from "@twinkleplop/core/compile";
import { describe, expect, it, test } from "vitest";
import { grammar, raw_grammar, tokenize } from "./index.js";

const read = tokenize();

const test_dir = path.join(import.meta.dirname, "..", "test");

const input_files = fs
  .readdirSync(test_dir)
  .filter((file) => file.endsWith(".xml"))
  .map((file) => [file, fs.readFileSync(path.join(test_dir, file), "utf-8")]);

const output_modules = import.meta.glob("../test/*.js", {
  eager: true,
}) as Record<string, { test: string }>;

const output_files = Object.entries(output_modules)
  .filter((module) => !module[0].includes("index.js"))
  .map((module) => [path.basename(module[0]), module[1].test]);

input_files.sort((a, b) => a[0].localeCompare(b[0]));
output_files.sort((a, b) => a[0].localeCompare(b[0]));

function get_tokens(input: string, result = read(input)) {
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

// [type, text] of each token
const raw = (src: string) => get_tokens(src).map(({ type, match }) => [type, match]);

const of_type = (src: string, type: string) =>
  get_tokens(src)
    .filter((token) => token.type === type)
    .map((token) => token.match);

describe("XML Grammar", () => {
  test("verify", () => {
    expect(verify(raw_grammar)).toEqual([]);
  });

  it("has no look-aheads, so no look-ahead can read past where a state reads", () => {
    expect(Object.values(raw_grammar.states).filter((state) => state.mode === "probe")).toEqual([]);
  });

  it("has an output for every fixture", () => {
    expect(output_files.map(([name]) => name)).toEqual(
      input_files.map(([name]) => name.replace(".xml", ".output.js")),
    );
  });

  for (let i = 0; i < input_files.length; i++) {
    const test_name = input_files[i][0].replace(".xml", "");
    it(`should tokenize ${test_name}`, () => {
      expect(get_tokens(input_files[i][1])).toEqual(output_files[i][1]);
    });
  }
});

describe("names", () => {
  it("splits a prefixed element name into namespace, colon and local name", () => {
    expect(raw("<a:b></a:b>")).toEqual([
      ["punctuation", "<"],
      ["namespace", "a"],
      ["punctuation", ":"],
      ["tag_name", "b"],
      ["punctuation", ">"],
      ["punctuation", "</"],
      ["namespace", "a"],
      ["punctuation", ":"],
      ["tag_name", "b"],
      ["punctuation", ">"],
    ]);
  });

  it("splits prefixed attribute names, xmlns declarations included", () => {
    const src = '<a xmlns:x="u" x:y="v" z="w"/>';
    expect(of_type(src, "namespace")).toEqual(["xmlns", "x"]);
    expect(of_type(src, "attr_name")).toEqual(["x", "y", "z"]);
  });

  it("keeps a name with no colon whole, at the end of the input too", () => {
    for (const src of ["<abc", "<abc ", "<abc>", "<a b", "<a bcd"]) {
      const names = [...of_type(src, "tag_name"), ...of_type(src, "attr_name")].join(" ");
      expect([src, names]).toEqual([src, src.slice(1).replace(">", "").trim()]);
      expect([src, of_type(src, "namespace")]).toEqual([src, []]);
    }
  });

  it("gives the prefix the local name's token in the grammar alone", () => {
    const raw_types = (src: string) =>
      get_tokens(src, core_tokenize(src, grammar)).map(({ type, match }) => [type, match]);
    expect(raw_types("<a:b c:d=''>")).toEqual([
      ["punctuation", "<"],
      ["tag_name", "a"],
      ["punctuation", ":"],
      ["tag_name", "b"],
      ["attr_name", "c"],
      ["punctuation", ":"],
      ["attr_name", "d"],
      ["operator", "="],
      ["string", "''"],
      ["punctuation", ">"],
    ]);
  });

  it("splits a prefix only where a colon directly follows the name", () => {
    expect(of_type("<a :b c: d e:>", "namespace")).toEqual(["c", "e"]);
    expect(of_type("<a :b c: d e:>", "attr_name")).toEqual(["b", "d"]);
    expect(of_type("<a:>", "namespace")).toEqual(["a"]);
    expect(of_type("<!DOCTYPE a:b [ <!ELEMENT c:d ANY> ]><?e:f g:h?>", "namespace")).toEqual([]);
  });

  it("reads a prefix at the end of the input", () => {
    expect(raw("<a:")).toEqual([
      ["punctuation", "<"],
      ["namespace", "a"],
      ["punctuation", ":"],
    ]);
  });

  it("reads names in letters past ASCII and past the first plane", () => {
    expect(of_type("<é:ü 𐀀:𐀁='1'>", "namespace")).toEqual(["é", "𐀀"]);
    expect(of_type("<é:ü 𐀀:𐀁='1'>", "attr_name")).toEqual(["𐀁"]);
  });

  it("does not start a name with a digit, `-` or `.`", () => {
    for (const src of ["<1a>", "<-a>", "<.a>"]) {
      expect([src, of_type(src, "tag_name")]).toEqual([src, []]);
    }
  });
});

describe("attributes", () => {
  it("reads values in both quote kinds, each holding the other", () => {
    expect(of_type(`<a b="it's" c='say "hi"'/>`, "string")).toEqual([`"it's"`, `'say "hi"'`]);
  });

  it("allows spaces around `=` and newlines and `>` in a value", () => {
    expect(of_type('<a b \n = \n "x>\ny">t', "string")).toEqual(['"x>\ny"']);
  });

  it("reads references in values", () => {
    expect(of_type('<a b="x&amp;y&#10;"/>', "entity")).toEqual(["&amp;", "&#10;"]);
  });

  it("ends an unclosed value at the next `<`, which starts the next tag", () => {
    expect(raw('<a b="c\n<d/>')).toEqual([
      ["punctuation", "<"],
      ["tag_name", "a"],
      ["attr_name", "b"],
      ["operator", "="],
      ["string", '"c\n'],
      ["punctuation", "<"],
      ["tag_name", "d"],
      ["punctuation", "/>"],
    ]);
  });

  it("ends an unclosed tag at the next `<`", () => {
    expect(of_type("<a b='c'\n<d>e</d>", "tag_name")).toEqual(["a", "d", "d"]);
  });
});

describe("references", () => {
  it("reads named, decimal and hexadecimal references", () => {
    expect(of_type("&lt;&#10;&#x1F;&a.b-c:d;", "entity")).toEqual([
      "&lt;",
      "&#10;",
      "&#x1F;",
      "&a.b-c:d;",
    ]);
  });

  it("ends a reference with no `;` at the first character not in a name", () => {
    expect(of_type("a &amp b & c &#1x2 d", "entity")).toEqual(["&amp", "&", "&#1x2"]);
  });

  it("reads parameter entity references in the internal subset and in entity values", () => {
    const src = '<!DOCTYPE a [ <!ENTITY % e "x%f;&g;"> %e; <!ELEMENT a %h;> ]>';
    expect(of_type(src, "entity")).toEqual(["e", "%f;", "&g;", "%e;", "%h;"]);
  });
});

describe("comments, CDATA and processing instructions", () => {
  it("reads a comment that holds markup, quotes and `--`", () => {
    expect(of_type("<!-- <a b='c'> -- & -->d", "comment").join("")).toBe("<!-- <a b='c'> -- & -->");
  });

  it("does not end a comment at the `-->` that overlaps its opener", () => {
    expect(of_type("<!-->a-->b", "comment").join("")).toBe("<!-->a-->");
    expect(of_type("<!--->a-->b", "comment").join("")).toBe("<!--->a-->");
  });

  it("reads markup in CDATA as text, to the first `]]>`", () => {
    expect(raw("<![CDATA[<a>]]]]>")).toEqual([
      ["punctuation", "<![CDATA["],
      ["string", "<a>]]"],
      ["punctuation", "]]>"],
    ]);
  });

  it("reads the XML declaration's pseudo-attributes", () => {
    expect(raw("<?xml version=\"1.0\" encoding='UTF-8'?>")).toEqual([
      ["punctuation", "<?"],
      ["tag_name", "xml"],
      ["attr_name", "version"],
      ["operator", "="],
      ["string", '"1.0"'],
      ["attr_name", "encoding"],
      ["operator", "="],
      ["string", "'UTF-8'"],
      ["punctuation", "?>"],
    ]);
  });

  it("ends an unclosed string in a processing instruction at `?>`", () => {
    expect(raw("<?a 'b?><c/>").slice(-4)).toEqual([
      ["string", "'b"],
      ["punctuation", "?><"],
      ["tag_name", "c"],
      ["punctuation", "/>"],
    ]);
  });

  it("reads a `>` or `<` inside a processing instruction as its own", () => {
    expect(of_type("<?a b > <c ?>d", "tag_name")).toEqual(["a"]);
  });
});

describe("DOCTYPE", () => {
  it("reads an external ID", () => {
    expect(raw("<!DOCTYPE a PUBLIC \"-//X//Y//EN\" 'b.dtd'>")).toEqual([
      ["doctype", "<!DOCTYPE"],
      ["tag_name", "a"],
      ["keyword", "PUBLIC"],
      ["string", '"-//X//Y//EN"'],
      ["string", "'b.dtd'"],
      ["punctuation", ">"],
    ]);
  });

  it("reads `&` in a system literal as text", () => {
    expect(of_type('<!DOCTYPE a SYSTEM "x?a=1&b=2">', "entity")).toEqual([]);
    expect(of_type('<!DOCTYPE a [ <!ENTITY e SYSTEM "x?a&b"> ]>', "entity")).toEqual(["e"]);
  });

  it("reads keywords only as whole words", () => {
    expect(of_type("<!DOCTYPE PUBLICATION SYSTEMS>", "keyword")).toEqual([]);
    expect(of_type("<!DOCTYPE a [ <!ELEMENT EMPTYish ANY> ]>", "keyword")).toEqual([
      "ELEMENT",
      "ANY",
    ]);
  });

  it("reads every attribute type and default", () => {
    const types = "CDATA ID IDREF IDREFS ENTITY ENTITIES NMTOKEN NMTOKENS";
    const src = `<!DOCTYPE a [ <!ATTLIST a ${types
      .split(" ")
      .map((type, i) => `n${i} ${type} #IMPLIED`)
      .join(" ")} m NOTATION (x) #REQUIRED o (y) #FIXED "y"> ]>`;
    expect(of_type(src, "type")).toEqual([...types.split(" "), "NOTATION"]);
    expect(of_type(src, "keyword").filter((k) => k.startsWith("#"))).toEqual([
      ...types.split(" ").map(() => "#IMPLIED"),
      "#REQUIRED",
      "#FIXED",
    ]);
  });

  it("reads markup in an entity value as the value", () => {
    expect(of_type("<!DOCTYPE a [ <!ENTITY b \"<c d='e'>]>\"> ]><f/>", "tag_name")).toEqual([
      "a",
      "f",
    ]);
  });

  it("ends an unclosed subset at a `<` that starts no declaration", () => {
    expect(of_type("<!DOCTYPE a [ <!ENTITY b 'c'>\n<d>e</d>", "tag_name")).toEqual(["a", "d", "d"]);
  });

  it("ends an unclosed declaration at `]` or `<`", () => {
    expect(raw("<!DOCTYPE a [ <!ELEMENT b (c ]>").slice(-1)).toEqual([["punctuation", "]>"]]);
    expect(of_type("<!DOCTYPE a [ <!ATTLIST b c (d <!ELEMENT e ANY> ]>", "keyword")).toEqual([
      "ATTLIST",
      "ELEMENT",
      "ANY",
    ]);
  });

  it("ends an unclosed DOCTYPE at `<`", () => {
    expect(of_type('<!DOCTYPE a SYSTEM "b"\n<c/>', "tag_name")).toEqual(["a", "c"]);
  });

  it("reads a lowercase doctype as an error, as the parser does", () => {
    expect(of_type("<!doctype a><b/>", "doctype")).toEqual([]);
    expect(of_type("<!doctype a><b/>", "tag_name")).toEqual(["b"]);
  });
});

describe("text", () => {
  it("reads `<` before no name as an error and goes on with the text", () => {
    expect(raw("a < b <1 <<c/>")).toEqual([
      ["punctuation", "<"],
      ["punctuation", "<"],
      ["punctuation", "<<"],
      ["tag_name", "c"],
      ["punctuation", "/>"],
    ]);
  });

  it("reads `>` and `]]>` in text as text", () => {
    expect(raw("a > b ]]> c")).toEqual([]);
  });
});

describe("stack balance", () => {
  const tail = '\n<a:b c="d &amp; e">f &lt; g<![CDATA[h]]><!-- i --><?j k="l"?></a:b>';
  const after = (head: string) => {
    const tokens = get_tokens(head + tail);
    return tokens
      .filter((token) => token.start >= head.length)
      .map(({ type, start, end }) => [type, start - head.length, end - head.length]);
  };
  const alone = after("");

  const units: Record<string, string> = {
    elements: "<a><b/></a>",
    open_elements: "<a>",
    attributes: "<a b=\"c\" d:e='f'>",
    references: "&amp;&#10;&#x1F;",
    references_in_values: '<a b="&amp;&lt;"/>',
    comments: "<!-- a -->",
    cdata: "<![CDATA[a]]>",
    instructions: '<?a b="c"?>',
    doctypes: '<!DOCTYPE a [ <!ENTITY % b "c&d;"> <!ATTLIST e f (g|h) "g"> %b; ]>',
    declarations_in_one_subset: '<!DOCTYPE a [ <!ELEMENT b (c|d)*> <!ENTITY e "f"> ]>',
  };
  for (const [name, unit] of Object.entries(units)) {
    it(`reads a tail after 300 ${name.replace(/_/g, " ")} as alone`, () => {
      expect(after(unit.repeat(300))).toEqual(alone);
    });
  }

  it("reads a tail after one subset of 300 declarations as alone", () => {
    const head = `<!DOCTYPE a [ ${'<!ENTITY % b "c%d;"> <!ATTLIST e f (g|h) "&i;"> %b; '.repeat(300)}]>`;
    expect(after(head)).toEqual(alone);
  });
});
