// compound_compose — stack-driven multi-class type composition.
//
// data-driven primitive that maintains an open-style stack via open/close
// marker token types and emits a composed type per token (e.g. for
// markdown's bold/italic/code nesting). composed types are interned into
// token_types dynamically so the renderer can split on the separator.

import { debug_enabled, warn_once } from "./debug";
import type { CompoundComposeConfig, Reclassifier, TokenizeResult } from "./types";

type SurelyPairs = NonNullable<CompoundComposeConfig["styles"][number]["pairs"]>;

interface OpenStyleMap {
  // resolved open type_id -> style name (a string label, NOT an id)
  by_open_id: Map<number, string>;
  // resolved close type_id -> style name
  by_close_id: Map<number, string>;
  // style name -> its pairs check, for the styles that have one
  pairs: Map<string, SurelyPairs>;
}

// the first line break (an lf or a lone cr) at or after a position that only
// grows. each kind is searched again only once the position passes it, so an
// input without one kind is scanned for it once
function line_breaks(input: string): (from: number) => number {
  let lf = -2;
  let cr = -2;
  return (from) => {
    if (lf !== -1 && lf < from) lf = input.indexOf("\n", from);
    if (cr !== -1 && cr < from) cr = input.indexOf("\r", from);
    return lf === -1 ? cr : cr === -1 ? lf : Math.min(lf, cr);
  };
}

function resolve_style_map(token_types: string[], config: CompoundComposeConfig): OpenStyleMap {
  const by_open_id = new Map<number, string>();
  const by_close_id = new Map<number, string>();
  const pairs = new Map<string, SurelyPairs>();
  for (const s of config.styles) {
    const oid = token_types.indexOf(s.open_type);
    const cid = token_types.indexOf(s.close_type);
    if (oid >= 0) by_open_id.set(oid, s.style_name);
    if (cid >= 0) by_close_id.set(cid, s.style_name);
    if (s.pairs !== undefined) pairs.set(s.style_name, s.pairs);
  }
  return { by_open_id, by_close_id, pairs };
}

export function compound_compose(config: CompoundComposeConfig): Reclassifier {
  return (input: string, result: TokenizeResult): TokenizeResult => {
    const { tokens, token_types } = result;
    const new_token_types = token_types.slice();
    const styles = resolve_style_map(new_token_types, config);

    // empty fast path: no styles resolved (this stream's vocabulary has
    // none of the configured open/close types) -- nothing to do.
    if (styles.by_open_id.size === 0 && styles.by_close_id.size === 0) {
      if (debug_enabled()) {
        warn_once(
          "compound_compose",
          "no-styles",
          "none of the configured open/close marker types are in the token vocabulary; pass disabled",
        );
      }
      return result;
    }

    const type_index = new Map<string, number>();
    for (let i = 0; i < new_token_types.length; i++) {
      type_index.set(new_token_types[i], i);
    }
    const intern = (name: string): number => {
      let id = type_index.get(name);
      if (id === undefined) {
        id = new_token_types.length;
        new_token_types.push(name);
        type_index.set(name, id);
      }
      return id;
    };

    const new_tokens = new Uint32Array(tokens.length);
    const stack: string[] = [];
    // the index of the token that opened each frame
    const opened: number[] = [];
    // joined[d] holds the styles of the first d frames, each once
    const joined: string[] = [""];
    let classes = "";
    const set_depth = (depth: number) => {
      while (stack.length > depth) {
        stack.pop();
        opened.pop();
        joined.pop();
      }
      classes = joined[depth];
    };
    const push = (style: string, token: number) => {
      const seen = stack.indexOf(style) !== -1;
      stack.push(style);
      opened.push(token);
      classes = seen ? classes : classes === "" ? style : classes + config.join_separator + style;
      joined.push(classes);
    };

    const compose_with = (base: string): string => {
      if (stack.length === 0) return base;
      // a base cleared by fidelity adds nothing to the styles around it
      if (base === "") return classes;
      if (config.dedup_against_base && stack.indexOf(base) !== -1) return classes;
      return classes + config.join_separator + base;
    };
    let last_end = 0;

    // every input token id is below base_count
    const base_count = new_token_types.length;
    const open_by_id: (string | undefined)[] = new Array(base_count).fill(undefined);
    const close_by_id: (string | undefined)[] = new Array(base_count).fill(undefined);
    for (const [id, name] of styles.by_open_id) open_by_id[id] = name;
    for (const [id, name] of styles.by_close_id) close_by_id[id] = name;
    // intern returns a base id unchanged unless the vocabulary repeats a name,
    // where the last copy wins
    const unique_names = type_index.size === base_count;
    // the first line break at or after last_end
    const next_break = line_breaks(input);

    // closes[k] is the token that closes the frame token 3k opens, or -1:
    // the last open of its style before a close of it, on the same line.
    // sure[k] is 1 when the style's check says the frame surely pairs with
    // that close. a grammar merges adjacent tokens of one type, so a close
    // may hold the closes of the frames of its style right below too, each
    // after the part the frames inside it take. read once, when a style with
    // a pairs check opens while open
    let closes: Int32Array | undefined;
    let sure = new Uint8Array(0);
    const read_closes = (): Int32Array => {
      const close_of = new Int32Array(tokens.length / 3).fill(-1);
      sure = new Uint8Array(close_of.length);
      const opens: number[] = [];
      const break_after = line_breaks(input);
      let end = 0;
      for (let i = 0; i < tokens.length; i += 3) {
        const start = tokens[i + 1];
        if (config.auto_pop_on_newline && opens.length > 0) {
          const nl = break_after(end);
          if (nl !== -1 && nl < start) while (opens.length > 0) opens.pop();
        }
        const style = close_by_id[tokens[i]];
        if (open_by_id[tokens[i]] !== undefined) opens.push(i);
        else if (style !== undefined) {
          let k = opens.length - 1;
          while (k >= 0 && open_by_id[tokens[opens[k]]] !== style) k--;
          if (k >= 0) {
            close_of[opens[k] / 3] = i;
            const check = styles.pairs.get(style);
            let from = start;
            let low = k;
            while (check !== undefined && low >= 0) {
              const o = opens[low];
              if (low < k && open_by_id[tokens[o]] !== style) break;
              const taken = check(
                input,
                tokens[o + 1],
                tokens[o + 2],
                start,
                tokens[i + 2],
                from - start,
              );
              if (taken <= 0) break;
              close_of[o / 3] = i;
              sure[o / 3] = 1;
              from += taken;
              k = low--;
              if (from >= tokens[i + 2]) break;
            }
            while (opens.length > k) opens.pop();
          }
        }
        end = tokens[i + 2];
      }
      return close_of;
    };
    const surely_pairs = (i: number): boolean => {
      closes ??= read_closes();
      return sure[i / 3] === 1;
    };
    // an open input may yet bring the close of a frame that has none, or
    // move one past its stable end, so a nesting read from it stays open
    const stable_end = result.stable_end;
    let settled_end = stable_end;
    const settled = (i: number): boolean => {
      const close = closes![i / 3];
      return close !== -1 && tokens[close + 2] < stable_end!;
    };

    for (let i = 0; i < tokens.length; i += 3) {
      const old_type_id = tokens[i];
      const start = tokens[i + 1];
      const end = tokens[i + 2];

      if (config.auto_pop_on_newline && stack.length > 0) {
        const nl = next_break(last_end);
        if (nl !== -1 && nl < start) set_depth(0);
      }

      const open_style = open_by_id[old_type_id];
      const close_style = open_style === undefined ? close_by_id[old_type_id] : undefined;

      if (open_style !== undefined) {
        // an open of a style already open closes down to that frame, as a
        // grammar leaks a frame when it reads a closer as an opener, unless
        // the style's check says that frame and the new one both surely pair
        const to = stack.lastIndexOf(open_style);
        const check = to === -1 ? undefined : styles.pairs.get(open_style);
        const nests =
          to === -1 || (check !== undefined && surely_pairs(opened[to]) && surely_pairs(i));
        if (
          to !== -1 &&
          check !== undefined &&
          stable_end !== undefined &&
          start < settled_end! &&
          !(settled(opened[to]) && settled(i))
        ) {
          settled_end = start === 0 ? 0 : input.lastIndexOf("\n", start - 1) + 1;
        }
        if (nests) {
          push(open_style, i);
          new_tokens[i] = intern(classes);
        } else {
          new_tokens[i] = intern(classes);
          set_depth(to);
        }
      } else if (close_style !== undefined) {
        new_tokens[i] = intern(classes);
        // a close closes the frames below of its style that it holds the
        // closes of too
        let idx = stack.lastIndexOf(close_style);
        while (closes !== undefined && idx > 0 && stack[idx - 1] === close_style) {
          if (closes[opened[idx - 1] / 3] !== i) break;
          idx--;
        }
        if (idx !== -1) set_depth(idx);
      } else if (stack.length === 0 && unique_names) {
        new_tokens[i] = old_type_id;
      } else {
        new_tokens[i] = intern(compose_with(new_token_types[old_type_id]));
      }

      new_tokens[i + 1] = start;
      new_tokens[i + 2] = end;
      last_end = end;
    }

    return {
      tokens: new_tokens,
      token_types: new_token_types,
      overlays: result.overlays,
      frames: result.frames,
      stable_end: settled_end,
    };
  };
}
