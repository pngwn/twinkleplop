// Vue single-file component grammar.
//
// The grammar follows the tokenizer in @vue/compiler-core run in its SFC
// mode, so a block, tag, attribute, interpolation or comment starts and ends
// where Vue's own parser starts and ends it. Scripts, styles and expressions
// come out as raw tokens that the reclassifiers hand to the JavaScript,
// TypeScript and CSS grammars.
//
// Top level:
//   - `<template>`: HTML with Vue syntax, read until the `</template>` that
//     closes it, counting the `<template>` elements nested inside.
//   - `<template lang="x">` for any x other than html (pug and the like):
//     plain text up to `</template>`, as Vue reads it raw.
//   - `<script>` / `<script setup>`: raw_script up to `</script>`. The
//     reclassifiers read its lang attribute (js, jsx, ts, tsx, or plain text
//     for any other).
//   - `<style>`: raw_style up to `</style>`, CSS. lang="scss", "less" and
//     "postcss" fall back to CSS; "sass", "stylus" and any other lang read as
//     plain text.
//   - any other block (`<i18n>`, `<docs>`, ...): plain text up to its end tag.
//   - comments, and text between blocks, which Vue ignores. A `{{ }}` there
//     still reads as an expression, as in a template.
//
// In a template:
//   - tags, attributes, comments, `<!DOCTYPE>`-like declarations, CDATA.
//   - `{{ }}` interpolations: the body is raw_vue_expression, which ends at
//     the first `}}` whatever comes before it, as in Vue.
//   - directives: `v-name`, `:` `@` `#` `.` shorthands, `:arg`, dynamic
//     `[arg]`, `.modifier`s. Their values are raw_vue_expression. In a
//     `v-for` value, the `in` or `of` that Vue splits on is a keyword.
//   - `<script>` and `<style>` are raw text, `<title>` and `<textarea>` are
//     text with interpolations, as Vue reads them.
//
// Unfinished input ends where Vue would stop reading it as code: an
// interpolation, a quoted attribute value or a `<!...>` declaration with no
// end reads as plain text to the end of the input, because Vue reads it as
// text. A comment with no end is a comment to the end, as in HTML. A block
// with no end tag runs to the end.
//
// Known limitations:
//   - `<template>` elements nested more than eight deep inside a template
//     are read as plain elements, so the end tags past that depth close the
//     template early. Nested `<template>` tags count only in lowercase.
//   - a block other than template, script, style, docs, i18n and route ends
//     at any `</name>`, since the grammar cannot remember the name it opened
//     with. Vue ends it only at its own name.
//   - `v-pre` is not honored: Vue syntax inside it is still highlighted.
//   - entities (`&amp;`) are plain text.
//   - inside `<svg>` and `<math>`, `<script>`, `<style>`, `<title>` and
//     `<textarea>` are still read as raw text, where Vue reads them as
//     elements.

import { enter, fallback, goto, leave, match, on, range } from "@twinkleplop/core";

import * as TOKENS from "@twinkleplop/core/tokens";
import { define_grammar } from "@twinkleplop/core/compile";
import type { GrammarRule, GrammarState } from "@twinkleplop/core";

export const raw_vue_expression = "raw_vue_expression";

// blocks whose end tag the grammar knows by name, besides template, script
// and style
const BLOCKS = ["docs", "i18n", "route"];

// how many `<template>` elements a template counts, the outer one included
export const TEMPLATE_DEPTH = 9;

// Vue's isWhitespace
const WS = [" ", "\t", "\n", "\r", "\f"];
// what ends a tag name or an attribute name
const END_OPEN = [...WS, "/", ">"];
// what ends the name in an end tag
const END_CLOSE = [...WS, ">"];

// the \s that splits a v-for value
const FOR_WS = range([
  [9, 13],
  [32, 32],
  [0xa0, 0xa0],
  [0x1680, 0x1680],
  [0x2000, 0x200a],
  [0x2028, 0x2029],
  [0x202f, 0x202f],
  [0x205f, 0x205f],
  [0x3000, 0x3000],
  [0xfeff, 0xfeff],
]);

const ALPHA = range([
  ["a", "z"],
  ["A", "Z"],
]);

// Vue compares end tags with each letter folded to lowercase
const ascii_cases = (word: string): string[] => {
  let out = [""];
  for (const ch of word) {
    const forms = ch.toLowerCase() === ch.toUpperCase() ? [ch] : [ch, ch.toUpperCase()];
    out = out.flatMap((head) => forms.map((form) => head + form));
  }
  return out;
};

const states: Record<string, GrammarState> = {};
const add = (name: string, rules: GrammarRule[], probe?: { fallback: string }) => {
  states[name] = probe ? { mode: "probe", fallback: probe.fallback, rules } : { rules };
};

// -------------------------------------------------------------------------
// top level
// -------------------------------------------------------------------------

// rules that read a `<!`, `<?` or `</` in text, at the top or in a template
const markup_rules = [
  match("<!--", TOKENS.comment, enter("comment_start")),
  match("<![CDATA[", TOKENS.comment, enter("cdata")),
  on(["<!-", "<!"], enter("decl_probe")),
  on("<?", enter("pi_probe")),
];

add("root", [
  ...markup_rules,
  on("</", enter("root_close_probe")),
  match("<", TOKENS.punctuation, enter("root_lt")),
  on("{{", enter("interp_probe")),
  fallback({}),
]);

// just read `<` at the top: the name picks the block
add("root_lt", [
  on("template", enter("root_template_probe")),
  on("script", enter("root_script_probe")),
  on("style", enter("root_style_probe")),
  ...BLOCKS.map((block) => on(block, enter(`root_${block}_probe`))),
  on(ALPHA, goto("any_name")),
  fallback(leave()),
]);

for (const block of ["template", "script", "style", ...BLOCKS]) {
  const name = block === "template" ? "template_name_1" : `${block}_name`;
  add(`root_${block}_probe`, [on(END_OPEN, goto(name)), fallback(goto("any_name"))], {
    fallback: "any_name",
  });
}

// -------------------------------------------------------------------------
// attributes, shared by every tag
// -------------------------------------------------------------------------

// what starts an attribute in a tag. Vue reads `v-`, `:`, `@`, `#` and `.`
// as the start of a directive and anything else as a name
const attribute_rules = [
  on("v-for", enter("vfor_probe")),
  match("v", TOKENS.attr_name, enter("v_dash")),
  match([":", "@", "#", "."], TOKENS.punctuation, enter("dir_arg_start")),
  fallback({ token: TOKENS.attr_name, ...enter("attr_name") }),
];

// a tag's attribute list. `>` moves to `content`, or back to the text for a
// tag with none, `/` before `>` closes the tag with no content, `</` ends the
// tag before an end tag
const hub = (name: string, content: string | null, lt: string, extra: GrammarRule[] = []) =>
  add(name, [
    on(WS),
    match(">", TOKENS.punctuation, content === null ? leave() : goto(content)),
    match("/>", TOKENS.punctuation, leave()),
    on("/", enter("self_close_probe")),
    on("<", enter(lt)),
    ...extra,
    ...attribute_rules,
  ]);

// a `/` in a tag closes it when only spaces stand before `>`
add("self_close_probe", [on(WS), on(">", goto("self_close")), fallback(enter("slash"))], {
  fallback: "slash",
});
add("self_close", [
  match("/", TOKENS.punctuation),
  on(WS),
  match(">", TOKENS.punctuation, leave()),
]);
// any other `/` is dropped
add("slash", [match("/", TOKENS.punctuation, leave())]);

// `<` then `/` in a tag ends the tag, and the end tag is read from the text
add("lt_probe", [on("/", goto("tag_end")), fallback(enter("attr_name"))], {
  fallback: "attr_name",
});
add("tag_end", [fallback(leave())]);

add("v_dash", [match("-", TOKENS.attr_name, goto("v_name")), fallback(goto("attr_name"))]);
// `v-` with no name before `:`, `.` or the end is a plain attribute to Vue
add("v_name", [on([...END_OPEN, "=", ":", "."], goto("attr_name")), fallback(goto("dir_name"))]);

// rules that end a name: `=` reads a value, a space looks for one, `/` and
// `>` go back to the tag
const name_end = (value: string, after: string) => [
  match("=", TOKENS.operator, goto(value)),
  on(WS, goto(after)),
  on(["/", ">"], leave()),
];

add("attr_name", [...name_end("value", "after_name"), fallback({ token: TOKENS.attr_name })]);

// after a name and spaces: `=` reads a value, a `<` starts a name, anything
// else starts the next attribute in the tag
const after_name = (value: string) => [
  on(WS),
  match("=", TOKENS.operator, goto(value)),
  on(["/", ">"], leave()),
  match("<", TOKENS.attr_name, goto("attr_name")),
  fallback(leave()),
];
add("after_name", after_name("value"));

// a value, quoted or not. a quote with no closing quote reads as text to the
// end of the input
const values = (prefix: string, value: string, token: string) => {
  add(prefix, [
    on(WS),
    on('"', enter(`${prefix}_dq_probe`)),
    on("'", enter(`${prefix}_sq_probe`)),
    fallback(goto(`${prefix}_bare`)),
  ]);
  for (const [quote, kind] of [
    ['"', "dq"],
    ["'", "sq"],
  ]) {
    add(`${prefix}_${kind}_probe`, [on(quote, goto(`${prefix}_${kind}_open`))], {
      fallback: "rest",
    });
    add(`${prefix}_${kind}_open`, [match(quote, TOKENS.string, goto(`${prefix}_${kind}`))]);
    add(`${prefix}_${kind}`, [match(quote, TOKENS.string, leave()), fallback({ token: value })]);
  }
  add(`${prefix}_bare`, [on(END_CLOSE, leave()), fallback({ token })]);
};
values("value", TOKENS.string, TOKENS.string);

// directives: the name after `v-`, then `:arg`, `.modifier`s. An argument
// that starts with `[` is dynamic up to `]`. A `[` later in an argument is
// part of its name up to `]`, `.` included, as Vue reads it. `value` is the
// state that reads the directive's value
const directive = (prefix: string, value: string) => {
  const ends = name_end(value, `${prefix}_after`);
  add(`${prefix}_name`, [
    ...ends,
    match(":", TOKENS.punctuation, goto(`${prefix}_arg_start`)),
    match(".", TOKENS.punctuation, goto(`${prefix}_mod`)),
    fallback({ token: TOKENS.attr_name }),
  ]);
  add(`${prefix}_arg_start`, [
    match("[", TOKENS.punctuation, goto(`${prefix}_dynamic`)),
    fallback(goto(`${prefix}_arg`)),
  ]);
  add(`${prefix}_arg`, [
    ...ends,
    match("[", TOKENS.attr_name, goto(`${prefix}_bracket`)),
    match(".", TOKENS.punctuation, goto(`${prefix}_mod`)),
    fallback({ token: TOKENS.attr_name }),
  ]);
  add(`${prefix}_bracket`, [
    ...ends,
    match("]", TOKENS.attr_name, goto(`${prefix}_arg`)),
    fallback({ token: TOKENS.attr_name }),
  ]);
  // a dynamic argument ends at `]`, or with an error where a name would end
  add(`${prefix}_dynamic`, [
    ...ends,
    match("]", TOKENS.punctuation, goto(`${prefix}_arg`)),
    fallback({ token: raw_vue_expression }),
  ]);
  add(`${prefix}_mod`, [
    ...ends,
    match(".", TOKENS.punctuation),
    fallback({ token: TOKENS.attr_name }),
  ]);
  add(`${prefix}_after`, after_name(value));
};
directive("dir", "expr");
values("expr", raw_vue_expression, raw_vue_expression);

// v-for: Vue splits its value at the first `in` or `of` with spaces on both
// sides and something after them
add(
  "vfor_probe",
  [on([...END_OPEN, "=", ":", "."], enter("vfor_name")), fallback(enter("v_start"))],
  { fallback: "v_start" },
);
add("v_start", [match("v", TOKENS.attr_name, goto("v_dash"))]);
add("vfor_name", [match("v-for", TOKENS.attr_name, goto("for_name"))]);
directive("for", "for_value");
add("for_value", [
  on(WS),
  on('"', enter("for_dq_probe")),
  on("'", enter("for_sq_probe")),
  fallback(goto("expr_bare")),
]);
for (const [quote, kind] of [
  ['"', "dq"],
  ["'", "sq"],
]) {
  const p = `for_${kind}`;
  add(`${p}_probe`, [on(quote, goto(`${p}_open`))], { fallback: "rest" });
  add(`${p}_open`, [match(quote, TOKENS.string, goto(`${p}_alias`))]);
  add(`${p}_alias`, [
    match(quote, TOKENS.string, leave()),
    match(FOR_WS, raw_vue_expression, goto(`${p}_space`)),
    fallback({ token: raw_vue_expression }),
  ]);
  add(`${p}_space`, [
    match(quote, TOKENS.string, leave()),
    match(FOR_WS, raw_vue_expression),
    on(["in", "of"], enter(`${p}_word_probe`)),
    fallback(goto(`${p}_alias`)),
  ]);
  // after `in` or `of`: spaces, then anything but the closing quote
  add(`${p}_word_probe`, [on(FOR_WS, goto(`${p}_word_space`)), fallback(goto(`${p}_alias`))], {
    fallback: `${p}_alias`,
  });
  add(`${p}_word_space`, [on(FOR_WS), on(quote, goto(`${p}_alias`)), fallback(goto(`${p}_word`))], {
    fallback: `${p}_alias`,
  });
  add(`${p}_word`, [match(["in", "of"], TOKENS.keyword, goto(`${p}_source`))]);
  add(`${p}_source`, [
    match(quote, TOKENS.string, leave()),
    fallback({ token: raw_vue_expression }),
  ]);
}

// -------------------------------------------------------------------------
// comments, declarations, end tags
// -------------------------------------------------------------------------

// right after `<!--`, dashes then `>` end the comment
add("comment_start", [
  match("-", TOKENS.comment),
  match(">", TOKENS.comment, leave()),
  fallback(goto("comment")),
]);
add("comment", [match("-->", TOKENS.comment, leave()), fallback({ token: TOKENS.comment })]);
add("cdata", [match("]]>", TOKENS.comment, leave()), fallback({ token: TOKENS.comment })]);

// `<!` takes the next character whatever it is, then reads to `>`
add("decl_probe", [fallback(enter("decl_probe_body"))], { fallback: "rest" });
add("decl_probe_body", [on(">", enter("decl"))], { fallback: "rest" });
add("decl", [match(["<!-", "<!"], TOKENS.doctype, goto("decl_first"))]);
add("decl_first", [fallback({ token: TOKENS.doctype, ...goto("decl_body") })]);
add("decl_body", [match(">", TOKENS.doctype, leave()), fallback({ token: TOKENS.doctype })]);

add("pi_probe", [on(">", enter("pi"))], { fallback: "rest" });
add("pi", [match("<?", TOKENS.comment, goto("pi_body"))]);
add("pi_body", [match(">", TOKENS.comment, leave()), fallback({ token: TOKENS.comment })]);

// an end tag: `</`, spaces, a name up to a space or `>`, then anything up
// to `>`. `</`, spaces and anything other than a letter or `>` is a comment
// up to `>`, or text to the end when no `>` follows
const close_rules = [
  on(WS),
  on(ALPHA, enter("close")),
  on(">", enter("close")),
  fallback(goto("bogus_probe")),
];
add("root_close_probe", close_rules, { fallback: "close" });
add("close", [match("</", TOKENS.punctuation, goto("close_pre"))]);
add("close_pre", [
  on(WS),
  match(">", TOKENS.punctuation, leave()),
  on(ALPHA, goto("close_name")),
  fallback(leave()),
]);
add("close_name", [
  on(WS, goto("close_rest")),
  match(">", TOKENS.punctuation, leave()),
  fallback({ token: TOKENS.tag_name }),
]);
add("close_rest", [match(">", TOKENS.punctuation, leave()), fallback({})]);
add("bogus_probe", [on(">", enter("bogus_open"))], { fallback: "rest" });
add("bogus_open", [match("</", TOKENS.comment, goto("bogus"))]);
add("bogus", [match(">", TOKENS.comment, leave()), fallback({ token: TOKENS.comment })]);

// text Vue reads as text to the end, after an opening that never ends
add("rest", [fallback({})]);

// -------------------------------------------------------------------------
// interpolation
// -------------------------------------------------------------------------

add("interp_probe", [on("}}", enter("interp"))], { fallback: "rest" });
add("interp", [match("{{", TOKENS.expression, goto("interp_body"))]);
add("interp_body", [
  match("}}", TOKENS.expression, leave()),
  fallback({ token: raw_vue_expression }),
]);

// -------------------------------------------------------------------------
// template, counted by depth
// -------------------------------------------------------------------------

// an end tag in a template: `</template` closes this template, and leaves
// the state of the template around it
add("close_probe", [on("template", goto("close_template_probe")), ...close_rules], {
  fallback: "close",
});
add("close_template_probe", [on(END_CLOSE, goto("close")), fallback(enter("close"))], {
  fallback: "close",
});

for (let depth = 1; depth <= TEMPLATE_DEPTH; depth++) {
  const text = `template_${depth}`;
  const nested = depth < TEMPLATE_DEPTH;
  add(text, [
    ...markup_rules,
    on("</", enter("close_probe")),
    ...(nested ? [on("<template", enter(`template_open_probe_${depth}`))] : []),
    match("<", TOKENS.punctuation, enter("tag_lt")),
    on("{{", enter("interp_probe")),
    fallback({}),
  ]);
  if (nested) {
    add(
      `template_open_probe_${depth}`,
      [on(END_OPEN, enter(`template_name_${depth + 1}`)), fallback(enter("tag_lt_name"))],
      { fallback: "tag_lt_name" },
    );
  }
  add(`template_name_${depth}`, [
    match("<", TOKENS.punctuation),
    match("template", TOKENS.tag_name, goto(`template_tag_${depth}`)),
  ]);
  hub(
    `template_tag_${depth}`,
    text,
    `template_lt_probe_${depth}`,
    depth === 1 ? [on("lang", enter("lang_probe"))] : [],
  );
  add(`template_lt_probe_${depth}`, [on("/", goto(text)), fallback(enter("attr_name"))], {
    fallback: "attr_name",
  });
}

// lang on the outer template: html or none is a template, any other is
// plain text up to `</template>`. The first other lang wins, as Vue switches
// to raw text on it
add("lang_probe", [on([...END_OPEN, "="], goto("lang")), fallback(enter("attr_name"))], {
  fallback: "attr_name",
});
add("lang", [match("lang", TOKENS.attr_name, goto("lang_after"))]);
add("lang_after", [
  on(WS),
  match("=", TOKENS.operator, goto("lang_value")),
  fallback(goto("template_tag_1")),
]);
add("lang_value", [
  on(WS),
  on(">", goto("template_tag_1")),
  on('"', enter("lang_dq_probe")),
  on("'", enter("lang_sq_probe")),
  fallback(goto("lang_bare")),
]);
for (const [quote, kind] of [
  ['"', "dq"],
  ["'", "sq"],
]) {
  add(`lang_${kind}_probe`, [on(quote, goto(`lang_${kind}`))], { fallback: "rest" });
  add(`lang_${kind}`, [
    match([`${quote}html${quote}`, quote + quote], TOKENS.string, goto("template_tag_1")),
    match(quote, TOKENS.string, goto(`lang_${kind}_other`)),
  ]);
  add(`lang_${kind}_other`, [
    match(quote, TOKENS.string, goto("raw_template_tag")),
    fallback({ token: TOKENS.string }),
  ]);
}
add("lang_bare", [on("html", enter("lang_html_probe")), fallback(goto("lang_bare_other"))]);
add("lang_html_probe", [on(END_CLOSE, goto("lang_html")), fallback(goto("lang_bare_other"))], {
  fallback: "lang_bare_other",
});
add("lang_html", [match("html", TOKENS.string, goto("template_tag_1"))]);
add("lang_bare_other", [
  on(END_CLOSE, goto("raw_template_tag")),
  fallback({ token: TOKENS.string }),
]);

// `<` in a template: a tag when a letter follows. Vue reads `<script`,
// `<style`, `<title` and `<textarea` as raw when their first two letters are
// lowercase and the rest is any case. The first two letters pick the name to
// look for, so other names starting with the same letter check few patterns
const SPECIAL = ["script", "style", "title", "textarea"];
add("tag_lt", [
  ...SPECIAL.map((block) => on(block.slice(0, 2), enter(`tag_${block}_start_probe`))),
  on(ALPHA, goto("tag_name")),
  fallback(leave()),
]);
for (const block of SPECIAL) {
  add(
    `tag_${block}_start_probe`,
    [on(ascii_cases(block.slice(2)), goto(`tag_${block}_probe`)), fallback(goto("tag_name"))],
    { fallback: "tag_name" },
  );
  add(`tag_${block}_probe`, [on(END_OPEN, goto(`${block}_name`)), fallback(goto("tag_name"))], {
    fallback: "tag_name",
  });
}
add("tag_lt_name", [match("<", TOKENS.punctuation, goto("tag_name"))]);
add("tag_name", [on(END_OPEN, goto("tag")), fallback({ token: TOKENS.tag_name })]);
hub("tag", null, "lt_probe");

// -------------------------------------------------------------------------
// raw text: blocks, and raw elements in a template
// -------------------------------------------------------------------------

// a raw text body that ends at `</name` and a space or `>`. `token` is what
// the body emits, or null for plain text, and `interpolates` reads `{{ }}`
const raw_text = (
  block: string,
  names: string[] | null,
  token: string | null,
  interpolates = false,
) => {
  const body = `${block}_body`;
  const fail = token === null ? "plain_lt" : `${block}_lt`;
  // the raw template's tag is the outer template's, read before its lang
  if (block !== "raw_template")
    add(
      `${block}_name`,
      names === null
        ? [on(END_OPEN, goto(`${block}_tag`)), fallback({ token: TOKENS.tag_name })]
        : [match(names, TOKENS.tag_name, goto(`${block}_tag`))],
    );
  hub(`${block}_tag`, body, "lt_probe");
  add(body, [
    on("</", enter(`${block}_end_probe`)),
    ...(interpolates ? [on("{{", enter("interp_probe"))] : []),
    fallback(token === null ? {} : { token }),
  ]);
  const failed = token === null ? enter(fail) : goto(fail);
  if (names === null) {
    // any name: a letter, then letters, digits and `-`, `_`, `:`, `.`
    add(`${block}_end_probe`, [on(ALPHA, goto(`${block}_end_name`)), fallback(failed)], {
      fallback: fail,
    });
    add(
      `${block}_end_name`,
      [
        on(END_CLOSE, goto("close")),
        on([ALPHA, range([["0", "9"]]), "-", "_", ":", "."]),
        fallback(failed),
      ],
      { fallback: fail },
    );
  } else {
    add(`${block}_end_probe`, [on(names, goto(`${block}_end_name`)), fallback(failed)], {
      fallback: fail,
    });
    add(`${block}_end_name`, [on(END_CLOSE, goto("close")), fallback(failed)], {
      fallback: fail,
    });
  }
  if (token !== null) add(fail, [match("<", token, goto(body))]);
};

raw_text("script", ascii_cases("script"), TOKENS.raw_script);
raw_text("style", ascii_cases("style"), TOKENS.raw_style);
raw_text("title", ascii_cases("title"), null, true);
raw_text("textarea", ascii_cases("textarea"), null, true);
for (const block of BLOCKS) raw_text(block, ascii_cases(block), null);
raw_text("raw_template", ascii_cases("template"), null);
raw_text("any", null, null);

// a `<` in a plain body that does not start its end tag
add("plain_lt", [on("<", enter("skip")), fallback(leave())]);
add("skip", [fallback(leave())]);

export default define_grammar({ name: "vue", states });
