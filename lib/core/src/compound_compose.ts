// compound_compose — stack-driven multi-class type composition.
//
// data-driven primitive that maintains an open-style stack via open/close
// marker token types and emits a composed type per token (e.g. for
// markdown's bold/italic/code nesting). composed types are interned into
// token_types dynamically so the renderer can split on the separator.

import { debug_enabled, warn_once } from "./debug";
import type { CompoundComposeConfig, Reclassifier, TokenizeResult } from "./types";

interface OpenStyleMap {
  // resolved open type_id -> style name (a string label, NOT an id)
  by_open_id: Map<number, string>;
  // resolved close type_id -> style name
  by_close_id: Map<number, string>;
  // style names whose markers are delimiter runs, and those that bound runs
  runs: Set<string>;
  bounds: Set<string>;
}

function resolve_style_map(token_types: string[], config: CompoundComposeConfig): OpenStyleMap {
  const by_open_id = new Map<number, string>();
  const by_close_id = new Map<number, string>();
  const runs = new Set<string>();
  const bounds = new Set<string>();
  for (const s of config.styles) {
    const oid = token_types.indexOf(s.open_type);
    const cid = token_types.indexOf(s.close_type);
    if (oid >= 0) by_open_id.set(oid, s.style_name);
    if (cid >= 0) by_close_id.set(cid, s.style_name);
    if (s.run === true) runs.add(s.style_name);
    if (s.bounds === true) bounds.add(s.style_name);
  }
  return { by_open_id, by_close_id, runs, bounds };
}

const is_space = (c: number) => c !== c || c === 32 || c === 9 || c === 10 || c === 13;
const is_punct = (c: number) =>
  (c >= 33 && c <= 47) || (c >= 58 && c <= 64) || (c >= 91 && c <= 96) || (c >= 123 && c <= 126);

// whether the delimiter run around the marker ending at end may close, as
// commonmark has it: it is right flanking, and an `_` run only when it is not
// left flanking too or a punctuation char follows it. the marker's last char
// is the run's char, a marker may hold a char before it (`|_`)
function can_close(input: string, end: number): boolean {
  const c = input.charCodeAt(end - 1);
  let from = end - 1;
  while (from > 0 && input.charCodeAt(from - 1) === c) from--;
  let to = end;
  while (to < input.length && input.charCodeAt(to) === c) to++;
  const before = from === 0 ? NaN : input.charCodeAt(from - 1);
  const after = input.charCodeAt(to);
  const left = !is_space(after) && (!is_punct(after) || is_space(before) || is_punct(before));
  const right = !is_space(before) && (!is_punct(before) || is_space(after) || is_punct(after));
  if (c !== 95) return right;
  return right && (!left || is_punct(after));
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
    // the position of the last char of the marker that opened each frame
    const marks: number[] = [];
    // the depth each frame closes down to, below itself when its run closes an outer frame
    const drops: number[] = [];
    // joined[d] holds the styles of the first d frames, each once
    const joined: string[] = [""];
    let classes = "";
    const set_depth = (depth: number) => {
      stack.length = depth;
      marks.length = depth;
      drops.length = depth;
      joined.length = depth + 1;
      classes = joined[depth];
    };
    const push = (style: string, mark: number, drop = stack.length) => {
      const seen = stack.indexOf(style) !== -1;
      stack.push(style);
      marks.push(mark);
      drops.push(drop);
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
    // the depth of the last bound frame, a run never closes down past it
    const bound_depth = () => {
      let k = stack.length - 1;
      while (k >= 0 && !styles.bounds.has(stack[k])) k--;
      return k;
    };
    // whether a frame above depth bound was opened by a marker of char c
    const char_above = (c: number, bound: number) => {
      let k = marks.length - 1;
      while (k > bound && input.charCodeAt(marks[k]) !== c) k--;
      return k > bound;
    };
    // the length of the delimiter run that holds position p
    const run_length = (p: number) => {
      const c = input.charCodeAt(p);
      let a = p;
      while (a > 0 && input.charCodeAt(a - 1) === c) a--;
      let b = p + 1;
      while (b < input.length && input.charCodeAt(b) === c) b++;
      return b - a;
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
    // the first newline at or after last_end, reused until last_end passes it
    // since last_end only grows, starting behind every position forces a search
    let next_nl = -2;

    // the grammar's frames, from its open and close markers: pair[k] is 1 when
    // the frame token k opened ends at a close marker, before a line break
    // flushed it, and 2 when that close is in the delimiter run of the open,
    // which holds no emphasis. read once, at the first open of a style
    // already open, so input without one pays nothing
    let pairs: Uint8Array | undefined;
    const read_pairs = (): Uint8Array => {
      const pair = new Uint8Array(tokens.length / 3);
      const opens: number[] = [];
      let end = 0;
      let nl = -2;
      for (let i = 0; i < tokens.length; i += 3) {
        const start = tokens[i + 1];
        if (config.auto_pop_on_newline && opens.length > 0) {
          if (nl !== -1 && nl < end) nl = input.indexOf("\n", end);
          if (nl !== -1 && nl < start) opens.length = 0;
        }
        const style = close_by_id[tokens[i]];
        if (open_by_id[tokens[i]] !== undefined) opens.push(i);
        else if (style !== undefined) {
          let k = opens.length - 1;
          while (k >= 0 && open_by_id[tokens[opens[k]]] !== style) k--;
          if (k >= 0) {
            const open_end = tokens[opens[k] + 2];
            const c = input.charCodeAt(open_end - 1);
            let p = open_end;
            while (p < start && input.charCodeAt(p) === c) p++;
            pair[opens[k] / 3] = p === start && input.charCodeAt(start) === c ? 2 : 1;
            opens.length = k;
          }
        }
        end = tokens[i + 2];
      }
      return pair;
    };

    for (let i = 0; i < tokens.length; i += 3) {
      const old_type_id = tokens[i];
      const start = tokens[i + 1];
      const end = tokens[i + 2];

      if (config.auto_pop_on_newline && stack.length > 0) {
        if (next_nl !== -1 && next_nl < last_end) next_nl = input.indexOf("\n", last_end);
        if (next_nl !== -1 && next_nl < start) set_depth(0);
      }

      const open_style = open_by_id[old_type_id];
      const close_style = open_style === undefined ? close_by_id[old_type_id] : undefined;

      if (open_style !== undefined) {
        // an open of a style already open closes down to that frame, as the
        // grammar leaks a frame when it reads a closer as an opener, unless
        // it nests: a run in a bound above the frame, a frame the grammar
        // closed whose marker cannot close (a bracket never closes), or a run
        // that holds its own close and no frame of its char to close. a run
        // that holds its own close closes a frame opened by a run at least as
        // long after that close, so the whole run keeps the styles it closes
        let to = stack.lastIndexOf(open_style);
        let pair = 0;
        if (to !== -1) {
          const run = styles.runs.has(open_style);
          const bound = run ? bound_depth() : -1;
          pair = bound > to ? 0 : (pairs ??= read_pairs())[i / 3];
          if (bound > to) to = -1;
          else if (pair === 1 && !(run && can_close(input, end))) to = -1;
          else if (pair === 2 && !char_above(input.charCodeAt(end - 1), bound)) to = -1;
        }
        if (to !== -1 && pair === 2 && run_length(marks[to]) >= run_length(start)) {
          push(open_style, end - 1, to);
          new_tokens[i] = intern(classes);
        } else if (to !== -1) {
          new_tokens[i] = intern(classes);
          set_depth(to);
        } else {
          push(open_style, end - 1);
          new_tokens[i] = intern(classes);
        }
      } else if (close_style !== undefined) {
        new_tokens[i] = intern(classes);
        const idx = stack.lastIndexOf(close_style);
        if (idx !== -1) set_depth(drops[idx]);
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
    };
  };
}
