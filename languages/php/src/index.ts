import { create_language, to_html } from "@twinkleplop/core";
import { compile } from "@twinkleplop/core/compile";
import type { LanguageOptions, RenderOptions } from "@twinkleplop/core";
import { default as raw_grammar } from "./grammar.js";
import { create_reclassifiers } from "./reclassifiers.js";

// public API:
//
//   language(opts?) → (code, render?) => HTML string, with heredoc bodies
//                     read to their labels and the HTML's scripts and styles
//                     highlighted as JavaScript and CSS.
//   tokenize(opts?) → (code) => TokenizeResult, the same tokens for a custom
//                     renderer.
//   grammar         → the compiled PHP grammar alone: raw tokens, a guess at
//                     where each heredoc body ends, and no embedding.
//   reclassifiers   → the default pipeline (heredoc bodies, names, then the
//                     html embedding), to extend.

export const grammar = compile(raw_grammar);
export const reclassifiers = create_reclassifiers(grammar);
export const tokenize = create_language(grammar, reclassifiers);

export function language(options?: LanguageOptions) {
  const tokenize_fn = tokenize(options);
  return (input: string, render?: RenderOptions): string =>
    to_html(input, tokenize_fn(input, render), render);
}

export { raw_grammar };
