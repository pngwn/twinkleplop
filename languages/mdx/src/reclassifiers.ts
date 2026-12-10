// MDX reclassifier bundle.
//
// The grammar emits two raw token types besides the markdown ones:
//
//   - raw_script: an ESM block, read as TSX.
//   - raw_mdx_expression: the body of an `{expression}`, in flow, in text or
//     in a tag, read as a TSX expression, so `{ a: 1 }` is an object.
//
// They are embedded first, then the markdown styles compose over every token,
// so an expression in bold text is bold too.

import type { LanguageFn, LanguagePipeline, TokenizeResult } from "@twinkleplop/core";
import { always, embed_grammars } from "@twinkleplop/core";
import { reclassifiers as markdown } from "@twinkleplop/markdown";
import { tokenize as tsx_tokenize } from "@twinkleplop/tsx";

let tsx_fn: LanguageFn | undefined;
export const tsx = (src: string) => (tsx_fn ??= tsx_tokenize())(src);

// read `src` as an expression: inside `(` and a line break and `)`, so a `{`
// opens an object and a `//` comment cannot reach the `)`, with the tokens
// moved back onto `src`
const expression = (src: string): TokenizeResult => {
  const inner = tsx("(" + src + "\n)");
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

export const reclassifiers: LanguagePipeline = [
  always(embed_grammars({ raw_script: tsx, raw_mdx_expression: expression }), "embed"),
  ...markdown,
];
