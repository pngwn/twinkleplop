// Svelte reclassifier bundle.
//
// The Svelte grammar produces three kinds of "raw" tokens that get handed
// off to sub-languages via embed_grammars:
//
//   - raw_script: content of `<script>…</script>` → JavaScript
//   - raw_style:  content of `<style>…</style>`  → CSS
//   - raw_svelte_expression:
//       content of `{…}` interpolations and block-expression heads
//       → JavaScript
//
// We also post-process `expression` braces: a `{` that opens a block or
// at-directive form (immediately followed by `#`, `:`, `/`, `@`) is more
// useful as `punctuation` than as `expression`, and the matching closing
// `}` gets the same treatment.
//
// a single stateful pass handles both braces in one walk. for each
// `expression "{"` whose next non-comment neighbour is a block/at-directive
// sigil, it records the open position, then scans forward for the next
// `expression "}"` and rewrites both to `punctuation`. this sidesteps the
// subtle ordering issue that two separate passes had: if `embed_grammars`
// runs before the close rewrite, the raw_svelte_expression token gets
// replaced by sub-language tokens (number, operator, etc) that a lookbehind
// trivia list cannot fully enumerate. walking once, in one pass, pairs
// braces by their own token type and does not depend on what the
// expression body has become.

import type { LanguageFn, LanguagePipeline, Reclassifier } from "@twinkleplop/core";
import { always, embed_grammars, matched_bracket } from "@twinkleplop/core";
import { tokenize as css_tokenize } from "@twinkleplop/css";
import { tokenize as js_tokenize } from "@twinkleplop/javascript";

// cached default-fidelity sub-tokenizers for embed call sites (see HTML
// package for rationale).
let js_fn: LanguageFn | undefined;
let css_fn: LanguageFn | undefined;
const js_default = (src: string) => (js_fn ??= js_tokenize())(src);
const css_default = (src: string) => (css_fn ??= css_tokenize())(src);

// retag block / at-directive braces from `expression` to `punctuation`.
// gate: a `{` whose next non-comment neighbour is a punctuation `#`, `:`,
// `/`, or `@` opens a block form (`{#if ...}`, `{@html ...}`); pair it
// with the matching `}` and retag both. ordinary interpolation braces
// without a sigil are left as `expression` so the grammar's embed splices
// JS inside them.
const rewrite_block_braces: Reclassifier = matched_bracket({
  open_type: "expression",
  open_text: "{",
  close_type: "expression",
  close_text: "}",
  post_open_required: { type: "punctuation", text_in: ["#", ":", "/", "@"] },
  retag_open_to: "punctuation",
  retag_close_to: "punctuation",
});

// the `as` that ends the list of an each block, `{#each xs as x}`, is
// svelte's, so it is a keyword even where javascript reads a name, as after
// a line break. The list may hold `as` as a name (`{#each as / 2 as x}`), so
// it is the last `as` outside brackets before the `}` that ends the head. The
// scan stops at the next template brace or block too, so a head misread with
// a `}` inside a regex costs no more than the text up to there
const OPENERS = "([{";
const CLOSERS = ")]}";
const each_as: Reclassifier = (input, result) => {
  const { tokens, token_types } = result;
  const block_id = token_types.indexOf("svelte_block");
  const identifier_id = token_types.indexOf("identifier");
  if (block_id < 0 || identifier_id < 0) return result;
  let keyword_id = token_types.indexOf("keyword");
  const punctuation_id = token_types.indexOf("punctuation");
  const expression_id = token_types.indexOf("expression");
  const n = tokens.length / 3;
  // jump from one `#each` in the text to its token, so a file pays only for its each heads
  for (let at = input.indexOf("#each"); at >= 0; at = input.indexOf("#each", at + 5)) {
    let lo = 0;
    let hi = n;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (tokens[mid * 3 + 1] <= at) lo = mid + 1;
      else hi = mid;
    }
    const i = lo;
    if (i >= n || tokens[i * 3] !== block_id || tokens[i * 3 + 1] !== at + 1) continue;
    let depth = 0;
    let last = -1;
    let j = i + 1;
    for (; j < n && depth >= 0; j++) {
      const type = tokens[j * 3];
      const start = tokens[j * 3 + 1];
      const end = tokens[j * 3 + 2];
      if (type === block_id) break;
      if (type === punctuation_id || type === expression_id) {
        for (let k = start; k < end && depth >= 0; k++) {
          const c = input.charAt(k);
          if (OPENERS.includes(c)) depth++;
          else if (CLOSERS.includes(c)) depth--;
        }
        if (type === expression_id) break;
      } else if (depth === 0 && end - start === 2 && input.startsWith("as", start)) last = j;
    }
    if (last >= 0 && tokens[last * 3] === identifier_id) {
      if (keyword_id < 0) keyword_id = token_types.push("keyword") - 1;
      tokens[last * 3] = keyword_id;
    }
  }
  return result;
};

export const reclassifiers: LanguagePipeline = [
  always(rewrite_block_braces, "type_claim"),
  always(
    embed_grammars({
      raw_script: js_default,
      raw_style: css_default,
      raw_svelte_expression: js_default,
    }),
    "embed",
  ),
  always(each_as, "embed"),
];
