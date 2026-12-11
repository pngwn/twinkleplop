// bash reclassifiers.
//
// two passes:
//
// 1. extend_variables — the core grammar emits a 2-char `variable` token
//    for `$<letter|_>` expansions (the `$` sigil plus the first
//    identifier char). this pass walks the token stream and merges every
//    identifier-character prefix of the token that IMMEDIATELY follows a
//    variable into that variable token. if the following token has
//    remaining non-identifier characters after the prefix, it is SPLIT:
//    the ident prefix is absorbed into the variable and the non-ident
//    suffix stays with its original type.
//
//    why not do continuation in the grammar: a per-parent var-body
//    sub-state using `fallback(goto(parent))` would leak a copy of the
//    parent onto the state stack. cmd_sub / arith / conditional all call
//    leave() to close themselves, so leaking copies of them on the stack
//    breaks the pairing of opens and closes (`)` / `))` / `]]`).
//
// 2. promote_keywords — the grammar emits plain `identifier` tokens for
//    every word of letters/digits/underscores. this pass rewrites tokens
//    whose source text exactly matches a reserved word, builtin, or
//    boolean literal to the corresponding token type.
//
//    why not use keyword() in the grammar: twinkleplop's `keyword`
//    helper only checks the word-boundary AFTER the match, not before.
//    in an identifier like `main`, the reserved word `in` would match at
//    position 2 (the boundary after `in` is `(`, which passes). moving
//    keyword classification to a post-pass that only inspects whole
//    identifier tokens sidesteps every mid-word false-positive.

import {
  always,
  as_claim_producer,
  compile_word_table,
  promote_function_calls,
  tag,
  word_table_get,
} from "@twinkleplop/core";
import type {
  ClaimingReclassifier,
  LanguagePipeline,
  Reclassifier,
  TokenizeResult,
} from "@twinkleplop/core";
import { RESERVED_SET, BUILTIN_SET, BOOLEAN_SET, WORD_ENDS } from "./grammar.js";

const is_ident_char = (ch: string): boolean => {
  if (ch === "_") return true;
  if (ch >= "0" && ch <= "9") return true;
  if (ch >= "a" && ch <= "z") return true;
  if (ch >= "A" && ch <= "Z") return true;
  return false;
};

const count_ident_prefix = (src: string, start: number, end: number): number => {
  let i = start;
  while (i < end && is_ident_char(src[i])) i++;
  return i - start;
};

export const extend_variables: Reclassifier = (
  input: string,
  result: TokenizeResult,
): TokenizeResult => {
  const src_tokens = result.tokens;
  const token_types = result.token_types.slice();
  const n = src_tokens.length / 3;
  if (n === 0) return { tokens: src_tokens, token_types };

  const variable_id = token_types.indexOf("variable");
  if (variable_id < 0) return { tokens: src_tokens, token_types };

  const out: number[] = [];
  let i = 0;
  while (i < n) {
    const type = src_tokens[i * 3];
    const start = src_tokens[i * 3 + 1];
    const end = src_tokens[i * 3 + 2];

    if (type !== variable_id || i === n - 1) {
      out.push(type, start, end);
      i++;
      continue;
    }

    const next_type = src_tokens[(i + 1) * 3];
    const next_start = src_tokens[(i + 1) * 3 + 1];
    const next_end = src_tokens[(i + 1) * 3 + 2];

    if (next_start !== end) {
      out.push(type, start, end);
      i++;
      continue;
    }

    const prefix_len = count_ident_prefix(input, next_start, next_end);
    if (prefix_len === 0) {
      out.push(type, start, end);
      i++;
      continue;
    }

    const new_var_end = end + prefix_len;
    out.push(type, start, new_var_end);

    if (prefix_len === next_end - next_start) {
      i += 2;
    } else {
      out.push(next_type, new_var_end, next_end);
      i += 2;
    }
  }

  const new_tokens = new Uint32Array(out);
  return { tokens: new_tokens, token_types };
};

const BASH_WORDS = compile_word_table([RESERVED_SET, BUILTIN_SET, BOOLEAN_SET]);

// a char at `i` ends a shell word, or `i` is past either end of the input
const WORD_END_CODES = new Uint8Array(128);
for (const char of WORD_ENDS) WORD_END_CODES[char.charCodeAt(0)] = 1;
const ends_word = (input: string, i: number): boolean => {
  if (i < 0 || i >= input.length) return true;
  const code = input.charCodeAt(i);
  return code < 128 && WORD_END_CODES[code] === 1;
};

export const promote_keywords: Reclassifier = (
  input: string,
  result: TokenizeResult,
): TokenizeResult => {
  const tokens = new Uint32Array(result.tokens);
  const token_types = result.token_types.slice();
  const n = tokens.length / 3;
  if (n === 0) return { tokens, token_types };

  const identifier_id = token_types.indexOf("identifier");
  if (identifier_id < 0) return { tokens, token_types };

  const ensure = (name: string): number => {
    let id = token_types.indexOf(name);
    if (id < 0) {
      id = token_types.length;
      token_types.push(name);
    }
    return id;
  };
  const keyword_id = ensure("keyword");
  const builtin_id = ensure("builtin");
  const boolean_id = ensure("boolean");

  for (let i = 0; i < n; i++) {
    if (tokens[i * 3] !== identifier_id) continue;
    const start = tokens[i * 3 + 1];
    const end = tokens[i * 3 + 2];
    const word = word_table_get(BASH_WORDS, input, start, end);
    if (word === 0 || !ends_word(input, start - 1) || !ends_word(input, end)) continue;
    if (word === 1) tokens[i * 3] = keyword_id;
    else if (word === 2) tokens[i * 3] = builtin_id;
    else if (word === 3) tokens[i * 3] = boolean_id;
  }

  return { tokens, token_types };
};

// a token array as long as `src` that starts with its first `len` slots
const copy_prefix = (src: Uint32Array, len: number): Uint32Array => {
  const out = new Uint32Array(src.length);
  out.set(src.subarray(0, len));
  return out;
};

// fix_shapes — fix hex and base-N numeric literals in arithmetic, and a `:` inside a word.
//
// bash arithmetic accepts `0xff`, `0xDEADBEEF`, and `N#digits` (base-N)
// as numeric literals. the grammar can't tokenize these as one token
// inline: hex continuation chars are letters (`a`-`f` / `A`-`F`) which
// overlap with the identifier character class; base-N uses `#` as a
// separator which the grammar emits as punctuation. disambiguating in
// the state machine would require sub-states that leak the parent arith
// frame onto the stack (breaking the `))` close pairing), same as
// variable continuation.
//
// this pass merges the pieces:
//   - number ending in `0x` or `0X`, followed by an immediately adjacent
//     identifier, becomes one number token spanning both.
//   - number, followed by immediately adjacent `#` punctuation, followed
//     by an immediately adjacent number or identifier, becomes one
//     number token. this handles `2#1010`, `16#ff`, `64#Az` etc.
//
// the same pass drops a `:` builtin that is part of a word. the grammar
// reads `:` as the null builtin only when the char after it ends a word, so
// this drops one whose char before is part of the word, as in `https://`,
// leaving it plain as a `:` with a word char after it is. one pass over the
// tokens does both, and it copies them only when it changes one
export const fix_shapes: Reclassifier = (input: string, result: TokenizeResult): TokenizeResult => {
  const src_tokens = result.tokens;
  const token_types = result.token_types.slice();
  const n = src_tokens.length / 3;
  if (n === 0) return { tokens: src_tokens, token_types };

  const number_id = token_types.indexOf("number");
  const builtin_id = token_types.indexOf("builtin");
  if (number_id < 0 && builtin_id < 0) return { tokens: src_tokens, token_types };

  const identifier_id = token_types.indexOf("identifier");
  const punctuation_id = token_types.indexOf("punctuation");

  let out: Uint32Array | null = null;
  let w = 0;
  let i = 0;
  while (i < n) {
    const type = src_tokens[i * 3];
    const start = src_tokens[i * 3 + 1];
    const end = src_tokens[i * 3 + 2];

    if (
      type === builtin_id &&
      end === start + 1 &&
      input.charCodeAt(start) === 58 &&
      !ends_word(input, start - 1)
    ) {
      if (out === null) {
        out = copy_prefix(src_tokens, i * 3);
        w = i * 3;
      }
      i++;
      continue;
    }

    if (type !== number_id) {
      if (out !== null) {
        out[w++] = type;
        out[w++] = start;
        out[w++] = end;
      }
      i++;
      continue;
    }

    // hex extension: number starting with 0x/0X, greedily absorb every
    // adjacent number/identifier token. starts-with (not ends-with)
    // matters because digit continuation after `0x` already coalesces
    // into the number token — e.g. `0x0f` produces number "0x0" and
    // identifier "f", so the number no longer ends in "0x".
    // greediness handles mixed runs like `0xff0f` where tokenization
    // alternates between ident and digit chunks.
    if (identifier_id >= 0) {
      const num_src = input.slice(start, end);
      if (num_src.startsWith("0x") || num_src.startsWith("0X")) {
        let merged_end = end;
        let j = i + 1;
        while (j < n) {
          const nt = src_tokens[j * 3];
          const ns = src_tokens[j * 3 + 1];
          const ne = src_tokens[j * 3 + 2];
          if (ns !== merged_end) break;
          if (nt !== number_id && nt !== identifier_id) break;
          merged_end = ne;
          j++;
        }
        if (merged_end > end) {
          if (out === null) {
            out = copy_prefix(src_tokens, i * 3);
            w = i * 3;
          }
          out[w++] = number_id;
          out[w++] = start;
          out[w++] = merged_end;
          i = j;
          continue;
        }
      }
    }

    // base-N extension: number + `#` punct + (number|identifier).
    if (punctuation_id >= 0 && i + 2 < n) {
      const punct_type = src_tokens[(i + 1) * 3];
      const punct_start = src_tokens[(i + 1) * 3 + 1];
      const punct_end = src_tokens[(i + 1) * 3 + 2];
      if (
        punct_type === punctuation_id &&
        punct_start === end &&
        punct_end - punct_start === 1 &&
        input[punct_start] === "#"
      ) {
        const tail_type = src_tokens[(i + 2) * 3];
        const tail_start = src_tokens[(i + 2) * 3 + 1];
        const tail_end = src_tokens[(i + 2) * 3 + 2];
        const tail_ok =
          tail_type === number_id || (identifier_id >= 0 && tail_type === identifier_id);
        if (tail_ok && tail_start === punct_end) {
          if (out === null) {
            out = copy_prefix(src_tokens, i * 3);
            w = i * 3;
          }
          out[w++] = number_id;
          out[w++] = start;
          out[w++] = tail_end;
          i += 3;
          continue;
        }
      }
    }

    if (out !== null) {
      out[w++] = type;
      out[w++] = start;
      out[w++] = end;
    }
    i++;
  }

  return { tokens: out === null ? src_tokens : out.slice(0, w), token_types };
};

// reclassifier ordering:
//   1. extend_variables — merges ident prefix into variable tokens.
//      must run BEFORE promote_keywords so `$for` stays a variable
//      (keyword promotion would rewrite `for` first, then extend would
//      miss it).
//   2. fix_shapes — merges split hex / base-N number literals in
//      arithmetic back into single number tokens, and drops a `:` builtin
//      that is part of a word.
//   3. promote_keywords — rewrites plain identifier tokens that are a whole
//      shell word and match reserved words / builtins / booleans to their
//      proper types.
//
// extend_variables and fix_shapes are token-boundary corrections — they
// reshape the stream in ways that downstream consumers and grammars assume,
// so they run at every fidelity. promote_keywords is the identifier-fidelity
// pass and can be dropped via `fidelity: 'low'`.
// function-definition detection: shell syntax `name() { ... }` is the only
// position where `ident(` reliably signals a function in bash. call sites
// (`foo arg1 arg2`) are indistinguishable from external commands without
// scope tracking, so this pass only catches the `(` form. runs AFTER
// promote_keywords so reserved words (e.g. `if`) aren't promoted if they
// ever appear in a parenthesized context.
//
// the shared pattern skips chars that got no token, so on its own it would
// read `a` in `a@(b)` or `git` in `git:(main)` as a name. a definition puts
// only blanks between the name and `(`, so a claim stands only when the gap
// after the name holds nothing but spaces and tabs
const function_call_claims = (
  promote_function_calls("identifier", "function", { plain: true }) as ClaimingReclassifier
).__claim;

const only_blanks_between = (input: string, from: number, to: number): boolean => {
  for (let i = from; i < to; i++) {
    const code = input.charCodeAt(i);
    if (code !== 32 && code !== 9) return false;
  }
  return true;
};

export const promote_bash_function_calls: Reclassifier = as_claim_producer(
  (input, tokens, token_types, sink, frames) => {
    const n = tokens.length / 3;
    function_call_claims(
      input,
      tokens,
      token_types,
      {
        emit(i, type_id, precedence) {
          const gap_end = i + 1 < n ? tokens[(i + 1) * 3 + 1] : input.length;
          if (only_blanks_between(input, tokens[i * 3 + 2], gap_end)) {
            sink.emit(i, type_id, precedence);
          }
        },
      },
      frames,
    );
  },
);

export const reclassifiers: LanguagePipeline = [
  always(extend_variables, "shape"),
  always(fix_shapes, "shape"),
  tag(promote_keywords, ["keyword", "builtin", "boolean"]),
  tag(promote_bash_function_calls, ["function"]),
];
