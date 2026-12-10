import { tag } from "@twinkleplop/core";
import type { LanguagePipeline, Reclassifier, TokenizeResult } from "@twinkleplop/core";

// a key is the string or name just before a colon, comments between them
// skipped. the grammar tags unquoted names already; this tags quoted keys and
// literal words used as keys (`null: 1`, `Infinity: 2`, `trueé: 3`)
export const promote_keys: Reclassifier = (
  input: string,
  result: TokenizeResult,
): TokenizeResult => {
  const tokens = new Uint32Array(result.tokens);
  const token_types = result.token_types.slice();
  const n = tokens.length / 3;

  const punct_id = token_types.indexOf("punctuation");
  if (punct_id < 0) return { tokens, token_types, frames: result.frames };
  const string_id = token_types.indexOf("string");
  const escape_id = token_types.indexOf("string_escape");
  const comment_id = token_types.indexOf("comment");
  const number_id = token_types.indexOf("number");
  const boolean_id = token_types.indexOf("boolean");
  const null_id = token_types.indexOf("null");

  let property_id = token_types.indexOf("property");
  if (property_id < 0) {
    property_id = token_types.length;
    token_types.push("property");
  }

  const touches = (prev: number, next: number) => tokens[prev * 3 + 2] === tokens[next * 3 + 1];
  // Infinity and NaN are the number tokens that start with a letter
  const is_word = (j: number) => {
    const type = tokens[j * 3];
    if (type === property_id || type === boolean_id || type === null_id) return true;
    if (type !== number_id) return false;
    const c = input[tokens[j * 3 + 1]];
    return c === "I" || c === "N";
  };

  for (let j = 0; j < n; j++) {
    // adjacent punctuation coalesces so the colon can lead a longer token
    if (tokens[j * 3] !== punct_id || input[tokens[j * 3 + 1]] !== ":") continue;

    let last = j - 1;
    while (last >= 0 && tokens[last * 3] === comment_id) last--;
    if (last < 0) continue;

    let first = last;
    if (tokens[last * 3] === string_id) {
      // segments of one literal touch, and a string only touches escapes since adjacent strings coalesce
      while (first > 0 && touches(first - 1, first)) {
        const prev_type = tokens[(first - 1) * 3];
        if (prev_type === escape_id) first--;
        else if (prev_type === string_id && tokens[first * 3] === escape_id) first--;
        else break;
      }
    } else if (is_word(last)) {
      while (first > 0 && touches(first - 1, first) && is_word(first - 1)) first--;
      // a signed Infinity is a number, never a key
      if (first > 0 && touches(first - 1, first) && tokens[(first - 1) * 3] === number_id) continue;
    } else continue;

    for (let i = first; i <= last; i++) {
      if (tokens[i * 3] !== escape_id) tokens[i * 3] = property_id;
    }
  }
  return { tokens, token_types, frames: result.frames };
};

export const reclassifiers: LanguagePipeline = [tag(promote_keys, ["property"])];
