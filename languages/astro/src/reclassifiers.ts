// Astro reclassifier bundle.
//
// The grammar emits four raw token types, and skipped_text, the parts of
// strings and comments it reads in text before the first tag, which a pass
// drops so they show as text:
//
//   - raw_front_matter: the frontmatter between the `---` fences, read as
//     TypeScript.
//   - raw_script: the body of a `<script>`. With no type, or a JavaScript
//     type such as module, it reads as TypeScript, as Astro processes
//     scripts. A JSON type (application/json, application/ld+json,
//     importmap, speculationrules) reads as JSON, and any other type as
//     plain text.
//   - raw_style: the body of a `<style>`. None, css, scss, less and postcss
//     read as CSS (the closest grammar there is for the last three), any
//     other lang is plain text.
//   - raw_astro_expression: the code of a `{ }` expression, read as
//     TypeScript. An expression that holds markup is read as one piece, with
//     each run of markup standing in as a `0`, so `items.map((i) => <li/>)`
//     reads as `items.map((i) => 0)`. An expression reads inside brackets,
//     so `{ a: 1 }` is an object.
//
// One pass reads the type or lang of each script and style from the tokens
// of its opening tag and gives each body its own type, a second joins the
// pieces of each expression and embeds them, a third embeds the rest.

import type { LanguageFn, LanguagePipeline, Reclassifier, TokenizeResult } from "@twinkleplop/core";
import { always, embed_grammars } from "@twinkleplop/core";
import { tokenize as css_tokenize } from "@twinkleplop/css";
import { tokenize as json_tokenize } from "@twinkleplop/json";
import { tokenize as ts_tokenize } from "@twinkleplop/typescript";
import { skipped_text, raw_astro_expression } from "./grammar.js";

// own keys only, so `constructor` or `__proto__` is no lang
const has = (table: object, key: string) => Object.prototype.hasOwnProperty.call(table, key);

let ts_fn: LanguageFn | undefined;
let css_fn: LanguageFn | undefined;
let json_fn: LanguageFn | undefined;
const ts_default = (src: string) => (ts_fn ??= ts_tokenize())(src);
const css_default = (src: string) => (css_fn ??= css_tokenize())(src);
const json_default = (src: string) => (json_fn ??= json_tokenize())(src);

const SCRIPT_TYPES: Record<string, string> = {
  "": "raw_script",
  module: "raw_script",
  "text/javascript": "raw_script",
  "application/javascript": "raw_script",
  "text/ecmascript": "raw_script",
  "application/ecmascript": "raw_script",
  "text/partytown": "raw_script",
  "application/json": "raw_script_json",
  "application/ld+json": "raw_script_json",
  importmap: "raw_script_json",
  speculationrules: "raw_script_json",
};
const SCRIPT_LANGS: Record<string, string> = {
  "": "raw_script",
  js: "raw_script",
  ts: "raw_script",
  javascript: "raw_script",
  typescript: "raw_script",
  json: "raw_script_json",
};
const STYLE_LANGS: Record<string, string> = {
  "": "raw_style",
  css: "raw_style",
  scss: "raw_style",
  less: "raw_style",
  postcss: "raw_style",
};

// code the compiler skips in text reads as plain text
const drop_skipped_text: Reclassifier = (_input, result) => {
  const { tokens, token_types } = result;
  const skipped = token_types.indexOf(skipped_text);
  if (skipped < 0) return result;
  const out = new Uint32Array(tokens.length);
  let n = 0;
  for (let i = 0; i < tokens.length; i += 3) {
    if (tokens[i] === skipped) continue;
    out[n++] = tokens[i];
    out[n++] = tokens[i + 1];
    out[n++] = tokens[i + 2];
  }
  return { tokens: out.subarray(0, n), token_types };
};

// the type of each script body and the lang of each style body, from the
// attributes between its tag name and its body. A body whose type or lang
// has no grammar loses its tokens
const pick_languages: Reclassifier = (input, result) => {
  const { tokens, token_types } = result;
  const script = token_types.indexOf("raw_script");
  const style = token_types.indexOf("raw_style");
  if (script < 0 && style < 0) return result;
  const tag_name = token_types.indexOf("tag_name");
  const attr_name = token_types.indexOf("attr_name");
  const operator = token_types.indexOf("operator");
  const string = token_types.indexOf("string");

  const types = token_types.slice();
  const id = (name: string) => {
    let at = types.indexOf(name);
    if (at < 0) at = types.push(name) - 1;
    return at;
  };
  const out = new Uint32Array(tokens.length);
  let n = 0;
  // the tag whose attributes are being read, and the type and lang they give
  let tag: "script" | "style" | null = null;
  let type: string | null = null;
  let lang: string | null = null;
  let body_type = -1;
  for (let i = 0; i < tokens.length; i += 3) {
    const kind = tokens[i];
    const start = tokens[i + 1];
    const end = tokens[i + 2];
    if (kind === tag_name) {
      const name = input.slice(start, end);
      tag = name === "script" || name === "style" ? name : null;
      type = lang = null;
      body_type = -1;
    } else if (tag !== null && kind === attr_name && i + 3 < tokens.length) {
      // a whole name (no `:` around it), then `=`, then the value's string
      // tokens, quotes and all
      const word = input.slice(start, end);
      const whole =
        (i < 3 || tokens[i - 1] !== start) && (tokens[i + 3] === operator || tokens[i + 4] !== end);
      if (whole && (word === "type" || word === "lang")) {
        let value = "";
        let k = i + 3;
        if (tokens[k] === operator) {
          k += 3;
          let at = k < tokens.length ? tokens[k + 1] : 0;
          while (k < tokens.length && tokens[k] === string && tokens[k + 1] === at) {
            value += input.slice(tokens[k + 1], tokens[k + 2]);
            at = tokens[k + 2];
            k += 3;
          }
          const quote = value[0];
          if (
            (quote === '"' || quote === "'" || quote === "`") &&
            value.length >= 2 &&
            value.endsWith(quote)
          ) {
            value = value.slice(1, -1);
          }
        }
        if (word === "type") type ??= value.trim().toLowerCase();
        else lang ??= value.trim().toLowerCase();
      }
    } else if ((kind === script || kind === style) && tag !== null) {
      if (body_type < 0) {
        let name: string | null;
        if (kind === style) name = STYLE_LANGS[lang ?? ""] ?? null;
        else if (type !== null) name = has(SCRIPT_TYPES, type) ? SCRIPT_TYPES[type] : null;
        else name = has(SCRIPT_LANGS, lang ?? "") ? SCRIPT_LANGS[lang ?? ""] : null;
        if (kind === style && !has(STYLE_LANGS, lang ?? "")) name = null;
        body_type = name === null ? 0x7fffffff : id(name);
      }
      if (body_type === 0x7fffffff) continue;
      out[n++] = body_type;
      out[n++] = start;
      out[n++] = end;
      continue;
    }
    out[n++] = kind;
    out[n++] = start;
    out[n++] = end;
  }
  return { tokens: out.subarray(0, n), token_types: types };
};

// the pieces of one expression, as [start, end) pairs in the input
type Pieces = number[];

// read the pieces of an expression as one TypeScript expression, with a `0`
// between them, inside `(` and a line break and `)`, so a `{` opens an
// object and a `//` comment cannot reach the `)`. Each token goes back onto
// the pieces it covers, keyed by the start of the piece; the parts of it
// over a stand-in or a bracket are dropped
const read_expression = (
  input: string,
  pieces: Pieces,
  type_of: (name: string) => number,
  out: Map<number, number[]>,
) => {
  let src = "(";
  // where each piece starts in `src`
  const at: number[] = [];
  for (let p = 0; p < pieces.length; p += 2) {
    if (p > 0) src += " 0 ";
    at.push(src.length);
    src += input.slice(pieces[p], pieces[p + 1]);
  }
  src += "\n)";
  const inner = ts_default(src);
  const tokens = inner.tokens;
  let piece = 0;
  let list: number[] = [];
  out.set(pieces[0], list);
  for (let i = 0; i < tokens.length; i += 3) {
    let start = tokens[i + 1];
    const end = tokens[i + 2];
    while (start < end && piece < at.length) {
      const from = at[piece];
      const to = from + pieces[2 * piece + 1] - pieces[2 * piece];
      if (start >= to) {
        piece++;
        if (piece < at.length) out.set(pieces[2 * piece], (list = []));
        continue;
      }
      if (end <= from) break;
      const a = Math.max(start, from);
      const b = Math.min(end, to);
      list.push(
        type_of(inner.token_types[tokens[i]]),
        pieces[2 * piece] + a - from,
        pieces[2 * piece] + b - from,
      );
      start = b;
    }
  }
};

// gather the pieces of each expression: the raw tokens between its braces
// that no inner expression holds, then put the tokens of each piece where
// the piece stood
const embed_expressions: Reclassifier = (input, result) => {
  const { tokens, token_types } = result;
  const raw = token_types.indexOf(raw_astro_expression);
  if (raw < 0) return result;
  const brace = token_types.indexOf("expression");
  const types = token_types.slice();
  const ids = new Map<string, number>();
  const type_of = (name: string) => {
    let at = ids.get(name);
    if (at === undefined) {
      at = types.indexOf(name);
      if (at < 0) at = types.push(name) - 1;
      ids.set(name, at);
    }
    return at;
  };
  // the tokens of each piece, by the start of the piece
  const by_piece = new Map<number, number[]>();
  // the pieces of each open expression; the first holds pieces outside any
  const open: Pieces[] = [[]];
  const close = (pieces: Pieces) => {
    if (pieces.length) read_expression(input, pieces, type_of, by_piece);
  };
  for (let i = 0; i < tokens.length; i += 3) {
    const kind = tokens[i];
    if (kind === brace) {
      if (input.charCodeAt(tokens[i + 1]) === 123) open.push([]);
      else if (open.length > 1) close(open.pop()!);
    } else if (kind === raw) {
      const pieces = open[open.length - 1];
      if (pieces.length && pieces[pieces.length - 1] === tokens[i + 1]) {
        pieces[pieces.length - 1] = tokens[i + 2];
      } else pieces.push(tokens[i + 1], tokens[i + 2]);
    }
  }
  while (open.length) close(open.pop()!);

  const out: number[] = [];
  for (let i = 0; i < tokens.length; i += 3) {
    if (tokens[i] !== raw) out.push(tokens[i], tokens[i + 1], tokens[i + 2]);
    else {
      const sub = by_piece.get(tokens[i + 1]);
      if (sub !== undefined) for (const value of sub) out.push(value);
    }
  }
  return { tokens: Uint32Array.from(out), token_types: types };
};

const embed = embed_grammars({
  raw_front_matter: ts_default,
  raw_script: ts_default,
  raw_script_json: json_default,
  raw_style: css_default,
});

export const reclassifiers: LanguagePipeline = [
  always(drop_skipped_text, "shape"),
  always(pick_languages, "shape"),
  always(embed_expressions, "embed"),
  always(embed, "embed"),
];
