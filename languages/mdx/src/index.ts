import {
  always,
  create_language,
  embed_grammars,
  embed_labelled,
  to_html,
} from "@twinkleplop/core";
import { compile } from "@twinkleplop/core/compile";
import type {
  LanguageFn,
  LanguageOptions,
  LanguagePipeline,
  RenderOptions,
} from "@twinkleplop/core";
import { default as raw_grammar } from "./grammar.js";
import { reclassifiers, tsx } from "./reclassifiers.js";

// public API:
//
//   language(opts?) → (code, render?) => HTML string, with ESM, expressions
//                     and fenced code highlighted by their own grammars.
//   tokenize(opts?) → (code) => TokenizeResult, the same tokens for a custom
//                     renderer.
//   grammar         → the compiled MDX grammar alone, raw tokens and no
//                     embedding.
//   reclassifiers   → the default pipeline (ESM and expressions as TSX, then
//                     the markdown styles), to extend.

/**
 * ESM and expressions are always highlighted, a fence is highlighted when its
 * language is js, jsx, ts, tsx or mdx, or is passed in here
 * @example
 * import { tokenize as yaml } from "@twinkleplop/yaml";
 * const mdx = language({ languages: { yaml: yaml() }, front_matter: yaml() });
 */
export interface MdxLanguageOptions extends LanguageOptions {
  // keyed by the first word of a fence info string, merged over the defaults
  languages?: Record<string, LanguageFn>;
  front_matter?: LanguageFn;
}

export const grammar = compile(raw_grammar);

let mdx_fn: LanguageFn | undefined;
const mdx = (src: string) => (mdx_fn ??= tokenize())(src);

const default_languages: Record<string, LanguageFn> = {
  js: tsx,
  jsx: tsx,
  javascript: tsx,
  ts: tsx,
  tsx,
  typescript: tsx,
  mdx,
};

function pipeline(languages: Record<string, LanguageFn>, front_matter?: LanguageFn) {
  const out: LanguagePipeline = [
    ...reclassifiers,
    always(embed_labelled({ label: "code_language", body: "raw_code_block", languages }), "embed"),
  ];
  if (front_matter !== undefined) {
    out.push(always(embed_grammars({ raw_front_matter: front_matter }), "embed"));
  }
  return out;
}

const base = create_language(grammar, pipeline(default_languages));

export function tokenize(options?: MdxLanguageOptions): LanguageFn {
  const languages = options?.languages;
  const front_matter = options?.front_matter;
  if (languages === undefined && front_matter === undefined) return base(options);
  return create_language(
    grammar,
    pipeline({ ...default_languages, ...languages }, front_matter),
  )(options);
}

export function language(options?: MdxLanguageOptions) {
  const tokenize_fn = tokenize(options);
  return (input: string, render?: RenderOptions): string =>
    to_html(input, tokenize_fn(input, render), render);
}

export { raw_grammar, reclassifiers };
