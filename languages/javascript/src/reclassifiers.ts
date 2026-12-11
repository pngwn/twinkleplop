// JavaScript reclassifier rules.
//
// Each rule is a pattern over the raw JS token stream produced by the main
// grammar. Running these as a post-pass lets us recognize things that the
// state machine alone can't express cheaply:
//
//   - Function variables (`const foo = () => ...` → foo becomes `function`)
//   - Tagged template literals (`` html`...` ``, `` css`...` ``) — the body
//     is tokenized with the HTML or CSS language and spliced into the JS
//     token stream via the generic `embed_interleaved` transform, which
//     handles interpolations (`${expr}`) correctly by giving the sub
//     language full state continuity across holes.
//
// Rules here are **additive**: consumers who import just `grammar` get the
// base tokenizer behavior unchanged; consumers who import `language` also
// get these reclassifiers applied automatically.

import {
  always,
  any_of,
  as_claim_producer,
  balanced_parens,
  capture,
  create_language,
  embed_interleaved,
  frame_track,
  make_token_view,
  not,
  optional,
  params,
  precedence_for,
  promote_by_text_set,
  promote_by_upper_snake_case,
  promote_function_calls,
  rewrite_types,
  seq,
  tag,
  type,
} from "@twinkleplop/core";
import { compile } from "@twinkleplop/core/compile";
import type {
  BraceKindScan,
  ClaimFn,
  ClaimingReclassifier,
  FrameSpec,
  GroupDescriptor,
  LanguagePipeline,
  Reclassifier,
  Region,
  RewriteRule,
  TokenizeResult,
  TokenView,
} from "@twinkleplop/core";

import { default as jsdoc_grammar } from "./jsdoc.js";
import { OP_ALL } from "./grammar.js";

import { tokenize as css_tokenize } from "@twinkleplop/css";
// Cross-language references are imported lazily so the HTML ↔ JS workspace
// cycle (HTML embeds JS for `<script>`, JS embeds HTML for `` html`...` ``)
// resolves cleanly. The imported bindings may be `undefined` at module-eval
// time; by wrapping the factory calls in memoized closures we defer both
// the lookup AND the pipeline build until the sub language is actually
// invoked, by which point both modules are ready.
import { tokenize as html_tokenize } from "@twinkleplop/html";

import type { LanguageFn } from "@twinkleplop/core";

let html_fn: LanguageFn | undefined;
let css_fn: LanguageFn | undefined;
const html_default: LanguageFn = (src) => (html_fn ??= html_tokenize())(src);
const css_default: LanguageFn = (src) => (css_fn ??= css_tokenize())(src);

// ---------------------------------------------------------------------------
// function-variable detection
// ---------------------------------------------------------------------------
//
// Recognizes identifiers assigned an arrow or function expression, and object
// property keys whose value is an arrow or function expression. This mirrors
// Prism's `function-variable` pattern:
//
//   const foo = () => ...          → foo becomes `function`
//   const foo = (a, b) => ...      → foo becomes `function`
//   const foo = async () => ...    → foo becomes `function`
//   const foo = function() {}      → foo becomes `function`
//   const foo = async function()   → foo becomes `function`
//   const foo = x => ...           → foo becomes `function`
//   { foo: () => ... }             → foo becomes `function`
//
// Limitations (same as Prism):
//   - `const foo = cond ? () => 1 : () => 2` — not detected (intervening `?`)
//   - `const foo = (() => fn)()`  — incorrectly matches (parses as arrow)
//   - deeply nested params `((a, b), c) => ...` — handled up to max_tokens
//
// Trivia (comments) is skipped between pattern elements, so
// `const foo /* wat */ = () => 1` still matches.

const function_expression = any_of(
  // `function(...)` or bare `function` keyword
  type("keyword", "function"),
  // `async function(...)`
  seq(type("keyword", "async"), type("keyword", "function")),
);

const arrow_function = any_of(
  // `(...) => ...` — balanced param list followed by fat arrow
  seq(balanced_parens("(", ")"), type("operator", "=>")),
  // `async (...) => ...`
  seq(type("keyword", "async"), balanced_parens("(", ")"), type("operator", "=>")),
  // `x => ...` — single unparenthesized parameter
  seq(type("identifier"), type("operator", "=>")),
  // `async x => ...`
  seq(type("keyword", "async"), type("identifier"), type("operator", "=>")),
);

// rules that recognize a function-valued binding and rewrite the anchor
// identifier to `function`. these rules ONLY produce `function` tokens, so
// they're safe to tag with exactly one `produces` entry.
//
// the rule set is intentionally narrow: ONLY `ident = arrow|fn` assignments.
// object-literal method shorthand (`{ foo: () => 1 }`) and type annotations
// (`interface I { cb: () => X }`, `class C { h: () => void }`) used to be
// handled here too, but that was a scope-blind rewrite — it overclaimed in
// class/interface/param contexts and had to be patched up by a demote pass
// and an interface-member re-promoter. step 6 moved all `ident :`
// classification into `claim_property_scope`, which has the scope context
// to make the right decision in one claim. assignment `=` has no such
// ambiguity: wherever `ident = arrow` appears, ident is a function binding.
export const function_variable_rules = [
  {
    anchor: "identifier",
    when: seq(type("operator", ["="]), any_of(function_expression, arrow_function)),
    rewrite: "function",
  },
];

// ---------------------------------------------------------------------------
// property claim pass — scope-aware, declarative
// ---------------------------------------------------------------------------
//
// claims `property` (and `function` for method shorthand) for identifiers
// in property-key position: member start of an object literal, type
// literal, or interface body. scope classification, at_start tracking, and
// modifier transparency all come from the upstream frame_track stage; the
// rules below gate their anchors on that frame data directly.
//
// this pass replaces three older reclassifiers (property_rules,
// interface_member_promoter, class_field_demeter) with scope-aware claim
// EMISSION rather than claim-then-demote: class fields never get a
// property claim (class-kind frames are excluded by the anchor gate), so
// no fixup pass is needed. target precedences come from the shared table:
// function (30) and property (20), so a method-shorthand key resolves to
// function over a competing property claim within the batch.
//
// frame kinds (from js_frame_track's brace_kinds spec):
//   class        — body of `class Foo { ... }` — NEVER claim.
//   interface    — body of `interface Foo { ... }` — claim property.
//   object       — object literal / destructure pattern — claim property,
//                  or function when the value is an arrow / function.
//   type_literal — `: { ... }` annotation shapes — claim property.
//   block / paren / bracket — NEVER claim (labeled statements, params,
//                  arrays, computed keys).
//
// every member rule gates on the DIRECT frame. the tracker re-arms at_start
// after a `,` in any frame, so the `b` in `{ f(a: T, b: U) {} }` is at the
// start of a paren element. a gate that walked through the paren to the
// enclosing object would read that parameter as a member key.

// the member separator in all its forms: `x:`, `x?:` (single operator
// token or split `?` + `:`).
const member_colon = any_of(
  type("punctuation", ":"),
  type("operator", "?:"),
  seq(type("operator", "?"), type("punctuation", ":")),
);

// value shapes that make an object key a method: `function`,
// `async function`, `ident =>`, `async ident =>`, `(...) =>`,
// `async (...) =>`. mirrors what function_variable_rules matches for `=`.
const function_value = seq(
  optional(type("keyword", "async")),
  any_of(
    type("keyword", "function"),
    seq(type("identifier"), type("operator", "=>")),
    seq(balanced_parens("(", ")"), type("operator", "=>")),
  ),
);

// Reserved words used as names. Every reserved word is a legal property
// name, so `{ default: 1 }` and `class C { default() {} }` need the
// frame table to tell an object literal from a block. Member access
// (`obj.delete`) is settled earlier, by the grammar's `member_access`
// state.

// frames whose members are named: `{ k: v }`, `interface I { k: v }`,
// `: { k: v }`. block frames are excluded, so a labelled statement and a
// `switch` arm keep their keywords.
const NAMED_MEMBER_KINDS = ["object", "interface", "type_literal"];

// `object` is the frame tracker's fallback kind, so this list is only
// safe while every brace it cannot place is a genuine object literal --
// the return-type and `case` label rules in `js_frame_spec` are what make
// that true. `type_literal` is absent because a type alias's `= {` is
// already `object`.
const METHOD_MEMBER_KINDS = ["class", "interface", "object"];

// `true` / `false` arrive as `boolean` rather than `keyword`; both are
// legal keys.
const reserved_word = any_of(type("keyword"), type("boolean"));

export const property_scope_rules: RewriteRule[] = [
  // object method shorthand: the key of a function-valued member reads as
  // a function, not a property.
  {
    anchor: {
      type_name: "identifier",
      at_start: true,
      frame_kinds: ["object"],
      frame_direct: true,
    },
    when: seq(member_colon, function_value),
    rewrite: "function",
  },
  // property keys at member start. a `:` introducing a labeled statement
  // (`loop: for (...)`) is excluded; label keywords cannot start the
  // function-value shapes above, so the first rule needs no exclusion.
  {
    anchor: {
      type_name: "identifier",
      at_start: true,
      frame_kinds: ["object", "interface", "type_literal"],
      frame_direct: true,
    },
    when: seq(
      member_colon,
      not(type("keyword", ["for", "while", "do", "if", "switch", "try", "with"])),
    ),
    rewrite: "property",
  },
];

// Correctness rather than enrichment, so this runs at every fidelity
// setting. The targets are where a plain name would land: `identifier`,
// which `claim_property_scope` promotes to `property` when fidelity
// allows, and `function`, which the fidelity downgrade maps back to
// `identifier` on its own.
export const reserved_name_rules: RewriteRule[] = [
  // `interface I { new (): T }` is a construct signature, not a method
  // named `new`. claiming `keyword` both keeps the word highlighted and
  // stops the method rule below from matching the position — rules are
  // first-match-wins per anchor. a class body has no construct signature,
  // so `class C { new() {} }` still reads as a method.
  {
    anchor: {
      type_name: "keyword",
      value: "new",
      at_start: true,
      frame_kinds: ["interface"],
      frame_direct: true,
    },
    when: balanced_parens("(", ")"),
    rewrite: "keyword",
  },
  // `class C { default() {} }` — method shorthand.
  {
    anchor: {
      type_name: "keyword",
      at_start: true,
      frame_kinds: METHOD_MEMBER_KINDS,
      frame_direct: true,
    },
    when: balanced_parens("(", ")"),
    rewrite: "function",
  },
  // `{ default: 1 }`, `interface I { new: number }` — a property key.
  {
    anchor: {
      type_name: "keyword",
      at_start: true,
      frame_kinds: NAMED_MEMBER_KINDS,
      frame_direct: true,
    },
    when: member_colon,
    rewrite: "identifier",
  },
  {
    anchor: {
      type_name: "boolean",
      at_start: true,
      frame_kinds: NAMED_MEMBER_KINDS,
      frame_direct: true,
    },
    when: member_colon,
    rewrite: "identifier",
  },
];

const GENERATOR_MEMBER_KINDS = ["class", "object"];

// a generator star is never a multiplication, so it is fixed at every fidelity
// operator anchored rules cost every operator token, so only the member start form uses one
export const generator_star_rules: RewriteRule[] = [
  {
    anchor: { type_name: "keyword", value: ["function", "yield", "static", "async"] },
    when: capture("star", type("operator", "*")),
    rewrite: { star: "keyword" },
  },
  {
    anchor: {
      type_name: "operator",
      value: "*",
      at_start: true,
      frame_kinds: GENERATOR_MEMBER_KINDS,
      frame_direct: true,
    },
    rewrite: "keyword",
  },
];

// A plain Reclassifier on purpose. Without `__claim` it is a barrier, so
// the claim batch below sees its output and `claim_property_scope`'s
// ordinary identifier rules do the promoting — and the batch stays one
// segment, leaving the order-independence permutation count unchanged.
const reserved_names_pass = rewrite_types([...reserved_name_rules, ...generator_star_rules], {
  trivia: ["comment"],
});
export const classify_reserved_names: Reclassifier = (input, result) =>
  reserved_names_pass(input, result);

// Words that are keywords only in some places, and names elsewhere. Each is a
// name before a closer, a `,`, a `;`, a `.`, an `=`, `=>` or another operator,
// as in `f(a, async)`, `x = module.id` or `type = 1`, except before the
// punctuation chars and the operators listed with it, which may follow it as a
// keyword: `async (x) =>`, `let [a] =`, `x as (A | B)`, `x as | A`,
// `readonly { a: 1 }[]`, `constructor(public ...a)`, `import type {`. In
// tsx a `<` that opens an element is punctuation: `for (x of <A />)`. A name
// before `(` is a call or a method, as the grammar reads `of(1)`. Before any
// other token it stays a keyword. This runs before the frame tracker, so a
// statement flag or block marker armed by one of these words (`type` for an
// alias, `module` for a block) is armed only by the keyword
const MEMBER_MODIFIER = { punct: "[#{", ops: ["..."] };
const TYPE_OPERAND = { punct: "([{<|&", ops: ["<", "-", "|", "&"] };
const NONE = { punct: "", ops: [] as string[] };
// single char operators in a row share one token (`!-` in `of !-x`), so a
// word is checked against the operator the token starts with, the longest
// that fits, as the grammar read it
const OPERATORS: ReadonlySet<string> = new Set(OP_ALL);
const first_operator = (input: string, start: number, end: number): string => {
  for (let n = Math.min(end - start, 4); n > 1; n--) {
    const op = input.slice(start, start + n);
    if (OPERATORS.has(op)) return op;
  }
  return input.charAt(start);
};
type ContextualWord = { word: string; punct: string; ops: string[] };
const CONTEXTUAL_KEYWORDS: ReadonlyMap<string, { punct: string; ops: string[] }> = new Map(
  Object.entries({
    async: { punct: "([#<", ops: ["*", "<"] },
    static: { punct: "[#{", ops: ["*"] },
    get: MEMBER_MODIFIER,
    set: MEMBER_MODIFIER,
    let: { punct: "[{", ops: [] },
    // in a for head an expression follows
    of: { punct: "([{<", ops: ["!", "-", "+", "~", "++", "--", "<"] },
    from: NONE,
    as: TYPE_OPERAND,
    satisfies: TYPE_OPERAND,
    is: TYPE_OPERAND,
    keyof: { punct: "([{", ops: ["-"] },
    type: { punct: "{", ops: ["*"] },
    declare: { punct: "[#", ops: [] },
    namespace: NONE,
    module: NONE,
    infer: NONE,
    using: NONE,
    implements: NONE,
    interface: NONE,
    enum: NONE,
    abstract: { punct: "[", ops: [] },
    readonly: { punct: "[(#{", ops: ["-", "..."] },
    public: MEMBER_MODIFIER,
    private: MEMBER_MODIFIER,
    protected: MEMBER_MODIFIER,
    override: MEMBER_MODIFIER,
    accessor: MEMBER_MODIFIER,
  }),
);
// the words by their first char, so a keyword token is matched in place
// without slicing its text
const CONTEXTUAL_BY_FIRST: readonly (readonly ContextualWord[] | undefined)[] = (() => {
  const by_first: ContextualWord[][] = [];
  for (const [word, rule] of CONTEXTUAL_KEYWORDS) {
    (by_first[word.charCodeAt(0)] ??= []).push({ word, ...rule });
  }
  return by_first;
})();
const contextual_word = (input: string, start: number, end: number): ContextualWord | undefined => {
  const words = CONTEXTUAL_BY_FIRST[input.charCodeAt(start)];
  if (words === undefined) return undefined;
  for (const entry of words) {
    if (entry.word.length === end - start && input.startsWith(entry.word, start)) return entry;
  }
  return undefined;
};

// `as` and `satisfies` after a line break never join the expression before
// them, so after a finished expression they are names: `x = y\nas\nT`. They
// stay keywords where they are not operators: in an import or export list
// (`{ type a\n as b }`, `*\n as ns`), after `export` (`export\n as namespace`),
// and inside parens or brackets, as in a mapped type key (`[K in T\n as U]`)
const SAME_LINE_OPERATORS: ReadonlySet<string> = new Set(["as", "satisfies"]);
const VALUE_WORDS: ReadonlySet<string> = new Set(
  "this super null true false undefined any unknown never string number boolean bigint symbol object void".split(
    " ",
  ),
);
const is_line_break = (c: number) => c === 10 || c === 13 || c === 0x2028 || c === 0x2029;
const has_line_break = (input: string, start: number, end: number): boolean => {
  for (let k = start; k < end; k++) if (is_line_break(input.charCodeAt(k))) return true;
  return false;
};
const prev_non_comment = (tokens: Uint32Array, comment_id: number, i: number): number => {
  let p = i - 1;
  while (p >= 0 && tokens[p * 3] === comment_id) p--;
  return p;
};
type LineIds = {
  keyword: number;
  punctuation: number;
  operator: number;
  comment: number;
  decorator: number;
};
const ends_expression = (input: string, tokens: Uint32Array, ids: LineIds, p: number): boolean => {
  const t = tokens[p * 3];
  const start = tokens[p * 3 + 1];
  const end = tokens[p * 3 + 2];
  if (t === ids.punctuation) return ")]}".includes(input.charAt(end - 1));
  if (t === ids.operator) {
    const op = input.slice(start, end);
    return op === "++" || op === "--" || op === "!";
  }
  if (t === ids.keyword) return VALUE_WORDS.has(input.slice(start, end));
  return true;
};
// a name, `type` and a name, before a `{` or `,`
const in_specifier_list = (
  input: string,
  tokens: Uint32Array,
  ids: LineIds,
  p: number,
): boolean => {
  if (tokens[p * 3] === ids.punctuation || tokens[p * 3] === ids.operator) return false;
  let q = prev_non_comment(tokens, ids.comment, p);
  if (
    q >= 0 &&
    tokens[q * 3] !== ids.punctuation &&
    input.slice(tokens[q * 3 + 1], tokens[q * 3 + 2]) === "type"
  )
    q = prev_non_comment(tokens, ids.comment, q);
  if (q < 0 || tokens[q * 3] !== ids.punctuation) return false;
  const last = input.charAt(tokens[q * 3 + 2] - 1);
  return last === "{" || last === ",";
};

// the keywords that only follow a value. `of`, `as` and `satisfies` are
// among them, so a keyword operator does not make one of them a name, nor
// `let`, which the TypeScript parser reads as a declaration in `for (let in x)`
const KEYWORD_OPERATORS: ReadonlySet<string> = new Set([
  "in",
  "of",
  "instanceof",
  "as",
  "satisfies",
]);
// the words that may stand before the `[` of a computed member and are names
// before any other `[`. `let [a]` and `readonly [a, b]` (a type) are left out
const MEMBER_INDEX_WORDS: ReadonlySet<string> = new Set(
  "async static get set public private protected override accessor declare abstract".split(" "),
);
// a member or a declaration may start after nothing, a `{`, `}`, `;` or `,`, a
// line break, a decorator, or a word that leads one, as in `static get [k]()`
const MEMBER_START_WORDS: ReadonlySet<string> = new Set(
  "async static get set public private protected override accessor declare abstract readonly export default".split(
    " ",
  ),
);
const at_member_start = (input: string, tokens: Uint32Array, ids: LineIds, i: number): boolean => {
  const p = prev_non_comment(tokens, ids.comment, i);
  if (p < 0) return true;
  const t = tokens[p * 3];
  const start = tokens[p * 3 + 1];
  const end = tokens[p * 3 + 2];
  if (has_line_break(input, end, tokens[i * 3 + 1])) return true;
  if (t === ids.punctuation) return "{};,".includes(input.charAt(end - 1));
  if (t === ids.keyword) return MEMBER_START_WORDS.has(input.slice(start, end));
  return t === ids.decorator;
};

// a word that declares the name after it, when that name is a keyword
// operator: `enum as {}`, `type as = A`, `namespace as {}`, `let as = 1`,
// `for (let in x)`. `enum` and `interface` are reserved, so never a name
const declares_before = (
  input: string,
  tokens: Uint32Array,
  ids: LineIds,
  word: string,
  i: number,
  j: number,
): boolean => {
  if (word === "enum" || word === "interface") return true;
  let k = j + 1;
  while (k < tokens.length / 3 && tokens[k * 3] === ids.comment) k++;
  const next = k < tokens.length / 3 ? input.charAt(tokens[k * 3 + 1]) : "";
  if (word === "type") return next === "=" || next === "<";
  if (word === "namespace" || word === "module") return next === "{" || next === ".";
  if (word !== "let") return false;
  if (next === "" || "=;,:".includes(next)) return true;
  const p = prev_non_comment(tokens, ids.comment, i);
  if (p < 0 || tokens[p * 3] !== ids.punctuation || input.charAt(tokens[p * 3 + 2] - 1) !== "(")
    return false;
  const q = prev_non_comment(tokens, ids.comment, p);
  if (q < 0 || tokens[q * 3] !== ids.keyword) return false;
  const kw = input.slice(tokens[q * 3 + 1], tokens[q * 3 + 2]);
  return kw === "for" || kw === "await";
};

function contextual_names(input: string, result: TokenizeResult): TokenizeResult {
  const { tokens, token_types } = result;
  const keyword_id = token_types.indexOf("keyword");
  if (keyword_id < 0) return result;
  const punctuation_id = token_types.indexOf("punctuation");
  const operator_id = token_types.indexOf("operator");
  const comment_id = token_types.indexOf("comment");
  const ids = {
    keyword: keyword_id,
    punctuation: punctuation_id,
    operator: operator_id,
    comment: comment_id,
    decorator: token_types.indexOf("decorator"),
  };
  const n = tokens.length / 3;
  let identifier_id = -1;
  let function_id = -1;
  // the open brackets before token `walked`, kept only as far as an `as` after a line break needs
  const open: number[] = [];
  let walked = 0;
  for (let i = 0; i < n; i++) {
    if (tokens[i * 3] !== keyword_id) continue;
    const word = contextual_word(input, tokens[i * 3 + 1], tokens[i * 3 + 2]);
    if (word === undefined) continue;
    let own_line = false;
    if (SAME_LINE_OPERATORS.has(word.word)) {
      const p = prev_non_comment(tokens, comment_id, i);
      if (
        p >= 0 &&
        has_line_break(input, tokens[p * 3 + 2], tokens[i * 3 + 1]) &&
        ends_expression(input, tokens, ids, p) &&
        !in_specifier_list(input, tokens, ids, p)
      ) {
        for (; walked < i; walked++) {
          if (tokens[walked * 3] !== punctuation_id) continue;
          for (let k = tokens[walked * 3 + 1]; k < tokens[walked * 3 + 2]; k++) {
            const c = input.charCodeAt(k);
            if (c === 40 || c === 91 || c === 123) open.push(c);
            else if (c === 41 || c === 93 || c === 125) open.pop();
          }
        }
        const inner = open.length > 0 ? open[open.length - 1] : 0;
        own_line = inner !== 40 && inner !== 91;
      }
    }
    let j = i + 1;
    while (j < n && tokens[j * 3] === comment_id) j++;
    let call = false;
    if (j < n && !own_line) {
      const t = tokens[j * 3];
      const s = tokens[j * 3 + 1];
      // before a keyword operator the word is a value, as in `x = get in o`
      // or `for (const type of xs)`, unless a member or declaration starts at
      // it: `get in() {}`, `type as = A`
      if (t === keyword_id) {
        if (KEYWORD_OPERATORS.has(word.word)) continue;
        if (!KEYWORD_OPERATORS.has(input.slice(s, tokens[j * 3 + 2]))) continue;
        if (at_member_start(input, tokens, ids, i)) continue;
        if (declares_before(input, tokens, ids, word.word, i, j)) continue;
      } else {
        if (t !== punctuation_id && t !== operator_id) continue;
        const c = input.charAt(s);
        if (
          t === punctuation_id &&
          word.punct.includes(c) &&
          // a modifier before `[` names a computed member, so it starts one:
          // `async [k]() {}`, but `x = get[0]` indexes
          !(
            c === "[" &&
            MEMBER_INDEX_WORDS.has(word.word) &&
            !at_member_start(input, tokens, ids, i)
          )
        )
          continue;
      }
      if (t === operator_id && word.ops.includes(first_operator(input, s, tokens[j * 3 + 2])))
        continue;
      call = t === punctuation_id && input.charCodeAt(s) === 40;
    }
    if (call) {
      if (function_id < 0) function_id = type_id(token_types, "function");
      tokens[i * 3] = function_id;
    } else {
      if (identifier_id < 0) identifier_id = type_id(token_types, "identifier");
      tokens[i * 3] = identifier_id;
    }
  }
  return result;
}

const type_id = (token_types: string[], name: string): number => {
  const id = token_types.indexOf(name);
  if (id >= 0) return id;
  token_types.push(name);
  return token_types.length - 1;
};

export const classify_contextual_names: Reclassifier = contextual_names;

export const claim_property_scope: ClaimingReclassifier = rewrite_types(property_scope_rules, {
  trivia: ["comment"],
});

// keywords the grammar emits that can sit inside a type expression.
// builtin type names are plain identifiers at this stage
const TYPE_EXPR_KEYWORDS = [
  "void",
  "null",
  "undefined",
  "this",
  "typeof",
  "keyof",
  "readonly",
  "infer",
  "is",
  "asserts",
];

// the subset of those that can be the LAST token of a return type, i.e.
// the token a body brace actually follows.
const TYPE_TAIL_KEYWORDS = ["void", "null", "undefined", "this"];

// walk back over a return type to the colon that opened it, stepping over
// bracket groups whole, chars survive punctuation coalescing
const RETURN_TYPE_SCAN: BraceKindScan = {
  over: [
    { type: "identifier" },
    { type: "keyword", texts: TYPE_EXPR_KEYWORDS },
    { type: "string" },
    { type: "number" },
    { type: "boolean" },
    { type: "operator", texts: ["|", "&", "<", ">", ">>", ">>>", "=>"] },
    { type: "punctuation", chars: ".," },
  ],
  to: { type: "punctuation", last_char_in: ":", preceded_by_char_in: ")" },
  skip_groups: "punctuation",
};

// walk back over a switch label's expression to the `case` keyword.
const CASE_LABEL_SCAN: BraceKindScan = {
  over: [
    { type: "identifier" },
    { type: "string" },
    { type: "number" },
    { type: "boolean" },
    { type: "keyword", texts: ["this", "null", "undefined"] },
    { type: "operator", texts: ["-"] },
    { type: "punctuation", chars: "." },
  ],
  to: { type: "keyword", texts: ["case", "default"] },
};

// words that can precede a member name without being the name. shared by
// the frame table's at_start transparency, the member-method anchor set,
// and the parameter walk (a TS parameter property carries the same
// modifiers). the TS-only ones never tokenize as keywords in plain JS.
const MEMBER_LEADING_KEYWORDS = [
  "get",
  "set",
  "async",
  "readonly",
  "public",
  "private",
  "protected",
  "static",
  "abstract",
  "override",
  "accessor",
  "declare",
];

// shared frame_track config for JS/TS/TSX/Svelte. the spec object is
// exported separately so TS-family packages can extend it (ternary and
// stmt flag tracking for type-position rules) without re-stating the
// bracket / brace-kind / at_start configuration; consumers of
// claim_property_scope must run a tracker built from this spec (or a
// superset) upstream -- otherwise it has no frames to read from and
// emits no claims.
export const js_frame_spec: FrameSpec = {
  punct_type: "punctuation",
  brackets: {
    paren: { open: "(", close: ")" },
    brace: { open: "{", close: "}" },
    bracket: { open: "[", close: "]" },
  },
  brace_kinds: {
    body_markers: [
      { type: "keyword", text: "class", kind: "class" },
      { type: "keyword", text: "interface", kind: "interface" },
    ],
    // a key named class or interface arms a marker with no brace, its colon
    // or the statement end drops it, a comma does not since heads hold commas
    marker_reset_chars: ";:",
    // a `{` inside a generic constraint while a body marker is armed is a
    // type literal -- `class C<T extends { id: V }> { ... }`.
    pending_in_angles_kind: "type_literal",
    angles: {
      type: "operator",
      open: "<",
      closes: [
        { text: ">", pops: 1 },
        { text: ">>", pops: 2 },
        { text: ">>>", pops: 3 },
      ],
      // `<` is also less-than, so `for (i = 0; i < n; i++)` leaves the
      // counter armed. resynchronise at a statement separator.
      reset_chars: ";",
    },
    prev_rules: [
      { prev_type: "operator", prev_texts: ["=>"], kind: "block" },
      // a brace at statement start is a bare block
      { prev_type: "punctuation", prev_last_char_in: ";", kind: "block" },
      // `${` in a template: the brace opens an interpolated expression.
      // it shares a token with the `$`, so this matches on that character.
      // it holds what a block holds, but a `{` right inside it opens an
      // object, as in `${{ a: 1 }.a}`
      { prev_type: "punctuation", prev_last_char_in: "$", kind: "template_hole" },
      // a brace right inside a block is a block too: `{ { while (a) b; } }`
      { prev_type: "punctuation", prev_last_char_in: "{", in_kinds: ["block"], kind: "block" },
      // a switch label ends in `:` too -- `case "bytes": { ... }` opens a
      // block, not the annotation type literal the next rule reads a bare
      // `:` as. the walk steps back over the label expression to the
      // `case` keyword. `in_kinds` is what keeps a reserved word used as
      // an object key out of it: in `{ default: { a: 1 } }` the walk lands
      // on `default` just the same, but the enclosing frame is the object
      // literal rather than a block.
      {
        prev_type: "punctuation",
        prev_texts: [":"],
        in_kinds: ["block", "template_hole"],
        scan_back: CASE_LABEL_SCAN,
        kind: "block",
      },
      // a brace after a colon, even a coalesced one, is a type literal
      { prev_type: "punctuation", prev_last_char_in: ":", kind: "type_literal" },
      // `catch` too, with no binding: `try {} catch { for (;;) {} }`
      {
        prev_type: "keyword",
        prev_texts: ["do", "try", "else", "finally", "catch"],
        kind: "block",
      },
      // a static initialization block: `class C { static { if (a) b; } }`
      { prev_type: "keyword", prev_texts: ["static"], in_kinds: ["class"], kind: "block" },
      { prev_type: "punctuation", prev_last_char_in: ")", kind: "block" },
      // a return-type annotation hides the parameter list from the rule
      // above: in `f(): Promise<void> {` the token before the body brace
      // is the tail of the type, not the `)`. one entry rule per shape a
      // type can end with, each walking back over the annotation to the
      // `):` that opened it -- keying on the annotation rather than on
      // whichever token happens to be last. the entry conditions stay
      // narrow on purpose; they are what keeps the walk off the object
      // literals that reach these rules (`= {`, `, {`, `return {` all
      // fail them without a step).
      { prev_type: "identifier", scan_back: RETURN_TYPE_SCAN, kind: "block" },
      {
        prev_type: "keyword",
        prev_texts: TYPE_TAIL_KEYWORDS,
        scan_back: RETURN_TYPE_SCAN,
        kind: "block",
      },
      {
        prev_type: "operator",
        prev_texts: [">", ">>", ">>>"],
        scan_back: RETURN_TYPE_SCAN,
        kind: "block",
      },
      {
        prev_type: "punctuation",
        prev_last_char_in: "])}",
        scan_back: RETURN_TYPE_SCAN,
        kind: "block",
      },
      // a statement ends at a block's or a class body's `}`, so a brace
      // after one opens a block: `if (a) {}\n{ while (b) c; }`. after an
      // object literal's `}` it may be a jsx `{ }`
      {
        prev_type: "punctuation",
        prev_last_char_in: "}",
        in_kinds: ["top", "block"],
        closed_kinds: ["block", "class", "interface"],
        kind: "block",
      },
      // no expression goes on from a `]` to a `{`, so the statement ended:
      // `[a] = b\n{ while (c) d; }`
      {
        prev_type: "punctuation",
        prev_last_char_in: "]",
        in_kinds: ["top", "block"],
        kind: "block",
      },
    ],
    default_kind: "object",
    start_kind: "block",
  },
  at_start: {
    reset_chars: ",;",
    // class / interface members have no separator between a method's
    // closing `}` and the next member name.
    rearm_after_close_kinds: ["class", "interface"],
    transparent_texts_for_type: [
      // `class` / `interface` arm a body marker, so they can't consume at_start.
      { type: "keyword", texts: [...MEMBER_LEADING_KEYWORDS, "class", "interface"] },
      // generator marker stays transparent so `*gen() {}` still sees the
      // method name at member start.
      { type: "operator", texts: ["*"] },
    ],
  },
};

export const js_frame_track = frame_track(js_frame_spec);

// ---------------------------------------------------------------------------
// Tagged template literal embedding
// ---------------------------------------------------------------------------
//
// A single scanner recognizes `` html`...` `` and `` css`...` `` tagged
// templates, describing each as a GroupDescriptor for the generic
// `embed_interleaved` transform. The transform handles the rest:
//
//   1. Builds a virtual source by concatenating template content chunks
//      with space-filled interpolation holes.
//   2. Tokenizes it in ONE call to the sub language (HTML or CSS),
//      giving the sub language full state continuity across holes — so
//      attribute-position interpolations like `<p class="${cls}">hi</p>`
//      work correctly: the sub tokenizer sees a well-formed attribute
//      value and emits a single string token, which is then split at the
//      hole boundary in the output.
//   3. Splices the result back into the JS stream, preserving the
//      original interpolation tokens (`${`, expression, `}`) verbatim.
//
// The backticks at the start and end of the template are emitted as
// synthetic `template` tokens so they stay styled.

// every sub pipeline call hands the scanners a freshly sliced vocabulary, so
// these caches match by content, keys are snapshot copies so a vocabulary
// that grows after caching never matches a stale entry
interface TypeIds {
  identifier_id: number;
  template_id: number;
  punctuation_id: number;
}

const VOCAB_CACHE_SIZE = 4;
const type_id_keys: string[][] = [];
const type_id_vals: TypeIds[] = [];
// the scanner sees the same token_types array at every position of a stream
let last_type_ids_key: string[] | null = null;
let last_type_ids: TypeIds | null = null;

export function find_vocab(keys: string[][], token_types: string[]): number {
  const len = token_types.length;
  outer: for (let c = keys.length - 1; c >= 0; c--) {
    const key = keys[c];
    if (key.length !== len) continue;
    for (let k = 0; k < len; k++) {
      if (key[k] !== token_types[k]) continue outer;
    }
    return c;
  }
  return -1;
}

export function remember_vocab<T>(
  keys: string[][],
  vals: T[],
  token_types: string[],
  val: T,
): void {
  if (keys.length === VOCAB_CACHE_SIZE) {
    keys.shift();
    vals.shift();
  }
  keys.push(token_types.slice());
  vals.push(val);
}

function get_type_ids(token_types: string[]): TypeIds {
  if (token_types === last_type_ids_key) return last_type_ids!;
  const hit = find_vocab(type_id_keys, token_types);
  let ids: TypeIds;
  if (hit >= 0) ids = type_id_vals[hit];
  else {
    ids = {
      identifier_id: token_types.indexOf("identifier"),
      template_id: token_types.indexOf("template"),
      punctuation_id: token_types.indexOf("punctuation"),
    };
    remember_vocab(type_id_keys, type_id_vals, token_types, ids);
  }
  last_type_ids_key = token_types;
  last_type_ids = ids;
  return ids;
}

// html reads < followed by a space as text, so a hole right after < starts with a letter
function fill_html_hole(virtual_source: string, len: number): string {
  return virtual_source.endsWith("<") ? "x" + " ".repeat(len - 1) : " ".repeat(len);
}

/**
 * Scanner called at each host token position. Returns a GroupDescriptor if
 * a tagged template starts here, or null otherwise. Matches `GroupScanFn`.
 */
export function scan_tagged_template(
  tokens: Uint32Array,
  input: string,
  i: number,
  token_types: string[],
): GroupDescriptor | null {
  const { identifier_id, template_id, punctuation_id } = get_type_ids(token_types);
  if (identifier_id < 0 || template_id < 0 || punctuation_id < 0) return null;
  const count = tokens.length / 3;
  if (i >= count) return null;

  // fast reject: trigger is an identifier. If the current token isn't an
  // identifier, no work to do — this rejects 99% of positions on a typical
  // token stream before any source-text comparison.
  if (tokens[i * 3] !== identifier_id) return null;
  const tag_start = tokens[i * 3 + 1];
  const tag_end = tokens[i * 3 + 2];
  // compare in place: slicing here allocated a string for every identifier.
  let language: LanguageFn;
  const tag_len = tag_end - tag_start;
  if (tag_len === 4 && input.startsWith("html", tag_start)) language = html_default;
  else if (tag_len === 3 && input.startsWith("css", tag_start)) language = css_default;
  else return null;

  const first_chunk = i + 1;
  if (first_chunk >= count || tokens[first_chunk * 3] !== template_id) return null;
  const first_start = tokens[first_chunk * 3 + 1];
  if (input[first_start] !== "`") return null;

  const regions: Region[] = [];
  // opening backtick as a synthetic template token (one char).
  regions.push({
    kind: "synthetic",
    source_start: first_start,
    source_end: first_start + 1,
    type_name: "template",
  });

  let k = first_chunk;
  let in_hole = false;
  let depth = 0;
  let hole_tok_start = 0;
  let hole_source_start = 0;

  while (k < count) {
    const tk = tokens[k * 3];
    const ts = tokens[k * 3 + 1];
    const te = tokens[k * 3 + 2];

    if (!in_hole) {
      if (tk === template_id) {
        // a content chunk. The first chunk has a leading backtick;
        // the last chunk has a trailing backtick (marking end of
        // group). Both can be the same chunk for a non-interpolated
        // template like `html`<div></div>`` — in which case the
        // single token contains both backticks. BUT for a 1-char
        // first chunk (a bare opening backtick followed immediately
        // by `${`, as in `html`${x}``), the single char is ONLY the
        // opening — it is not simultaneously a closing. `start_offset`
        // below guards against treating the same byte as both.
        const is_first = k === first_chunk;
        const start_offset = is_first ? 1 : 0;
        const has_closing_backtick = te - ts > start_offset && input[te - 1] === "`";
        const content_start = ts + start_offset;
        const content_end = has_closing_backtick ? te - 1 : te;
        if (content_end > content_start) {
          regions.push({
            kind: "content",
            source_start: content_start,
            source_end: content_end,
          });
        }
        k++;
        if (has_closing_backtick) {
          // closing backtick as a synthetic template token.
          regions.push({
            kind: "synthetic",
            source_start: te - 1,
            source_end: te,
            type_name: "template",
          });
          // the trigger identifier (`html`/`css`) stays in the
          // host stream — only the template chunks + interpolations
          // are replaced.
          return {
            token_start: first_chunk,
            token_end: k,
            regions,
            language,
            fill_hole: language === html_default ? fill_html_hole : undefined,
          };
        }
      } else if (tk === punctuation_id && te - ts === 2 && input.startsWith("${", ts)) {
        // start of interpolation hole. Brace depth begins at 1.
        in_hole = true;
        hole_tok_start = k;
        hole_source_start = ts;
        depth = 1;
        k++;
      } else {
        // unexpected token between template chunks → malformed. Bail.
        return null;
      }
    } else {
      // inside an interpolation. Track brace depth via any `{` / `}`
      // chars that appear in punctuation tokens (object literals,
      // function bodies, nested `${` all contribute).
      if (tk === punctuation_id) {
        const src = input.slice(ts, te);
        for (let c = 0; c < src.length; c++) {
          const ch = src.charCodeAt(c);
          if (ch === 0x7b /* { */) depth++;
          else if (ch === 0x7d /* } */) depth--;
        }
        if (depth === 0) {
          // hole closes at this token. Record it and resume content.
          regions.push({
            kind: "hole",
            source_start: hole_source_start,
            source_end: te,
            token_start: hole_tok_start,
            token_end: k + 1,
          });
          in_hole = false;
        }
      }
      k++;
    }
  }
  // ran off the end without a closing backtick — malformed template.
  return null;
}

// ---------------------------------------------------------------------------
// JSDoc comment embedding
// ---------------------------------------------------------------------------
//
// A `/** … */` comment is an embedded language the same way a tagged
// template is: the host grammar emits it as one `comment` token, and this
// scanner hands its body to the jsdoc grammar so tags and type
// expressions come back as their own tokens. Prose stays `comment`, so
// the only visible change is the structured parts.
//
// The host tokenizes a block comment as two tokens — the body (which
// carries the opening `/*`) and the closing `*/`. Only the body is
// replaced: `/**` is re-emitted as a synthetic `comment` token and
// everything after it becomes the content region.

// per-token_types comment id cache, same rationale as get_type_ids above:
// the scanner runs once per host token position, so the lookup must not
// be an indexOf per call.
const comment_id_keys: string[][] = [];
const comment_id_vals: number[] = [];
let last_comment_key: string[] | null = null;
let last_comment_id = -1;

function get_comment_id(token_types: string[]): number {
  if (token_types === last_comment_key) return last_comment_id;
  const hit = find_vocab(comment_id_keys, token_types);
  let id: number;
  if (hit >= 0) id = comment_id_vals[hit];
  else {
    id = token_types.indexOf("comment");
    remember_vocab(comment_id_keys, comment_id_vals, token_types, id);
  }
  last_comment_key = token_types;
  last_comment_id = id;
  return id;
}

let jsdoc_fn: LanguageFn | undefined;
// the grammar is compiled on first use, not at module load: a consumer
// whose sources carry no doc comments never pays for it.
const jsdoc_default: LanguageFn = (src) =>
  (jsdoc_fn ??= create_language(compile(jsdoc_grammar))())(src);

/**
 * Scanner called at each host token position. Returns a GroupDescriptor if
 * a doc comment starts here, or null otherwise. Matches `GroupScanFn`.
 */
export function scan_jsdoc(
  tokens: Uint32Array,
  input: string,
  i: number,
  token_types: string[],
): GroupDescriptor | null {
  const comment_id = get_comment_id(token_types);
  if (comment_id < 0) return null;
  const count = tokens.length / 3;
  if (i >= count) return null;
  if (tokens[i * 3] !== comment_id) return null;

  const start = tokens[i * 3 + 1];
  const end = tokens[i * 3 + 2];
  // `/**` plus at least one body character. the length test also keeps
  // the transform's fixed-point iteration from re-entering: the synthetic
  // `/**` token this emits is exactly three characters long, and `/**/`
  // (an empty block comment) tokenizes as a two-character `/*` body.
  if (end - start <= 3) return null;
  if (input.charCodeAt(start) !== 0x2f /* / */) return null;
  if (input.charCodeAt(start + 1) !== 0x2a /* * */) return null;
  if (input.charCodeAt(start + 2) !== 0x2a /* * */) return null;

  return {
    token_start: i,
    token_end: i + 1,
    regions: [
      { kind: "synthetic", source_start: start, source_end: start + 3, type_name: "comment" },
      { kind: "content", source_start: start + 3, source_end: end },
    ],
    language: jsdoc_default,
  };
}

// ---------------------------------------------------------------------------
// class_name_promoter
// ---------------------------------------------------------------------------
//
// Promotes identifiers to `class_name` when they appear in positions that
// syntactically denote a class/interface name:
//
//   class Foo { }                     Foo
//   class Foo extends Bar { }         Foo, Bar
//   class Foo extends pkg.Bar { }     Foo, Bar   (only the last in a chain)
//   class Foo<T> extends Bar<U> { }   Foo, Bar   (generics skipped)
//   class Foo implements A, B { }     Foo, A, B
//   interface Foo { }                 Foo
//   interface Foo extends A, B { }    Foo, A, B
//   new Foo()                         Foo
//   new pkg.util.Foo()                Foo       (last-in-chain)
//   x instanceof Foo                  Foo
//
// claims emit at the class_name table precedence (50), which outranks the
// function (30) and type (45) claims that may target the same token in a
// shared batch -- matching the old sequential behaviour where this pass ran
// last and re-promoted `identifier` / `type` / `function` tokens in these
// positions.

const class_name_promoter_fn: ClaimFn = (input, tokens, token_types, sink) => {
  const view = make_token_view(input, tokens, token_types);
  const n = view.count;
  if (n === 0) return;

  const identifier_id = token_types.indexOf("identifier");
  const keyword_id = token_types.indexOf("keyword");
  const punctuation_id = token_types.indexOf("punctuation");
  const operator_id = token_types.indexOf("operator");
  const type_id = token_types.indexOf("type");
  const function_id = token_types.indexOf("function");

  if (identifier_id < 0 || keyword_id < 0) return;

  let class_name_id = token_types.indexOf("class_name");
  if (class_name_id < 0) {
    class_name_id = token_types.length;
    token_types.push("class_name");
  }
  const class_name_prec = precedence_for("class_name");

  // next-non-trivia convention for this pass matches the rest: returns
  // the index of the first non-trivia at or after `from`, or -1. the old
  // implementation returned `n` on failure; keep the same caller shape
  // by checking `>= 0` instead of `< n`.
  const skip_trivia = (from: number): number => view.next_non_trivia(from);

  // a name-shaped token: identifier, TS `type` (our own pass may have
  // already promoted it), or `function` (the JS probe mis-classifies
  // `new Foo(`, `instanceof Foo` as `function` because of the trailing
  // `(`). all three are eligible for re-promotion to `class_name`.
  const is_name_token = (i: number): boolean => {
    if (i < 0 || i >= n) return false;
    const k = view.kind_of(i);
    return k === identifier_id || k === type_id || k === function_id;
  };

  // skip a balanced `<...>` angle group starting at `from` (which points at
  // the opening `<`). returns the index after the closing `>`.
  const skip_angles = (from: number): number => {
    if (from < 0 || from >= n) return from;
    if (view.kind_of(from) !== operator_id || view.text_of(from) !== "<") {
      return from;
    }
    let depth = 1;
    let j = from + 1;
    while (j < n && depth > 0) {
      if (!view.is_trivia(j) && view.kind_of(j) === operator_id) {
        const t = view.text_of(j);
        if (t === "<") depth++;
        else if (t === ">") depth--;
      }
      j++;
    }
    return j;
  };

  // walk a dotted identifier chain (`foo.bar.Baz`), promote the LAST
  // identifier to `class_name`. returns index after the chain.
  const promote_chain_last = (from: number): number => {
    let j = skip_trivia(from);
    let last = -1;
    while (j >= 0 && j < n) {
      if (!is_name_token(j)) break;
      last = j;
      j = skip_trivia(j + 1);
      if (j >= 0 && view.kind_of(j) === punctuation_id && view.text_of(j) === ".") {
        j = skip_trivia(j + 1);
        continue;
      }
      break;
    }
    if (last >= 0) sink.emit(last, class_name_id, class_name_prec);
    return j < 0 ? n : j;
  };

  // walk a comma-separated list of (chain [<generics>]) entries. returns
  // index after the list.
  const promote_list = (from: number): number => {
    let j = skip_trivia(from);
    while (j >= 0 && j < n) {
      if (!is_name_token(j)) break;
      j = promote_chain_last(j);
      j = skip_trivia(j);
      if (j >= 0 && view.kind_of(j) === operator_id && view.text_of(j) === "<") {
        j = skip_angles(j);
        j = skip_trivia(j);
      }
      if (j >= 0 && view.kind_of(j) === punctuation_id && view.text_of(j) === ",") {
        j = skip_trivia(j + 1);
        continue;
      }
      break;
    }
    return j < 0 ? n : j;
  };

  for (let i = 0; i < n; i++) {
    if (view.is_trivia(i)) continue;
    if (view.kind_of(i) !== keyword_id) continue;
    const kw = view.text_of(i);

    if (kw === "class" || kw === "interface") {
      // head: [name] [<...>] [extends LIST]* [implements LIST]?  {
      let j = skip_trivia(i + 1);
      if (is_name_token(j)) {
        sink.emit(j, class_name_id, class_name_prec);
        j = skip_trivia(j + 1);
      }
      if (j >= 0 && view.kind_of(j) === operator_id && view.text_of(j) === "<") {
        j = skip_angles(j);
        j = skip_trivia(j);
      }
      // extends / implements can appear in either order syntactically,
      // but typescript only accepts extends-before-implements. allow
      // both and iterate up to twice.
      for (let iter = 0; iter < 2; iter++) {
        j = skip_trivia(j);
        if (
          j >= 0 &&
          view.kind_of(j) === keyword_id &&
          (view.text_of(j) === "extends" || view.text_of(j) === "implements")
        ) {
          j = promote_list(j + 1);
          continue;
        }
        break;
      }
      continue;
    }

    if (kw === "new" || kw === "instanceof") {
      promote_chain_last(i + 1);
      continue;
    }
  }
};

export const class_name_promoter: ClaimingReclassifier = as_claim_producer(class_name_promoter_fn);

// restoration of distinctions the grammar no longer emits. the grammar
// emits every call-site name and every "true"/"false" as `identifier`;
// these two passes restore the `function` and `boolean` token types so
// themes that rely on them keep working by default.
export const promote_boolean_literals: Reclassifier = promote_by_text_set("identifier", "boolean", [
  "true",
  "false",
]);

export const promote_call_site_functions: Reclassifier = promote_function_calls(
  "identifier",
  "function",
  { plain: true },
  { trivia: ["comment"] },
);

// UPPER_SNAKE_CASE identifiers read as convention-declared constants in JS
// (e.g. `MAX_SIZE`, `PI`, `HTTP_STATUS`). purely text-predicated so it's
// safe everywhere — function / property passes already work on the
// `identifier` stream they observe post-promotion.
export const promote_js_constants: Reclassifier = promote_by_upper_snake_case(
  "identifier",
  "constant",
);

// promotes identifiers introduced by a `const` declaration to `constant`.
// covers simple bindings (`const x = 1`), comma-separated bindings
// (`const x = 1, y = 2`), object destructuring with renaming / defaults
// / rest (`const { a, b: c, d = 5, ...rest } = o`), array destructuring
// (`const [a, , b, ...r] = arr`), and nested patterns. TS-style type
// annotations (`const x: Map<K, V> = foo`) are treated as RHS and their
// contents aren't tagged; the binding identifier (`x`) is still tagged.
//
// claims emit BELOW the function precedence (30): a function-valued const
// (`const foo = () => ...`) gets a competing function claim from
// function_variable_rules in the same batch, and the function claim is
// the one that should win.
const CONST_BINDING_PREC = 25;

/**
 * index of the whole module star after the import or export keyword at i, else -1
 * @example import * as ns from "x"
 * @example import def, * as ns from "x"
 * @example export * from "x"
 * @example export type * as ns from "x"
 */
function module_star_after(
  view: TokenView,
  i: number,
  operator_id: number,
  punctuation_id: number,
): number {
  let j = view.next_non_trivia(i + 1);
  if (j < 0) return -1;
  const k = view.next_non_trivia(j + 1);
  if (k >= 0 && view.kind_of(k) === punctuation_id && view.text_of(k) === ",") {
    j = view.next_non_trivia(k + 1);
  } else if (view.text_of(j) === "type") {
    j = k;
  }
  if (j < 0 || view.kind_of(j) !== operator_id || view.text_of(j) !== "*") return -1;
  return j;
}

// claimed from a constant pass so the star gates with constant fidelity
const MODULE_STAR_PREC = precedence_for("constant");

const promote_js_const_bindings_fn: ClaimFn = (input, tokens, token_types, sink) => {
  const identifier_id = token_types.indexOf("identifier");
  const keyword_id = token_types.indexOf("keyword");
  const operator_id = token_types.indexOf("operator");
  const punctuation_id = token_types.indexOf("punctuation");
  if (identifier_id < 0 || keyword_id < 0 || operator_id < 0 || punctuation_id < 0) {
    return;
  }
  let constant_id = token_types.indexOf("constant");
  if (constant_id < 0) {
    constant_id = token_types.length;
    token_types.push("constant");
  }

  const view = make_token_view(input, tokens, token_types);
  const n = view.count;

  for (let i = 0; i < n; i++) {
    if (view.is_trivia(i)) continue;
    if (view.kind_of(i) !== keyword_id) continue;
    const kw = view.text_of(i);
    if (kw === "import" || kw === "export") {
      const star = module_star_after(view, i, operator_id, punctuation_id);
      if (star >= 0) sink.emit(star, constant_id, MODULE_STAR_PREC);
      continue;
    }
    if (kw !== "const") continue;

    // bracket depth of destructuring patterns; depth 0 is the top of the
    // binding list. the parallel is_object_pattern stack records whether
    // each open bracket is `{` — inside `{...}` an identifier followed
    // by `:` is the SOURCE key, not the binding.
    let depth = 0;
    const is_object_pattern: boolean[] = [];
    // tracks `<...>` for TS generic arguments while skipping a type
    // annotation or RHS expression. commas inside `<>` must not be
    // treated as binding-list separators.
    let angle_depth = 0;
    // next identifier is a new binding position (true just past `const`,
    // past `,` at any depth, past `:` inside an object pattern, or past
    // `...` rest marker).
    let at_binding_start = true;
    // inside `= expr` or `: TypeAnnotation` — don't tag identifiers.
    // resets at `,` at or below skip_base_depth, or at matching bracket
    // pop, or at `;` at depth 0.
    let skipping_rhs = false;
    let skip_base_depth = 0;

    let k = view.next_non_trivia(i + 1);
    if (k < 0) continue;
    for (; k < n; k++) {
      if (view.is_trivia(k)) continue;
      const kind = view.kind_of(k);
      const text = view.text_of(k);

      if (kind === punctuation_id) {
        for (let c = 0; c < text.length; c++) {
          const ch = text[c];
          if (ch === "{") {
            depth++;
            is_object_pattern.push(true);
            at_binding_start = true;
          } else if (ch === "[") {
            depth++;
            is_object_pattern.push(false);
            at_binding_start = true;
          } else if (ch === "(") {
            depth++;
            is_object_pattern.push(false);
            at_binding_start = false;
          } else if (ch === "}" || ch === "]" || ch === ")") {
            if (depth === 0) {
              k = n;
              break;
            }
            depth--;
            is_object_pattern.pop();
            if (skipping_rhs && depth < skip_base_depth) {
              skipping_rhs = false;
            }
            at_binding_start = false;
          } else if (ch === ",") {
            if (skipping_rhs && depth === skip_base_depth && angle_depth === 0) {
              skipping_rhs = false;
            }
            if (!skipping_rhs) at_binding_start = true;
          } else if (ch === ";") {
            if (depth === 0) {
              k = n;
              break;
            }
          } else if (ch === ":") {
            if (depth > 0 && is_object_pattern[is_object_pattern.length - 1]) {
              at_binding_start = true;
            } else if (!skipping_rhs) {
              skipping_rhs = true;
              skip_base_depth = depth;
            }
          } else {
            at_binding_start = false;
          }
        }
        continue;
      }

      if (kind === operator_id) {
        if (text === "<") {
          angle_depth++;
          at_binding_start = false;
          continue;
        }
        if (text === ">") {
          if (angle_depth > 0) angle_depth--;
          at_binding_start = false;
          continue;
        }
        if (text === ">>") {
          if (angle_depth >= 2) angle_depth -= 2;
          else angle_depth = 0;
          at_binding_start = false;
          continue;
        }
        if (text === ">>>") {
          if (angle_depth >= 3) angle_depth -= 3;
          else angle_depth = 0;
          at_binding_start = false;
          continue;
        }
        if (text === "=" && !skipping_rhs) {
          skipping_rhs = true;
          skip_base_depth = depth;
          at_binding_start = false;
          continue;
        }
        if (text === "..." && !skipping_rhs) {
          at_binding_start = true;
          continue;
        }
        at_binding_start = false;
        continue;
      }

      if (kind === keyword_id) {
        // `for (const x of xs)` / `for (const x in xs)` — the scanner
        // has already tagged `x` by the time we reach `of`/`in`. stop
        // here so we don't walk into the iterable expression.
        if ((text === "of" || text === "in") && depth === 0) {
          k = n;
          break;
        }
        // the outer loop starts a fresh scan at every `const` keyword (`as
        // const` and `<const T>` included), and that scan promotes all this
        // one would from here on, so this one can stop. this test must stay
        // the outer loop's scan-start test: narrow that one alone and
        // `const a = [1] as const, b = 2` loses `b` (typescript
        // language.test.ts pins it). without a `;` this scan would otherwise
        // run on to the end of the input from every `const`.
        if (text === "const" && depth === 0) {
          k = n;
          break;
        }
        at_binding_start = false;
        continue;
      }

      if (kind === identifier_id && !skipping_rhs && at_binding_start) {
        const in_object_pattern = depth > 0 && is_object_pattern[is_object_pattern.length - 1];
        let is_source_key = false;
        if (in_object_pattern) {
          const nxt = view.next_non_trivia(k + 1);
          if (nxt >= 0 && view.kind_of(nxt) === punctuation_id && view.text_of(nxt) === ":") {
            is_source_key = true;
          }
        }
        if (!is_source_key) {
          sink.emit(k, constant_id, CONST_BINDING_PREC);
        }
      }
      at_binding_start = false;
    }
  }
};

export const promote_js_const_bindings: ClaimingReclassifier = as_claim_producer(
  promote_js_const_bindings_fn,
);

// parameter promotion: tag identifiers in parameter position as `parameter`.
// covers every function form:
//   - function declarations / expressions:  `function f(a, b) {}`
//   - generator / async variants:            `async function* f(a) {}`
//   - arrow functions with paren param list: `(a, b) => ...`
//   - single-ident arrows:                   `x => ...`, `async x => ...`
//   - class methods and accessors:           `class C { m(a){} get p(){} set p(v){} *g(){} }`
//   - object method shorthand:               `{ m(a){} get p(){} }`
//   - TS parameter properties:               `constructor(public readonly n: T) {}`
// strategy: one linear pass with a small brace-scope stack that distinguishes
// class / interface / object-literal bodies from plain blocks. at each `(`
// we peek for `=>` after the matching `)` (skipping an optional TS return
// type) to detect arrow parameter lists; at each identifier in a member-
// start position we peek for `(` to detect method shorthand. the param
// walker then tags identifiers at paren-depth 1, transparent to `...rest`
// and to the member modifiers a parameter property may carry, and skips
// defaults / destructuring sub-trees.

// promote_js_parameters is the JS family's four canonical param-list opener
// shapes as rewrite rules over the `params()` walk construct (tag the first
// identifier at depth 1 per chunk, transparent to `...rest`, suspend after
// `=` until the next `,`). reused by TS / TSX with the same rules. the
// member rules read the shared frame table: at_start plus a DIRECT object /
// class / interface frame, so member starts nested inside call parens
// don't count as method positions.
const JS_PARAM_WALK = {
  into: "p",
  default_introducer: "=",
  transparent_texts_for_type: [
    { type: "operator", texts: ["..."] },
    { type: "keyword", texts: MEMBER_LEADING_KEYWORDS },
  ],
};
const MEMBER_BRACE_KINDS = ["class", "object", "interface"];
const member_method_rule = (type_name: string, value?: string[]): RewriteRule => ({
  anchor: {
    type_name,
    value,
    at_start: true,
    frame_kinds: MEMBER_BRACE_KINDS,
    frame_direct: true,
  },
  // a generic method puts its type parameters between the name and the
  // paren -- `make<T>(base: T)` -- so the walk has to step over them the
  // same way the function-declaration rule does.
  when: params({ ...JS_PARAM_WALK, skip_generics: true }),
  rewrite: { p: "parameter" },
});

export const js_parameter_rules: RewriteRule[] = [
  // function declaration / expression: function [*] [name] [<generics>] (
  {
    anchor: type("keyword", "function"),
    when: seq(
      optional(type("operator", "*")),
      optional(any_of(type("identifier"), type("function"))),
      params({ ...JS_PARAM_WALK, skip_generics: true }),
    ),
    rewrite: { p: "parameter" },
  },
  // member method: identifier (or call-site-promoted function, or a
  // method-leading keyword used as a method name) at member start of a
  // class / object / interface body, followed by `(`. interface method
  // signatures get the same treatment as class methods so their param
  // names highlight the same way users expect.
  member_method_rule("identifier"),
  member_method_rule("function"),
  member_method_rule("keyword", MEMBER_LEADING_KEYWORDS),
  // arrow function `(...) =>`, including `(x): T => ...` (TS return type).
  // skipped when in type position (`: (x: T) => Y` is a type signature).
  {
    anchor: "punctuation",
    when: params({
      ...JS_PARAM_WALK,
      find_open: "arrow",
      skip_ts_return_type: true,
      skip_in_type_position: true,
    }),
    rewrite: { p: "parameter" },
  },
  // single-identifier arrow: `x => ...`. tags the identifier itself.
  { anchor: "identifier", when: type("operator", "=>"), rewrite: "parameter" },
  { anchor: "function", when: type("operator", "=>"), rewrite: "parameter" },
];

export const promote_js_parameters: Reclassifier = rewrite_types(js_parameter_rules, {
  trivia: ["comment"],
});

// namespace promotion: targets positions where the syntax unambiguously
// marks an identifier as a module/namespace binding. covers:
//   - `import * as X from "..."`  → X = namespace  (both JS and TS)
//     also after a default binding or ts import type
//   - `export * as X from "..."`  → X = namespace  (both JS and TS)
//   - `import X = require("...")` → X = namespace  (TS)
//   - `namespace X { ... }`       → X = namespace  (TS)
//   - `module X { ... }`          → X = namespace  (TS, deprecated)
// everything else (default imports, dotted property chains) is left alone
// because identifying those as namespace would need scope tracking.
// namespace positions are syntactically unambiguous (`* as X`,
// `namespace X {`), so they outrank positional inferences that can
// overclaim the same token -- specifically the TS type promoter's
// `as`-cast heuristic firing on `import * as X` (type, 45). casing
// constants (55) still win: `import * as FOO` reads as a constant
// binding by author convention.
const NAMESPACE_PREC = 46;

const promote_js_namespaces_fn: ClaimFn = (input, tokens, token_types, sink) => {
  const identifier_id = token_types.indexOf("identifier");
  const keyword_id = token_types.indexOf("keyword");
  const operator_id = token_types.indexOf("operator");
  const punctuation_id = token_types.indexOf("punctuation");
  if (identifier_id < 0 || keyword_id < 0) return;
  let namespace_id = token_types.indexOf("namespace");
  if (namespace_id < 0) {
    namespace_id = token_types.length;
    token_types.push("namespace");
  }
  const namespace_prec = NAMESPACE_PREC;
  const view = make_token_view(input, tokens, token_types);
  const n = view.count;

  for (let i = 0; i < n; i++) {
    if (view.is_trivia(i)) continue;
    if (view.kind_of(i) !== keyword_id) continue;
    const kw = view.text_of(i);

    // `import * as X from "..."` / `export * as X from "..."` — X is a
    // namespace binding. same shape after the keyword, so both branches
    // share the lookahead.
    if (kw === "import" || kw === "export") {
      const j = module_star_after(view, i, operator_id, punctuation_id);
      if (j < 0) continue;
      const as = view.next_non_trivia(j + 1);
      if (as < 0 || view.kind_of(as) !== keyword_id || view.text_of(as) !== "as") {
        continue;
      }
      const name = view.next_non_trivia(as + 1);
      if (name >= 0 && view.kind_of(name) === identifier_id) {
        sink.emit(name, namespace_id, namespace_prec);
      }
      continue;
    }

    // TS `namespace Foo { ... }` and the deprecated `module Foo { ... }`.
    if (kw === "namespace" || kw === "module") {
      const name = view.next_non_trivia(i + 1);
      if (name >= 0 && view.kind_of(name) === identifier_id) {
        sink.emit(name, namespace_id, namespace_prec);
      }
      continue;
    }
  }
};

export const promote_js_namespaces: ClaimingReclassifier =
  as_claim_producer(promote_js_namespaces_fn);

// pipeline entries are either fidelity-gated (wrapped with `tag(...)`) or
// always-on (plain reclassifier). the language factory drops every tagged
// entry under `fidelity: 'low'`; under `fidelity: ['function', ...]` it
// keeps tagged entries whose `produces` intersects the allowlist. the
// tagged-template embedder is always-on — embeds are not an identifier
// fidelity axis.
/**
 * The host embeds every group the same way, so both scanners share one
 * `embed_interleaved` pass rather than paying for two walks of the token
 * stream. Each rejects on its trigger token type before touching the
 * source, so the one that does not own a position costs a comparison.
 */
export function scan_embedded_groups(
  tokens: Uint32Array,
  input: string,
  i: number,
  token_types: string[],
): GroupDescriptor | null {
  return (
    scan_tagged_template(tokens, input, i, token_types) ?? scan_jsdoc(tokens, input, i, token_types)
  );
}

export const EMBEDDED_GROUP_TRIGGERS = ["identifier", "comment"];

function is_ascii_word_char(code: number): boolean {
  return (
    (code >= 0x61 && code <= 0x7a) ||
    (code >= 0x41 && code <= 0x5a) ||
    (code >= 0x30 && code <= 0x39) ||
    code === 0x5f ||
    code === 0x24
  );
}

/**
 * true whenever scan_embedded_groups could find a group, a doc comment
 * opener or a backtick whose nearest preceding word ends in html or css
 */
export function may_embed_groups(input: string): boolean {
  if (input.includes("/**")) return true;
  let tick = input.indexOf("`");
  while (tick !== -1) {
    // the grammar drops some characters without a token, so skipping every
    // non word character keeps this a superset
    let end = tick;
    while (end > 0 && !is_ascii_word_char(input.charCodeAt(end - 1))) end--;
    if (input.startsWith("css", end - 3) || input.startsWith("html", end - 4)) return true;
    tick = input.indexOf("`", tick + 1);
  }
  return false;
}

export const reclassifiers: LanguagePipeline = [
  // frame_track first: every subsequent claim reclassifier that needs
  // scope-aware data reads from `result.frames`. languages that reuse
  // claim_property_scope (TS, TSX, Svelte) must include js_frame_track in
  // their own pipelines too.
  // before the frame tracker, so it reads only the keywords that stay
  always(classify_contextual_names, "shape"),
  always(js_frame_track, "type_claim"),
  // correctness, not enrichment: a reserved word in a name position is
  // wrong at any fidelity. a barrier, so the claim batch below sees the
  // corrected stream and its ordinary identifier rules do the rest.
  always(classify_reserved_names, "shape"),
  // every pass below except the embedder is a claim producer: the runner
  // batches them against the same frozen base stream, claims merge by
  // precedence (ties resolve to the earlier pipeline entry), and the
  // winners apply in one flush. ordering between these entries no longer
  // decides conflicts -- the precedences do: constant (55) beats
  // class_name (50) beats function (30) beats const-binding constant
  // claims (25) beats property (20) beats parameter (15).
  tag(promote_js_constants, ["constant"]),
  tag(rewrite_types(function_variable_rules, { trivia: ["comment"] }), ["function"]),
  tag(promote_js_const_bindings, ["constant"]),
  // claim_property_scope replaces three previous passes (property_rules,
  // interface_member_promoter, class_field_demoter) with a single scope-
  // aware claim producer. class fields never get a property claim at all
  // (class-kind frames are excluded at emit time), and object method
  // shorthands emit `function` at 30 directly, so no post-hoc fixup pass
  // is needed.
  tag(claim_property_scope, ["property"]),
  tag(class_name_promoter, ["class_name"]),
  tag(promote_js_parameters, ["parameter"]),
  tag(promote_js_namespaces, ["namespace"]),
  // tagged templates and doc comments are both embeds, so they run at
  // every fidelity setting -- same rule as CSS inside a `<style>` tag.
  always(
    embed_interleaved({
      scan: scan_embedded_groups,
      trigger_types: EMBEDDED_GROUP_TRIGGERS,
      may_match: may_embed_groups,
    }),
    "embed",
  ),
];
