// Astro component grammar.
//
// The grammar follows the tokenizer in @astrojs/compiler, so frontmatter, a
// tag, an attribute, an expression or a comment starts and ends where the
// compiler starts and ends it. Frontmatter, scripts, styles and expressions
// come out as raw tokens that the reclassifiers hand to the TypeScript, CSS
// and JSON grammars.
//
// Top level:
//   - `---` frontmatter fences. The body up to the next `---` that is not in
//     a string, comment or regex is raw_front_matter (TypeScript). A fence
//     with no end runs to the end of the input, as in the compiler.
//   - the template: HTML with `{ }` expressions. Text before the first tag
//     or fence is read the way the compiler reads frontmatter, so a `---` in
//     it opens a fence unless it is in a string or comment.
//
// Expressions:
//   - `{ }` in text is raw_astro_expression, read the way the compiler reads
//     it: strings, template literals, comments, regexes and nested braces are
//     skipped, so a `}` in them does not end the expression.
//   - markup inside an expression (`{items.map((i) => <li>{i}</li>)}`): a `<`
//     before a letter starts a tag, `<>` a fragment. The element's content
//     is markup up to its end tag, then the expression goes on. Elements nest
//     on the state stack; void elements (`<br>`), self-closing tags and end
//     tags with no element open do not nest.
//   - a `<` before a space or digit is the operator. Before anything else
//     (`<=`, `<<`) it is a `<` the compiler reads as text, and the rest up to
//     the next brace or `<` is read as text too, strings and all.
//   - after markup that leaves no element open (a comment, a stray end tag,
//     `<=`), a `{` in the code starts an expression of its own, as in the
//     compiler, up to the next tag.
//   - a tag with no `>` anywhere after it is text, as in the compiler.
//
// Tags:
//   - names up to a space, `/` or `>`; a `.` in a name is punctuation
//     (`<Foo.Bar>`).
//   - attributes: names (a `:` in one is punctuation, so `client:load`,
//     `set:html` and `class:list` read as name, `:`, name), quoted and bare
//     values, template literal values, `{ }` values, `{prop}` shorthands and
//     `{...props}` spreads. Attribute expressions do not hold markup, as in
//     the compiler, but template literals with `${ }` nest.
//   - a quoted value with no closing quote ends at the first space, `/` or
//     `>`, and the rest of the input is plain text, as the compiler reads it.
//   - `<script>` and `<style>` bodies are raw_script and raw_style up to their
//     end tag, in any case. `<title>` and `<textarea>` are text with
//     expressions. `<iframe>`, `<noembed>`, `<noframes>` and `<xmp>` are plain
//     text up to their end tag, `<plaintext>` to the end of the input. A tag
//     with `is:raw` is plain text up to the next end tag. A tag that closes
//     with `/>` has no body.
//   - comments, `<!DOCTYPE>` and other `<!` and `<?` declarations, `<>` and
//     `</>` fragments.
//
// Known limitations:
//   - an `is:raw` element ends at the first end tag inside it, whatever its
//     name, where the compiler ends it at its own name.
//   - an end tag inside an expression closes the innermost element, where the
//     compiler closes it only when its name matches an open one.
//   - a `}` in markup text inside an expression closes the elements around
//     it as well as the brace.
//   - a `</` before a character other than a letter, with no `>` after it,
//     is a bogus comment to the end of the input; the compiler reads it as
//     text. Finding out would read the rest of the input at every such `</`.
//   - a `---` inside an expression before the first tag opens frontmatter in
//     the compiler; here it is code.
//   - `{` inside `<math>` reads as an expression, and `<!--` in a script is
//     not special, where the compiler treats both differently.
//   - a backslash in a string inside an expression escapes the next
//     character; the compiler sometimes skips two.

import { enter, fallback, goto, leave, match, on, range } from "@twinkleplop/core";

import * as TOKENS from "@twinkleplop/core/tokens";
import { define_grammar } from "@twinkleplop/core/compile";
import type { GrammarRule, GrammarState } from "@twinkleplop/core";

export const raw_astro_expression = "raw_astro_expression";
const RAW = raw_astro_expression;

// the compiler's whitespace in markup
const WS = [" ", "\t", "\n", "\r", "\f"];
// what ends a tag name
const END_NAME = [...WS, "/", ">"];
// what ends the name in a raw text end tag
const END_RAW = [...WS, "/", ">"];

const ALPHA = range([
  ["a", "z"],
  ["A", "Z"],
]);
const DIGIT = range([["0", "9"]]);

// elements the compiler reads as void, whatever follows
const VOID = [
  ...["area", "base", "br", "col", "command", "embed", "hr", "img", "input", "keygen", "link"],
  ...["meta", "param", "source", "track", "wbr"],
];
// elements whose body is plain text up to their end tag
const PLAIN = ["iframe", "noembed", "noframes", "xmp"];
// names that pick a tag's kind, compared case-sensitively as the compiler does
const SPECIAL = [...VOID, ...PLAIN, "script", "style", "title", "textarea", "plaintext"];

// the compiler compares end tags with each letter in either case
const ascii_cases = (word: string): string[] => {
  let out = [""];
  for (const ch of word) {
    const forms = ch.toLowerCase() === ch.toUpperCase() ? [ch] : [ch, ch.toUpperCase()];
    out = out.flatMap((head) => forms.map((form) => head + form));
  }
  return out;
};

// the first state is where the input starts
const states: Record<string, GrammarState> = { template_initial: { rules: [] } };
const add = (name: string, rules: GrammarRule[], probe?: { fallback: string }) => {
  states[name] = probe ? { mode: "probe", fallback: probe.fallback, rules } : { rules };
};

// -------------------------------------------------------------------------
// skipped code: strings, comments and regexes
// -------------------------------------------------------------------------

// text with its own rules: strings, comments and regexes, as the compiler
// skips them before the first tag, in frontmatter and in expressions.
// `token` is what the text emits and `prefix` names the states. A regex ends
// before any of `regex_stops`, and `template` reads template literals to
// their closing backtick. A backslash skips the character after it
const skips = (prefix: string, token: string, regex_stops: string[], template = true) => {
  const escaped = (chars: string[]) => match(["\\\\", ...chars.map((c) => "\\" + c)], token);
  for (const [quote, kind] of [
    ["'", "sq"],
    ['"', "dq"],
  ]) {
    add(`${prefix}_${kind}`, [
      escaped([quote, "\n", "\r"]),
      match([quote, "\n", "\r"], token, leave()),
      fallback({ token }),
    ]);
  }
  if (template) {
    add(`${prefix}_tpl`, [escaped(["`"]), match("`", token, leave()), fallback({ token })]);
  }
  add(`${prefix}_line`, [
    escaped(["\n", "\r"]),
    match(["\n", "\r"], token, leave()),
    fallback({ token }),
  ]);
  add(`${prefix}_block`, [match("*/", token, leave()), fallback({ token })]);
  add(`${prefix}_regex`, [
    escaped(["/", "\n", "\r", ...regex_stops]),
    match(["/", "\n", "\r"], token, leave()),
    ...(regex_stops.length ? [on(regex_stops, leave())] : []),
    fallback({ token }),
  ]);
  return [
    match("'", token, enter(`${prefix}_sq`)),
    match('"', token, enter(`${prefix}_dq`)),
    ...(template ? [match("`", token, enter(`${prefix}_tpl`))] : []),
    match("//", token, enter(`${prefix}_line`)),
    match("/*", token, enter(`${prefix}_block`)),
    match("/", token, enter(`${prefix}_regex`)),
  ];
};

// -------------------------------------------------------------------------
// markup openers
// -------------------------------------------------------------------------

// the rules that open markup in text: declarations, end tags, fragments and
// tags. Each needs a `>` somewhere after it, or the compiler reads it as
// text. `context` is where the text is:
//   - initial: before the first tag, where a tag or end tag moves on to the
//     template
//   - template: at the top
//   - content: markup inside an expression, which an end tag leaves
//   - expression_initial: the code of an expression before the first tag,
//     where a tag or end tag moves on to the code of a plain expression
type Context = "initial" | "template" | "content" | "expression_initial";
const OPENERS: Record<
  Context,
  {
    tag: Partial<GrammarRule>;
    close: Partial<GrammarRule>;
    bogus: string;
    lt: string;
    unclosed: string;
    fragment: Partial<GrammarRule>;
    fragment_close: Partial<GrammarRule>;
  }
> = {
  initial: {
    tag: goto("template"),
    close: goto("template"),
    bogus: "initial_close_bogus",
    lt: "initial_lt",
    unclosed: "unclosed",
    fragment: {},
    fragment_close: goto("template"),
  },
  template: {
    tag: enter("tag"),
    close: enter("close"),
    bogus: "close_bogus",
    lt: "lt_text",
    unclosed: "unclosed",
    fragment: {},
    fragment_close: {},
  },
  content: {
    tag: enter("content_tag"),
    close: goto("close"),
    bogus: "close_bogus",
    lt: "lt_text",
    unclosed: "unclosed",
    fragment: enter("content"),
    fragment_close: leave(),
  },
  expression_initial: {
    tag: goto("expression_top"),
    close: goto("expression_top"),
    bogus: "close_bogus",
    lt: "expression_initial_lt",
    unclosed: "unclosed_code",
    fragment: enter("content"),
    fragment_close: goto("expression_top"),
  },
};
const openers = (context: Context): GrammarRule[] => {
  const p = `${context}_`;
  const { tag, close, bogus, lt, unclosed, fragment, fragment_close } = OPENERS[context];
  add(`${p}markup_probe`, [on(">", enter("markup"))], { fallback: unclosed });
  add(`${p}close_probe`, [on(ALPHA, goto(`${p}close_gt_probe`)), fallback(enter(bogus))], {
    fallback: bogus,
  });
  add(`${p}close_gt_probe`, [on(">", close)], { fallback: unclosed });
  add(`${p}lt_probe`, [on(ALPHA, goto(`${p}tag_gt_probe`)), fallback(enter(lt))], { fallback: lt });
  add(`${p}tag_gt_probe`, [on(">", tag)], { fallback: unclosed });
  return [
    on(["<!", "<?"], enter(`${p}markup_probe`)),
    match("</>", TOKENS.punctuation, fragment_close),
    on("</", enter(`${p}close_probe`)),
    match("<>", TOKENS.punctuation, fragment),
    on("<", enter(`${p}lt_probe`)),
  ];
};

// -------------------------------------------------------------------------
// top level and frontmatter
// -------------------------------------------------------------------------

// text the compiler skips as code, strings, comments and regexes before the
// first tag and template literals in a title, which reads as plain text
export const skipped_text = "skipped_text";

// before the first tag: `---` opens frontmatter, and code is skipped
add("template_initial", [
  match("---", TOKENS.front_matter_marker, goto("frontmatter")),
  ...openers("initial"),
  match("{", TOKENS.expression, goto("expression_initial")),
  ...skips("in", skipped_text, []),
  fallback({}),
]);

// the closing fence is three dashes; the compiler reads a longer run of
// dashes after code as code
add("frontmatter", [
  match("----", TOKENS.raw_front_matter, enter("frontmatter_dashes")),
  on("---", goto("frontmatter_end_probe")),
  ...skips("fm", TOKENS.raw_front_matter, []),
  fallback({ token: TOKENS.raw_front_matter }),
]);

add("frontmatter_dashes", [match("-", TOKENS.raw_front_matter), fallback(leave())]);
// and three dashes at the very end of the input do not close it
add("frontmatter_end_probe", [fallback(goto("frontmatter_end"))], { fallback: "frontmatter_last" });
add("frontmatter_end", [match("---", TOKENS.front_matter_marker, goto("template"))]);
add("frontmatter_last", [match("---", TOKENS.raw_front_matter, leave())]);

// -------------------------------------------------------------------------
// template text, at the top and in an expression
// -------------------------------------------------------------------------

add("template", [
  ...openers("template"),
  match("{", TOKENS.expression, enter("expression")),
  fallback({}),
]);

// markup inside an expression, the content of an element there. Its end
// tag leaves it, and a `}` goes back to the expression around it
add("content", [
  ...openers("content"),
  match("{", TOKENS.expression, enter("expression")),
  on("}", leave()),
  fallback({}),
]);

add("lt_text", [match("<", TOKENS.punctuation, leave())]);
// before the first tag, text after such a `<` is not skipped as code up to
// the next `-`, `<` or brace
add("initial_lt", [match("<", TOKENS.punctuation, goto("initial_loop"))]);
add("initial_loop", [on(["-", "<", "{", "}"], leave()), fallback({})]);
// a `</` before anything but a letter ends the first part as a tag does
add("initial_close_bogus", [match("</", TOKENS.comment, goto("template"))]);

// -------------------------------------------------------------------------
// expressions
// -------------------------------------------------------------------------

// the code of an expression. `base` is one of:
//   - expression, whose `}` ends it
//   - expression_brace, a brace nested in it, whose `}` is code
//   - expression_top, an expression before the first tag that held a tag,
//     whose `}` goes on to the template
// The compiler reads a `{` in code as the start of an expression of its own
// after markup that leaves no element open (a comment, an end tag, `<=`),
// up to the next element or self-closing tag. `flag` is that state. Markup
// that changes it is read again in the other state
const code_states = (base: string, close: GrammarRule) => {
  for (const flag of [false, true]) {
    const name = flag ? `${base}_flag` : base;
    const other = flag ? base : `${base}_flag`;
    const p = `${name}_`;
    let openers: GrammarRule[];
    if (!flag) {
      add(`${p}switch_probe`, [fallback(goto(other))], { fallback: other });
      add(
        `${p}lt_probe`,
        [
          on(ALPHA, goto(`${p}tag_gt_probe`)),
          on(LT_OPERATOR, enter("expression_lt_operator")),
          fallback(goto(other)),
        ],
        { fallback: other },
      );
      add(`${p}tag_gt_probe`, [on(">", enter("content_tag"))], { fallback: "unclosed_code" });
      openers = [
        on(["<!", "<?", "</"], enter(`${p}switch_probe`)),
        match("<>", TOKENS.punctuation, enter("content")),
        on("<", enter(`${p}lt_probe`)),
      ];
    } else {
      add(`${p}markup_probe`, [on(">", enter("markup"))], { fallback: "unclosed_code" });
      add(
        `${p}close_probe`,
        [on(ALPHA, goto(`${p}close_gt_probe`)), fallback(enter("close_bogus"))],
        {
          fallback: "close_bogus",
        },
      );
      add(`${p}close_gt_probe`, [on(">", enter("close"))], { fallback: "unclosed_code" });
      add(
        `${p}lt_probe`,
        [
          on([ALPHA, ">"], goto(other)),
          on(LT_OPERATOR, enter("expression_lt_operator")),
          fallback(enter("expression_lt")),
        ],
        { fallback: "expression_lt" },
      );
      openers = [
        on(["<!", "<?"], enter(`${p}markup_probe`)),
        match("</>", TOKENS.punctuation),
        on("</", enter(`${p}close_probe`)),
        on("<", enter(`${p}lt_probe`)),
      ];
    }
    add(name, [
      close,
      ...openers,
      flag
        ? match("{", TOKENS.expression, enter("expression"))
        : match("{", RAW, enter("expression_brace")),
      ...skips("ex", RAW, ["{", "}", "'", '"', "`"]),
      fallback({ token: RAW }),
    ]);
  }
};
// `<` before a space or digit is an operator
const LT_OPERATOR = [" ", "\t", "\n", "\v", "\f", "\r", DIGIT];
code_states("expression", match("}", TOKENS.expression, leave()));
code_states("expression_brace", match("}", RAW, leave()));
code_states("expression_top", match("}", TOKENS.expression, goto("template")));
add("expression_lt_operator", [match("<", RAW), match(LT_OPERATOR, RAW, leave())]);

// an expression before the first tag is read as the text around it is:
// strings, comments and regexes are skipped, a regex runs to its `/` or the
// line end whatever it holds, and `<` is markup or text. Its first tag moves
// it on to a plain expression at the top
const expression_initial_rules = [
  ...openers("expression_initial"),
  match("{", RAW, enter("expression_initial_brace")),
  ...skips("xi", RAW, []),
  fallback({ token: RAW }),
];
add("expression_initial", [
  match("}", TOKENS.expression, goto("template_initial")),
  ...expression_initial_rules,
]);
add("expression_initial_brace", [match("}", RAW, leave()), ...expression_initial_rules]);
add("expression_initial_lt", [match("<", RAW, goto("expression_initial_loop"))]);
add("expression_initial_loop", [
  match("{", TOKENS.expression, goto("expression_initial_nested")),
  on(["-", "<", "}"], leave()),
  fallback({ token: RAW }),
]);
// a `{` there starts an expression of its own
add("expression_initial_nested", [
  match("}", TOKENS.expression, leave()),
  ...expression_initial_rules,
]);
// a `<` before anything but a letter, space or digit: the compiler reads it
// as text, and what follows too, up to the next brace or `<`
add("expression_lt", [match("<", RAW, goto("expression_text"))]);
add("expression_text", [
  match("{", TOKENS.expression, goto("expression")),
  on(["}", "<"], leave()),
  fallback({ token: RAW }),
]);

// -------------------------------------------------------------------------
// start tags
// -------------------------------------------------------------------------

// `kind` is "" for a tag at the top, whose `>` goes back to the text, or
// "content_" for a tag in an expression, whose `>` opens its content
for (const kind of ["", "content_"]) {
  add(`${kind}tag`, [match("<", TOKENS.punctuation, goto(`${kind}tag_lt`))]);
  // a special name picks the tag's kind when a space, `/` or `>` ends it
  add(`${kind}tag_lt`, [
    on(SPECIAL, goto(`${kind}special_probe`)),
    fallback(goto(`${kind}tag_name`)),
  ]);
  add(
    `${kind}special_probe`,
    [on(END_NAME, goto("special_name")), fallback(goto(`${kind}tag_name`))],
    { fallback: `${kind}tag_name` },
  );
  add(`${kind}tag_name`, [
    on(END_NAME, goto(`${kind}attributes`)),
    match(".", TOKENS.punctuation),
    fallback({ token: TOKENS.tag_name }),
  ]);
}

add("special_name", [
  match(VOID, TOKENS.tag_name, goto("void_attributes")),
  match("script", TOKENS.tag_name, goto("script_attributes")),
  match("style", TOKENS.tag_name, goto("style_attributes")),
  match("title", TOKENS.tag_name, goto("title_attributes")),
  match("textarea", TOKENS.tag_name, goto("textarea_attributes")),
  match("plaintext", TOKENS.tag_name, goto("plaintext_attributes")),
  ...PLAIN.map((name) => match(name, TOKENS.tag_name, goto(`${name}_attributes`))),
]);

// -------------------------------------------------------------------------
// attributes, shared by every tag
// -------------------------------------------------------------------------

// a tag's attribute list. `gt` is what `>` does; `raw` is the state an
// `is:raw` attribute moves the tag to
const attributes = (name: string, gt: Partial<GrammarRule>, raw?: string) => {
  add(name, [
    on(WS),
    match("/>", TOKENS.punctuation, leave()),
    match(">", TOKENS.punctuation, gt),
    match("/", TOKENS.punctuation),
    match("{", TOKENS.expression, enter("attribute_expression")),
    ...(raw ? [on("is:raw", goto(`${name}_raw_probe`))] : []),
    fallback({ token: TOKENS.attr_name, ...enter("attr_name") }),
  ]);
  if (raw) {
    add(
      `${name}_raw_probe`,
      [on([...END_NAME, "="], goto("raw_name")), fallback(enter("attr_name"))],
      { fallback: "attr_name" },
    );
  }
};

attributes("attributes", leave(), "raw");
attributes("content_attributes", goto("content"), "raw");
attributes("void_attributes", leave());
attributes("raw_attributes", goto("raw_body"));
attributes("script_attributes", goto("script_body"));
attributes("style_attributes", goto("style_body"));
attributes("title_attributes", goto("title_body"));
attributes("textarea_attributes", goto("textarea_body"));
attributes("plaintext_attributes", goto("rest"));
for (const name of PLAIN) attributes(`${name}_attributes`, goto(`${name}_body`));
// an end tag reads attributes too, and its `>` ends it
attributes("close_attributes", leave());

add("raw_name", [
  match("is", TOKENS.attr_name),
  match(":", TOKENS.punctuation),
  match("raw", TOKENS.attr_name, goto("raw_attributes")),
]);

// a name ends at a space, `/`, `=` or `>`; a `{ }` in it is an expression
add("attr_name", [
  on(WS, goto("after_name")),
  match("=", TOKENS.operator, goto("value")),
  on(["/", ">"], leave()),
  match(":", TOKENS.punctuation),
  match("{", TOKENS.expression, enter("attribute_expression")),
  fallback({ token: TOKENS.attr_name }),
]);
add("after_name", [on(WS), match("=", TOKENS.operator, goto("value")), fallback(leave())]);

add("value", [
  on(WS),
  on(">", leave()),
  on('"', enter("value_dq_probe")),
  on("'", enter("value_sq_probe")),
  on("`", enter("value_tpl_probe")),
  match("{", TOKENS.expression, goto("attribute_expression")),
  fallback(goto("value_bare")),
]);
for (const [quote, kind] of [
  ['"', "dq"],
  ["'", "sq"],
  ["`", "tpl"],
]) {
  // a value whose closing quote comes later is a string up to it
  add(`value_${kind}_probe`, [on(quote, goto(`value_${kind}_open`))], {
    fallback: `value_${kind}_unclosed`,
  });
  add(`value_${kind}_open`, [match(quote, TOKENS.string, goto(`value_${kind}`))]);
  add(`value_${kind}`, [match(quote, TOKENS.string, leave()), fallback({ token: TOKENS.string })]);
  // with no closing quote the value ends at a space, `/` or `>`, and the
  // compiler reads the rest of the input as part of the tag
  add(`value_${kind}_unclosed`, [match(quote, TOKENS.string, goto("value_cut"))]);
}
add("value_cut", [on(END_NAME, goto("rest")), fallback({ token: TOKENS.string })]);
add("value_bare", [on([...WS, ">", "/>"], leave()), fallback({ token: TOKENS.string })]);

// an attribute expression: braces nest, template literals hold `${ }`, and
// strings, comments and regexes are skipped. Markup is not read here
const attribute_expression_rules = [
  match("{", RAW, enter("attribute_expression_brace")),
  ...skips("ae", RAW, ["}"], false),
  match("`", RAW, enter("attribute_template")),
  fallback({ token: RAW }),
];
add("attribute_expression", [
  match("}", TOKENS.expression, leave()),
  ...attribute_expression_rules,
]);
add("attribute_expression_brace", [match("}", RAW, leave()), ...attribute_expression_rules]);
add("attribute_template", [
  match("`", RAW, leave()),
  match("${", RAW, enter("attribute_expression_brace")),
  fallback({ token: RAW }),
]);

// -------------------------------------------------------------------------
// end tags
// -------------------------------------------------------------------------

// an end tag after raw text replaces the body
add("raw_close_gt_probe", [on(">", goto("close"))], { fallback: "unclosed" });
// `</` before anything but a letter is a comment of its own
add("close_bogus", [match("</", TOKENS.comment, leave())]);
add("close", [match("</", TOKENS.punctuation, goto("close_name"))]);
add("close_name", [
  on(END_NAME, goto("close_attributes")),
  match(".", TOKENS.punctuation),
  fallback({ token: TOKENS.tag_name }),
]);

// -------------------------------------------------------------------------
// comments and declarations
// -------------------------------------------------------------------------

add("markup", [
  match("<!--", TOKENS.comment, goto("comment_start")),
  match(["<!D", "<!d"], TOKENS.doctype, goto("doctype")),
  match(["<!", "<?"], TOKENS.comment, goto("bogus")),
]);

// right after `<!--`, dashes then `>` end the comment
add("comment_start", [
  match("-", TOKENS.comment),
  match(">", TOKENS.comment, leave()),
  fallback(goto("comment")),
]);
add("comment", [
  match(["-->", "--!>"], TOKENS.comment, leave()),
  fallback({ token: TOKENS.comment }),
]);
add("doctype", [match(">", TOKENS.doctype, leave()), fallback({ token: TOKENS.doctype })]);
add("bogus", [match(">", TOKENS.comment, leave()), fallback({ token: TOKENS.comment })]);

// -------------------------------------------------------------------------
// raw text bodies
// -------------------------------------------------------------------------

// a body that ends at `</name` and a space, `/` or `>`. `token` is what the
// body emits, or null for plain text; `interpolates` reads `{ }`
const raw_text = (name: string, token: string | null, interpolates = false) => {
  const body = `${name}_body`;
  const fail = token === null ? "plain_lt" : `${name}_lt`;
  add(body, [
    on("</", enter(`${name}_end_probe`)),
    ...(interpolates
      ? [
          match("{", TOKENS.expression, enter("rcdata_expression")),
          match("`", skipped_text, enter("rcdata_template")),
        ]
      : []),
    fallback(token === null ? {} : { token }),
  ]);
  const failed = token === null ? enter(fail) : goto(fail);
  add(`${name}_end_probe`, [on(ascii_cases(name), goto(`${name}_end_name`)), fallback(failed)], {
    fallback: fail,
  });
  add(`${name}_end_name`, [on(END_RAW, goto("raw_close_gt_probe")), fallback(failed)], {
    fallback: fail,
  });
  if (token !== null) add(fail, [match("<", token, goto(body))]);
};

// a template literal in a title or textarea hides braces and end tags
add("rcdata_template", [
  match(["\\\\", "\\`"], skipped_text),
  match("`", skipped_text, leave()),
  fallback({ token: skipped_text }),
]);

// an expression in a title or textarea skips only template literals and
// holds no markup
const rcdata_expression_rules = [
  match("{", RAW, enter("rcdata_expression_brace")),
  match("`", RAW, enter("ex_tpl")),
  fallback({ token: RAW }),
];
add("rcdata_expression", [match("}", TOKENS.expression, leave()), ...rcdata_expression_rules]);
add("rcdata_expression_brace", [match("}", RAW, leave()), ...rcdata_expression_rules]);

raw_text("script", TOKENS.raw_script);
raw_text("style", TOKENS.raw_style);
raw_text("title", null, true);
raw_text("textarea", null, true);
for (const name of PLAIN) raw_text(name, null);

// an `is:raw` body ends at the next end tag
add("raw_body", [on("</", enter("raw_end_probe")), fallback({})]);
add("raw_end_probe", [on(ALPHA, goto("raw_close_gt_probe")), fallback(enter("plain_lt"))], {
  fallback: "plain_lt",
});

// a `<` in a plain body that does not start its end tag
add("plain_lt", [on("<", enter("skip")), fallback(leave())]);
add("skip", [fallback(leave())]);

// text the compiler reads as part of something that never ends
add("rest", [fallback({})]);

// -------------------------------------------------------------------------
// after a tag with no `>` anywhere after it
// -------------------------------------------------------------------------

// the compiler reads such a tag as text up to a space. No `>` comes later,
// so no tag or comment does either: what is left is text and expressions,
// and every later `<` before a letter, `/`, `!` or `?` is text up to a space
const LT_WORDS = ["</", "<!", "<?"];
for (let c = 65; c <= 122; c++) if (c <= 90 || c >= 97) LT_WORDS.push("<" + String.fromCharCode(c));

add("unclosed", [on(LT_WORDS, goto("unclosed_word"))]);
add("unclosed_word", [on(WS, goto("unclosed_text")), fallback({})]);
add("unclosed_text", [
  on(LT_WORDS, goto("unclosed_word")),
  match("{", TOKENS.expression, enter("unclosed_expression")),
  fallback({}),
]);
const unclosed_expression_rules = [
  match(LT_WORDS, RAW, enter("unclosed_expression_word")),
  match("{", RAW, enter("unclosed_expression_brace")),
  ...skips("ux", RAW, ["{", "}", "'", '"', "`"]),
  fallback({ token: RAW }),
];
add("unclosed_expression", [match("}", TOKENS.expression, leave()), ...unclosed_expression_rules]);
add("unclosed_expression_brace", [match("}", RAW, leave()), ...unclosed_expression_rules]);
add("unclosed_expression_word", [match(WS, RAW, leave()), fallback({ token: RAW })]);
// the same after a tag in the code of an expression, whose text is code
add("unclosed_code", [match(LT_WORDS, RAW, goto("unclosed_code_word"))]);
add("unclosed_code_word", [match(WS, RAW, goto("unclosed_code_text")), fallback({ token: RAW })]);
add("unclosed_code_text", [
  match("}", TOKENS.expression, goto("unclosed_text")),
  ...unclosed_expression_rules,
]);

export default define_grammar({ name: "astro", states });
