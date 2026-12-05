// markdown reclassifier — composition via style stack.
//
// the grammar emits distinct open/close marker tokens for every composing
// inline construct (bold, italic, strike, code, link-text, autolink). this
// reclassifier walks the token stream maintaining a stack of active styles
// and rewrites every token's type to include the active stack as
// space-separated class names. the renderer already splits type strings
// on whitespace when writing `<span class="...">`, so multi-class output
// falls out at zero runtime cost.
//
// algorithm per token:
//   - if the token is a `*-open` marker:    push the style onto the stack,
//                                           emit with the post-push stack
//   - if the token is a `*-close` marker:   emit with the pre-pop stack,
//                                           then pop
//   - otherwise (content or non-style):     emit with the current stack
//                                           plus the token's base type
//
// duplicate classes are removed so a body-state fallback emitting `bold`
// while the stack is `[bold]` produces just `"bold"`, not `"bold bold"`.
// dedup preserves insertion order.
//
// tokens outside any style keep their original type unchanged.

import { compound_compose, tag } from "@twinkleplop/core";
import type { LanguagePipeline, Reclassifier } from "@twinkleplop/core";

const STAR = 42;
const UNDERSCORE = 95;
const TILDE = 126;
const BACKSLASH = 92;
const OPENS = 1;
const CLOSES = 2;

const WHITESPACE = /\s/;
const PUNCTUATION = /\p{P}|\p{S}/u;
// 1 for whitespace, 2 for punctuation, 0 for any other char, as micromark
// reads a utf-16 unit. a char outside the input reads as whitespace
const ASCII_KINDS = Uint8Array.from({ length: 128 }, (_, c) =>
  c === 32 || (c >= 9 && c <= 13) ? 1 : /[!-/:-@[-`{-~]/.test(String.fromCharCode(c)) ? 2 : 0,
);
function char_kind(c: number): number {
  if (c !== c) return 1;
  if (c < 128) return ASCII_KINDS[c];
  const ch = String.fromCharCode(c);
  if (WHITESPACE.test(ch)) return 1;
  return PUNCTUATION.test(ch) ? 2 : 0;
}

// whether the delimiter run [from, to) may open and close, as micromark
// reads attention and gfm strikethrough sequences
function run_sides(input: string, from: number, to: number): number {
  const c = input.charCodeAt(from);
  const before = char_kind(input.charCodeAt(from - 1));
  const after = char_kind(input.charCodeAt(to));
  let open = after === 0 || (after === 2 && before !== 0);
  let close = before === 0 || (before === 2 && after !== 0);
  if (c !== TILDE) {
    open ||= input.charCodeAt(to) === TILDE;
    close ||= input.charCodeAt(from - 1) === TILDE;
  }
  if (c === UNDERSCORE) {
    const can_open = open && (before !== 0 || !close);
    close &&= after !== 0 || !open;
    open = can_open;
  }
  return (open ? OPENS : 0) | (close ? CLOSES : 0);
}

// the delimiter run [from, to) that holds a marker [start, end) of one
// repeated `*`, `_` or `~`, after an escaped char of it, or undefined for any
// other marker or one that starts with the escaped char
function marker_run(input: string, start: number, end: number): [number, number] | undefined {
  const c = input.charCodeAt(start);
  if (c !== STAR && c !== UNDERSCORE && c !== TILDE) return undefined;
  for (let p = start + 1; p < end; p++) if (input.charCodeAt(p) !== c) return undefined;
  let from = start;
  while (from > 0 && input.charCodeAt(from - 1) === c) from--;
  let to = end;
  while (to < input.length && input.charCodeAt(to) === c) to++;
  let slashes = 0;
  while (from - slashes > 0 && input.charCodeAt(from - slashes - 1) === BACKSLASH) slashes++;
  if (slashes % 2 === 0) return [from, to];
  return from + 1 <= start ? [from + 1, to] : undefined;
}

// a lone cr is no line break for the grammar or the composer, so the
// markers of a pair may lie on two sides of one. micromark ends the
// paragraph at one before a blank line or a line that may start a block, and
// a heading at every one. ends holds those lone crs of the last input read
let ends_of: string | undefined;
let ends: number[] = [];
const BLOCK_START = /[\r\n=\-+*_#><`~|0-9]/;
function paragraph_ends(input: string): number[] {
  if (input === ends_of) return ends;
  ends_of = input;
  ends = [];
  let line = 0;
  let lf = input.indexOf("\n");
  for (let p = input.indexOf("\r"); p !== -1; p = input.indexOf("\r", p + 1)) {
    while (lf !== -1 && lf < p) {
      line = lf + 1;
      lf = input.indexOf("\n", line);
    }
    if (input.charCodeAt(p + 1) === 10) continue;
    let next = p + 1;
    while (input[next] === " " || input[next] === "\t") next++;
    if (
      next === input.length ||
      BLOCK_START.test(input[next]) ||
      /^ {0,3}#/.test(input.slice(line, Math.min(p, line + 4)))
    ) {
      ends.push(p);
    }
    line = p + 1;
  }
  return ends;
}

// whether a paragraph end lies in [from, to)
function ends_between(input: string, from: number, to: number): boolean {
  const at = paragraph_ends(input);
  let lo = 0;
  let hi = at.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (at[mid] < from) lo = mid + 1;
    else hi = mid;
  }
  return lo < at.length && at[lo] < to;
}

// where the line of the char at p starts
function line_start(input: string, p: number): number {
  while (p > 0 && input.charCodeAt(p - 1) !== 10 && input.charCodeAt(p - 1) !== 13) p--;
  return p;
}

// whether the line that starts at at is an atx heading
function heading_at(input: string, at: number): boolean {
  for (let indent = 0; indent < 3 && input.charCodeAt(at) === 32; indent++) at++;
  let marks = 0;
  while (input.charCodeAt(at + marks) === 35) marks++;
  const after = input.charCodeAt(at + marks);
  return (
    marks >= 1 &&
    marks <= 6 &&
    (after !== after || after === 32 || after === 9 || after === 10 || after === 13)
  );
}

// the end of the inline link whose text ends at the `]` at q, after its
// `)`, when it surely is one before to: a destination without spaces,
// quotes, parens, braces, `<` or escapes, and after a destination maybe a
// quoted title that holds no brace, escape, blank line or lone cr. else -1,
// as a grammar may read brackets as a link where micromark reads none, and
// mdsvex reads braces as an expression
const DESTINATION = /[^\s()<>"'\\{}]*/y;
const SPACE = /[ \t]*(?:\r?\n[ \t]*)?/y;
function link_end(input: string, q: number, to: number): number {
  if (input.charCodeAt(q + 1) !== 40) return -1;
  DESTINATION.lastIndex = q + 2;
  const destination = DESTINATION.exec(input)![0];
  SPACE.lastIndex = DESTINATION.lastIndex;
  SPACE.exec(input);
  let end = SPACE.lastIndex;
  const quote = input.charCodeAt(end);
  if (destination !== "" && end > DESTINATION.lastIndex && (quote === 34 || quote === 39)) {
    const close = input.indexOf(String.fromCharCode(quote), end + 1);
    if (close === -1 || close >= to) return -1;
    const title = input.slice(end + 1, close);
    if (/[\\{}]/.test(title) || /\r(?!\n)|\n[ \t]*\r?\n/.test(title)) return -1;
    SPACE.lastIndex = close + 1;
    SPACE.exec(input);
    end = SPACE.lastIndex;
  }
  return input.charCodeAt(end) === 41 && end < to ? end + 1 : -1;
}

// whether the marker runs between an open marker of char c and its close
// leave the pair alone: each that may close pairs with the last open run of
// its char as long, a run that may open and close is refused, the open runs
// of char c all close, and the taken chars of the close marker close open
// runs as long. a close run without its open could pair with an open before
// the pair and drop it. an escaped char is text. every bracket between them
// is a link that surely is one, and its destination and title hold no runs.
// a link over a line break in a heading is none, as a heading is one line
const OPEN_RUNS: number[][] = [[], [], []];
const LINK_OPENS: number[] = [];
const LINK_LINES: number[] = [];
function runs_of(char: number): number[] | undefined {
  return OPEN_RUNS[char === STAR ? 0 : char === UNDERSCORE ? 1 : char === TILDE ? 2 : 3];
}
function runs_pair(input: string, c: number, from: number, to: number, taken: number): boolean {
  for (const runs of OPEN_RUNS) while (runs.length > 0) runs.pop();
  while (LINK_OPENS.length > 0) LINK_OPENS.pop();
  while (LINK_LINES.length > 0) LINK_LINES.pop();
  let line = -1;
  let first_line = -1;
  let last_break = -1;
  let escaped = false;
  for (let p = from - 1; p >= 0 && input.charCodeAt(p) === BACKSLASH; p--) escaped = !escaped;
  for (let p = from; p < to; p++) {
    const char = input.charCodeAt(p);
    if (char === 10 || char === 13) {
      last_break = p;
      line = p + 1;
    }
    if (escaped) escaped = false;
    else if (char === BACKSLASH) escaped = true;
    else if (char === 91) {
      LINK_OPENS.push(p);
      LINK_LINES.push(line);
    } else if (char === 93) {
      const open = LINK_OPENS.pop();
      let at = LINK_LINES.pop()!;
      const end = open === undefined ? -1 : link_end(input, p, to);
      if (end === -1) return false;
      let breaks = last_break > open!;
      for (let k = p; k < end; k++) {
        const skipped = input.charCodeAt(k);
        if (skipped === 10 || skipped === 13) {
          breaks = true;
          last_break = k;
          line = k + 1;
        }
      }
      if (breaks) {
        if (at === -1) at = first_line = first_line === -1 ? line_start(input, from) : first_line;
        if (heading_at(input, at)) return false;
      }
      p = end - 1;
    } else if (char === STAR || char === UNDERSCORE || char === TILDE) {
      const runs = runs_of(char)!;
      let end = p + 1;
      while (input.charCodeAt(end) === char) end++;
      const sides = run_sides(input, p, end);
      if (sides === (OPENS | CLOSES)) return false;
      if (sides === OPENS) runs.push(end - p);
      else if (sides === CLOSES && runs.pop() !== end - p) return false;
      p = end - 1;
    }
  }
  for (let p = to; p < to + taken; ) {
    const char = input.charCodeAt(p);
    let end = p + 1;
    while (end < to + taken && input.charCodeAt(end) === char) end++;
    const runs = runs_of(char);
    for (let left = end - p; left > 0; ) {
      const length = runs?.pop();
      if (length === undefined || length > left) return false;
      left -= length;
    }
    p = end;
  }
  return LINK_OPENS.length === 0 && runs_of(c)!.length === 0;
}

// how much of a close marker [close_start, close_end) an open marker surely
// pairs with, after the part taken: the open marker is a whole run of one
// char that may only open, the close marker holds as many of that char after
// the part taken, in a run that may only close and that starts in the close
// marker, as a closer gives its first chars, the marker runs between them
// leave the pair alone, and no paragraph end lies between them. a grammar
// merges adjacent closes, so the close run may hold the closes of inner
// frames first (`**` in `*a *b**`), or another char may
// follow (`*_` in `_a *b*_`). a strikethrough run is at most two long, and
// pairs only with one as long
function surely_pairs(
  input: string,
  open_start: number,
  open_end: number,
  close_start: number,
  close_end: number,
  taken: number,
): number {
  const open = marker_run(input, open_start, open_end);
  if (open === undefined || open[0] !== open_start || open[1] !== open_end) return 0;
  const c = input.charCodeAt(open_start);
  const length = open_end - open_start;
  const from = close_start + taken;
  if (from + length > close_end) return 0;
  for (let p = from; p < from + length; p++) if (input.charCodeAt(p) !== c) return 0;
  const close = marker_run(input, from, from + length);
  if (close === undefined || close[0] < close_start) return 0;
  if (c === TILDE && (length > 2 || close[1] - close[0] !== length)) return 0;
  if (ends_between(input, open_end, close[0])) return 0;
  if (!runs_pair(input, c, open_end, close_start, taken)) return 0;
  const sure =
    run_sides(input, open[0], open[1]) === OPENS && run_sides(input, close[0], close[1]) === CLOSES;
  return sure ? length : 0;
}

const STYLES = [
  { open_type: "bold_open", close_type: "bold_close", style_name: "bold", pairs: surely_pairs },
  {
    open_type: "italic_open",
    close_type: "italic_close",
    style_name: "italic",
    pairs: surely_pairs,
  },
  {
    open_type: "strike_open",
    close_type: "strike_close",
    style_name: "strike",
    pairs: surely_pairs,
  },
  { open_type: "code_open", close_type: "code_close", style_name: "code" },
  { open_type: "link_text_open", close_type: "link_text_close", style_name: "link_text" },
  { open_type: "autolink_open", close_type: "autolink_close", style_name: "autolink" },
];

export const compound_styles: Reclassifier = compound_compose({
  auto_pop_on_newline: true,
  join_separator: " ",
  dedup_against_base: true,
  styles: STYLES,
});

// the grammar emits every style itself, so skipping the pass would not unstyle an excluded one
export const reclassifiers: LanguagePipeline = [
  {
    ...tag(
      compound_styles,
      STYLES.map((s) => s.style_name),
    ),
    clears: Object.fromEntries(
      STYLES.map((s) => [s.style_name, [s.open_type, s.style_name, s.close_type]]),
    ),
  },
];
