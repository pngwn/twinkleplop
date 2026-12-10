import { create_language, to_html } from "@twinkleplop/core";
import { compile } from "@twinkleplop/core/compile";
import type { LanguageOptions, RenderOptions } from "@twinkleplop/core";
import { default as raw_grammar } from "./grammar.js";
import { reclassifiers } from "./reclassifiers.js";

// public API:
//
//   language(opts?) → (code, render?) => HTML string, with frontmatter,
//                     scripts, styles and expressions highlighted by their
//                     own grammars.
//   tokenize(opts?) → (code) => TokenizeResult, the same tokens for a custom
//                     renderer.
//   grammar         → the compiled Astro grammar alone, raw tokens and no
//                     embedding.
//   reclassifiers   → the default pipeline (type and lang of each block,
//                     then embedding), to extend.

export const grammar = compile(raw_grammar);
export const tokenize = create_language(grammar, reclassifiers);

export function language(options?: LanguageOptions) {
  const tokenize_fn = tokenize(options);
  return (input: string, render?: RenderOptions): string =>
    to_html(input, tokenize_fn(input, render), render);
}

export { raw_grammar, reclassifiers };
