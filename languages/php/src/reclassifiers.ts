// PHP reclassifiers.
//
// Heredoc bodies. A body ends at the first line that holds, after spaces and
// tabs, the opener's label and then no name character. The grammar cannot
// compare a line with the label, so it guesses (see grammar.ts). This pass
// finds the real end of each body. Where the guess was right it keeps the
// grammar's tokens. Where it was wrong it reads the body on its own and the
// code after the closing label again, as code at the top of a PHP block.
//
// The code after a body is read in windows that start small and double
// until they hold what the pass needs, so the work stays linear in the input
// however many heredocs there are. A token is kept from a window only when
// it ends before the window's last line break, since the grammar decides
// nothing about a line from text past its end.
//
// Scripts and styles. A PHP block inside a script or style splits its text
// into parts. The parts of one script are read as one piece of JavaScript
// (CSS for a style), with spaces and `_` where each block was, so a string,
// comment or template the block sits in goes on after it. The block keeps
// its own PHP tokens. A script with no block in it is left to the HTML's
// own embedding.
//
// Keyword case. PHP reads keywords, types, `true`, `false`, `null` and the
// magic constants in any case. The grammar finds them in lower case (and a
// few in upper case). When a word with an upper case letter is spelled like
// one of them, this pass reads the input once more with A-Z lowered, and the
// word takes the keyword's token only where the grammar gives it that token
// in lower case: `Echo $a` holds a keyword, `App\Enum`, `->Print` and
// `function f(): Enum` hold names. In any case, a word before `\` or `::`
// is a name (`App\Default\Bar`, `Print::X`), but `namespace\f()`,
// `static::`, `self::`, `parent::` and `::class::` keep their words.
//
// Names: a name right before `(` is a function, a name before `\` a
// namespace, a name before `::` a class, a name before `:` after `(` or `,`
// a named argument. After `namespace` every name is a namespace. Then
// UPPER_CASE names are constants and PascalCase names classes.

import { always, tag, tokenize } from "@twinkleplop/core";
import type {
  CompiledGrammar,
  LanguageFn,
  LanguagePipeline,
  Reclassifier,
  TokenizeResult,
} from "@twinkleplop/core";
import { tokenize as css_tokenize } from "@twinkleplop/css";
import { tokenize as js_tokenize } from "@twinkleplop/javascript";
import { compile } from "@twinkleplop/core/compile";
import * as TOKENS from "@twinkleplop/core/tokens";
import { reclassifiers as html_reclassifiers } from "@twinkleplop/html";
import {
  WORDS,
  HEREDOC_CLOSE,
  HEREDOC_OPEN,
  heredoc_body_grammar,
  nowdoc_body_grammar,
} from "./grammar.js";

const NEWLINE = 10;
const RETURN = 13;
const SPACE = 32;
const TAB = 9;
const QUOTE = 34;
const APOSTROPHE = 39;
const OPEN_PAREN = 40;
const COLON = 58;
const BACKSLASH = 92;
const COMMA = 44;
const SEMICOLON = 59;
const OPEN_BRACE = 123;

// the code after a body is read after this, as code at the top of a block
const PREFIX = "<?php\n";
// the first window read after a body
const FIRST_WINDOW = 64;

function is_name_char(c: number): boolean {
  return (
    (c >= 97 && c <= 122) || (c >= 65 && c <= 90) || (c >= 48 && c <= 57) || c === 95 || c >= 128
  );
}

class TokenBuffer {
  data = new Uint32Array(3 * 256);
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

// the label of an opener's text and whether the body interpolates
function parse_opener(text: string) {
  let i = 3;
  while (text.charCodeAt(i) === SPACE || text.charCodeAt(i) === TAB) i++;
  const quote = text.charCodeAt(i);
  if (quote === QUOTE || quote === APOSTROPHE) {
    return { label: text.slice(i + 1, -1), raw: quote === APOSTROPHE };
  }
  return { label: text.slice(i), raw: false };
}

// where the body that starts at `from` ends: the start of its closing line,
// and the closing label's start and end, or -1 when it runs to the end
function find_close(input: string, from: number, label: string) {
  const n = input.length;
  let line = from;
  while (line < n) {
    let x = line;
    while (x < n && (input.charCodeAt(x) === SPACE || input.charCodeAt(x) === TAB)) x++;
    const end = x + label.length;
    if (input.startsWith(label, x) && (end >= n || !is_name_char(input.charCodeAt(end)))) {
      return { line, start: x, end };
    }
    // the next line, after \n, \r\n or \r
    let k = x;
    while (k < n) {
      const c = input.charCodeAt(k);
      if (c === NEWLINE) break;
      if (c === RETURN) {
        if (input.charCodeAt(k + 1) === NEWLINE) k++;
        break;
      }
      k++;
    }
    line = k + 1;
  }
  return { line: n, start: -1, end: -1 };
}

// a read of the input: tokens from `start`, after PREFIX unless it is the
// first read, kept up to `safe`
interface Read {
  tokens: Uint32Array;
  shift: number;
  skip: number;
  safe: number;
  start: number;
  size: number;
}

export function create_heredoc_reader(grammar: CompiledGrammar): Reclassifier {
  const types = grammar.token_types;
  const open_id = types.indexOf(HEREDOC_OPEN);
  const close_id = types.indexOf(HEREDOC_CLOSE);
  const string_id = types.indexOf(TOKENS.string);
  let body_grammars: [CompiledGrammar, Int32Array][] | null = null;

  const body_reader = (raw: boolean) => {
    body_grammars ??= [heredoc_body_grammar, nowdoc_body_grammar].map((g) => {
      const compiled = compile(g);
      return [
        compiled,
        Int32Array.from(compiled.token_types, (name) => {
          const id = types.indexOf(name);
          return id < 0 || id === open_id || id === close_id ? string_id : id;
        }),
      ];
    });
    return body_grammars[raw ? 1 : 0];
  };

  return (input: string, result: TokenizeResult): TokenizeResult => {
    const base = result.tokens;
    let first = 0;
    while (first < base.length && base[first] !== open_id) first += 3;
    if (first >= base.length) return result;

    const n = input.length;
    const out = new TokenBuffer();
    for (let t = 0; t < first; t += 3) out.push(base[t], base[t + 1], base[t + 2]);

    let read: Read = { tokens: base, shift: 0, skip: 0, safe: n, start: 0, size: n };
    let t = first;

    const window = (start: number, size: number): Read => {
      const stop = Math.min(n, start + size);
      const text = PREFIX + input.slice(start, stop);
      let safe = n;
      if (stop < n) {
        safe = input.lastIndexOf("\n", stop - 1);
        if (safe < start) safe = start;
      }
      const tokens = tokenize(text, grammar).tokens;
      return { tokens, shift: start - PREFIX.length, skip: PREFIX.length, safe, start, size };
    };
    // the first token of `r` that starts at `at` or later, past its prefix
    const seek = (r: Read, at: number) => {
      let k = 0;
      while (k < r.tokens.length && (r.tokens[k + 1] < r.skip || r.tokens[k + 1] + r.shift < at)) {
        k += 3;
      }
      return k;
    };
    // read `read` again, twice as big, keeping the place at `at`
    const grow = (at: number) => {
      read = window(read.start, read.size * 2);
      t = seek(read, at);
    };
    let at = base[first + 1];

    for (;;) {
      if (t >= read.tokens.length) {
        if (read.safe >= n) break;
        grow(at);
        continue;
      }
      const type = read.tokens[t];
      const a = read.tokens[t + 1] + read.shift;
      const b = read.tokens[t + 2] + read.shift;
      if (b > read.safe) {
        grow(at);
        continue;
      }
      if (type !== open_id) {
        out.push(type === close_id ? string_id : type, a, b);
        at = b;
        t += 3;
        continue;
      }

      // an opener: its body starts after the line break that ends it
      const { label, raw } = parse_opener(input.slice(a, b));
      let body = b + 1;
      if (input.charCodeAt(b) === RETURN && input.charCodeAt(b + 1) === NEWLINE) body++;
      const close = find_close(input, body, label);
      // the grammar's closing line, after the body
      let g = t + 3;
      while (g < read.tokens.length && read.tokens[g] !== close_id && read.tokens[g] !== open_id) {
        g += 3;
      }
      const g_start = g < read.tokens.length ? read.tokens[g + 1] + read.shift : -1;
      if (g < read.tokens.length && read.tokens[g] === close_id && g_start > read.safe) {
        grow(at);
        continue;
      }
      if (close.start < 0 && read.safe < n && g >= read.tokens.length) {
        grow(at);
        continue;
      }
      let g_end = g_start;
      while (
        g < read.tokens.length &&
        read.tokens[g] === close_id &&
        read.tokens[g + 1] + read.shift === g_end
      ) {
        g_end = read.tokens[g + 2] + read.shift;
        g += 3;
      }
      const agree =
        g_start >= 0
          ? g_start === close.start && g_end === close.end
          : close.start < 0 && read.safe >= n;
      out.push(string_id, a, b);
      if (agree) {
        t += 3;
        at = b;
        continue;
      }

      // the body on its own, then the code after it read again
      if (b < body) out.push(string_id, b, body);
      if (body < close.line) {
        const [body_grammar, remap] = body_reader(raw);
        const found = tokenize(input.slice(body, close.line), body_grammar).tokens;
        for (let k = 0; k < found.length; k += 3) {
          out.push(remap[found[k]], found[k + 1] + body, found[k + 2] + body);
        }
      }
      if (close.start < 0) break;
      if (close.line < close.start) out.push(string_id, close.line, close.start);
      out.push(string_id, close.start, close.end);
      at = close.end;
      read = window(close.end, FIRST_WINDOW);
      t = seek(read, at);
    }

    return { ...result, tokens: out.data.slice(0, out.length) };
  };
}

// JavaScript and CSS are made on first use, as html does, since javascript
// imports html and so this package
let js_fn: LanguageFn | undefined;
let css_fn: LanguageFn | undefined;
const js_default = (src: string) => (js_fn ??= js_tokenize())(src);
const css_default = (src: string) => (css_fn ??= css_tokenize())(src);

// the scripts and styles pass, see the comment at the top
export function create_block_embeds(grammar: CompiledGrammar): Reclassifier {
  const types = grammar.token_types;
  const keyword_id = types.indexOf(TOKENS.keyword);
  const script_id = types.indexOf(TOKENS.raw_script);
  const style_id = types.indexOf(TOKENS.raw_style);

  return (input: string, result: TokenizeResult): TokenizeResult => {
    const tokens = result.tokens;
    const count = tokens.length / 3;
    const is_raw = (i: number) => tokens[i * 3] === script_id || tokens[i * 3] === style_id;

    // nothing to do unless a script or style part touches a block
    let touches = false;
    for (let i = 0; i < count && !touches; i++) {
      if (!is_raw(i)) continue;
      const start = tokens[i * 3 + 1];
      const end = tokens[i * 3 + 2];
      touches = input.startsWith("<?", end) || (start >= 2 && input.startsWith("?>", start - 2));
    }
    if (!touches) return result;

    // the `?>` token that ends the block each opener starts, or -1
    const closer = new Int32Array(count).fill(-1);
    let opener = -1;
    for (let i = 0; i < count; i++) {
      if (tokens[i * 3] !== keyword_id) continue;
      const start = tokens[i * 3 + 1];
      if (input.startsWith("<?", start)) opener = i;
      else if (opener >= 0 && tokens[i * 3 + 2] - start === 2 && input.startsWith("?>", start)) {
        closer[opener] = i;
        opener = -1;
      }
    }

    const out = new TokenBuffer();
    let token_types = result.token_types;
    let ids: Map<string, number> | null = null;
    const id_of = (name: string) => {
      if (ids === null) {
        token_types = token_types.slice();
        ids = new Map(token_types.map((type, id) => [type, id]));
      }
      let id = ids.get(name);
      if (id === undefined) {
        id = token_types.length;
        token_types.push(name);
        ids.set(name, id);
      }
      return id;
    };

    let i = 0;
    while (i < count) {
      // a run of touching blocks and parts of one script or style
      let j = i;
      let at = tokens[i * 3 + 1];
      let kind = -1;
      let blocks = 0;
      while (j < count && tokens[j * 3 + 1] === at) {
        const close = closer[j];
        if (close >= 0) {
          blocks++;
          at = tokens[close * 3 + 2];
          j = close + 1;
        } else if (is_raw(j) && (kind < 0 || tokens[j * 3] === kind)) {
          kind = tokens[j * 3];
          at = tokens[j * 3 + 2];
          j++;
        } else break;
      }
      if (kind < 0 || blocks === 0) {
        // no part, or a part with no block: as it was
        const stop = Math.max(j, i + 1);
        for (; i < stop; i++) out.push(tokens[i * 3], tokens[i * 3 + 1], tokens[i * 3 + 2]);
        continue;
      }

      // the run as one text, with each block blanked out
      const from = tokens[i * 3 + 1];
      let text = "";
      let last = from;
      for (let k = i; k < j; ) {
        const close = closer[k];
        if (close < 0) {
          k++;
          continue;
        }
        const start = tokens[k * 3 + 1];
        const end = tokens[close * 3 + 2];
        text += input.slice(last, start) + " " + "_".repeat(end - start - 2) + " ";
        last = end;
        k = close + 1;
      }
      text += input.slice(last, at);
      const sub = (kind === script_id ? js_default : css_default)(text);
      const remap = sub.token_types.map(id_of);

      // the blocks' tokens as they are, and in each part the embedded
      // tokens cut to the part
      let q = 0;
      const found = sub.tokens;
      for (let k = i; k < j; ) {
        const close = closer[k];
        if (close >= 0) {
          for (; k <= close; k++) out.push(tokens[k * 3], tokens[k * 3 + 1], tokens[k * 3 + 2]);
          continue;
        }
        const part_start = tokens[k * 3 + 1];
        const part_end = tokens[k * 3 + 2];
        while (q < found.length) {
          const a = found[q + 1] + from;
          const b = found[q + 2] + from;
          if (a >= part_end) break;
          if (b > part_start) {
            out.push(remap[found[q]], Math.max(a, part_start), Math.min(b, part_end));
          }
          if (b > part_end) break;
          q += 3;
        }
        k++;
      }
      i = j;
    }

    return { ...result, tokens: out.data.slice(0, out.length), token_types };
  };
}

// the keyword case pass, see the comment at the top
const LONGEST_WORD = Math.max(...Array.from(WORDS.keys(), (word) => word.length));

// `text` with A-Z lowered and nothing else, as PHP lowers keywords
function ascii_lower(text: string): string {
  let out = "";
  let last = 0;
  for (let i = 0; i < text.length; i++) {
    const c = text.charCodeAt(i);
    if (c >= 65 && c <= 90) {
      out += text.slice(last, i) + String.fromCharCode(c + 32);
      last = i + 1;
    }
  }
  return last === 0 ? text : out + text.slice(last);
}

export function create_keyword_case(grammar: CompiledGrammar): Reclassifier {
  const read_heredocs = create_heredoc_reader(grammar);
  const types = grammar.token_types;
  const identifier_id = types.indexOf(TOKENS.identifier);
  // 1: a name, which may spell a word in another case; 2: a word
  const kinds = new Uint8Array(types.length);
  for (const name of [TOKENS.identifier, TOKENS.class_name]) kinds[types.indexOf(name)] = 1;
  for (const name of [TOKENS.keyword, TOKENS.type, TOKENS.boolean]) kinds[types.indexOf(name)] = 2;

  return (input: string, result: TokenizeResult): TokenizeResult => {
    const found = result.tokens;
    let tokens: Uint32Array | null = null;
    // the names spelled as a word of WORDS with an upper case letter
    const candidates: number[] = [];
    for (let t = 0; t < found.length; t += 3) {
      const kind = kinds[found[t]];
      if (!kind) continue;
      const start = found[t + 1];
      const end = found[t + 2];
      if (end - start > LONGEST_WORD) continue;
      const next = input.charCodeAt(end);
      if (next === BACKSLASH || (next === COLON && input.charCodeAt(end + 1) === COLON)) {
        if (is_name_part(ascii_lower(input.slice(start, end)), next === BACKSLASH)) {
          if (kind === 2) (tokens ??= found.slice())[t] = identifier_id;
          continue;
        }
      }
      // the grammar reads `TRUE`, `NULL`, `AND` and the lower case words
      if (kind === 2) continue;
      let upper = false;
      for (let i = start; i < end && !upper; i++) {
        const c = input.charCodeAt(i);
        upper = c >= 65 && c <= 90;
      }
      if (upper && WORDS.has(ascii_lower(input.slice(start, end)))) candidates.push(t);
    }
    if (candidates.length === 0) return tokens === null ? result : { ...result, tokens };

    // the input in lower case, read once: a word takes the token the
    // grammar gives its lower case spelling in the same place
    const lower = ascii_lower(input);
    const lowered = read_heredocs(lower, tokenize(lower, grammar));
    const lower_tokens = lowered.tokens;
    tokens ??= found.slice();
    const ids = new Map<string, number>();
    let q = 0;
    for (const t of candidates) {
      const start = found[t + 1];
      const end = found[t + 2];
      while (q < lower_tokens.length && lower_tokens[q + 1] < start) q += 3;
      if (q >= lower_tokens.length) break;
      if (lower_tokens[q + 1] !== start || lower_tokens[q + 2] !== end) continue;
      const name = lowered.token_types[lower_tokens[q]];
      if (name !== WORDS.get(lower.slice(start, end))) continue;
      let id = ids.get(name);
      if (id === undefined) ids.set(name, (id = result.token_types.indexOf(name)));
      tokens[t] = id;
    }
    return { ...result, tokens };
  };
}

// the names pass, see the comment at the top
export function create_names(grammar: CompiledGrammar): Reclassifier {
  const types = grammar.token_types;
  const identifier_id = types.indexOf(TOKENS.identifier);
  const property_id = types.indexOf(TOKENS.property);
  const constant_id = types.indexOf(TOKENS.constant);
  const keyword_id = types.indexOf(TOKENS.keyword);
  const type_id = types.indexOf(TOKENS.type);
  const punctuation_id = types.indexOf(TOKENS.punctuation);
  const comment_id = types.indexOf(TOKENS.comment);
  const function_id = types.indexOf(TOKENS["function"]);
  const class_name_id = types.indexOf(TOKENS.class_name);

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
    const ids: Record<string, number> = {};
    const to = (t: number, name: string) => {
      tokens[t] = ids[name] ??= id_of(name);
    };

    // inside `namespace a\b` up to its `;` or `{`
    let in_namespace = false;
    // the last token that is not a comment
    let previous = -1;
    for (let t = 0; t < tokens.length; t += 3) {
      const type = tokens[t];
      if (type === comment_id) continue;
      const end = tokens[t + 2];
      const next = input.charCodeAt(end);
      if (
        (type === keyword_id || type === type_id) &&
        next === COLON &&
        input.charCodeAt(end + 1) !== COLON &&
        is_argument_start(previous)
      ) {
        to(t, TOKENS.parameter);
      } else if (type === keyword_id) {
        if (end - tokens[t + 1] === 9 && input.startsWith("namespace", tokens[t + 1])) {
          // `namespace\f()` is a relative name, not a declaration
          in_namespace = next !== BACKSLASH;
        }
      } else if (in_namespace && type === punctuation_id) {
        const c = input.charCodeAt(tokens[t + 1]);
        if (c === SEMICOLON || c === OPEN_BRACE) in_namespace = false;
      } else if ((type === function_id || type === class_name_id) && next === BACKSLASH) {
        // `use function a\b;`, `new a\B`
        to(t, TOKENS.namespace);
      } else if (type === identifier_id || type === property_id || type === constant_id) {
        if (next === OPEN_PAREN) to(t, TOKENS["function"]);
        else if (type !== identifier_id) {
          // a property or a constant after `::` keeps its kind
        } else if (in_namespace || next === BACKSLASH) to(t, TOKENS.namespace);
        else if (next === COLON && input.charCodeAt(end + 1) === COLON) to(t, TOKENS.class_name);
        else if (next === COLON && is_argument_start(previous)) to(t, TOKENS.parameter);
        else {
          const text = input.slice(tokens[t + 1], end);
          if (is_constant_name(text)) to(t, TOKENS.constant);
          else if (is_class_name(text)) to(t, TOKENS.class_name);
        }
      }
      previous = t;
    }
    return { ...result, tokens, token_types };

    // the token before ends in `(` or `,`
    function is_argument_start(t: number) {
      if (t < 0 || tokens[t] !== punctuation_id) return false;
      const c = input.charCodeAt(tokens[t + 2] - 1);
      return c === OPEN_PAREN || c === COMMA;
    }
  };
}

// a word before `\` or `::` is a name, but for `namespace\f()`,
// `static::`, `self::`, `parent::` and `$a::class::$b`
function is_name_part(word: string, before_backslash: boolean) {
  if (!WORDS.has(word)) return false;
  return before_backslash ? word !== "namespace" : !NOT_CLASSES.has(word);
}
const NOT_CLASSES: ReadonlySet<string> = new Set(["static", "self", "parent", "class"]);

// `MAX_SIZE`, `E_ALL`: upper case, at least two characters, a letter first
function is_constant_name(text: string) {
  if (text.length < 2) return false;
  const first = text.charCodeAt(0);
  if (first < 65 || first > 90) return false;
  for (let i = 1; i < text.length; i++) {
    const c = text.charCodeAt(i);
    if (!((c >= 65 && c <= 90) || (c >= 48 && c <= 57) || c === 95)) return false;
  }
  return true;
}

// `Foo`, `FooBar`: an upper case letter, then a lower case letter somewhere
function is_class_name(text: string) {
  const first = text.charCodeAt(0);
  if (first < 65 || first > 90) return false;
  for (let i = 1; i < text.length; i++) {
    const c = text.charCodeAt(i);
    if (c >= 97 && c <= 122) return true;
  }
  return false;
}

export function create_reclassifiers(grammar: CompiledGrammar): LanguagePipeline {
  return [
    always(create_heredoc_reader(grammar), "shape"),
    always(create_keyword_case(grammar), "type_claim"),
    tag(create_names(grammar), [
      TOKENS["function"],
      TOKENS.namespace,
      TOKENS.class_name,
      TOKENS.parameter,
      TOKENS.constant,
    ]),
    always(create_block_embeds(grammar), "embed"),
    ...html_reclassifiers,
  ];
}
