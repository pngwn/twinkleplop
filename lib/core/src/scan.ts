// token-stream scanning helpers shared across reclassifier passes.
//
// every stateful reclassifier walks a TokenizeResult and needs some subset
// of: per-index text extraction, trivia-aware neighbor lookups, bracket
// scope tracking. factoring these here means one tested implementation
// instead of ~4 near-duplicates (claim_property_scope, type_position_promoter,
// class_name_promoter, rust/reclassify_generics) and makes the passes
// themselves smaller and easier to reason about.

// ---------------------------------------------------------------------------
// TokenView
// ---------------------------------------------------------------------------
//
// thin read-only wrapper around (input, tokens, token_types). exposes the
// common operations every pass needs: type_id lookup, source text, trivia
// check, and forward/backward non-trivia neighbor scans.
//
// trivia defaults to the single `comment` type, which matches every current
// language. callers can pass a list for languages that classify additional
// types as trivia.
//
// a class rather than a bundle of closures, on purpose. a view is built per
// pass invocation and dropped, and V8 keeps a closure's optimised code alive
// only through the closure itself (the feedback vector's reference is weak),
// so a full GC landing between two calls discarded the methods' code and the
// next call re-tiered every one of them from the interpreter. prototype
// methods stay reachable from the class for as long as the module is loaded.

export class TokenView {
  readonly input: string;
  readonly tokens: Uint32Array;
  readonly token_types: string[];
  readonly count: number;
  /**
   * the first resolved trivia type_id, or -1. exposed so callers that
   * want a tight `tokens[i*3] === comment_id` inline check (as opposed to
   * calling is_trivia()) can still do it in a single comparison when only
   * one trivia name is configured.
   */
  readonly comment_id: number;
  /**
   * null unless more than one trivia type resolved. every current language
   * configures exactly one, and the null case is a single comparison against
   * comment_id instead of a Set.has() on the hot path.
   */
  readonly trivia_set: Set<number> | null;

  constructor(
    input: string,
    tokens: Uint32Array,
    token_types: string[],
    trivia_names: readonly string[] = ["comment"],
  ) {
    this.input = input;
    this.tokens = tokens;
    this.token_types = token_types;
    this.count = tokens.length / 3;
    let comment_id = -1;
    const trivia_set = new Set<number>();
    for (const name of trivia_names) {
      const id = token_types.indexOf(name);
      if (id < 0) continue;
      trivia_set.add(id);
      if (comment_id < 0) comment_id = id;
    }
    this.comment_id = comment_id;
    this.trivia_set = trivia_set.size <= 1 ? null : trivia_set;
  }

  kind_of(i: number): number {
    return this.tokens[i * 3];
  }

  text_of(i: number): string {
    const tokens = this.tokens;
    return this.input.slice(tokens[i * 3 + 1], tokens[i * 3 + 2]);
  }

  is_trivia(i: number): boolean {
    const kind = this.tokens[i * 3];
    return this.trivia_set === null ? kind === this.comment_id : this.trivia_set.has(kind);
  }

  /** returns the smallest index >= `from` that isn't trivia, or -1. */
  next_non_trivia(from: number): number {
    const tokens = this.tokens;
    const count = this.count;
    const trivia_set = this.trivia_set;
    if (trivia_set === null) {
      const comment_id = this.comment_id;
      for (let i = from; i < count; i++) {
        if (tokens[i * 3] !== comment_id) return i;
      }
      return -1;
    }
    for (let i = from; i < count; i++) {
      if (!trivia_set.has(tokens[i * 3])) return i;
    }
    return -1;
  }

  /** returns the largest index <= `from` that isn't trivia, or -1. */
  prev_non_trivia(from: number): number {
    const tokens = this.tokens;
    const trivia_set = this.trivia_set;
    if (trivia_set === null) {
      const comment_id = this.comment_id;
      for (let i = from; i >= 0; i--) {
        if (tokens[i * 3] !== comment_id) return i;
      }
      return -1;
    }
    for (let i = from; i >= 0; i--) {
      if (!trivia_set.has(tokens[i * 3])) return i;
    }
    return -1;
  }
}

// ---------------------------------------------------------------------------
// bracket closes
// ---------------------------------------------------------------------------

// where each bracket closes, found in one pass so a finder can step over a
// bracketed group instead of walking it. every bracket char (`(`, `[`, `{`
// and their closers) in a token of the punctuation type counts toward one
// depth, so `(` closes at `]` as readily as at `)`. brackets are numbered
// in input order.
interface BracketCloses {
  // number of the first bracket in token i (length = token count + 1)
  first: Int32Array;
  // token index of bracket b's closer, or -1 when b is a closer or never closes
  close_token: Int32Array;
  // char offset of bracket b's closer within its token
  close_offset: Int32Array;
}

function is_open_bracket(ch: number): boolean {
  return ch === 0x28 || ch === 0x5b || ch === 0x7b;
}

function is_close_bracket(ch: number): boolean {
  return ch === 0x29 || ch === 0x5d || ch === 0x7d;
}

function bracket_closes(input: string, tokens: Uint32Array, punct_id: number): BracketCloses {
  const count = tokens.length / 3;
  const first = new Int32Array(count + 1);
  let total = 0;
  for (let k = 0; k < count; k++) {
    first[k] = total;
    if (tokens[k * 3] !== punct_id) continue;
    const e = tokens[k * 3 + 2];
    for (let p = tokens[k * 3 + 1]; p < e; p++) {
      const ch = input.charCodeAt(p);
      if (is_open_bracket(ch) || is_close_bracket(ch)) total++;
    }
  }
  first[count] = total;
  const close_token = new Int32Array(total).fill(-1);
  const close_offset = new Int32Array(total);
  const open = new Int32Array(total);
  let depth = 0;
  for (let k = 0; k < count; k++) {
    if (tokens[k * 3] !== punct_id) continue;
    const s = tokens[k * 3 + 1];
    const e = tokens[k * 3 + 2];
    let b = first[k];
    for (let p = s; p < e; p++) {
      const ch = input.charCodeAt(p);
      if (is_open_bracket(ch)) {
        open[depth++] = b++;
      } else if (is_close_bracket(ch)) {
        if (depth > 0) {
          const o = open[--depth];
          close_token[o] = k;
          close_offset[o] = p - s;
        }
        b++;
      }
    }
  }
  return { first, close_token, close_offset };
}

/**
 * finds where a bracket closes. every bracket char (`(`, `[`, `{` and their
 * closers) in a token of the punctuation type counts toward one depth, so
 * `(` closes at `]` as readily as at `)`. a find walks from the bracket to
 * its closer. once the finds have walked twice as many tokens as the input
 * holds, the finder builds a table of every close in one pass and answers
 * from it. so finds from many unclosed brackets cost linear work, not a walk
 * to the end of the input from each one, and a pass whose groups close
 * nearby never builds the table.
 */
export class BracketFinder {
  /** token index of the closer the last successful `find` found */
  close_token = -1;
  /** char offset of that closer within its token */
  close_offset = -1;
  private readonly input: string;
  private readonly tokens: Uint32Array;
  private readonly punct_id: number;
  private closes: BracketCloses | null = null;
  // tokens finds may still walk before the table is built
  private budget: number;

  constructor(input: string, tokens: Uint32Array, punct_id: number) {
    this.input = input;
    this.tokens = tokens;
    this.punct_id = punct_id;
    this.budget = (tokens.length / 3) * 2;
  }

  /**
   * find the closer of the bracket at char `offset` of token `idx`. false
   * when it never closes; else the closer is in close_token / close_offset
   */
  find(idx: number, offset: number): boolean {
    const { input, tokens } = this;
    if (this.closes === null) {
      const count = tokens.length / 3;
      const end = Math.min(count, idx + this.budget);
      let depth = 0;
      let p = tokens[idx * 3 + 1] + offset;
      for (let k = idx; k < end; k++) {
        if (tokens[k * 3] !== this.punct_id) continue;
        const s = tokens[k * 3 + 1];
        const e = tokens[k * 3 + 2];
        if (k > idx) p = s;
        for (; p < e; p++) {
          const ch = input.charCodeAt(p);
          if (is_open_bracket(ch)) depth++;
          else if (is_close_bracket(ch) && --depth === 0) {
            this.budget -= k - idx;
            this.close_token = k;
            this.close_offset = p - s;
            return true;
          }
        }
      }
      this.budget -= end - idx;
      if (end === count) return false;
      this.closes = bracket_closes(input, tokens, this.punct_id);
    }
    const closes = this.closes;
    let b = closes.first[idx];
    const s = tokens[idx * 3 + 1];
    for (let p = s; p < s + offset; p++) {
      const ch = input.charCodeAt(p);
      if (is_open_bracket(ch) || is_close_bracket(ch)) b++;
    }
    const close = closes.close_token[b];
    if (close < 0) return false;
    this.close_token = close;
    this.close_offset = closes.close_offset[b];
    return true;
  }
}

/** a finder for the brackets in punctuation tokens of type `punct_id` */
export function make_bracket_finder(
  input: string,
  tokens: Uint32Array,
  punct_id: number,
): BracketFinder {
  return new BracketFinder(input, tokens, punct_id);
}

export function make_token_view(
  input: string,
  tokens: Uint32Array,
  token_types: string[],
  trivia_names: readonly string[] = ["comment"],
): TokenView {
  return new TokenView(input, tokens, token_types, trivia_names);
}

// ---------------------------------------------------------------------------
// ScopeStack
// ---------------------------------------------------------------------------
//
// generic bracket stack. each entry remembers its bracket kind plus a
// caller-defined `data` value for any per-scope state the pass wants to
// track (at_start flag, brace context, qmark counter, ...). depths are
// exposed as plain number properties, updated on each push/pop.
//
// the tokenizer coalesces runs of same-kind punctuation into a single
// token (e.g. `});` lands as ONE punctuation token); callers iterate char
// by char and call push/pop per character so depths stay in sync.

export type Bracket = "{" | "(" | "[";

export interface Scope<T> {
  bracket: Bracket;
  data: T;
}

export interface ScopeStack<T> {
  readonly entries: Scope<T>[];
  paren_depth: number;
  brace_depth: number;
  bracket_depth: number;
  length(): number;
  top(): Scope<T> | undefined;
  push(bracket: Bracket, data: T): void;
  pop(): Scope<T> | undefined;
}

export function make_scope_stack<T>(): ScopeStack<T> {
  const entries: Scope<T>[] = [];
  const stack: ScopeStack<T> = {
    entries,
    paren_depth: 0,
    brace_depth: 0,
    bracket_depth: 0,
    length(): number {
      return entries.length;
    },
    top(): Scope<T> | undefined {
      return entries[entries.length - 1];
    },
    push(bracket: Bracket, data: T): void {
      entries.push({ bracket, data });
      if (bracket === "(") stack.paren_depth++;
      else if (bracket === "[") stack.bracket_depth++;
      else stack.brace_depth++;
    },
    pop(): Scope<T> | undefined {
      const e = entries.pop();
      if (e === undefined) return undefined;
      if (e.bracket === "(") stack.paren_depth--;
      else if (e.bracket === "[") stack.bracket_depth--;
      else stack.brace_depth--;
      return e;
    },
  };
  return stack;
}
