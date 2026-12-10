// XML grammar.
//
// Reads a document the way a conforming XML 1.0 parser does, so a tag,
// attribute, reference, comment, CDATA section, processing instruction or
// DOCTYPE starts and ends where the parser starts and ends it.
//
// Scope:
//   - start, end and empty-element tags. A qualified name is split into its
//     prefix (namespace), the `:` and the local name, in element and
//     attribute names alike, `xmlns:a` included. The grammar gives the prefix
//     the local name's token; a reclassifier makes it a namespace.
//   - attribute values in both quote kinds, with the references in them.
//   - entity and character references in text and values: `&amp;`,
//     `&#10;`, `&#x1F;`.
//   - comments, CDATA sections, processing instructions. The XML declaration
//     `<?xml ...?>` and `<?xml-stylesheet ...?>` are processing instructions:
//     the target is a name, the pseudo-attributes are attribute names and
//     strings.
//   - `<!DOCTYPE>` with its external ID and internal subset: `<!ELEMENT>`,
//     `<!ATTLIST>`, `<!ENTITY>` and `<!NOTATION>` declarations, their
//     keywords and attribute types, parameter entity references `%name;`,
//     comments and processing instructions.
//
// Unfinished input:
//   - a comment, CDATA section, processing instruction or quoted literal in
//     a DOCTYPE runs to its terminator or to the end of the input, as the
//     parser reads it, since anything may stand inside one.
//   - a tag ends at the next `<`, as does an attribute value, a DOCTYPE and
//     a markup declaration, since the parser stops there with an error. A
//     declaration also ends at `]`, and the internal subset at a `<` that
//     starts no declaration.
//   - a reference with no `;` ends at the first character that cannot be in
//     a name.
//
// Known limitations:
//   - a `&` that starts no reference is coloured as one, up to the first
//     character that cannot be in a name.
//   - conditional sections (`<![INCLUDE[ ... ]]>`) belong to external DTDs
//     and read as plain text; a standalone `.dtd` file, which has no
//     `<!DOCTYPE` around its declarations, is not read as declarations.
//   - `<script>` and `<style>` in SVG or XHTML are text: CSS and JavaScript
//     in them are not coloured.
//   - the declared names in an ATTLIST enumeration are plain text, and a
//     keyword spelled as a name (an element named `ID`) reads as a keyword.

import { enter, fallback, goto, keyword, leave, match, on, range } from "@twinkleplop/core";

import * as TOKENS from "@twinkleplop/core/tokens";
import { define_grammar } from "@twinkleplop/core/compile";
import type { GrammarRule, GrammarState } from "@twinkleplop/core";

// S in the XML spec
const WS = [" ", "\t", "\n", "\r"];

// NameStartChar and NameChar of XML 1.0 fifth edition, as UTF-16 code units:
// the planes past the first are their surrogate halves
const NAME_START_WIDE: [number, number][] = [
  [0xc0, 0xd6],
  [0xd8, 0xf6],
  [0xf8, 0x2ff],
  [0x370, 0x37d],
  [0x37f, 0x1fff],
  [0x200c, 0x200d],
  [0x2070, 0x218f],
  [0x2c00, 0x2fef],
  [0x3001, 0xdb7f],
  [0xdc00, 0xdfff],
  [0xf900, 0xfdcf],
  [0xfdf0, 0xfffd],
];
const NAME_WIDE: [number, number][] = [
  [0xb7, 0xb7],
  [0xc0, 0xd6],
  [0xd8, 0xf6],
  [0xf8, 0x37d],
  [0x37f, 0x1fff],
  [0x200c, 0x200d],
  [0x203f, 0x2040],
  [0x2070, 0x218f],
  [0x2c00, 0x2fef],
  [0x3001, 0xdb7f],
  [0xdc00, 0xdfff],
  [0xf900, 0xfdcf],
  [0xfdf0, 0xfffd],
];
const ASCII_START: [string, string][] = [
  ["a", "z"],
  ["A", "Z"],
  ["_", "_"],
];
const ASCII_NAME: [string, string][] = [...ASCII_START, ["0", "9"], ["-", "-"], [".", "."]];

// a name with no `:` in it, and any name
const NCNAME_START = range([...ASCII_START, ...NAME_START_WIDE]);
const NCNAME_CHAR = range([...ASCII_NAME, ...NAME_WIDE]);
const NAME_START = range([...ASCII_START, [":", ":"], ...NAME_START_WIDE]);
const NAME_CHAR = range([...ASCII_NAME, [":", ":"], ...NAME_WIDE]);

// a reference after its `&` or `%`: name characters and the `#` of a
// character reference, sealed so two references side by side stay two
const REFERENCE = (patterns: string | string[]) =>
  match(patterns, TOKENS.entity, { state: "reference", seal: true });

const states: Record<string, GrammarState> = {};
const add = (name: string, rules: GrammarRule[]) => {
  states[name] = { rules };
};

// -------------------------------------------------------------------------
// content
// -------------------------------------------------------------------------

add("content", [
  match("<!--", TOKENS.comment, enter("comment")),
  match("<![CDATA[", TOKENS.punctuation, enter("cdata")),
  match("<!DOCTYPE", TOKENS.doctype, enter("doctype")),
  // any other `<!` is an error to the parser, the rest reads as text
  match("<!", TOKENS.punctuation),
  match("<?", TOKENS.punctuation, enter("pi")),
  match("</", TOKENS.punctuation, enter("end_tag")),
  match("<", TOKENS.punctuation, enter("start_tag")),
  REFERENCE("&"),
  fallback({}),
]);

add("comment", [match("-->", TOKENS.comment, leave()), fallback({ token: TOKENS.comment })]);

add("cdata", [match("]]>", TOKENS.punctuation, leave()), fallback({ token: TOKENS.string })]);

// after `&` or `%`, to the `;`. Every character the name may hold, `#` and
// the `x` and digits of a character reference among them, is a name character
add("reference", [
  match([NAME_CHAR, "#"], TOKENS.entity),
  match(";", TOKENS.entity, leave()),
  fallback(leave()),
]);

// -------------------------------------------------------------------------
// qualified names
// -------------------------------------------------------------------------

// `prefix:local` or `local`, then `after`. The run before the first `:` takes
// the local token here, and the reclassifiers make it a namespace when a `:`
// follows it. Returns the rules that read the first character, for the state
// that meets it
const qname = (id: string, local: string, after: string): GrammarRule[] => {
  add(`${id}_name`, [
    match(NCNAME_CHAR, local),
    match(":", TOKENS.punctuation, goto(`${id}_local`)),
    fallback(goto(after)),
  ]);
  add(`${id}_local`, [match(NAME_CHAR, local), fallback(goto(after))]);
  return [
    match(NCNAME_START, local, goto(`${id}_name`)),
    match(":", TOKENS.punctuation, goto(`${id}_local`)),
  ];
};

// -------------------------------------------------------------------------
// tags
// -------------------------------------------------------------------------

// just read `<`. With no name after it the `<` is an error and the text goes on
add("start_tag", [...qname("tag", TOKENS.tag_name, "attributes"), fallback(leave())]);

// a `<` in a tag is an error that ends it, and starts the next markup
add("attributes", [
  on(WS),
  match("/>", TOKENS.punctuation, leave()),
  match(">", TOKENS.punctuation, leave()),
  on("<", leave()),
  ...qname("attribute", TOKENS.attr_name, "attribute_eq"),
  fallback({}),
]);

add("attribute_eq", [
  on(WS),
  match("=", TOKENS.operator, goto("attribute_value")),
  fallback(goto("attributes")),
]);

add("attribute_value", [
  on(WS),
  match('"', TOKENS.string, goto("value_double")),
  match("'", TOKENS.string, goto("value_single")),
  fallback(goto("attributes")),
]);

// a value may hold newlines and `>`, but not `<`
for (const [name, quote] of [
  ["value_double", '"'],
  ["value_single", "'"],
]) {
  add(name, [
    match(quote, TOKENS.string, goto("attributes")),
    REFERENCE("&"),
    on("<", leave()),
    fallback({ token: TOKENS.string }),
  ]);
}

add("end_tag", [
  ...qname("end_tag", TOKENS.tag_name, "end_tag_rest"),
  fallback(goto("end_tag_rest")),
]);

add("end_tag_rest", [
  on(WS),
  match(">", TOKENS.punctuation, leave()),
  on("<", leave()),
  fallback({}),
]);

// -------------------------------------------------------------------------
// processing instructions
// -------------------------------------------------------------------------

// just read `<?`: the target, then words and quoted strings up to `?>`
add("pi", [match(NAME_START, TOKENS.tag_name, goto("pi_target")), fallback(goto("pi_body"))]);
add("pi_target", [match(NAME_CHAR, TOKENS.tag_name), fallback(goto("pi_body"))]);

add("pi_body", [
  match("?>", TOKENS.punctuation, leave()),
  on(WS),
  match(NAME_START, TOKENS.attr_name, goto("pi_word")),
  match("=", TOKENS.operator),
  match('"', TOKENS.string, enter("pi_double")),
  match("'", TOKENS.string, enter("pi_single")),
  fallback({}),
]);
add("pi_word", [match(NAME_CHAR, TOKENS.attr_name), fallback(goto("pi_body"))]);

for (const [name, quote] of [
  ["pi_double", '"'],
  ["pi_single", "'"],
]) {
  add(name, [
    match(quote, TOKENS.string, leave()),
    on("?>", leave()),
    fallback({ token: TOKENS.string }),
  ]);
}

// -------------------------------------------------------------------------
// DOCTYPE
// -------------------------------------------------------------------------

// a quoted literal: plain in an external ID, with references in an entity
// value or a default attribute value
const literal = (name: string, quote: string, references: boolean) =>
  add(name, [
    match(quote, TOKENS.string, leave()),
    ...(references ? [REFERENCE(["&", "%"])] : []),
    fallback({ token: TOKENS.string }),
  ]);
literal("literal_double", '"', false);
literal("literal_single", "'", false);
literal("value_literal_double", '"', true);
literal("value_literal_single", "'", true);

const PLAIN_LITERALS = [
  match('"', TOKENS.string, enter("literal_double")),
  match("'", TOKENS.string, enter("literal_single")),
];
const VALUE_LITERALS = [
  match('"', TOKENS.string, enter("value_literal_double")),
  match("'", TOKENS.string, enter("value_literal_single")),
];

// just read `<!DOCTYPE`: the root name, an external ID, `[` and `>`
add("doctype", [
  on(WS),
  match("[", TOKENS.punctuation, goto("subset")),
  match(">", TOKENS.punctuation, leave()),
  on("<", leave()),
  keyword(["PUBLIC", "SYSTEM"]),
  ...PLAIN_LITERALS,
  match(NAME_START, TOKENS.tag_name, enter("name_tag")),
  fallback({}),
]);

// the internal subset, up to `]`
add("subset", [
  on(WS),
  match("]", TOKENS.punctuation, goto("doctype")),
  match("<!--", TOKENS.comment, enter("comment")),
  match("<?", TOKENS.punctuation, enter("pi")),
  match("<!", TOKENS.punctuation, enter("declaration")),
  on("<", leave()),
  REFERENCE("%"),
  fallback({}),
]);

// just read `<!` in the subset
add("declaration", [
  keyword(["ELEMENT"], goto("element_decl")),
  keyword(["ATTLIST"], goto("attlist_decl_name")),
  keyword(["ENTITY"], goto("entity_decl_name")),
  keyword(["NOTATION"], goto("notation_decl_name")),
  fallback(goto("other_decl")),
]);

// a run of name characters as one token, back to the declaration
const name_run = (name: string, token: string) =>
  add(name, [match(NAME_CHAR, token), fallback(leave())]);
name_run("name_tag", TOKENS.tag_name);
name_run("name_attr", TOKENS.attr_name);
name_run("name_variable", TOKENS.variable);

const ATTRIBUTE_TYPES = [
  ...["CDATA", "ID", "IDREF", "IDREFS", "ENTITY", "ENTITIES"],
  ...["NMTOKEN", "NMTOKENS", "NOTATION"],
];

// what every declaration reads: its end, the error characters that end it,
// keywords, references, punctuation of content models and literals
const declaration_rules = (literals: GrammarRule[]): GrammarRule[] => [
  on(WS),
  match(">", TOKENS.punctuation, leave()),
  on(["<", "]"], leave()),
  keyword(["#PCDATA", "#REQUIRED", "#IMPLIED", "#FIXED"]),
  keyword(["EMPTY", "ANY", "NDATA"]),
  keyword(["SYSTEM", "PUBLIC"], goto("external_decl")),
  keyword(ATTRIBUTE_TYPES, {}, TOKENS.type),
  REFERENCE("%"),
  ...literals,
  match(["(", ")", "|", ","], TOKENS.punctuation),
  match(["?", "*", "+"], TOKENS.operator),
];

// `<!ELEMENT name (a | b)*>`: every name is an element name
add("element_decl", [
  ...declaration_rules(VALUE_LITERALS),
  match(NAME_START, TOKENS.tag_name, enter("name_tag")),
  fallback({}),
]);

// `<!ATTLIST element name TYPE default ...>`: the element, then attributes
add("attlist_decl_name", [
  ...declaration_rules(VALUE_LITERALS),
  match(NAME_START, TOKENS.tag_name, goto("attlist_decl_element")),
  fallback({}),
]);
add("attlist_decl_element", [match(NAME_CHAR, TOKENS.tag_name), fallback(goto("attlist_decl"))]);
add("attlist_decl", [
  match("(", TOKENS.punctuation, enter("enumeration")),
  ...declaration_rules(VALUE_LITERALS),
  match(NAME_START, TOKENS.attr_name, enter("name_attr")),
  fallback({}),
]);
// `(a | b)` in an ATTLIST: values, not attribute names
add("enumeration", [
  on(WS),
  match("|", TOKENS.punctuation),
  match(")", TOKENS.punctuation, leave()),
  on([">", "<", "]", '"', "'"], leave()),
  fallback({}),
]);

// `<!ENTITY % name "value">` or `<!ENTITY name SYSTEM "uri" NDATA n>`
add("entity_decl_name", [
  match("%", TOKENS.operator),
  ...declaration_rules(VALUE_LITERALS),
  match(NAME_START, TOKENS.entity, goto("entity_decl_entity")),
  fallback({}),
]);
add("entity_decl_entity", [match(NAME_CHAR, TOKENS.entity), fallback(goto("other_decl"))]);

// `<!NOTATION name PUBLIC "id">`
add("notation_decl_name", [
  ...declaration_rules(VALUE_LITERALS),
  match(NAME_START, TOKENS.variable, goto("notation_decl_notation")),
  fallback({}),
]);
add("notation_decl_notation", [match(NAME_CHAR, TOKENS.variable), fallback(goto("other_decl"))]);

// after SYSTEM or PUBLIC: plain literals, and the notation name after NDATA
add("external_decl", [
  ...declaration_rules(PLAIN_LITERALS),
  match(NAME_START, TOKENS.variable, enter("name_variable")),
  fallback({}),
]);

// the rest of an ENTITY or NOTATION, or a declaration of no known kind
add("other_decl", [...declaration_rules(VALUE_LITERALS), fallback({})]);

export default define_grammar({ name: "xml", states });
