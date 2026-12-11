import type { RenderOptions, TokenizeResult, VisibleText } from "./types";
import { build_line_starts } from "./annotation";
import {
  hidden_width,
  indent_guide_size,
  kept_cr,
  line_emit_end,
  union_pairs,
  whitespace_mode,
} from "./generator";
import { hold_tail } from "./held_tail";
import { resolve_overlays } from "./overlays";

// takes the same options as to_html, option overlays and whitespace change what is visible
export function visible_text(
  input: string,
  result: TokenizeResult,
  options: RenderOptions = {},
): string {
  return walk(input, result, options, false).text;
}

// segments let a host find where a source range landed
export function visible_text_map(
  input: string,
  result: TokenizeResult,
  options: RenderOptions = {},
): VisibleText {
  return walk(input, result, options, true);
}

const NO_SEGMENTS = new Uint32Array(0);
const NO_REMOVED = new Uint32Array(0);

function walk(
  input: string,
  result: TokenizeResult,
  options: RenderOptions,
  with_segments: boolean,
): VisibleText {
  // the text does not depend on them, but bad values throw as they do in to_html
  whitespace_mode(options.whitespace);
  indent_guide_size(options.indent_guides);
  if (options.held_tail !== undefined && result.stable_end !== undefined) {
    ({ input, result } = hold_tail(input, result, options.held_tail));
  }
  const overlays = resolve_overlays(
    input,
    result,
    options.overlays,
    options.open === true || result.stable_end !== undefined,
  );
  if (overlays === undefined) {
    const segments =
      with_segments && input.length !== 0 ? Uint32Array.of(0, input.length, 0) : NO_SEGMENTS;
    return { text: input, segments };
  }

  // mirrors last_emit_byte_in_line, emit_kept_cr and push_substituted in to_html_overlay
  const { skip_ranges, elided_lines } = overlays;
  const removed = overlays.removed_ranges ?? NO_REMOVED;
  const blanked = removed.length === 0 ? skip_ranges : union_pairs(skip_ranges, removed);
  const line_starts = build_line_starts(input);
  const line_count = line_starts.length;
  const blanked_count = blanked.length / 2;

  let text = "";
  const segments: number[] = [];

  function copy(start: number, end: number) {
    if (start >= end) return;
    if (with_segments) {
      const n = segments.length;
      // a run continuing the last one in both source and text extends it
      if (
        n !== 0 &&
        segments[n - 2] === start &&
        segments[n - 1] + (segments[n - 2] - segments[n - 3]) === text.length
      ) {
        segments[n - 2] = end;
      } else {
        segments.push(start, end, text.length);
      }
    }
    text += input.substring(start, end);
  }

  for (let line = 1; line <= line_count; line++) {
    if (line <= elided_lines.length && elided_lines[line - 1] === 1) continue;
    const line_start = line_starts[line - 1];
    const line_end = line < line_count ? line_starts[line] - 1 : input.length;
    const emit_end = line_emit_end(input, skip_ranges, line_start, line_end);

    let pos = line_start;
    let k = first_skip_ending_after(blanked, blanked_count, pos);
    while (k < blanked_count && pos < emit_end) {
      const s = blanked[k * 2];
      if (s >= emit_end) break;
      const e = blanked[k * 2 + 1];
      if (s > pos) copy(pos, s);
      const hidden_end = e < emit_end ? e : emit_end;
      const from = s > pos ? s : pos;
      if (hidden_end > from) {
        text += " ".repeat(hidden_width(removed, from, hidden_end));
        pos = hidden_end;
      }
      k++;
    }
    copy(pos, emit_end);
    const cr = kept_cr(input, emit_end, line_end);
    if (cr !== -1) copy(cr, cr + 1);
    if (line < line_count) copy(line_end, line_end + 1);
  }

  return { text, segments: with_segments ? Uint32Array.from(segments) : NO_SEGMENTS };
}

function first_skip_ending_after(
  skip_ranges: Uint32Array,
  skip_count: number,
  pos: number,
): number {
  let lo = 0;
  let hi = skip_count;
  while (lo < hi) {
    const mid = (lo + hi) >>> 1;
    if (skip_ranges[mid * 2 + 1] <= pos) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}
