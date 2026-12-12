import { OVERLAY_LINE_MODE, OVERLAY_VERBATIM } from "./types";
import type {
  BlockParts,
  HookResult,
  MarkupLayer,
  OverlayResult,
  RenderOptions,
  TokenizeResult,
} from "./types";
import { hold_tail, render_range } from "./held_tail";
import { resolve_overlays } from "./overlays";
import { line_of } from "./annotation";

const ESCAPE_TABLE = new Array(128);
for (let i = 0; i < 128; i++) {
  ESCAPE_TABLE[i] = String.fromCharCode(i);
}
ESCAPE_TABLE[38] = "&amp;";
ESCAPE_TABLE[60] = "&lt;";
ESCAPE_TABLE[62] = "&gt;";
ESCAPE_TABLE[34] = "&quot;";
ESCAPE_TABLE[39] = "&#39;";

// every byte the renderer has to react to is below 63, so `code > 62` rejects
// every letter and every non-ascii code unit in one compare and the table
// load below never needs a bounds check. 1 = line break, 2 = needs escaping.
// an escape map gets its own copy sized to its highest key, so only its calls
// lose the early exit
const SCAN_NEWLINE = 1;
const SCAN_ESCAPE = 2;
const SCAN_TABLE = new Uint8Array(63);
SCAN_TABLE[10] = SCAN_NEWLINE;
SCAN_TABLE[34] = SCAN_ESCAPE;
SCAN_TABLE[38] = SCAN_ESCAPE;
SCAN_TABLE[39] = SCAN_ESCAPE;
SCAN_TABLE[60] = SCAN_ESCAPE;
SCAN_TABLE[62] = SCAN_ESCAPE;

const LINE_OPEN = '<span class="l">';
const LINE_BREAK_OPEN = '</span>\n<span class="l">';
const CLOSE_BREAK_OPEN = '</span></span>\n<span class="l">';

const MAX_INDENT_SPACES = 32;
const MAX_INDENT_TABS = 8;
const CLOSE_BREAK_SPACES: string[] = [];
const CLOSE_BREAK_TABS: string[] = [];
for (let k = 0; k <= MAX_INDENT_SPACES; k++) {
  CLOSE_BREAK_SPACES.push(CLOSE_BREAK_OPEN + " ".repeat(k));
}
for (let k = 0; k <= MAX_INDENT_TABS; k++) {
  CLOSE_BREAK_TABS.push(CLOSE_BREAK_OPEN + "\t".repeat(k));
}

// a slot is valid while TAG_CLS holds the class this call maps the id to,
// every slot starts out valid for the empty class
const TAG_CAP = 256;
const TAG_CLS: string[] = [];
const TAG_OPEN: string[] = [];
const TAG_SWAP: string[] = [];
for (let k = 0; k < TAG_CAP; k++) {
  TAG_CLS.push("");
  TAG_OPEN.push('<span class="tok ">');
  TAG_SWAP.push('</span><span class="tok ">');
}

// tag plus escaped char per type id and ascii char, a slot is valid while
// CHAR_CLS holds the class this call maps the id to, so every slot starts stale
const CHAR_TYPES = 64;
const CHAR_CLS: (string | null)[] = new Array(CHAR_TYPES << 7).fill(null);
const CHAR_OPEN: string[] = new Array(CHAR_TYPES << 7).fill("");
const CHAR_SWAP: string[] = new Array(CHAR_TYPES << 7).fill("");

interface EscapeTables {
  scan: Uint8Array;
  max: number;
  table: string[];
  char_cls: (string | null)[];
  char_open: string[];
  char_swap: string[];
}

const DEFAULT_ESCAPE: EscapeTables = {
  scan: SCAN_TABLE,
  max: 62,
  table: ESCAPE_TABLE,
  char_cls: CHAR_CLS,
  char_open: CHAR_OPEN,
  char_swap: CHAR_SWAP,
};

// keyed by content so a map rebuilt for every call still hits
const ESCAPE_CACHE = new Map<string, EscapeTables>();
const ESCAPE_CACHE_CAP = 16;

function escape_tables(escape: RenderOptions["escape"]): EscapeTables {
  if (escape === undefined) return DEFAULT_ESCAPE;
  const proto = typeof escape === "object" && escape !== null && Object.getPrototypeOf(escape);
  if (proto !== Object.prototype && proto !== null) {
    throw new TypeError("escape must be a plain object mapping characters to replacement text");
  }
  const keys = Object.keys(escape);
  if (keys.length === 0) return DEFAULT_ESCAPE;
  let id = "";
  let max = 62;
  for (const key of keys) {
    const code = key.charCodeAt(0);
    // a lone surrogate key would split the characters that use it
    if (key.length !== 1 || (code >= 0xd800 && code <= 0xdfff)) {
      throw new TypeError(
        `escape keys must be one UTF-16 code unit that is not a surrogate, got ${JSON.stringify(key)}`,
      );
    }
    // the renderer writes these outside the text paths
    if (code === 10 || code === 32 || code === 9) {
      throw new TypeError(`escape cannot replace line breaks, spaces or tabs`);
    }
    const value = escape[key];
    if (typeof value !== "string") {
      throw new TypeError(`escape[${JSON.stringify(key)}] must be a string`);
    }
    if (code > max) max = code;
    id += key + value.length + ":" + value;
  }
  const cached = ESCAPE_CACHE.get(id);
  if (cached !== undefined) return cached;

  const scan = new Uint8Array(max + 1);
  scan.set(SCAN_TABLE);
  const table = ESCAPE_TABLE.slice();
  for (let i = table.length; i <= max; i++) table.push("");
  for (const key of keys) {
    const code = key.charCodeAt(0);
    scan[code] = SCAN_ESCAPE;
    table[code] = escape[key];
  }
  const tables: EscapeTables = {
    scan,
    max,
    table,
    char_cls: new Array(CHAR_TYPES << 7).fill(null),
    char_open: new Array(CHAR_TYPES << 7).fill(""),
    char_swap: new Array(CHAR_TYPES << 7).fill(""),
  };
  if (ESCAPE_CACHE.size >= ESCAPE_CACHE_CAP) ESCAPE_CACHE.clear();
  ESCAPE_CACHE.set(id, tables);
  return tables;
}

// a result tokenized open says so itself, whatever the render options say
function is_open(result: TokenizeResult, options: RenderOptions): boolean {
  return options.open === true || result.stable_end !== undefined;
}

interface Prepared {
  input: string;
  result: TokenizeResult;
  overlays: OverlayResult | undefined;
  options: RenderOptions;
  // the block class reads the overlays of the whole input even when a range is drawn
  block_overlays: OverlayResult | undefined;
  empty: boolean;
}

function prepare(input: string, result: TokenizeResult, options: RenderOptions): Prepared {
  const hold = options.held_tail !== undefined && result.stable_end !== undefined;
  // the layer's offsets and lines count in the whole input
  if (result.markup !== undefined && (hold || options.range !== undefined)) {
    throw new TypeError("a result with a markup layer cannot be drawn with range or held_tail");
  }
  if (hold) ({ input, result } = hold_tail(input, result, options.held_tail!));
  const overlays = resolve_overlays(input, result, options.overlays, is_open(result, options));
  if (options.range === undefined) {
    return { input, result, overlays, options, block_overlays: overlays, empty: false };
  }
  return { ...render_range(input, result, overlays, options), block_overlays: overlays };
}

// the common render takes neither option and skips the extra object
function is_windowed(options: RenderOptions): boolean {
  return options.range !== undefined || options.held_tail !== undefined;
}

const WHOLE: Prepared = {
  input: "",
  result: { tokens: new Uint32Array(0), token_types: [] },
  overlays: undefined,
  options: {},
  block_overlays: undefined,
  empty: false,
};

export function to_html(input: string, token_result: TokenizeResult, options: RenderOptions = {}) {
  const prepared = is_windowed(options) ? prepare(input, token_result, options) : WHOLE;
  const overlays =
    prepared === WHOLE
      ? resolve_overlays(input, token_result, options.overlays, is_open(token_result, options))
      : prepared.block_overlays;
  const esc = escape_tables(options.escape);
  if (options.structure === "inline") {
    if (prepared !== WHOLE) return draw(prepared, esc, "", "");
    return render(input, token_result, overlays, options, esc, "", "");
  }
  const { class_name = "twinkleplop" } = options;
  const class_attr = escape_range(class_name, 0, class_name.length, esc);
  const pre_class = block_class(class_attr, options, overlays);
  const open = open_pre(pre_class, options.attributes, esc) + "<code>";
  if (prepared !== WHOLE) return draw(prepared, esc, open, "</code></pre>");
  return render(input, token_result, overlays, options, esc, open, "</code></pre>");
}

// for hosts that pass the pre attributes as props and the code element as children
export function to_parts(
  input: string,
  token_result: TokenizeResult,
  options: RenderOptions = {},
): BlockParts {
  if (options.structure === "inline") {
    throw new TypeError('to_parts renders a block, structure "inline" has no <pre> to split');
  }
  const prepared = is_windowed(options) ? prepare(input, token_result, options) : WHOLE;
  const overlays =
    prepared === WHOLE
      ? resolve_overlays(input, token_result, options.overlays, is_open(token_result, options))
      : prepared.block_overlays;
  const esc = escape_tables(options.escape);
  const { class_name = "twinkleplop" } = options;
  const attributes = pre_attributes(block_class(class_name, options, overlays), options.attributes);
  const body =
    prepared === WHOLE
      ? render(input, token_result, overlays, options, esc, "<code>", "</code>")
      : draw(prepared, esc, "<code>", "</code>");
  return { attributes, body };
}

/**
 * The line elements alone, with no `<pre>` or `<code>` around them. With the
 * `range` option the non-empty results of consecutive ranges, joined by a
 * line break, are the lines of the whole input.
 */
export function to_lines(
  input: string,
  token_result: TokenizeResult,
  options: RenderOptions = {},
): string {
  if (options.structure === "inline") {
    throw new TypeError('to_lines renders line elements, structure "inline" has none');
  }
  return draw(prepare(input, token_result, options), escape_tables(options.escape), "", "");
}

function draw(prepared: Prepared, esc: EscapeTables, open: string, close: string): string {
  if (prepared.empty) return open + close;
  const { input, result, overlays, options } = prepared;
  let lines = render(input, result, overlays, options, esc, "", "");
  // a range that ends in a line removed by a directive would end in its line break
  if (lines.charCodeAt(lines.length - 1) === 10) lines = lines.slice(0, -1);
  return open + lines + close;
}

function block_class(
  class_name: string,
  options: RenderOptions,
  overlays: OverlayResult | undefined,
): string {
  if (overlays === undefined || options.has_classes === false) return class_name;
  return join_classes(class_name, has_class_list(overlays.ranges, overlays.classifications));
}

function render(
  input: string,
  token_result: TokenizeResult,
  overlays: OverlayResult | undefined,
  options: RenderOptions,
  esc: EscapeTables,
  open: string,
  close: string,
): string {
  if (overlays !== undefined || token_result.markup !== undefined) {
    return to_html_overlay(input, token_result, overlays, options, esc, open, close);
  }
  const { tokens, token_types } = token_result;
  const line_numbers = !!options.line_numbers;
  const inline = options.structure === "inline";
  const line_hook = inline ? undefined : options.line;
  const token_hook = options.token;
  // with no line hook and no numbers every line opens the same way, so the
  // break carries the next line open
  const fused_break = !inline && line_hook === undefined && !line_numbers;
  const line_break = inline ? "<br>" : fused_break ? LINE_BREAK_OPEN : "</span>\n";
  const close_break = inline ? "</span><br>" : fused_break ? CLOSE_BREAK_OPEN : "</span></span>\n";
  const ws_mode = whitespace_mode(options.whitespace);
  const indent_size = indent_guide_size(options.indent_guides);
  const ws_active = ws_mode !== 0 || indent_size !== 0;
  const scan_table = esc.scan;
  const scan_max = esc.max;
  const escape_table = esc.table;
  const char_cls = esc.char_cls;
  const char_open = esc.char_open;
  const char_swap = esc.char_swap;

  let out = open;

  // seeded with the start value so the per-line path pays nothing for it.
  const first_line = inline ? 1 : first_line_number(options.line_numbers);
  let line_no = first_line;
  let open_class: string | null = null;
  // kept whole so a line break inside a token reopens the same tag, swap_tag
  // closes the open span first
  let open_tag = "";
  let swap_tag = "";

  if (fused_break) out += LINE_OPEN;
  else begin_line();

  function begin_line() {
    if (inline || fused_break) return;
    if (line_hook === undefined) {
      out += open_line(line_no, line_numbers);
      return;
    }
    const n = line_no - first_line + 1;
    const deco = hook_output(line_hook(n, n), "line", esc);
    if (deco === null) out += open_line(line_no, line_numbers);
    else out += open_line_with_extra(line_no, line_numbers, "l" + deco.cls, deco.attrs);
  }

  function close_span() {
    if (open_class !== null) {
      out += "</span>";
      open_class = null;
    }
  }

  function ensure_span(cls: string | null) {
    if (cls === open_class) return;
    if (cls === null) {
      close_span();
      return;
    }
    out += open_class === null ? open_tag : swap_tag;
    open_class = cls;
  }

  // line breaks and escapable bytes are found in the same pass. splitting
  // them costs a second walk over every byte, and escapable bytes are rare
  // enough (about one per 100) that the escaper would spend that walk
  // finding nothing.
  function emit_range(start: number, end: number, cls: string | null) {
    if (start >= end) return;
    let first = start;
    while (first < end) {
      const code = input.charCodeAt(first);
      if (code <= scan_max && scan_table[code] !== 0) break;
      first++;
    }
    if (first === end) {
      ensure_span(cls);
      out += input.substring(start, end);
      return;
    }
    emit_chunks(start, first, end, cls);
  }

  // first is the first line break or escapable byte, earlier bytes are not rescanned
  function emit_chunks(start: number, first: number, end: number, cls: string | null) {
    let chunk_start = start;
    for (let i = first; i < end; i++) {
      const code = input.charCodeAt(i);
      if (code > scan_max) continue;
      const kind = scan_table[code];
      if (kind === 0) continue;
      if (kind === SCAN_ESCAPE) {
        ensure_span(cls);
        if (i > chunk_start) out += input.substring(chunk_start, i);
        out += escape_table[code];
        chunk_start = i + 1;
        continue;
      }
      if (i > chunk_start) {
        ensure_span(cls);
        out += input.substring(chunk_start, i);
      }
      if (open_class !== null) {
        out += close_break;
        open_class = null;
      } else out += line_break;
      line_no++;
      begin_line();
      chunk_start = i + 1;
    }
    if (end > chunk_start) {
      ensure_span(cls);
      out += input.substring(chunk_start, end);
    }
  }

  // text between tokens is the only place source whitespace can be wrapped.
  // runs of spaces and tabs are classified against the line they sit on and
  // everything else falls through to emit_range one chunk at a time.
  function emit_gap(start: number, end: number) {
    close_span();
    let chunk_start = start;
    let i = start;
    while (i < end) {
      const code = input.charCodeAt(i);
      if (code === 32 || code === 9) {
        if (i > chunk_start) emit_range(chunk_start, i, null);
        let r = i + 1;
        while (r < end) {
          const c = input.charCodeAt(r);
          if (c !== 32 && c !== 9) break;
          r++;
        }
        out += whitespace_html(input, i, r, ws_mode, indent_size);
        i = r;
        chunk_start = r;
        continue;
      }
      if (code === 10) {
        if (i > chunk_start) emit_range(chunk_start, i, null);
        out += line_break;
        line_no++;
        begin_line();
        i++;
        chunk_start = i;
        continue;
      }
      i++;
    }
    if (end > chunk_start) emit_range(chunk_start, end, null);
  }

  // the gap after a line break, a short all space or all tab indent goes out
  // with the break in one append
  function emit_indent_break(from: number, to: number): boolean {
    const n = to - from;
    if (n === 0) {
      out += CLOSE_BREAK_OPEN;
      return true;
    }
    const c = input.charCodeAt(from);
    if (c === 32) {
      if (n > MAX_INDENT_SPACES) return false;
      for (let i = from + 1; i < to; i++) if (input.charCodeAt(i) !== 32) return false;
      out += CLOSE_BREAK_SPACES[n];
      return true;
    }
    if (c === 9) {
      if (n > MAX_INDENT_TABS) return false;
      for (let i = from + 1; i < to; i++) if (input.charCodeAt(i) !== 9) return false;
      out += CLOSE_BREAK_TABS[n];
      return true;
    }
    return false;
  }

  let last_end = 0;
  for (let i = 0; i < tokens.length; i += 3) {
    const type = tokens[i];
    const cls = token_types[type];
    const start = tokens[i + 1];
    const end = tokens[i + 2];
    if (type < TAG_CAP) {
      if (TAG_CLS[type] !== cls) {
        TAG_CLS[type] = cls;
        TAG_OPEN[type] = `<span class="tok ${cls}">`;
        TAG_SWAP[type] = "</span>" + TAG_OPEN[type];
      }
      open_tag = TAG_OPEN[type];
      swap_tag = TAG_SWAP[type];
    } else {
      open_tag = `<span class="tok ${cls}">`;
      swap_tag = "</span>" + open_tag;
    }

    if (start > last_end) {
      if (ws_active) emit_gap(last_end, start);
      else if (open_class !== null && start === last_end + 1 && input.charCodeAt(last_end) === 32) {
        out += "</span> ";
        open_class = null;
      } else if (
        fused_break &&
        open_class !== null &&
        input.charCodeAt(last_end) === 10 &&
        emit_indent_break(last_end + 1, start)
      ) {
        open_class = null;
        line_no++;
      } else emit_range(last_end, start, null);
    }
    if (token_hook !== undefined) {
      const deco = hook_output(token_hook(cls, start, end), "token", esc);
      if (deco !== null) {
        close_span();
        open_tag = token_tag(cls, deco);
        emit_range(start, end, cls);
        close_span();
        last_end = end;
        continue;
      }
    }
    if (end - start === 1 && type < CHAR_TYPES) {
      const c = input.charCodeAt(start);
      if (c < 128 && c !== 10) {
        if (cls === open_class) out += escape_table[c];
        else {
          const k = (type << 7) | c;
          if (char_cls[k] !== cls) {
            char_cls[k] = cls;
            char_open[k] = `<span class="tok ${cls}">` + escape_table[c];
            char_swap[k] = "</span>" + char_open[k];
          }
          out += open_class === null ? char_open[k] : char_swap[k];
          open_class = cls;
        }
        last_end = end;
        continue;
      }
    }
    // the emit_range prescan inline, most tokens are one plain substring
    let first = start;
    while (first < end) {
      const code = input.charCodeAt(first);
      if (code <= scan_max && scan_table[code] !== 0) break;
      first++;
    }
    if (first !== end) emit_chunks(start, first, end, cls);
    else if (start < end) {
      if (cls !== open_class) {
        out += open_class === null ? open_tag : swap_tag;
        open_class = cls;
      }
      out += input.substring(start, end);
    }
    last_end = end;
  }

  if (last_end < input.length) {
    if (ws_active) emit_gap(last_end, input.length);
    else emit_range(last_end, input.length, null);
  }

  close_span();
  if (!inline) out += "</span>" + close;

  return out;
}

function open_line(n: number, line_numbers: boolean) {
  if (line_numbers) return `<span class="l"><span class="ln">${n}</span>`;
  return `<span class="l">`;
}

function first_line_number(line_numbers: RenderOptions["line_numbers"]): number {
  if (typeof line_numbers !== "object" || line_numbers === null) return 1;
  const start = line_numbers.start;
  if (start === undefined) return 1;
  if (typeof start !== "number" || !Number.isInteger(start)) {
    throw new RangeError(`line_numbers.start must be a finite integer, got ${String(start)}`);
  }
  return start;
}

const WS_LEADING = 1;
const WS_TRAILING = 2;
const WS_INNER = 4;

export function whitespace_mode(whitespace: RenderOptions["whitespace"]): number {
  switch (whitespace) {
    case undefined:
      return 0;
    case "all":
      return WS_LEADING | WS_TRAILING | WS_INNER;
    case "boundary":
      return WS_LEADING | WS_TRAILING;
    case "leading":
      return WS_LEADING;
    case "trailing":
      return WS_TRAILING;
  }
  throw new TypeError(
    `whitespace must be "all", "boundary", "leading" or "trailing", got ${String(whitespace)}`,
  );
}

export function indent_guide_size(indent_guides: RenderOptions["indent_guides"]): number {
  if (indent_guides === undefined || indent_guides === false) return 0;
  if (indent_guides === true) return 2;
  const size = indent_guides.size;
  if (size === undefined) return 2;
  if (typeof size !== "number" || !Number.isInteger(size) || size < 1) {
    throw new RangeError(`indent_guides.size must be a positive integer, got ${String(size)}`);
  }
  return size;
}

const SPACE_SPAN = '<span class="tok space"> </span>';
const TAB_SPAN = '<span class="tok tab">\t</span>';
const INDENT_OPEN = '<span class="indent">';

// input[start..end) is a run of spaces and tabs between tokens. a run that
// begins at a line start is leading and one that reaches the line end is
// trailing; a whitespace only line is both and is wrapped once.
function whitespace_html(
  input: string,
  start: number,
  end: number,
  ws_mode: number,
  indent_size: number,
): string {
  const leading = start === 0 || input.charCodeAt(start - 1) === 10;
  let wrap = (ws_mode & WS_INNER) !== 0;
  if (!wrap) {
    if (leading && (ws_mode & WS_LEADING) !== 0) wrap = true;
    else if ((ws_mode & WS_TRAILING) !== 0) {
      const next = end === input.length ? 10 : input.charCodeAt(end);
      wrap = next === 10 || next === 13;
    }
  }
  if (!leading || indent_size === 0) return whitespace_run(input, start, end, wrap);

  let html = "";
  let level_start = start;
  let pending = 0;
  for (let i = start; i < end; i++) {
    if (input.charCodeAt(i) === 9) {
      if (pending !== 0) {
        html += whitespace_run(input, level_start, i, wrap);
        pending = 0;
      }
      html += INDENT_OPEN + (wrap ? TAB_SPAN : "\t") + "</span>";
      level_start = i + 1;
    } else if (++pending === indent_size) {
      html += INDENT_OPEN + whitespace_run(input, level_start, i + 1, wrap) + "</span>";
      pending = 0;
      level_start = i + 1;
    }
  }
  if (pending !== 0) html += whitespace_run(input, level_start, end, wrap);
  return html;
}

function whitespace_run(input: string, start: number, end: number, wrap: boolean): string {
  if (!wrap) return input.substring(start, end);
  let html = "";
  for (let i = start; i < end; i++) {
    html += input.charCodeAt(i) === 9 ? TAB_SPAN : SPACE_SPAN;
  }
  return html;
}

function open_pre(
  class_attr: string,
  attributes: RenderOptions["attributes"],
  esc: EscapeTables,
): string {
  if (attributes === undefined) return `<pre class="${class_attr}">`;
  return `<pre class="${class_attr}"${render_attributes(attributes, esc)}>`;
}

// values stay unescaped since a component escapes its own props, no prototype
// so an attribute named __proto__ is kept as to_html keeps it
function pre_attributes(class_attr: string, attributes: RenderOptions["attributes"]) {
  const out: BlockParts["attributes"] = Object.create(null);
  out.class = class_attr;
  if (attributes === undefined) return out;
  for (const name of Object.keys(attributes)) {
    const value = attributes[name];
    check_attribute(name, value, "attributes");
    if (value !== false) out[name] = value;
  }
  return out;
}

function join_classes(class_name: string, extra: string): string {
  if (extra.length === 0) return class_name;
  if (class_name.length === 0) return extra;
  return class_name + " " + extra;
}

// `class` belongs to class_name and `style` to themes, so accepting either
// here would let one call silently override the other mechanism.
function render_attributes(
  attributes: Record<string, string | number | boolean>,
  esc: EscapeTables,
  owner = "attributes",
): string {
  let out = "";
  for (const name of Object.keys(attributes)) {
    const value = attributes[name];
    check_attribute(name, value, owner);
    if (value === false) continue;
    if (value === true) out += " " + name;
    else if (typeof value === "string")
      out += ` ${name}="${escape_range(value, 0, value.length, esc)}"`;
    else out += ` ${name}="${value}"`;
  }
  return out;
}

function check_attribute(name: string, value: unknown, owner: string): void {
  if (name === "class" || name === "style") {
    throw new TypeError(`${owner}.${name} is reserved`);
  }
  if (!is_attribute_name(name)) {
    throw new TypeError(`"${name}" is not a valid attribute name`);
  }
  const kind = typeof value;
  if (kind !== "string" && kind !== "number" && kind !== "boolean") {
    throw new TypeError(`${owner}.${name} must be a string, number or boolean`);
  }
}

// a leading digit is rejected so integer-like keys, which javascript moves
// ahead of every other key, can never break the emitted attribute order.
function is_attribute_name(name: string): boolean {
  const len = name.length;
  if (len === 0) return false;
  for (let i = 0; i < len; i++) {
    const c = name.charCodeAt(i);
    if (c >= 48 && c <= 57) {
      if (i === 0) return false;
      continue;
    }
    if ((c >= 65 && c <= 90) || (c >= 97 && c <= 122)) continue;
    if (c === 45 || c === 95 || c === 58 || c === 46) continue;
    return false;
  }
  return true;
}

interface HookDecoration {
  cls: string;
  attrs: string;
}

// the class is escaped rather than validated so a hook can never break out
// of the attribute.
function hook_output(value: unknown, hook: string, esc: EscapeTables): HookDecoration | null {
  if (value === undefined || value === null) return null;
  if (typeof value !== "object") {
    throw new TypeError(`the ${hook} hook must return an object or nothing, got ${typeof value}`);
  }
  const { class: cls, attrs } = value as HookResult;
  let cls_out = "";
  if (cls !== undefined && cls !== null) {
    if (typeof cls !== "string") throw new TypeError(`${hook} hook class must be a string`);
    if (cls.length !== 0) cls_out = " " + escape_range(cls, 0, cls.length, esc);
  }
  const attrs_out = attrs === undefined ? "" : render_attributes(attrs, esc, `${hook} hook attrs`);
  return { cls: cls_out, attrs: attrs_out };
}

function token_tag(cls: string, deco: HookDecoration): string {
  return `<span class="tok ${cls}${deco.cls}"${deco.attrs}>`;
}

// only the first token of a classification is prefixed, as shiki does for
// `diff add`, so several classifications can collapse into one has- class.
// the order comes from the offsets rather than array position because a
// hand-built result need not be sorted the way the extractor's is.
function has_class_list(ranges: Uint32Array, classifications: string[]): string {
  const count = classifications.length;
  if (count === 0 || ranges.length === 0) return "";
  const first_start = new Array<number>(count).fill(-1);
  const first_index = new Array<number>(count).fill(0);
  for (let r = 0; r < ranges.length; r += 4) {
    const id = ranges[r + 2];
    if (id >= count || (ranges[r + 3] & OVERLAY_VERBATIM) !== 0) continue;
    const start = ranges[r];
    if (first_start[id] === -1 || start < first_start[id]) {
      first_start[id] = start;
      first_index[id] = r;
    }
  }
  const ids: number[] = [];
  for (let id = 0; id < count; id++) if (first_start[id] !== -1) ids.push(id);
  ids.sort((a, b) => first_start[a] - first_start[b] || first_index[a] - first_index[b]);
  const seen = new Set<string>();
  let out = "";
  for (let i = 0; i < ids.length; i++) {
    const cls = classifications[ids[i]];
    const space = cls.indexOf(" ");
    const head = space === -1 ? cls : cls.substring(0, space);
    if (head.length === 0 || seen.has(head)) continue;
    seen.add(head);
    out += out.length === 0 ? "has-" + head : " has-" + head;
  }
  return out;
}

// line breaks are never escaped, the scan table marks them for layout only
function escape_range(input: string, start: number, end: number, esc: EscapeTables): string {
  const scan = esc.scan;
  const max = esc.max;
  let first = start;
  while (first < end) {
    const code = input.charCodeAt(first);
    if (code <= max && scan[code] === SCAN_ESCAPE) break;
    first++;
  }
  if (first === end) return input.substring(start, end);

  const table = esc.table;
  let result = input.substring(start, first) + table[input.charCodeAt(first)];
  let chunk_start = first + 1;
  for (let i = chunk_start; i < end; i++) {
    const code = input.charCodeAt(i);
    if (code > max || scan[code] !== SCAN_ESCAPE) continue;
    if (i > chunk_start) result += input.substring(chunk_start, i);
    result += table[code];
    chunk_start = i + 1;
  }
  if (end > chunk_start) result += input.substring(chunk_start, end);
  return result;
}

// ---------------------------------------------------------------------------
// annotation overlay rendering
// ---------------------------------------------------------------------------
//
// mirrors the structure of render above, with three additions:
//   - line-mode overlay classes append to <span class="l"> opens.
//   - token-mode overlays append to <span class="tok ..."> classes when
//     their byte range intersects the token chunk.
//   - skip ranges replace marker bytes with single spaces; lines that became
//     all-whitespace post-substitution are elided entirely.
//
// the no-overlay caller path never reaches here (see top-of-function dispatch
// in render); benchmarks of unconfigured language calls are unaffected.

function to_html_overlay(
  input: string,
  token_result: TokenizeResult,
  // undefined for a result with markup and no overlays, whose text is the source
  overlays: OverlayResult | undefined,
  options: RenderOptions,
  esc: EscapeTables,
  open: string,
  close: string,
): string {
  const { tokens, token_types } = token_result;
  const line_numbers = !!options.line_numbers;
  const inline = options.structure === "inline";
  const line_hook = inline ? undefined : options.line;
  const token_hook = options.token;
  const line_break = inline ? "<br>" : "</span>\n";
  const ws_mode = whitespace_mode(options.whitespace);
  const indent_size = indent_guide_size(options.indent_guides);
  const ws_active = ws_mode !== 0 || indent_size !== 0;
  const { ranges, classifications, skip_ranges, elided_lines } = overlays ?? NO_OVERLAYS;
  // a layer alone keeps the text and the token spans as they are without one
  const trims = overlays !== undefined;

  // built on first use, a render with no ranges and no skip ranges never needs it
  let line_starts: Int32Array | null = null;
  function get_line_starts(): Int32Array {
    if (line_starts !== null) return line_starts;
    let count = 1;
    for (let i = 0; i < input.length; i++) if (input.charCodeAt(i) === 10) count++;
    line_starts = new Int32Array(count);
    let li = 1;
    for (let i = 0; i < input.length; i++) {
      if (input.charCodeAt(i) === 10) line_starts[li++] = i + 1;
    }
    return line_starts;
  }

  // split overlays by mode once, up front. line-mode overlays bin onto the
  // <span class="l"> open. token-mode overlays become per-line WRAPPER
  // segments: a wrapper opens at the first non-whitespace byte of the
  // overlay's intersection with the line and closes after the last
  // non-whitespace byte, so indentation/trailing whitespace stays outside
  // the highlight while inter-token whitespace stays inside (one
  // contiguous visual run instead of N separate token spans).
  // ids rather than a joined string so a class arriving twice (a marker and
  // an option, say) is applied once.
  const line_class_map = new Map<number, number[]>();
  // raw token-mode overlays bucketed by line: { start, end, class_id } per
  // line. trimmed to non-WS during wrapper computation below.
  const token_overlays_by_line = new Map<
    number,
    { start: number; end: number; class_id: number }[]
  >();
  const verbatim_ranges: number[] = [];
  if (ranges.length > 0) {
    for (let r = 0; r < ranges.length; r += 4) {
      const ostart = ranges[r];
      const oend = ranges[r + 1];
      const class_id = ranges[r + 2];
      const flags = ranges[r + 3];
      if ((flags & OVERLAY_VERBATIM) !== 0) {
        verbatim_ranges.push(r);
        continue;
      }
      // both line numbers come from the input itself, so they are already
      // bounded by its line count. `elided_lines` is NOT a bound here: a
      // hand-built OverlayResult may pass an empty array, and reads of it
      // are guarded at the point of use instead.
      //
      // an empty range (start === end) applies to the line its start sits
      // on. the annotation extractor never produces one (its line-mode
      // ranges run to the start of the next line, so an empty source line
      // still yields a one-byte range) but a programmatic consumer
      // describing an empty line naturally does, and `oend - 1` would land
      // that on the previous line.
      const ls = get_line_starts();
      const start_line = line_of(ls, ostart);
      const end_line = oend > ostart ? line_of(ls, oend - 1) : start_line;
      if ((flags & OVERLAY_LINE_MODE) !== 0) {
        for (let l = start_line; l <= end_line; l++) {
          const ids = line_class_map.get(l);
          if (ids === undefined) line_class_map.set(l, [class_id]);
          else if (!ids.includes(class_id)) ids.push(class_id);
        }
      } else {
        // bucket the token-mode overlay onto every line it touches.
        for (let l = start_line; l <= end_line; l++) {
          let arr = token_overlays_by_line.get(l);
          if (arr === undefined) {
            arr = [];
            token_overlays_by_line.set(l, arr);
          }
          arr.push({ start: ostart, end: oend, class_id });
        }
      }
    }
  }

  // skip-range cursor: advances monotonically with byte position.
  let skip_idx = 0;
  const skip_count = skip_ranges.length / 2;

  // returns the index of the skip range containing `pos`, or -1. binary
  // search over the sorted [start, end) pairs.
  function find_skip_containing(pos: number): number {
    if (skip_count === 0) return -1;
    let lo = 0;
    let hi = skip_count - 1;
    while (lo < hi) {
      const mid = (lo + hi + 1) >>> 1;
      if (skip_ranges[mid * 2] <= pos) lo = mid;
      else hi = mid - 1;
    }
    if (skip_ranges[lo * 2] <= pos && pos < skip_ranges[lo * 2 + 1]) return lo;
    return -1;
  }

  // a hand built result may break the verbatim rules, those ranges render as plain text
  const verbatim: Verbatim[] = [];
  const verbatim_by_line = new Map<number, Verbatim[]>();
  if (verbatim_ranges.length !== 0) {
    verbatim_ranges.sort((a, b) => ranges[a] - ranges[b] || ranges[a + 1] - ranges[b + 1]);
    let reach = 0;
    for (const r of verbatim_ranges) {
      const vstart = ranges[r];
      const vend = ranges[r + 1];
      if (vstart < reach || vstart >= vend || vend > input.length) continue;
      const newline = input.indexOf("\n", vstart);
      if (newline !== -1 && newline < vend) continue;
      if (crosses_skip(skip_ranges, vstart, vend)) continue;
      reach = vend;
      let type = classifications[ranges[r + 2]] ?? "";
      if (type.length === 0) type = enclosing_type(token_result, vstart, vend);
      const v: Verbatim = { start: vstart, end: vend, type };
      verbatim.push(v);
      const line = line_of(get_line_starts(), vstart);
      const on_line = verbatim_by_line.get(line);
      if (on_line === undefined) verbatim_by_line.set(line, [v]);
      else on_line.push(v);
    }
  }

  // per-line: byte position past the last byte that should be emitted —
  // i.e., one past the last source byte that is non-whitespace AND not
  // inside a skip range. trailing whitespace and skip-range bytes (the
  // substituted-to-space remains of an elided comment) are dropped from
  // the output entirely. cached because each line is touched many times
  // (once per token plus inter-token gaps).
  //
  // when whitespace is being rendered the caller asked to see it, so a
  // trailing run of source whitespace is kept. a tail that holds a hidden
  // range is still dropped whole: the whitespace around a marker went with
  // the marker, as it does without the option.
  const line_emit_end_cache = new Map<number, number>();
  function last_emit_byte_in_line(line: number): number {
    const cached = line_emit_end_cache.get(line);
    if (cached !== undefined) return cached;
    const ls = get_line_starts();
    const line_start = ls[line - 1];
    const line_end = line < ls.length ? ls[line] - 1 : input.length;
    if (!trims) {
      line_emit_end_cache.set(line, line_end);
      return line_end;
    }
    let p = line_end - 1;
    let tail_has_skip = false;
    while (p >= line_start) {
      const sk = find_skip_containing(p);
      if (sk >= 0) {
        // jump to the byte immediately before the skip range.
        tail_has_skip = true;
        p = skip_ranges[sk * 2] - 1;
        continue;
      }
      const c = input.charCodeAt(p);
      if (c !== 32 && c !== 9 && c !== 13) break;
      p--;
    }
    const emit_end = ws_active && !tail_has_skip ? line_end : p + 1;
    line_emit_end_cache.set(line, emit_end);
    return emit_end;
  }

  // per-line wrappers, computed lazily as we cross line boundaries. each
  // entry is sorted by start, non-overlapping, and trimmed to non-WS bytes.
  type LineWrapper = { start: number; end: number; cls: string };
  const wrappers_cache = new Map<number, LineWrapper[]>();
  function wrappers_for_line(line: number): LineWrapper[] {
    const cached = wrappers_cache.get(line);
    if (cached !== undefined) return cached;
    const overlays_for_line = token_overlays_by_line.get(line);
    if (overlays_for_line === undefined || overlays_for_line.length === 0) {
      wrappers_cache.set(line, EMPTY_WRAPPERS);
      return EMPTY_WRAPPERS;
    }
    const ls = get_line_starts();
    const line_start = ls[line - 1];
    const line_end = line < ls.length ? ls[line] - 1 : input.length;
    const result = compute_line_wrappers(
      overlays_for_line,
      classifications,
      input,
      line_start,
      line_end,
      skip_ranges,
      verbatim_by_line.get(line),
    );
    wrappers_cache.set(line, result);
    return result;
  }

  const out: string[] = [open];

  let line_no = 1;
  const first_line = inline ? 1 : first_line_number(options.line_numbers);
  let visible_line_no = first_line;
  let line_open = false;
  let open_class: string | null = null;
  let open_tag: string | null = null;

  // wrapper state for the current line. reset on every newline; the
  // wrapper class string lives on `<span class="tok ${cls}">` so existing
  // CSS that targets `.tok.emphasis`, `.tok.diff-add`, etc. still matches
  // without changes.
  let line_wrappers: LineWrapper[] = EMPTY_WRAPPERS;
  let wrapper_idx = 0;
  let wrapper_open: LineWrapper | null = null;

  const markup = token_result.markup === undefined ? null : prepare_markup(token_result.markup);
  let wrap_next = 0;
  let point_next = 0;
  // wraps covering the position last synced to, and the ones written open, both outer first
  let active: MarkupWrap[] = [];
  const opened: MarkupWrap[] = [];

  // brings the open wraps in line with pos and writes the points up to it, outside
  // the token span and the overlay wrapper, which reopens inside them
  function sync_markup(pos: number) {
    if (markup === null) return;
    const wraps = markup.wraps;
    let ended = false;
    for (let i = 0; i < active.length; i++) {
      if (active[i].end <= pos) {
        ended = true;
        break;
      }
    }
    if (ended) active = active.filter((w) => w.end > pos);
    while (wrap_next < wraps.length && wraps[wrap_next].start <= pos) {
      const w = wraps[wrap_next++];
      if (w.end > pos) active.push(w);
    }
    const points = markup.points;
    const has_points = point_next < points.length && points[point_next].at <= pos;
    let common = 0;
    while (common < opened.length && common < active.length && opened[common] === active[common]) {
      common++;
    }
    if (!has_points && common === opened.length && common === active.length) return;
    close_span();
    const suspended = wrapper_open;
    if (suspended !== null) {
      out.push("</span>");
      wrapper_open = null;
    }
    while (opened.length > common) out.push(opened.pop()!.close);
    while (opened.length < active.length) {
      const w = active[opened.length];
      out.push(w.open);
      opened.push(w);
    }
    while (point_next < points.length && points[point_next].at <= pos) {
      out.push(points[point_next++].html);
    }
    if (suspended !== null && pos < suspended.end) {
      out.push(`<span class="tok ${suspended.cls}">`);
      wrapper_open = suspended;
    }
  }

  // the first offset past pos where the open wraps or the points change
  function next_markup_event(pos: number, limit: number): number {
    if (markup === null) return limit;
    let next = limit;
    if (wrap_next < markup.wraps.length && markup.wraps[wrap_next].start < next) {
      next = markup.wraps[wrap_next].start;
    }
    for (let i = 0; i < active.length; i++) if (active[i].end < next) next = active[i].end;
    if (point_next < markup.points.length && markup.points[point_next].at < next) {
      next = markup.points[point_next].at;
    }
    return next > pos ? next : limit;
  }

  function close_markup() {
    if (markup === null) return;
    close_wrapper();
    while (opened.length > 0) out.push(opened.pop()!.close);
  }

  // points on a hidden line go with it
  function end_markup_line(end: number) {
    if (markup === null) return;
    const points = markup.points;
    if (line_open && point_next < points.length && points[point_next].at <= end) sync_markup(end);
    while (point_next < points.length && points[point_next].at <= end) point_next++;
    close_markup();
  }

  function after_line(line: number) {
    if (markup === null) return;
    const html = markup.after_line.get(line);
    if (html !== undefined) out.push(html);
  }

  function reset_line_wrappers() {
    line_wrappers = wrappers_for_line(line_no);
    wrapper_idx = 0;
    wrapper_open = null;
  }

  function maybe_open_line() {
    if (line_open) return;
    if (line_no <= elided_lines.length && elided_lines[line_no - 1] === 1) return;
    if (!inline) {
      let cls = "l";
      const extra = line_class_map.get(line_no);
      if (extra !== undefined) {
        for (let i = 0; i < extra.length; i++) cls += " " + classifications[extra[i]];
      }
      let attrs = "";
      if (line_hook !== undefined) {
        const deco = hook_output(line_hook(visible_line_no - first_line + 1, line_no), "line", esc);
        if (deco !== null) {
          cls += deco.cls;
          attrs = deco.attrs;
        }
      }
      out.push(open_line_with_extra(visible_line_no, line_numbers, cls, attrs));
    }
    visible_line_no++;
    line_open = true;
    reset_line_wrappers();
  }
  maybe_open_line();

  function close_span() {
    if (open_class !== null) {
      out.push("</span>");
      open_class = null;
    }
  }

  function ensure_span(cls: string | null) {
    if (cls === open_class) return;
    close_span();
    if (cls !== null) {
      out.push(open_tag !== null ? open_tag : `<span class="tok ${cls}">`);
      open_class = cls;
    }
  }

  function close_wrapper() {
    close_span();
    if (wrapper_open !== null) {
      out.push("</span>");
      wrapper_open = null;
    }
  }

  function close_line_at_newline(newline: number) {
    if (markup !== null) end_markup_line(newline);
    close_wrapper();
    if (line_open) {
      out.push(line_break);
      line_open = false;
    }
    if (markup !== null) after_line(line_no);
    line_no++;
  }

  // emit a single segment that doesn't cross a wrapper boundary. handles
  // the "rendered content is whitespace only" case (elided comment bytes,
  // bare indentation) by skipping the token span — same rule as the
  // no-overlay path, just inside or outside a wrapper.
  function emit_segment(seg_start: number, seg_end: number, base_cls: string | null) {
    if (seg_start >= seg_end) return;
    if (base_cls === null && ws_active) {
      close_span();
      push_substituted_gap(seg_start, seg_end);
      return;
    }
    if (trims && chunk_renders_whitespace(seg_start, seg_end)) {
      close_span();
      push_substituted(out, input, seg_start, seg_end, skip_ranges, skip_idx_after, esc);
      return;
    }
    ensure_span(base_cls);
    push_substituted(out, input, seg_start, seg_end, skip_ranges, skip_idx_after, esc);
  }

  // walk a per-token chunk through the line's wrapper events. opens a
  // wrapper when the cursor reaches its start, closes it at its end, and
  // emits each between-event slice via emit_segment.
  function emit_chunk(chunk_start: number, chunk_end: number, base_cls: string | null) {
    if (chunk_start >= chunk_end) return;
    let cursor = chunk_start;
    while (cursor < chunk_end) {
      if (markup !== null) sync_markup(cursor);
      // close the active wrapper if its end falls at-or-before the cursor.
      if (wrapper_open !== null && cursor >= wrapper_open.end) {
        close_wrapper();
      }
      // open the next wrapper if we've reached its start. wrappers are
      // non-overlapping and sorted, so at most one can open here.
      if (wrapper_open === null && wrapper_idx < line_wrappers.length) {
        const next_w = line_wrappers[wrapper_idx];
        if (cursor >= next_w.start) {
          close_span();
          out.push(`<span class="tok ${next_w.cls}">`);
          wrapper_open = next_w;
          wrapper_idx++;
        }
      }
      // determine how far we can emit before the next wrapper transition.
      let stop = markup === null ? chunk_end : next_markup_event(cursor, chunk_end);
      if (wrapper_open !== null && wrapper_open.end < stop) stop = wrapper_open.end;
      else if (wrapper_open === null && wrapper_idx < line_wrappers.length) {
        const next_w = line_wrappers[wrapper_idx];
        if (next_w.start < stop) stop = next_w.start;
      }
      emit_segment(cursor, stop, base_cls);
      cursor = stop;
    }
  }

  function chunk_renders_whitespace(from: number, to: number): boolean {
    let skip_cursor = 0;
    while (skip_cursor < skip_count && skip_ranges[skip_cursor * 2 + 1] <= from) {
      skip_cursor++;
    }
    let pos = from;
    while (pos < to) {
      if (skip_cursor < skip_count) {
        const sstart = skip_ranges[skip_cursor * 2];
        const send = skip_ranges[skip_cursor * 2 + 1];
        if (sstart < to && send > pos) {
          pos = send > to ? to : send;
          skip_cursor++;
          continue;
        }
      }
      const c = input.charCodeAt(pos);
      if (c !== 32 && c !== 9 && c !== 13) return false;
      pos++;
    }
    return true;
  }

  // hidden bytes still render as plain spaces; only the stretches between
  // them are source whitespace and go through the wrapper.
  function push_substituted_gap(start: number, end: number) {
    let idx = skip_idx_after(start, end);
    let chunk_start = start;
    while (idx < skip_count) {
      const sstart = skip_ranges[idx * 2];
      const send = skip_ranges[idx * 2 + 1];
      if (sstart >= end) break;
      if (sstart > chunk_start) emit_gap_text(chunk_start, sstart);
      const sub_end = send < end ? send : end;
      const space_count = sub_end - (chunk_start > sstart ? chunk_start : sstart);
      if (space_count > 0) out.push(SPACE_RUN(space_count));
      chunk_start = sub_end;
      if (send > end) break;
      idx++;
    }
    if (chunk_start < end) emit_gap_text(chunk_start, end);
  }

  // segments never hold a newline, so only whitespace runs and escapable
  // text are told apart here.
  function emit_gap_text(start: number, end: number) {
    let chunk_start = start;
    let i = start;
    while (i < end) {
      const code = input.charCodeAt(i);
      if (code !== 32 && code !== 9) {
        i++;
        continue;
      }
      if (i > chunk_start) out.push(escape_range(input, chunk_start, i, esc));
      let r = i + 1;
      while (r < end) {
        const c = input.charCodeAt(r);
        if (c !== 32 && c !== 9) break;
        r++;
      }
      out.push(whitespace_html(input, i, r, ws_mode, indent_size));
      i = r;
      chunk_start = r;
    }
    if (end > chunk_start) out.push(escape_range(input, chunk_start, end, esc));
  }

  function skip_idx_after(_chunk_start: number, _chunk_end: number): number {
    while (skip_idx < skip_count && skip_ranges[skip_idx * 2 + 1] <= _chunk_start) {
      skip_idx++;
    }
    return skip_idx;
  }

  function emit_range_overlay(start: number, end: number, base_cls: string | null) {
    if (start >= end) return;
    let chunk_start = start;
    for (let i = start; i < end; i++) {
      if (input.charCodeAt(i) !== 10) continue;
      const elided = line_no <= elided_lines.length && elided_lines[line_no - 1] === 1;
      if (!elided && i > chunk_start) {
        // clamp to the last renderable byte of this line so the trailing
        // substituted-whitespace from an elided marker comment is dropped
        // from the output entirely instead of rendering as run-on spaces.
        const max_end = last_emit_byte_in_line(line_no);
        const clamped = i < max_end ? i : max_end;
        if (clamped > chunk_start) emit_chunk(chunk_start, clamped, base_cls);
      }
      close_line_at_newline(i);
      maybe_open_line();
      chunk_start = i + 1;
    }
    const elided_tail = line_no <= elided_lines.length && elided_lines[line_no - 1] === 1;
    if (!elided_tail && end > chunk_start) {
      const max_end = last_emit_byte_in_line(line_no);
      const clamped = end < max_end ? end : max_end;
      if (clamped > chunk_start) emit_chunk(chunk_start, clamped, base_cls);
    }
  }

  // a verbatim range is written whole at its first byte and the bytes it covers are skipped
  let verbatim_idx = 0;
  function emit_piece(start: number, end: number, base_cls: string | null) {
    while (start < end) {
      while (verbatim_idx < verbatim.length && verbatim[verbatim_idx].end <= start) verbatim_idx++;
      if (verbatim_idx === verbatim.length || verbatim[verbatim_idx].start >= end) {
        emit_range_overlay(start, end, base_cls);
        return;
      }
      const v = verbatim[verbatim_idx];
      if (v.start >= start) {
        emit_range_overlay(start, v.start, base_cls);
        emit_verbatim(v);
      }
      start = v.end < end ? v.end : end;
    }
  }

  // no wrapper starts or ends inside the range, one matching it exactly folds into the span
  function emit_verbatim(v: Verbatim) {
    if (line_no <= elided_lines.length && elided_lines[line_no - 1] === 1) return;
    const max_end = last_emit_byte_in_line(line_no);
    const end = v.end < max_end ? v.end : max_end;
    if (end <= v.start) return;
    if (markup !== null) sync_markup(v.start);
    close_span();
    if (wrapper_open !== null && v.start >= wrapper_open.end) close_wrapper();
    let cls = v.type.length === 0 ? "tok" : "tok " + v.type;
    if (wrapper_open === null) {
      while (wrapper_idx < line_wrappers.length && line_wrappers[wrapper_idx].end <= v.start) {
        wrapper_idx++;
      }
      if (wrapper_idx < line_wrappers.length) {
        const w = line_wrappers[wrapper_idx];
        if (w.start === v.start && w.end === v.end) {
          cls += " " + w.cls;
          wrapper_idx++;
        } else if (w.start <= v.start) {
          out.push(`<span class="tok ${w.cls}">`);
          wrapper_open = w;
          wrapper_idx++;
        }
      }
    }
    let attrs = "";
    if (token_hook !== undefined) {
      const deco = hook_output(token_hook(v.type, v.start, end), "token", esc);
      if (deco !== null) {
        cls += deco.cls;
        attrs = deco.attrs;
      }
    }
    out.push(`<span class="${cls}"${attrs}>`, input.substring(v.start, end), "</span>");
  }

  const emit = verbatim.length === 0 ? emit_range_overlay : emit_piece;
  let last_end = 0;
  for (let i = 0; i < tokens.length; i += 3) {
    const cls = token_types[tokens[i]];
    const start = tokens[i + 1];
    const end = tokens[i + 2];
    if (start > last_end) emit(last_end, start, null);
    if (token_hook !== undefined) {
      const deco = hook_output(token_hook(cls, start, end), "token", esc);
      if (deco !== null) {
        close_span();
        open_tag = token_tag(cls, deco);
        emit(start, end, cls);
        close_span();
        open_tag = null;
        last_end = end;
        continue;
      }
    }
    emit(start, end, cls);
    last_end = end;
  }
  if (last_end < input.length) emit(last_end, input.length, null);

  end_markup_line(input.length);
  close_wrapper();
  if (!inline && line_open) out.push("</span>");
  after_line(line_no);
  if (!inline) out.push(close);
  return out.join("");
}

const NO_OVERLAYS: OverlayResult = {
  ranges: new Uint32Array(0),
  classifications: [],
  skip_ranges: new Uint32Array(0),
  elided_lines: new Uint8Array(0),
};

type MarkupWrap = MarkupLayer["wraps"][number];

interface PreparedMarkup {
  wraps: MarkupWrap[];
  points: MarkupLayer["points"];
  after_line: Map<number, string>;
}

// sorted copies, so the layer can be given in any order
function prepare_markup(markup: MarkupLayer): PreparedMarkup {
  const wraps = markup.wraps.filter((w) => w.start < w.end);
  wraps.sort((a, b) => a.start - b.start || b.end - a.end);
  const points = markup.points.slice().sort((a, b) => a.at - b.at);
  const after_line = new Map<number, string>();
  for (const { line, html } of markup.after_line) {
    after_line.set(line, (after_line.get(line) ?? "") + html);
  }
  return { wraps, points, after_line };
}

const EMPTY_WRAPPERS: { start: number; end: number; cls: string }[] = [];

// an empty type means no type class
interface Verbatim {
  start: number;
  end: number;
  type: string;
}

function crosses_skip(skip_ranges: Uint32Array, start: number, end: number): boolean {
  for (let i = 0; i < skip_ranges.length; i += 2) {
    if (skip_ranges[i] < end && skip_ranges[i + 1] > start) return true;
  }
  return false;
}

// adjacent tokens of one type render as one span, so they count as one token
function enclosing_type(token_result: TokenizeResult, start: number, end: number): string {
  const { tokens, token_types } = token_result;
  let lo = 0;
  let hi = tokens.length / 3 - 1;
  let k = -1;
  while (lo <= hi) {
    const mid = (lo + hi) >>> 1;
    if (tokens[mid * 3 + 1] <= start) {
      k = mid;
      lo = mid + 1;
    } else hi = mid - 1;
  }
  if (k === -1) return "";
  const type = tokens[k * 3];
  let reach = tokens[k * 3 + 2];
  if (reach <= start) return "";
  while (reach < end) {
    k++;
    if (k * 3 >= tokens.length || tokens[k * 3] !== type || tokens[k * 3 + 1] !== reach) return "";
    reach = tokens[k * 3 + 2];
  }
  return token_types[type] ?? "";
}

// Build the per-line wrapper list from the overlays touching this line.
// Algorithm: sweep over (open, close) events in source order, maintain an
// `active` multiset of class_ids, emit one wrapper segment per change in
// the active set. Each segment is trimmed to its first/last non-whitespace
// byte, where a hidden byte counts as whitespace because that is what it
// renders as; whitespace-only segments are dropped. The result is a sorted,
// non-overlapping list — multiple overlapping overlays produce class-merged
// segments rather than overlapping spans.
function compute_line_wrappers(
  overlays_for_line: { start: number; end: number; class_id: number }[],
  classifications: string[],
  input: string,
  line_start: number,
  line_end: number,
  skip_ranges: Uint32Array,
  verbatim: Verbatim[] | undefined,
): { start: number; end: number; cls: string }[] {
  type Event = { pos: number; delta: number; class_id: number };
  const events: Event[] = [];
  for (const o of overlays_for_line) {
    const s = o.start < line_start ? line_start : o.start;
    const e = o.end > line_end ? line_end : o.end;
    if (s >= e) continue;
    events.push({ pos: s, delta: +1, class_id: o.class_id });
    events.push({ pos: e, delta: -1, class_id: o.class_id });
  }
  if (events.length === 0) return [];
  // sort by pos. at ties, process closes before opens so a close-then-open
  // at the same byte produces two adjacent segments rather than one merged
  // segment with both classes briefly active.
  events.sort((a, b) => a.pos - b.pos || a.delta - b.delta);

  const result: { start: number; end: number; cls: string }[] = [];
  const active = new Map<number, number>();
  let cursor = events[0].pos;

  for (let i = 0; i < events.length; i++) {
    const evt = events[i];
    if (evt.pos > cursor && active.size > 0) {
      // emit segment [cursor, evt.pos) under current active set.
      let s = cursor;
      let e = evt.pos;
      while (s < e && renders_blank(input, s, skip_ranges)) s++;
      while (e > s && renders_blank(input, e - 1, skip_ranges)) e--;
      if (s < e) {
        const parts: string[] = [];
        for (const id of active.keys()) parts.push(classifications[id]);
        result.push({ start: s, end: e, cls: parts.join(" ") });
      }
    }
    if (evt.delta === +1) {
      active.set(evt.class_id, (active.get(evt.class_id) ?? 0) + 1);
    } else {
      const n = (active.get(evt.class_id) ?? 0) - 1;
      if (n <= 0) active.delete(evt.class_id);
      else active.set(evt.class_id, n);
    }
    cursor = evt.pos;
  }
  if (verbatim === undefined) return result;
  return fit_wrappers(result, verbatim, input, skip_ranges);
}

// a verbatim range is one span, so the wrapper parts inside it merge into one wrapper over the range
function fit_wrappers(
  wrappers: { start: number; end: number; cls: string }[],
  verbatim: Verbatim[],
  input: string,
  skip_ranges: Uint32Array,
): { start: number; end: number; cls: string }[] {
  let current = wrappers;
  for (const v of verbatim) {
    const next: { start: number; end: number; cls: string }[] = [];
    let inside: string[] | null = null;
    let inside_at = -1;
    for (const w of current) {
      if (w.end <= v.start || w.start >= v.end || (w.start <= v.start && w.end >= v.end)) {
        next.push(w);
        continue;
      }
      if (w.start < v.start) push_trimmed(next, w.start, v.start, w.cls, input, skip_ranges);
      if (inside === null) {
        inside = [];
        inside_at = next.length;
        next.push(w);
      }
      for (const c of w.cls.split(" ")) if (!inside.includes(c)) inside.push(c);
      if (w.end > v.end) push_trimmed(next, v.end, w.end, w.cls, input, skip_ranges);
    }
    if (inside !== null) next[inside_at] = { start: v.start, end: v.end, cls: inside.join(" ") };
    current = next;
  }
  return current;
}

function push_trimmed(
  out: { start: number; end: number; cls: string }[],
  start: number,
  end: number,
  cls: string,
  input: string,
  skip_ranges: Uint32Array,
): void {
  while (start < end && renders_blank(input, start, skip_ranges)) start++;
  while (end > start && renders_blank(input, end - 1, skip_ranges)) end--;
  if (start < end) out.push({ start, end, cls });
}

function renders_blank(input: string, pos: number, skip_ranges: Uint32Array): boolean {
  const c = input.charCodeAt(pos);
  if (c === 32 || c === 9 || c === 13) return true;
  for (let i = 0; i < skip_ranges.length; i += 2) {
    if (skip_ranges[i] > pos) return false;
    if (pos < skip_ranges[i + 1]) return true;
  }
  return false;
}

// emit input[start..end), substituting any byte covered by a skip range
// with a single space (preserving column alignment). skip ranges are sorted
// and the cursor (skip_lookup) advances monotonically, so cost is amortised
// O(chunk + new_skip_ranges).
function push_substituted(
  out: string[],
  input: string,
  start: number,
  end: number,
  skip_ranges: Uint32Array,
  skip_lookup: (chunk_start: number, chunk_end: number) => number,
  esc: EscapeTables,
): void {
  const skip_count = skip_ranges.length / 2;
  let idx = skip_lookup(start, end);
  // fast path: no overlapping skip ranges in this chunk.
  if (idx >= skip_count || skip_ranges[idx * 2] >= end) {
    out.push(escape_range(input, start, end, esc));
    return;
  }
  let chunk_start = start;
  while (idx < skip_count) {
    const sstart = skip_ranges[idx * 2];
    const send = skip_ranges[idx * 2 + 1];
    if (sstart >= end) break;
    if (sstart > chunk_start) {
      out.push(escape_range(input, chunk_start, sstart, esc));
    }
    const sub_end = Math.min(send, end);
    // emit a run of single spaces of equal byte length.
    const space_count = sub_end - Math.max(chunk_start, sstart);
    if (space_count > 0) out.push(SPACE_RUN(space_count));
    chunk_start = sub_end;
    if (send > end) break;
    idx++;
  }
  if (chunk_start < end) {
    out.push(escape_range(input, chunk_start, end, esc));
  }
}

const SPACES_CACHE: string[] = [];
function SPACE_RUN(n: number): string {
  if (n < 64) {
    const cached = SPACES_CACHE[n];
    if (cached !== undefined) return cached;
    const s = " ".repeat(n);
    SPACES_CACHE[n] = s;
    return s;
  }
  return " ".repeat(n);
}

function open_line_with_extra(n: number, line_numbers: boolean, cls: string, attrs: string) {
  if (line_numbers) return `<span class="${cls}"${attrs}><span class="ln">${n}</span>`;
  return `<span class="${cls}"${attrs}>`;
}

export function escape_html(text: string, escape?: Record<string, string>): string {
  return escape_range(text, 0, text.length, escape_tables(escape));
}
