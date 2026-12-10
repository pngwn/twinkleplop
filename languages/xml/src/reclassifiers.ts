// XML reclassifiers.
//
// The grammar reads a qualified name `prefix:local` with no look-ahead, so
// the prefix comes out with the local name's token (tag_name or attr_name).
// This pass gives a name that a `:` directly follows the namespace token.
// Inside a tag nothing else puts a `:` right after a name: the local part
// after the first `:` is one token, colons included.

import { always } from "@twinkleplop/core";
import type { LanguagePipeline, Reclassifier } from "@twinkleplop/core";
import * as TOKENS from "@twinkleplop/core/tokens";

const COLON = 58;

export const split_prefixes: Reclassifier = (input, result) => {
  const { tokens, token_types } = result;
  const tag = token_types.indexOf(TOKENS.tag_name);
  const attr = token_types.indexOf(TOKENS.attr_name);
  const punctuation = token_types.indexOf(TOKENS.punctuation);
  let out: Uint32Array | null = null;
  let types = token_types;
  let namespace = -1;
  for (let t = 0; t + 3 < tokens.length; t += 3) {
    const type = tokens[t];
    if (type !== tag && type !== attr) continue;
    const end = tokens[t + 2];
    if (tokens[t + 3] !== punctuation || tokens[t + 4] !== end) continue;
    if (input.charCodeAt(end) !== COLON) continue;
    if (out === null) {
      out = tokens.slice();
      namespace = types.indexOf(TOKENS.namespace);
      if (namespace < 0) {
        types = [...types, TOKENS.namespace];
        namespace = types.length - 1;
      }
    }
    out[t] = namespace;
  }
  return out === null ? result : { ...result, tokens: out, token_types: types };
};

export const reclassifiers: LanguagePipeline = [always(split_prefixes, "shape")];
