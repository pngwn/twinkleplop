import { compile } from "@twinkleplop/core/compile";
import { create_language, to_html } from "@twinkleplop/core";
import type { LanguageFactory, LanguageOptions, RenderOptions } from "@twinkleplop/core";
import { default as raw_grammar } from "./grammar.js";

// public API:
//
//   language(opts?) → (code, render?) => HTML string
//   tokenize(opts?) → (code) => TokenizeResult
//   grammar         → the compiled grammar for direct use, it reads the input
//                     from its first character, as if no text came before
//                     the module header
//   reclassifiers   → post-pass rules (empty for TLA+, no embedded languages)
export const grammar = compile(raw_grammar);
export const reclassifiers = [];
const base = create_language(grammar, reclassifiers);

const DASH = 45;
const SPACE = 32;

// where the first BEGIN_MODULE starts, four or more dashes, only spaces, then
// MODULE, or -1. SANY skips every character before it. the token ends at
// MODULE, so what follows it does not matter
function module_start(input: string): number {
  const len = input.length;
  let i = input.indexOf("----");
  while (i >= 0) {
    let j = i + 4;
    while (j < len && input.charCodeAt(j) === DASH) j++;
    while (j < len && input.charCodeAt(j) === SPACE) j++;
    if (input.startsWith("MODULE", j)) return i;
    i = input.indexOf("----", j);
  }
  return -1;
}

// the grammar cannot tell text before a header from a fragment without
// reading to the end, so tokenize finds the header first, in one pass, and
// hands the grammar the input with the text before it blanked. the line ends
// stay, as annotations count lines in that input, and the start reads them as
// space
function blank(text: string): string {
  let out = "";
  let from = 0;
  let lf = text.indexOf("\n");
  let cr = text.indexOf("\r");
  while (lf >= 0 || cr >= 0) {
    const at = cr < 0 || (lf >= 0 && lf < cr) ? lf : cr;
    out += " ".repeat(at - from) + text[at];
    from = at + 1;
    if (at === lf) lf = text.indexOf("\n", from);
    else cr = text.indexOf("\r", from);
  }
  return out + " ".repeat(text.length - from);
}

export const tokenize: LanguageFactory = (options) => {
  const run = base(options);
  return (input, call) => {
    const open = call?.open === true;
    const at = module_start(input);
    if (at > 0) return run(blank(input.slice(0, at)) + input.slice(at), call);
    const result = run(input, call);
    // a header still to come would make all of it text SANY skips
    if (at < 0 && open) result.stable_end = 0;
    return result;
  };
};

export function language(options?: LanguageOptions) {
  const tokenize_fn = tokenize(options);
  return (input: string, render?: RenderOptions): string =>
    to_html(input, tokenize_fn(input, render), render);
}

export { raw_grammar };
