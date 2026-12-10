// Ruby reclassifiers.
//
// Heredoc bodies. A body starts on the line after its opener and ends at a
// line holding only the opener's id, so where it ends depends on text the
// grammar cannot carry from the opener. The grammar reads the opener as a
// `heredoc_open` token; this pass reads the code up to the end of the
// opener's line from the grammar's tokens, takes the bodies of every opener
// on that line from the lines after it, one after another, and reads the
// code after the last body again with the grammar.
//
// The code after the bodies goes on in the state the grammar was in at the
// end of the opener's line. Inside `{ }` or `#{ }` that state is the open
// braces, which this pass counts from the `{` and `}` punctuation it has
// passed, so it reads on after that many `{` and a line break. A body only
// changes the text around it, so a file with no heredoc is the grammar's
// tokens untouched.
//
// The code after the bodies is read in windows, each up to the end of the
// next opener's line: first as far as the grammar's first read saw that
// line, within a budget, then doubled until it holds it. The work stays
// linear in the input however many heredocs there are.
//
// Hash keys: the grammar reads `name:` as a name and a `label_colon`; this
// pass makes both a property. A name right before `(` is a function.

import { always, tokenize } from "@twinkleplop/core";
import type {
  CompiledGrammar,
  LanguagePipeline,
  Reclassifier,
  TokenizeResult,
} from "@twinkleplop/core";
import { compile } from "@twinkleplop/core/compile";
import * as TOKENS from "@twinkleplop/core/tokens";
import { HEREDOC_OPEN, LABEL_COLON, heredoc_body_grammar } from "./grammar.js";

const NEWLINE = 10;
const RETURN = 13;
const SPACE = 32;
const TAB = 9;
const OPEN_BRACE = 123;
const CLOSE_BRACE = 125;
const OPEN_PAREN = 40;
const QUOTE = 34;
const DOT = 46;
const APOSTROPHE = 39;
// the smallest window read after a body, doubled until it holds the next
// opener's line
const FIRST_WINDOW = 64;
// how many times the usual first window a window guessed from the
// grammar's first read may be
const GUESS_REACH = 8;
// the grammar's state stack holds 256 frames
const MAX_DEPTH = 255;

// a grammar like the main one that starts in the body of a heredoc that
// interpolates, compiled on the first such body
let body_grammar: CompiledGrammar | null = null;
function get_body_grammar(): CompiledGrammar {
  if (body_grammar === null) {
    body_grammar = compile(heredoc_body_grammar);
  }
  return body_grammar;
}

class TokenBuffer {
  data = new Uint32Array(3 * 64);
  length = 0;
  push(type: number, start: number, end: number) {
    if (this.length + 3 > this.data.length) {
      const grown = new Uint32Array(this.data.length * 2);
      grown.set(this.data);
      this.data = grown;
    }
    this.data[this.length++] = type;
    this.data[this.length++] = start;
    this.data[this.length++] = end;
  }
}

type Opener = { start: number; end: number; index: number };

// the id, whether its terminator may be indented, whether the body
// interpolates. null for a `<<` with no id, which is an operator
function parse_opener(text: string) {
  let i = 2;
  const indented = text[i] === "~" || text[i] === "-";
  if (indented) i++;
  const quote = text[i];
  if (quote === '"' || quote === "'" || quote === "`") {
    if (text.length < i + 2 || text[text.length - 1] !== quote) return null;
    return { id: text.slice(i + 1, -1), indented, raw: quote === "'" };
  }
  if (i === text.length) return null;
  return { id: text.slice(i), indented, raw: false };
}

export function create_heredoc_reader(grammar: CompiledGrammar): Reclassifier {
  const types = grammar.token_types;
  const open_id = types.indexOf(HEREDOC_OPEN);
  const string_id = types.indexOf(TOKENS.string);
  const operator_id = types.indexOf(TOKENS.operator);
  const punctuation_id = types.indexOf(TOKENS.punctuation);
  // body grammar type ids to main grammar type ids, by name
  let body_types: Int32Array | null = null;

  return (input: string, result: TokenizeResult): TokenizeResult => {
    let tokens = result.tokens;
    let first = -1;
    for (let t = 0; t < tokens.length; t += 3) {
      if (tokens[t] === open_id) {
        first = t;
        break;
      }
    }
    if (first < 0) return result;

    const n = input.length;
    const out = new TokenBuffer();
    let depth = 0;
    // the segment in `tokens` reads input from `start`, after a prefix of
    // `prefix` characters that are not input; `end` is where it stops
    let start = 0;
    let prefix = 0;
    let end = n;
    let window = FIRST_WINDOW;
    // the end of the line of the last opener looked at, read once per opener
    let line_from = -1;
    let line_at = n;
    // the grammar's first read, its openers seen from `guess` on, and how
    // much the guessed windows have read
    const base = result.tokens;
    let guess = first;
    let spent = 0;

    for (;;) {
      // the first opener of this segment
      let opener = -1;
      for (let t = 0; t < tokens.length; t += 3) {
        if (tokens[t] === open_id && tokens[t + 1] >= prefix) {
          opener = t;
          break;
        }
      }
      const shift = start - prefix;
      let line_end = n;
      if (opener >= 0) {
        const at = tokens[opener + 2] + shift;
        if (at !== line_from) {
          line_from = at;
          line_at = input.indexOf("\n", at);
          if (line_at < 0) line_at = n;
        }
        line_end = line_at;
      }
      if (end < n && (opener < 0 || line_end >= end)) {
        // the window ends before the opener's line does: read a bigger one
        window *= 2;
        ({ tokens, end } = read_segment(start, depth, window));
        prefix = segment_prefix(depth);
        continue;
      }

      // the code up to the end of the opener's line, or to the end
      const stop = opener < 0 ? n : line_end;
      const openers: Opener[] = [];
      for (let t = 0; t < tokens.length; t += 3) {
        const s = tokens[t + 1];
        if (s < prefix) continue;
        const a = s + shift;
        if (a >= stop) break;
        const b = Math.min(tokens[t + 2] + shift, stop);
        const type = tokens[t];
        if (type === open_id) {
          const last = openers[openers.length - 1];
          if (last !== undefined && last.end === a && last.index === out.length - 3) {
            last.end = b;
            out.data[last.index + 2] = b;
          } else {
            openers.push({ start: a, end: b, index: out.length });
            out.push(string_id, a, b);
          }
          continue;
        }
        if (type === punctuation_id) {
          for (let k = a; k < b; k++) {
            const c = input.charCodeAt(k);
            if (c === OPEN_BRACE) depth++;
            else if (c === CLOSE_BRACE && depth > 0) depth--;
          }
        }
        out.push(type, a, b);
      }
      if (opener < 0) break;

      // the bodies, one after another, from the next line
      let cursor = line_end + 1;
      for (const { start: a, end: b, index } of openers) {
        const spec = parse_opener(input.slice(a, b));
        if (spec === null) out.data[index] = operator_id;
        if (spec === null || spec.id === "" || cursor > n) continue;
        const body_start = cursor;
        let body_end = n;
        let close_start = -1;
        let close_end = -1;
        while (cursor < n) {
          const newline = input.indexOf("\n", cursor);
          const next = newline < 0 ? n : newline;
          let x = cursor;
          if (spec.indented) {
            while (x < next && (input.charCodeAt(x) === SPACE || input.charCodeAt(x) === TAB)) x++;
          }
          let y = next;
          if (y > x && input.charCodeAt(y - 1) === RETURN) y--;
          if (y - x === spec.id.length && input.startsWith(spec.id, x)) {
            body_end = cursor;
            close_start = x;
            close_end = y;
            cursor = newline < 0 ? n : newline + 1;
            break;
          }
          cursor = newline < 0 ? n : newline + 1;
        }
        if (close_start < 0) cursor = n + 1;
        add_body(out, input, body_start, body_end, spec.raw);
        if (close_start >= 0) out.push(string_id, close_start, close_end);
      }
      // the bodies run to the end of the input
      if (cursor >= n) break;

      window = guess_window(cursor, Math.max(FIRST_WINDOW, 2 * (line_end - start)));
      start = cursor;
      ({ tokens, end } = read_segment(start, depth, window));
      prefix = segment_prefix(depth);
    }

    return {
      ...result,
      tokens: out.data.slice(0, out.length),
    };

    // the grammar's first read mostly finds the same openers after a body,
    // so the window first reaches the line of its next opener after `at`.
    // A guess can read more than the segment needs, so it is at most
    // GUESS_REACH times `fallback`, and all guesses together read at most the
    // input's length; past that the window starts at `fallback`
    function guess_window(at: number, fallback: number) {
      while (guess < base.length && (base[guess] !== open_id || base[guess + 1] < at)) guess += 3;
      let reach = n;
      if (guess < base.length) {
        reach = input.indexOf("\n", base[guess + 2]);
        if (reach < 0) reach = n;
      }
      const size = reach - at + 1;
      if (size > GUESS_REACH * fallback || spent + size > n) return fallback;
      spent += size;
      return size;
    }

    // the code from `at`, in the state after a line break inside `depth`
    // open braces
    function read_segment(at: number, open: number, size: number) {
      const stop = Math.min(n, at + size);
      const text = input.slice(at, stop);
      const head = segment_prefix(open);
      const read = tokenize(head === 0 ? text : "{".repeat(head - 1) + "\n" + text, grammar);
      return { tokens: read.tokens, end: stop };
    }

    function add_body(buffer: TokenBuffer, text: string, a: number, b: number, raw: boolean) {
      if (a >= b) return;
      if (raw) {
        buffer.push(string_id, a, b);
        return;
      }
      const body_grammar = get_body_grammar();
      if (body_types === null) {
        body_types = new Int32Array(body_grammar.token_types.length);
        body_grammar.token_types.forEach((name, i) => {
          const id = types.indexOf(name);
          body_types![i] = id < 0 ? string_id : id;
        });
      }
      const read = tokenize(text.slice(a, b), body_grammar);
      const found = read.tokens;
      for (let t = 0; t < found.length; t += 3) {
        const type = body_types[found[t]];
        buffer.push(type === open_id ? string_id : type, found[t + 1] + a, found[t + 2] + a);
      }
    }
  };
}

// the characters read before the code after a body: the open braces and a
// line break, none at the top level
function segment_prefix(depth: number) {
  return depth === 0 ? 0 : Math.min(depth, MAX_DEPTH) + 1;
}

// `"name": value`: the string before the colon, back to its opening quote,
// becomes a property. The code of a `#{}` in it stays as it is
function quoted_key(
  input: string,
  tokens: Uint32Array,
  last: number,
  ids: { property: number; string: number; escape: number; punctuation: number; variable: number },
) {
  let depth = 0;
  for (let t = last; t >= 0; t -= 3) {
    const type = tokens[t];
    const a = tokens[t + 1];
    const b = tokens[t + 2];
    if (type === ids.punctuation) {
      for (let k = b - 1; k >= a; k--) {
        const c = input.charCodeAt(k);
        if (c === CLOSE_BRACE) depth++;
        else if (c === OPEN_BRACE) depth--;
      }
      if (depth < 0) return;
      continue;
    }
    if (depth > 0 || type === ids.variable) continue;
    if (type !== ids.string && type !== ids.escape) return;
    tokens[t] = ids.property;
    const c = input.charCodeAt(a);
    if (type === ids.string && (c === QUOTE || c === APOSTROPHE) && (t !== last || b - a >= 2)) {
      return;
    }
  }
}

// `name:` keys become properties, a name right before `(` a function
export function create_names(grammar: CompiledGrammar): Reclassifier {
  const types = grammar.token_types;
  const label_id = types.indexOf(LABEL_COLON);
  const identifier_id = types.indexOf(TOKENS.identifier);
  const constant_id = types.indexOf(TOKENS.constant);
  const open_id = types.indexOf(HEREDOC_OPEN);
  const string_id = types.indexOf(TOKENS.string);
  const keyword_id = types.indexOf(TOKENS.keyword);
  // what a key can be spelled as: `name:`, `Name:`, `self:`, `nil:`
  const key_names = [
    TOKENS.identifier,
    TOKENS.constant,
    TOKENS.keyword,
    TOKENS.boolean,
    TOKENS["null"],
  ]
    .map((name) => types.indexOf(name))
    .filter((id) => id >= 0);
  return (input: string, result: TokenizeResult): TokenizeResult => {
    const tokens = result.tokens.slice();
    let token_types = result.token_types;
    const id_of = (name: string) => {
      let id = token_types.indexOf(name);
      if (id < 0) {
        token_types = [...token_types, name];
        id = token_types.length - 1;
      }
      return id;
    };
    let property_id = -1;
    let function_id = -1;
    for (let t = 0; t < tokens.length; t += 3) {
      const type = tokens[t];
      if (type === label_id) {
        if (property_id < 0) property_id = id_of(TOKENS.property);
        tokens[t] = property_id;
        const before = t - 3;
        if (before < 0 || tokens[before + 2] !== tokens[t + 1]) continue;
        const kind = tokens[before];
        if (key_names.includes(kind)) tokens[before] = property_id;
        else if (kind === string_id) {
          quoted_key(input, tokens, before, {
            property: property_id,
            string: string_id,
            escape: types.indexOf(TOKENS.string_escape),
            punctuation: types.indexOf(TOKENS.punctuation),
            variable: types.indexOf(TOKENS.variable),
          });
        }
      } else if (type === open_id) {
        tokens[t] = string_id;
      } else if (
        (type === identifier_id || type === constant_id) &&
        (input.charCodeAt(tokens[t + 2]) === OPEN_PAREN ||
          // `def GET`, but not `def Const.name`
          (type === constant_id &&
            t >= 3 &&
            tokens[t - 3] === keyword_id &&
            tokens[t - 1] - tokens[t - 2] === 3 &&
            input.startsWith("def", tokens[t - 2]) &&
            input.charCodeAt(tokens[t + 2]) !== DOT))
      ) {
        if (function_id < 0) function_id = id_of(TOKENS["function"]);
        tokens[t] = function_id;
      }
    }
    return { ...result, tokens, token_types };
  };
}

export function create_reclassifiers(grammar: CompiledGrammar): LanguagePipeline {
  return [always(create_heredoc_reader(grammar), "shape"), always(create_names(grammar), "shape")];
}
