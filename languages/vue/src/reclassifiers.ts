// Vue reclassifier bundle.
//
// The grammar emits three raw token types:
//
//   - raw_script: the body of a `<script>`. Its lang attribute picks the
//     language: none or js is JavaScript, ts is TypeScript, jsx and tsx read
//     as JavaScript and TypeScript, and any other lang is plain text.
//   - raw_style: the body of a `<style>`. None, css, scss, less and postcss
//     read as CSS (the closest grammar there is for the last three), any
//     other lang is plain text.
//   - raw_vue_expression: a template expression, in `{{ }}`, a directive
//     value or a dynamic argument. It reads as TypeScript when any script in
//     the file is ts or tsx, as Vue compiles it, and as JavaScript otherwise.
//     An expression reads inside brackets, so `{ a: 1 }` is an object.
//
// One pass reads the lang of each script and style from the tokens of its
// opening tag and gives each body its own type, a second pass embeds them.

import type { LanguageFn, LanguagePipeline, Reclassifier, TokenizeResult } from "@twinkleplop/core";
import { always, embed_grammars } from "@twinkleplop/core";
import { tokenize as css_tokenize } from "@twinkleplop/css";
import { tokenize as js_tokenize } from "@twinkleplop/javascript";
import { tokenize as ts_tokenize } from "@twinkleplop/typescript";

let js_fn: LanguageFn | undefined;
let ts_fn: LanguageFn | undefined;
let css_fn: LanguageFn | undefined;
const js_default = (src: string) => (js_fn ??= js_tokenize())(src);
const ts_default = (src: string) => (ts_fn ??= ts_tokenize())(src);
const css_default = (src: string) => (css_fn ??= css_tokenize())(src);

// read `src` as an expression: inside `(` and a line break and `)`, so a
// `{` opens an object and a `//` comment cannot reach the `)`, with the
// tokens moved back onto `src`
const expression = (language: (src: string) => TokenizeResult) => (src: string) => {
  const inner = language("(" + src + "\n)");
  const tokens = inner.tokens;
  const out = new Uint32Array(tokens.length);
  let n = 0;
  for (let i = 0; i < tokens.length; i += 3) {
    const start = Math.max(tokens[i + 1], 1) - 1;
    const end = Math.min(tokens[i + 2] - 1, src.length);
    if (end <= start) continue;
    out[n++] = tokens[i];
    out[n++] = start;
    out[n++] = end;
  }
  return { tokens: out.subarray(0, n), token_types: inner.token_types };
};

const SCRIPT_TYPES: Record<string, string> = {
  "": "raw_script",
  js: "raw_script",
  jsx: "raw_script_jsx",
  ts: "raw_script_ts",
  tsx: "raw_script_tsx",
};
const STYLE_TYPES: Record<string, string> = {
  "": "raw_style",
  css: "raw_style",
  scss: "raw_style",
  less: "raw_style",
  postcss: "raw_style",
};

const embed = embed_grammars({
  raw_script: js_default,
  raw_script_jsx: js_default,
  raw_script_ts: ts_default,
  raw_script_tsx: ts_default,
  raw_style: css_default,
  raw_vue_expression: expression(js_default),
  raw_vue_expression_ts: expression(ts_default),
});

// the lang of each script and style body, from the attributes between its
// tag name and its body. a body whose lang has no grammar loses its tokens
const pick_languages: Reclassifier = (input, result) => {
  const { tokens, token_types } = result;
  const script = token_types.indexOf("raw_script");
  const style = token_types.indexOf("raw_style");
  const expr = token_types.indexOf("raw_vue_expression");
  if (script < 0 && style < 0 && expr < 0) return result;
  const tag_name = token_types.indexOf("tag_name");
  const attr_name = token_types.indexOf("attr_name");
  const operator = token_types.indexOf("operator");
  const string = token_types.indexOf("string");
  const punctuation = token_types.indexOf("punctuation");

  const types = token_types.slice();
  const id = (name: string) => {
    let at = types.indexOf(name);
    if (at < 0) at = types.push(name) - 1;
    return at;
  };
  const out = new Uint32Array(tokens.length);
  let n = 0;
  let any_ts = false;
  // the tag whose attributes are being read, and the lang they give
  let tag: "script" | "style" | null = null;
  let lang = "";
  let body_type = -1;
  for (let i = 0; i < tokens.length; i += 3) {
    const type = tokens[i];
    const start = tokens[i + 1];
    const end = tokens[i + 2];
    if (type === tag_name) {
      const name = input.slice(start, end).toLowerCase();
      tag = name === "script" || name === "style" ? name : null;
      lang = "";
      body_type = -1;
    } else if (
      tag !== null &&
      type === attr_name &&
      end - start === 4 &&
      input.startsWith("lang", start) &&
      !(i >= 3 && tokens[i - 3] === punctuation && tokens[i - 1] === start)
    ) {
      // `lang`, then `=`, then the value's string tokens, quotes and all
      let k = i + 3;
      lang = "";
      if (k < tokens.length && tokens[k] === operator) {
        k += 3;
        let value = "";
        let at = k < tokens.length ? tokens[k + 1] : 0;
        while (k < tokens.length && tokens[k] === string && tokens[k + 1] === at) {
          value += input.slice(tokens[k + 1], tokens[k + 2]);
          at = tokens[k + 2];
          k += 3;
        }
        const quote = value[0];
        lang =
          (quote === '"' || quote === "'") && value.length >= 2 && value.endsWith(quote)
            ? value.slice(1, -1)
            : value;
      }
      if (tag === "script" && (lang === "ts" || lang === "tsx")) any_ts = true;
    } else if ((type === script || type === style) && tag !== null) {
      if (body_type < 0) {
        const table = type === script ? SCRIPT_TYPES : STYLE_TYPES;
        const name = Object.hasOwn(table, lang) ? table[lang] : null;
        body_type = name === null ? 0x7fffffff : id(name);
      }
      if (body_type === 0x7fffffff) continue;
      out[n++] = body_type;
      out[n++] = start;
      out[n++] = end;
      continue;
    }
    out[n++] = type;
    out[n++] = start;
    out[n++] = end;
  }
  if (any_ts) {
    if (expr >= 0) {
      const ts = id("raw_vue_expression_ts");
      for (let i = 0; i < n; i += 3) if (out[i] === expr) out[i] = ts;
    }
  }
  return { tokens: out.subarray(0, n), token_types: types };
};

export const reclassifiers: LanguagePipeline = [
  always(pick_languages, "shape"),
  always(embed, "embed"),
];
