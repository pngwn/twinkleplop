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
  .filter((file) => file.endsWith(".php"))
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

// the text of each run of touching tokens of `type`
const of_type = (src: string, type: string) => {
  const runs: string[] = [];
  let end = -1;
  for (const token of get_tokens(src)) {
    if (token.type !== type) continue;
    if (token.start === end) runs[runs.length - 1] += token.match;
    else runs.push(token.match);
    end = token.end;
  }
  return runs;
};

// the type of the token that holds the first character of the first `text` in `src`
const type_at = (src: string, text: string) => {
  const at = src.indexOf(text);
  return get_tokens(src).find((token) => token.start <= at && at < token.end)?.type;
};

describe("PHP Grammar", () => {
  test("verify", () => {
    expect(verify(raw_grammar)).toEqual([]);
  });

  // every character tries each pattern in its bucket in turn, so a word
  // spelled in every case (2^n patterns) makes each name slow to read
  it("tries at most 64 patterns at any one character", () => {
    let largest = 0;
    for (const buckets of grammar.patterns_by_state) {
      for (const bucket of buckets ?? []) largest = Math.max(largest, bucket?.length ?? 0);
    }
    expect(largest).toBeLessThanOrEqual(64);
  });

  it("has an output for every fixture", () => {
    expect(output_files.map(([name]) => name)).toEqual(
      input_files.map(([name]) => name.replace(".php", ".output.js")),
    );
  });

  for (let i = 0; i < input_files.length; i++) {
    const test_name = input_files[i][0].replace(".php", "");
    it(`should tokenize ${test_name}`, () => {
      expect(get_tokens(input_files[i][1])).toEqual(output_files[i][1]);
    });
  }
});

describe("blocks", () => {
  it("reads text before the first block as HTML", () => {
    expect(raw("<b>x</b><?php $a ?>")).toEqual([
      ["punctuation", "<"],
      ["tag_name", "b"],
      ["punctuation", ">"],
      ["punctuation", "</"],
      ["tag_name", "b"],
      ["punctuation", ">"],
      ["keyword", "<?php"],
      ["variable", "$a"],
      ["keyword", "?>"],
    ]);
  });

  it("opens a block with <?php in any case, <?= and <? before a space", () => {
    for (const open of ["<?php ", "<?PHP ", "<?Php\n", "<?= ", "<? ", "<?\t"]) {
      expect([open, of_type(`${open}$a ?>`, "variable")]).toEqual([open, ["$a"]]);
    }
  });

  it("leaves <?xml, <?phpx and a bare <? as HTML text", () => {
    for (const text of ['<?xml version="1.0"?>', "<?phpx $a", "<?$a"]) {
      expect([text, of_type(text, "variable")]).toEqual([text, []]);
    }
  });

  it("reads a file that opens <?php and never closes as PHP to the end", () => {
    const src = "<?php\n$a = 1;\n<b>\n$c;";
    expect(of_type(src, "variable")).toEqual(["$a", "$c"]);
    expect(of_type(src, "tag_name")).toEqual([]);
  });

  it("goes on with the HTML state a block opened in", () => {
    const src = '<a href="<?= $url ?>" title="t">x</a>';
    expect(of_type(src, "string")).toEqual(['"', '"', '"t"']);
    expect(of_type(src, "attr_name")).toEqual(["href", "title"]);
  });

  it("opens a block inside a tag, a comment, a script and a style", () => {
    const src = [
      "<input <?php echo $checked ?>>",
      "<!-- <?php $comment ?> -->",
      "<script>const a = <?= $json ?>;</script>",
      "<style>a { color: <?= $color ?>; }</style>",
    ].join("\n");
    expect(of_type(src, "variable")).toEqual(["$checked", "$comment", "$json", "$color"]);
    expect(of_type(src, "comment")).toEqual(["<!-- ", " -->"]);
  });

  it("ends a line comment at ?>", () => {
    expect(raw("<?php // a ?> <b>")).toEqual([
      ["keyword", "<?php"],
      ["comment", "// a "],
      ["keyword", "?>"],
      ["punctuation", "<"],
      ["tag_name", "b"],
      ["punctuation", ">"],
    ]);
    expect(of_type("<?php # a ?><b>", "tag_name")).toEqual(["b"]);
  });

  it("does not end a block comment or a string at ?>", () => {
    expect(of_type("<?php /* ?> */ $a", "variable")).toEqual(["$a"]);
    expect(of_type("<?php '?>' . \"?>\"; $a", "variable")).toEqual(["$a"]);
  });

  it("reads the text after __halt_compiler(); as plain", () => {
    const src = "<?php __halt_compiler(); <?php $a; ?> 'x";
    expect(raw(src)).toEqual([
      ["keyword", "<?php"],
      ["keyword", "__halt_compiler"],
      ["punctuation", "();"],
    ]);
    expect(raw("<?php __HALT_COMPILER() ?> $a")).toEqual([
      ["keyword", "<?php"],
      ["keyword", "__HALT_COMPILER"],
      ["punctuation", "()"],
      ["keyword", "?>"],
    ]);
  });
});

// a PHP block inside a script's string, a style's comment or an attribute:
// the code after the block reads as it would with plain text in the block's
// place. The tokens from the end of the first block on, against the same
// input with that block swapped for `x`s
const after_block = (src: string) => {
  const open = src.indexOf("<?");
  const close = src.indexOf("?>", open) + 2;
  const swapped = src.slice(0, open) + "x".repeat(close - open) + src.slice(close);
  const from_close = (text: string) =>
    get_tokens(text)
      .filter((token) => token.end > close)
      .map(({ type, start, end }) => [type, text.slice(Math.max(start, close), end)]);
  return [from_close(src), from_close(swapped)];
};

describe("blocks inside embedded code", () => {
  const cases: Record<string, string> = {
    script_double_quoted: '<script>\nvar url = "<?= $u ?>";\nfoo();\nvar b = 2;\n</script>',
    script_single_quoted: "<script>\nvar url = '<?= $u ?>';\nfoo();\n</script>",
    script_template: "<script>\nvar t = `a ${b} <?= $u ?>`;\nfoo();\n</script>",
    script_block_comment: "<script>\n/* <?= $u ?> */ foo();\n</script>",
    script_line_comment: "<script>\n// a <?php\n$u\n?> b();\nfoo();\n</script>",
    script_regex: "<script>\nvar r = /a<?= $u ?>/g;\nfoo();\n</script>",
    script_quote_in_the_block: '<script>\nvar s = "<?= "\\"" ?>";\nfoo();\n</script>',
    style_string: '<style>\na { content: "<?= $u ?>"; }\nb { color: red }\n</style>',
    style_comment: "<style>\n/* <?= $u ?> */ b { color: red }\n</style>",
    style_url: "<style>\na { background: url(<?= $u ?>); }\nb { color: red }\n</style>",
    attribute_double_quoted: '<p title="<?= $u ?>" class="d">e</p>',
    attribute_single_quoted: "<p title='<?= $u ?>' class=\"d\">e</p>",
    html_comment: '<!-- <?= $u ?> --><p class="d">e</p>',
  };
  for (const [kind, src] of Object.entries(cases)) {
    it(`reads the code after a block in a ${kind.replace(/_/g, " ")} as after plain text`, () => {
      const [found, plain] = after_block(src);
      expect(found).toEqual(plain);
    });
  }

  it("keeps the code next to a block apart from it", () => {
    const src = "<script><?php if ($a): ?>var a = 1;<?php endif; ?></script>";
    expect(type_at(src, "var")).toBe("keyword");
    expect(of_type(src, "variable")).toEqual(["$a"]);
  });
});

describe("code", () => {
  it("reads variables and variable variables", () => {
    expect(of_type("<?php $a; $$b; $_c1; $é", "variable")).toEqual(["$a", "$$b", "$_c1", "$é"]);
  });

  it("reads numbers in every base, with separators and exponents", () => {
    const src =
      "<?php 0 42 1_000 0x1F 0XAB_CD 0b101 0B1_0 0o17 0O7_7 0755 1.5 .5 1. 1e3 2.5E-3 1_0.0_1";
    const numbers = get_tokens(src).filter((token) => token.type === "number");
    const spans = new Set<number>();
    for (const token of numbers) for (let k = token.start; k < token.end; k++) spans.add(k);
    for (const word of src.slice(6).split(" ")) {
      const at = src.indexOf(" " + word) + 1;
      for (let k = at; k < at + word.length; k++)
        expect([word, spans.has(k)]).toEqual([word, true]);
    }
  });

  it("reads a number with separators and an exponent as one token", () => {
    const src = "<?php 1_000.5e-3 0x1_F 0b1_1 0o7_7 07_7 .5E+3";
    expect(raw(src).slice(1)).toEqual(
      src
        .slice(6)
        .split(" ")
        .map((word) => ["number", word]),
    );
  });

  it("ends a number where PHP does, also at the end of the input", () => {
    expect(of_type("<?php 1e; 1_; 1__2; 1e+; 0x_1;", "number")).toEqual(["1", "1", "1", "1", "0"]);
    for (const end of ["1_", "1e", "1e-", "0x1_"]) {
      expect(raw(`<?php ${end}`).slice(-1)).not.toEqual([["number", end]]);
    }
  });

  it("ends a number where PHP does", () => {
    expect(of_type("<?php 1e; 1_; 0x; 0b2;", "number")).toEqual(["1", "1", "0", "0"]);
  });

  it("reads casts with spaces inside the parentheses", () => {
    for (const cast of ["(int)", "( string )", "(\tbool)", "(INTEGER)", "(Double)", "(unset)"]) {
      const word = cast.replace(/[()\s]/g, "");
      expect([cast, of_type(`<?php ${cast} $a`, "type")]).toEqual([cast, [word]]);
    }
    expect(of_type("<?php (integer $a) (foo) (int", "type")).toEqual(["int"]);
  });

  it("names the declared function, class, interface, trait and enum", () => {
    const src = "<?php function &f() {} class C {} interface I {} trait T {} enum E: int {}";
    expect(of_type(src, "function")).toEqual(["f"]);
    expect(of_type(src, "class_name")).toEqual(["C", "I", "T", "E"]);
  });

  it("reads anonymous classes and functions", () => {
    expect(
      of_type("<?php new class {}; new readonly class {}; function () {};", "keyword"),
    ).toEqual(["<?php", "new", "class", "new", "readonly", "class", "function"]);
  });

  it("reads members after ->, ?-> and ::", () => {
    const src = "<?php $a->b; $a?->c(); A::D; A::e(); A::$f; A::class; $a->class;";
    expect(of_type(src, "property")).toEqual(["b", "class"]);
    expect(of_type(src, "function")).toEqual(["c", "e"]);
    expect(of_type(src, "constant")).toEqual(["D"]);
    expect(of_type(src, "variable")).toEqual(["$a", "$a", "$f", "$a"]);
    expect(type_at(src, "class;")).toBe("keyword");
  });

  it("reads named arguments, not ternaries, case labels or ::", () => {
    const src = "<?php f(a: 1, array: 2, b::c); $x ? y : z; switch (1) { case K: }";
    expect(of_type(src, "parameter")).toEqual(["a", "array"]);
  });

  it("reads namespaces and qualified names", () => {
    const src = "<?php namespace A\\B; use C\\D\\Ef; new \\F\\Gh(); namespace\\h();";
    expect(of_type(src, "namespace")).toEqual(["A", "B", "C", "D", "F"]);
    expect(of_type(src, "class_name")).toEqual(["Ef", "Gh"]);
    expect(of_type(src, "function")).toEqual(["h"]);
  });

  it("reads PHP 8 syntax", () => {
    const src =
      "<?php enum S: string { case A = 'a'; } readonly class P {} $f = fn(?int $x): int|string => match ($x) { null => 0, default => 1 }; (A&B)|null; yield from g();";
    for (const word of ["enum", "readonly", "fn", "match", "default", "yield", "from"]) {
      expect([word, type_at(src, word)]).toEqual([word, "keyword"]);
    }
    expect(of_type(src, "type")).toEqual(["string", "int", "int", "string"]);
  });

  it("reads keywords, types, booleans, null and magic constants in any case", () => {
    const src = "<?php if TRUE AND NULL Or IF ECHO Function f() {} New Foo; Array(1); __Line__";
    expect(of_type(src, "keyword")).toEqual([
      "<?php",
      "if",
      "AND",
      "Or",
      "IF",
      "ECHO",
      "Function",
      "New",
      "Array",
    ]);
    expect(of_type("<?php TRUE False true tRuE", "boolean")).toEqual([
      "TRUE",
      "False",
      "true",
      "tRuE",
    ]);
    expect(of_type(src, "constant")).toEqual(["NULL", "__Line__"]);
    expect(of_type("<?php function f(Int $a): VOID {}", "type")).toEqual(["Int", "VOID"]);
    expect(of_type(src, "function")).toEqual(["f"]);
    expect(of_type(src, "class_name")).toEqual(["Foo"]);
  });

  it("keeps a member or named argument spelled like a keyword in upper case", () => {
    const src = "<?php $a->Echo; A::Print; f(Array: 1);";
    expect(type_at(src, "Echo")).toBe("property");
    expect(type_at(src, "Print")).toBe("constant");
    expect(type_at(src, "Array")).toBe("parameter");
  });

  // [code, word in it]: the word is a name in any case
  const NAMES_LIKE_KEYWORDS: [string, string][] = [
    ["use App\\Enum\\Status;", "Enum"],
    ["$x = Enum::A;", "Enum"],
    ["function f(): Enum {}", "Enum"],
    ["use App\\Http\\Resources\\Print;", "Print"],
    ["Foo\\Default\\Bar::class;", "Default"],
    ["namespace App\\Mixed;", "Mixed"],
    ["use App\\Enum;", "Enum"],
    ["Enum::from('a');", "Enum"],
    ["function f(Enum $e) {}", "Enum"],
    ["$a instanceof Enum;", "Enum"],
    ["new \\List\\Item();", "List"],
    ["use Mixed\\Foo;", "Mixed"],
    ["namespace Enum;", "Enum"],
    ["\\Exit\\run();", "Exit"],
    ["class A extends Base implements Enum {}", "Enum"],
    ["use Print;", "Print"],
    ["$a = Print::X;", "Print"],
  ];

  it.each(NAMES_LIKE_KEYWORDS)("reads %s with its name %s as a name in any case", (code, word) => {
    for (const spelling of [word, word.toLowerCase(), word.toUpperCase()]) {
      const src = "<?php " + code.replace(word, spelling);
      const type = type_at(src, spelling);
      expect([src, type === "keyword" || type === "type"]).toEqual([src, false]);
    }
  });

  // [code, word in it, its token]: the word keeps its meaning in any case
  const KEYWORDS_LIKE_NAMES: [string, string, string][] = [
    ["Static::f();", "Static", "keyword"],
    ["Self::X;", "Self", "keyword"],
    ["Parent::f();", "Parent", "keyword"],
    ["use Function a\\b;", "Function", "keyword"],
    ["use Const A\\B;", "Const", "keyword"],
    ["Enum Suit: string {}", "Enum", "keyword"],
    ["Enum /*c*/ Suit {}", "Enum", "keyword"],
    ["Enum//c\nSuit {}", "Enum", "keyword"],
    ["Enum # c\nSuit {}", "Enum", "keyword"],
    ["Enum /* a */ /* b */ Suit {}", "Enum", "keyword"],
    ["Namespace\\f();", "Namespace", "keyword"],
    ["function f(): Mixed {}", "Mixed", "type"],
    ["new Static;", "Static", "keyword"],
    ["$a = Array(1);", "Array", "keyword"],
    ["Echo $a;", "Echo", "keyword"],
    ["$a::Class::$b;", "Class", "keyword"],
  ];

  it.each(KEYWORDS_LIKE_NAMES)("reads %s with %s as a %s in any case", (code, word, token) => {
    for (const spelling of [word, word.toLowerCase(), word.toUpperCase()]) {
      const src = "<?php " + code.replace(word, spelling);
      expect([src, type_at(src, spelling)]).toEqual([src, token]);
    }
  });

  it("reads the name after enum and a comment as the declared name", () => {
    for (const src of [
      "<?php enum /*c*/ suit {}",
      "<?php enum//c\nsuit {}",
      "<?php enum # c\nsuit {}",
    ]) {
      expect([src, type_at(src, "suit")]).toEqual([src, "class_name"]);
    }
  });

  it("reads enum before a comment and extends, or before #[, as a name", () => {
    for (const src of ["<?php enum /*c*/ extends", "<?php enum #[A]"]) {
      expect([src, type_at(src, "enum")]).toEqual([src, "identifier"]);
    }
  });

  it("lowers only ascii letters to find a keyword", () => {
    // U+212A KELVIN SIGN lowers to `k` outside ascii
    const src = "<?php BREAK;";
    expect(type_at(src, "BREA")).not.toBe("keyword");
  });

  it("reads attributes, with names after each top-level comma", () => {
    const src = "<?php #[A, B\\C(d: [1, 2], e: f(1, 2)), G] function h() {}";
    expect(of_type(src, "decorator")).toEqual(["A", "B", "C", "G"]);
    expect(of_type(src, "function")).toEqual(["f", "h"]);
  });

  it("ends an unclosed attribute at the end of the statement", () => {
    expect(of_type("<?php #[A(1; $b = 2; ?><i>", "tag_name")).toEqual(["i"]);
    expect(of_type("<?php #[A\nfunction f() {}", "keyword")).toEqual(["<?php", "function"]);
  });

  it("reads comments, a # comment and a #[ attribute apart", () => {
    const src = "<?php // a\n# b\n/* c */ /** d */ #[E]";
    expect(of_type(src, "comment")).toEqual(["// a", "# b", "/* c */", "/** d */"]);
    expect(of_type(src, "decorator")).toEqual(["E"]);
  });
});

describe("strings", () => {
  it("reads only \\\\ and \\' as escapes in single quotes", () => {
    expect(of_type("<?php 'a\\'b\\\\c\\n'", "string_escape")).toEqual(["\\'", "\\\\"]);
  });

  it("reads every escape of double quotes", () => {
    const src = '<?php "\\n\\t\\r\\v\\e\\f\\\\\\$\\"\\0\\12\\777\\x4\\xFf\\u{1F600}\\q\\x\\u"';
    expect(of_type(src, "string_escape").join("")).toBe(
      '\\n\\t\\r\\v\\e\\f\\\\\\$\\"\\0\\12\\777\\x4\\xFf\\u{1F600}',
    );
  });

  it('reads \\` but not \\" as an escape in backticks', () => {
    expect(of_type('<?php `a\\`b\\"`', "string_escape")).toEqual(["\\`"]);
  });

  it("reads simple interpolation one level deep", () => {
    const src = '<?php "$a $b[0] $c[-1] $d[k] $e[$f] $g->h->i $j?->k $l-> $ m"';
    expect(of_type(src, "variable")).toEqual([
      "$a",
      "$b",
      "$c",
      "$d",
      "$e",
      "$f",
      "$g",
      "$j",
      "$l",
    ]);
    expect(of_type(src, "property")).toEqual(["h", "k"]);
    expect(of_type(src, "number")).toEqual(["0", "1"]);
  });

  it("reads the { of \\{ as text", () => {
    const src = '<?php "\\{$g} {$h}"';
    expect(of_type(src, "punctuation")).toEqual(["{", "}"]);
    expect(type_at(src, "{$g")).toBe("string");
    expect(of_type(src, "variable")).toEqual(["$g", "$h"]);
  });

  it("reads {$ } and ${ } as code up to their brace", () => {
    const src = '<?php "{$a->b("}")} ${c} ${d . "e"} {not code} {$f[g()]}" . $h';
    expect(of_type(src, "variable")).toEqual(["$a", "c", "$f", "$h"]);
    expect(of_type(src, "function")).toEqual(["b", "g"]);
    expect(type_at(src, "{not")).toBe("string");
    expect(type_at(src, "d .")).toBe("identifier");
  });

  it("reads strings across lines and b prefixes", () => {
    expect(of_type("<?php b'a' . B\"b\n$c\";", "variable")).toEqual(["$c"]);
    expect(of_type("<?php 'a\nb' . $c", "variable")).toEqual(["$c"]);
  });
});

describe("heredocs", () => {
  const after = "\n$after = f();";

  it("ends a body at its own label, indented or not", () => {
    for (const [open, close] of [
      ["<<<EOT", "EOT"],
      ['<<<"EOT"', "    EOT"],
      ["<<<'EOT'", "\tEOT"],
      ["<<<  EOT", "EOT"],
    ]) {
      const src = `<?php $a = ${open}\nx\n  SELECT;\n  EOTX\n${close};${after}`;
      expect([open, of_type(src, "variable")]).toEqual([open, ["$a", "$after"]]);
      expect([open, of_type(src, "function")]).toEqual([open, ["f"]]);
    }
  });

  it("ends a body at a label followed by any character that is not a name", () => {
    for (const tail of [";", ",", ")", " . 'x';", "->b;", "\n;", ""]) {
      const src = `<?php $a = <<<A\nbody\nA${tail}${after}`;
      expect([tail, of_type(src, "variable")]).toEqual([tail, ["$a", "$after"]]);
    }
  });

  it("interpolates heredocs and not nowdocs", () => {
    const body = "\n$x {$y} \\n\nEOT;";
    expect(of_type(`<?php <<<EOT${body}`, "variable")).toEqual(["$x", "$y"]);
    expect(of_type(`<?php <<<"EOT"${body}`, "string_escape")).toEqual(["\\n"]);
    expect(of_type(`<?php <<<'EOT'${body}`, "variable")).toEqual([]);
  });

  it("reads several heredocs on one line, one after another", () => {
    const src = `<?php f(<<<A\n a\n A, <<<B\n b\n B);${after}`;
    expect(of_type(src, "variable")).toEqual(["$after"]);
  });

  it("reads a body with no closing label to the end", () => {
    const src = "<?php $a = <<<EOT\nbody $b\n  EOTX;\n?>\n<p>";
    expect(of_type(src, "variable")).toEqual(["$a", "$b"]);
    expect(of_type(src, "tag_name")).toEqual([]);
  });

  it("reads <<< with no label or line break as operators", () => {
    expect(of_type("<?php $a <<<B; $c <<< 'd' . 'e';", "operator")).toEqual(["<<<", "<<<", "."]);
  });

  it("takes a guess at the end in the bare grammar", () => {
    const src = "<?php <<<A\nB;\nA;";
    const kinds = get_tokens(src, core_tokenize(src, grammar)).map(({ type }) => type);
    expect(kinds).toContain("heredoc_open");
    expect(kinds).toContain("heredoc_close");
  });

  it("reads each of 300 heredocs whose bodies hold a false end", () => {
    const unit = "$a = <<<END\nSTOP;\nEND;\n";
    const src = `<?php\n${unit.repeat(300)}$last = 1;`;
    const variables = of_type(src, "variable");
    expect(variables.length).toBe(301);
    expect(variables.at(-1)).toBe("$last");
  });
});

describe("stack balance", () => {
  it("reads the tail after 300 of every nesting construct", () => {
    const units = [
      '"{$a["b"]}"',
      '"${a}"',
      '"$a->b $c[0]"',
      "#[A(B(1), [2])]",
      "(int) $a",
      "1.5e3 ",
      "<<<A\nA;\n",
      "f(a: 1);",
    ];
    for (const unit of units) {
      const src = `<?php ${unit.repeat(300)} ?><i>`;
      expect([unit, of_type(src, "tag_name")]).toEqual([unit, ["i"]]);
    }
  });

  it("reads the tail after 300 blocks in HTML states", () => {
    for (const unit of ['<a b="<?= 1 ?>">', "<!-- <?php 1 ?> -->", "<script><?= 1 ?></script>"]) {
      const src = `${unit.repeat(300)}<i>`;
      expect([unit, of_type(src, "tag_name").at(-1)]).toEqual([unit, "i"]);
    }
  });
});
