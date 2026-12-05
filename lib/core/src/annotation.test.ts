// extractor unit tests. exercises every phase 1 marker form, plus the
// edge cases in the spec: escape sequences, unknown verbs, multi-line block
// comments, malformed markers, and the elide-line rule.
//
// uses a tiny synthetic grammar that emits comments and identifiers — the
// extractor cares about the comment_id lookup, not which language emitted
// the comments.

import { describe, expect, test } from "vitest";
import { compile } from "./compiler";
import { build_annotation_extractor } from "./annotation";
import { tokenize } from "./tokenizer";
import type { Grammar, AnnotationPlugin } from "./types";

const grammar = compile<Grammar>({
  name: "toy",
  states: {
    root: {
      rules: [
        { match: "//", token: "comment", state: "line_comment" },
        { match: "/*", token: "comment", state: "block_comment" },
        { match: " ", token: "punctuation" },
        { match: "\n", token: "punctuation" },
        {
          range: [
            ["a", "z"],
            ["A", "Z"],
            ["0", "9"],
          ],
          token: "identifier",
        },
        { any: true, token: "punctuation" },
      ],
    },
    line_comment: {
      rules: [
        { match: "\n", token: "comment", exit: true },
        { any: true, token: "comment" },
      ],
    },
    block_comment: {
      rules: [
        { match: "*/", token: "comment", exit: true },
        { any: true, token: "comment" },
      ],
    },
  },
});

function em_plugin(): AnnotationPlugin {
  return {
    verbs: ["em"],
    handle: ({ range }) => ({
      overlays: [
        {
          start: range.start,
          end: range.end,
          classification: "emphasis",
          line_mode: true,
        },
      ],
    }),
  };
}

function hl_plugin(): AnnotationPlugin {
  return {
    verbs: ["hl"],
    handle: ({ range }) => ({
      overlays: [
        {
          start: range.start,
          end: range.end,
          classification: "highlight",
          line_mode: true,
        },
      ],
    }),
  };
}

function extract(input: string, plugins: AnnotationPlugin[]) {
  const result = tokenize(input, grammar);
  const extractor = build_annotation_extractor({ plugins }, result.token_types);
  return extractor(input, result);
}

describe("annotation extractor", () => {
  test("bare marker tags the marker line", () => {
    const input = `a = 1 // [!em]\nb = 2\n`;
    const overlays = extract(input, [em_plugin()]);
    expect(overlays).toBeDefined();
    expect(overlays!.classifications).toContain("emphasis");
    // first range tuple should cover line 1.
    expect(overlays!.ranges[0]).toBe(0);
    // line 1 ends at the byte just before line 2 starts (offset of `\n`+1).
    expect(overlays!.ranges[1]).toBe(input.indexOf("\n") + 1);
  });

  test("+N marker tags the N lines AFTER the marker line", () => {
    // marker on line 1; +3 highlights lines 2, 3, 4 (the three lines below
    // the marker, not the marker's own line).
    const input = `// [!em +3]\nline1\nline2\nline3\nline4\n`;
    const overlays = extract(input, [em_plugin()]);
    expect(overlays).toBeDefined();
    const start = overlays!.ranges[0];
    const end = overlays!.ranges[1];
    // start of line 2 = "// [!em +3]\n".length = 12.
    expect(start).toBe(12);
    // end of line 4 = start of line 5.
    const lines = input.split("\n");
    const line5_start =
      lines[0].length + 1 + lines[1].length + 1 + lines[2].length + 1 + lines[3].length + 1;
    expect(end).toBe(line5_start);
  });

  test("+N on the last line collapses to empty range (no overlay, marker still substituted)", () => {
    // marker on the final line; there are no lines after to highlight, so
    // overlay collapses but the marker bytes are still skipped.
    const input = `line1\nline2\n// [!em +3]`;
    const overlays = extract(input, [em_plugin()]);
    expect(overlays).toBeDefined();
    expect(overlays!.ranges.length).toBe(0);
    expect(overlays!.skip_ranges.length).toBeGreaterThan(0);
  });

  test(":N marker tags absolute line", () => {
    const input = `line1\nline2\nline3\n// [!em :2]\n`;
    const overlays = extract(input, [em_plugin()]);
    expect(overlays).toBeDefined();
    // line 2 starts at "line1\n".length = 6.
    expect(overlays!.ranges[0]).toBe(6);
    // line 2 ends at "line1\nline2\n".length = 12.
    expect(overlays!.ranges[1]).toBe(12);
  });

  test(":N..M marker is exclusive — endpoints excluded, only the interior", () => {
    // :2..5 should highlight lines 3 and 4 (5-2-1 = 2 lines, both endpoints
    // excluded). more dots = more content.
    const input = `line1\nline2\nline3\nline4\nline5\n// [!em :2..5]\n`;
    const overlays = extract(input, [em_plugin()]);
    expect(overlays).toBeDefined();
    expect(overlays!.ranges[0]).toBe(12); // start of line 3
    expect(overlays!.ranges[1]).toBe(24); // start of line 5 (= end of line 4)
  });

  test(":N...M marker is inclusive — both endpoints included", () => {
    // :2...3 should highlight lines 2 AND 3. inclusive variant.
    const input = `line1\nline2\nline3\nline4\n// [!em :2...3]\n`;
    const overlays = extract(input, [em_plugin()]);
    expect(overlays).toBeDefined();
    expect(overlays!.ranges[0]).toBe(6); // start of line 2
    expect(overlays!.ranges[1]).toBe(18); // start of line 4 (= end of line 3)
  });

  test(":N..M with no interior collapses to empty range (no overlay, marker still substituted)", () => {
    // :3..4 exclusive = lines (3,4) = empty. no overlay range emitted, but
    // skip_ranges still cover the marker bytes so the comment text gets
    // substituted out at render time.
    const input = `line1\nline2\nline3\nline4\n// [!em :3..4]\n`;
    const overlays = extract(input, [em_plugin()]);
    expect(overlays).toBeDefined();
    // overlay ranges array is empty (push_overlay rejects empty contributions).
    expect(overlays!.ranges.length).toBe(0);
    // skip range is still present.
    expect(overlays!.skip_ranges.length).toBeGreaterThan(0);
  });

  test("multiple plugins coexist", () => {
    const input = `a // [!em]\nb // [!hl]\n`;
    const overlays = extract(input, [em_plugin(), hl_plugin()]);
    expect(overlays).toBeDefined();
    expect(overlays!.classifications.sort()).toEqual(["emphasis", "highlight"]);
    expect(overlays!.ranges.length).toBe(8); // two 4-tuples
  });

  test("verb collision throws at build time", () => {
    expect(() => {
      build_annotation_extractor(
        { plugins: [em_plugin(), { verbs: ["em"], handle: () => ({}) }] },
        ["comment"],
      );
    }).toThrow(/verb "em" claimed by multiple plugins/);
  });

  test("unknown verb is treated as a regular comment (no error)", () => {
    const input = `// [!unknown]\nabc\n`;
    const overlays = extract(input, [em_plugin()]);
    // no overlays, no skip ranges — extractor returns undefined.
    expect(overlays).toBeUndefined();
  });

  test("escape `\\[!em]` is consumed as literal text", () => {
    const input = `// \\[!em] should not match\nabc\n`;
    const overlays = extract(input, [em_plugin()]);
    expect(overlays).toBeUndefined();
  });

  test("marker spans newline -> reported and skipped", () => {
    let issue: any = null;
    const input = `// [!em\n]\nabc\n`;
    const result = tokenize(input, grammar);
    const extractor = build_annotation_extractor(
      {
        plugins: [em_plugin()],
        on_error: (i) => {
          issue = i;
        },
      },
      result.token_types,
    );
    const overlays = extractor(input, result);
    expect(overlays).toBeUndefined();
    expect(issue).not.toBeNull();
    expect(issue.kind).toBe("marker_spans_newline");
  });

  test("multi-line block comment containing a marker resolves on its line", () => {
    const input = `/*\n[!em]\n*/\nabc\n`;
    // marker is on line 2 (1-indexed).
    const overlays = extract(input, [em_plugin()]);
    expect(overlays).toBeDefined();
    // line 2 starts at byte 3 (`/*\n`.length).
    expect(overlays!.ranges[0]).toBe(3);
    expect(overlays!.ranges[1]).toBe(3 + "[!em]\n".length);
  });

  test("skip ranges captured for the marker bytes", () => {
    const input = `a // [!em] more\nb\n`;
    const overlays = extract(input, [em_plugin()]);
    expect(overlays).toBeDefined();
    const skip_start = input.indexOf("[!em]");
    expect(overlays!.skip_ranges[0]).toBe(skip_start);
    expect(overlays!.skip_ranges[1]).toBe(skip_start + "[!em]".length);
  });

  test("a marker inside a line removes itself and the space after it", () => {
    const input = `a // [!em] more\nb\n`;
    const overlays = extract(input, [em_plugin()]);
    const skip_start = input.indexOf("[!em]");
    expect(Array.from(overlays!.removed_ranges!)).toEqual([skip_start, skip_start + 6]);
  });

  test("a marker at a line end is hidden but not removed", () => {
    const input = `a // more [!em]\nb\n`;
    const overlays = extract(input, [em_plugin()]);
    const skip_start = input.indexOf("[!em]");
    expect(Array.from(overlays!.skip_ranges)).toEqual([skip_start, skip_start + 5]);
    expect(overlays!.removed_ranges).toBeUndefined();
  });

  test("elided line: marker-only comment line is elided", () => {
    // line 2 is `// [!em :1]` — the comment hosts only the marker, so the
    // whole comment is treated as marker-only and the line elides.
    const input = `a\n// [!em :1]\nb\n`;
    const overlays = extract(input, [em_plugin()]);
    expect(overlays).toBeDefined();
    expect(overlays!.elided_lines[1]).toBe(1);
    // the skip range spans the whole comment, not just the marker bytes.
    expect(overlays!.skip_ranges[0]).toBe(input.indexOf("//"));
    expect(overlays!.skip_ranges[1]).toBe(input.indexOf("\n", 2));
  });

  test("inline marker comment leaves trailing text intact", () => {
    // `// [!em] note` — `note` is alphanumeric content outside the marker,
    // so only the marker bytes are skipped and the line is NOT elided.
    const input = `a // [!em] note\nb\n`;
    const overlays = extract(input, [em_plugin()]);
    expect(overlays).toBeDefined();
    expect(overlays!.elided_lines[0]).toBe(0);
    const marker_start = input.indexOf("[!em]");
    expect(overlays!.skip_ranges[0]).toBe(marker_start);
    expect(overlays!.skip_ranges[1]).toBe(marker_start + "[!em]".length);
  });

  test("marker-only block comment hides its closing delimiter too", () => {
    const input = `b = 1; /* [!em] */\nc\n`;
    const overlays = extract(input, [em_plugin()]);
    expect(Array.from(overlays!.skip_ranges)).toEqual([input.indexOf("/*"), input.indexOf("\n")]);
  });

  test("inline marker-only block comment is hidden whole", () => {
    const input = `f(a /* [!em] */, 2)\n`;
    const overlays = extract(input, [em_plugin()]);
    expect(Array.from(overlays!.skip_ranges)).toEqual([
      input.indexOf("/*"),
      input.indexOf("*/") + 2,
    ]);
    expect(Array.from(overlays!.removed_ranges!)).toEqual(Array.from(overlays!.skip_ranges));
    expect(overlays!.elided_lines[0]).toBe(0);
  });

  test("block comment alone on its line elides the line", () => {
    const input = `a\n  /* [!em] */\nb\n`;
    const overlays = extract(input, [em_plugin()]);
    expect(overlays!.elided_lines[1]).toBe(1);
  });

  test("block comment with text keeps its delimiters", () => {
    const input = `f(a /* [!em] note */, 2)\n`;
    const overlays = extract(input, [em_plugin()]);
    const marker_start = input.indexOf("[!em]");
    expect(Array.from(overlays!.skip_ranges)).toEqual([marker_start, marker_start + 5]);
    expect(Array.from(overlays!.removed_ranges!)).toEqual([marker_start, marker_start + 6]);
  });

  test("consecutive line comments stay separate comments", () => {
    const input = `a\n// [!em]\n// note\nb\n`;
    const overlays = extract(input, [em_plugin()]);
    expect(overlays!.elided_lines[1]).toBe(1);
    expect(overlays!.elided_lines[2]).toBe(0);
  });

  test("a hidden multi-line comment never covers a line break", () => {
    const input = `a\n/*\n[!em]*/\nb\n`;
    const overlays = extract(input, [em_plugin()]);
    const skips = Array.from(overlays!.skip_ranges);
    expect(skips).toEqual([2, 4, 5, 12]);
    expect(overlays!.elided_lines[1]).toBe(1);
    expect(overlays!.elided_lines[2]).toBe(1);
  });

  test("closing delimiter on a later line is hidden with its comment", () => {
    const input = `a\n/*\n[!em]\n*/\nb\n`;
    const overlays = extract(input, [em_plugin()]);
    expect(Array.from(overlays!.elided_lines)).toEqual([0, 1, 1, 1, 0, 0]);
  });

  test("an empty line comment after a marker comment stays visible", () => {
    const input = `a\n// [!em]\n//\nb\n`;
    const overlays = extract(input, [em_plugin()]);
    expect(Array.from(overlays!.elided_lines)).toEqual([0, 1, 0, 0, 0]);
  });

  test("malformed args (bare separator) is reported as malformed", () => {
    let issue: any = null;
    // `..` with no anchors on either side is meaningless; parser rejects.
    const input = `// [!em ..]\nabc\n`;
    const result = tokenize(input, grammar);
    const extractor = build_annotation_extractor(
      {
        plugins: [em_plugin()],
        on_error: (i) => {
          issue = i;
        },
      },
      result.token_types,
    );
    extractor(input, result);
    expect(issue).not.toBeNull();
    expect(issue.kind).toBe("malformed");
  });

  test("default error policy is non-fatal — extraction continues for other markers", () => {
    // first marker is malformed (bare separator with no anchors), second is
    // a valid line ref. without an on_error callback the framework should
    // warn and skip the bad marker rather than abort the whole extraction.
    const input = `// [!em ..]\n// [!em :2]\nabc\n`;
    const result = tokenize(input, grammar);
    const original_warn = console.warn;
    console.warn = () => {};
    try {
      const extractor = build_annotation_extractor({ plugins: [em_plugin()] }, result.token_types);
      const overlays = extractor(input, result);
      expect(overlays).toBeDefined();
      // the second marker still produced an overlay (one 4-tuple).
      expect(overlays!.ranges.length).toBe(4);
    } finally {
      console.warn = original_warn;
    }
  });

  test("grammar without `comment` token type returns undefined", () => {
    // pretend a grammar that does not emit `comment`.
    const fake_token_types = ["identifier", "punctuation"];
    const extractor = build_annotation_extractor({ plugins: [em_plugin()] }, fake_token_types);
    const tokens = new Uint32Array(0);
    const out = extractor("abc // [!em]", { tokens, token_types: fake_token_types });
    expect(out).toBeUndefined();
  });
});

describe("phase 2 — anchors, ranges, set, pairing", () => {
  // helper: extract with a non-throwing on_error so tests don't print
  // warnings to stderr unless they assert on the issue.
  function quiet_extract(input: string, plugins: AnnotationPlugin[]) {
    const result = tokenize(input, grammar);
    const issues: any[] = [];
    const extractor = build_annotation_extractor(
      { plugins, on_error: (i) => issues.push(i) },
      result.token_types,
    );
    return { overlays: extractor(input, result), issues };
  }

  test("word anchor: closed range matches whole-word, both excluded by `..`", () => {
    // `foo..bar` exclusive: range starts AFTER foo and ends BEFORE bar.
    // anchors must be on the marker's own line (closed ranges are line-bound).
    const input = `foo middle bar trailing // [!em foo..bar]\n`;
    const { overlays } = quiet_extract(input, [em_plugin()]);
    expect(overlays).toBeDefined();
    const start = overlays!.ranges[0];
    const end = overlays!.ranges[1];
    // foo is at byte 0, length 3, so excl-start = 3.
    expect(start).toBe(3);
    // bar is at byte 11 ("foo middle ".length), excl-end = 11.
    expect(end).toBe(11);
  });

  test("word anchor: `...` is inclusive — both endpoints included", () => {
    const input = `foo middle bar trailing // [!em foo...bar]\n`;
    const { overlays } = quiet_extract(input, [em_plugin()]);
    expect(overlays).toBeDefined();
    expect(overlays!.ranges[0]).toBe(0); // start of foo
    expect(overlays!.ranges[1]).toBe(14); // end of bar = 11 + 3
  });

  test("word anchor: respects word boundaries (foobar does not match foo)", () => {
    const input = `foobar baz // [!em foo...baz]\n`;
    const { issues } = quiet_extract(input, [em_plugin()]);
    // foo isn't matched as a whole word ('o' is followed by 'b' which is a
    // word char), so the anchor isn't found. expect anchor_not_found.
    expect(issues.length).toBe(1);
    expect(issues[0].kind).toBe("anchor_not_found");
  });

  test("quoted anchor: substring match, no word boundary needed", () => {
    const input = `let xs = [1, 2, 3]; // [!em "1, 2"..."3]"]\n`;
    const { overlays } = quiet_extract(input, [em_plugin()]);
    expect(overlays).toBeDefined();
    expect(overlays!.ranges[0]).toBe(input.indexOf("1, 2"));
    expect(overlays!.ranges[1]).toBe(input.indexOf("3]") + 2);
  });

  test('quoted anchor: escapes \\\\ and \\"', () => {
    const input = `say "hello" // [!em "\\""..."\\""]\n`;
    const { overlays } = quiet_extract(input, [em_plugin()]);
    expect(overlays).toBeDefined();
    // first " is at index 4, second " at index 10. inclusive: range covers [4, 11).
    expect(overlays!.ranges[0]).toBe(4);
    expect(overlays!.ranges[1]).toBe(11);
  });

  test("wildcard anchor: `*..bar` runs from start of marker's line", () => {
    // line-relative wildcard: `*` binds to the line of the MARKER it sits
    // in. trailing-comment marker on the same line as bar: start = line
    // start, end = bar.
    const input = `foo middle bar trailing // [!em *..bar]\n`;
    const { overlays } = quiet_extract(input, [em_plugin()]);
    expect(overlays).toBeDefined();
    expect(overlays!.ranges[0]).toBe(0);
    expect(overlays!.ranges[1]).toBe(input.indexOf("bar"));
  });

  test("wildcard anchor: `foo...*` runs to end of marker's line", () => {
    // `*` on the right expands to the end of the line that contains the
    // marker, never past it. extra lines below stay outside the range.
    const input = `foo middle bar trailing // [!em foo...*]\nnext line\n`;
    const { overlays } = quiet_extract(input, [em_plugin()]);
    expect(overlays).toBeDefined();
    expect(overlays!.ranges[0]).toBe(0);
    // end is the position of the \n that ends line 1, exclusive.
    const line_one_end = input.indexOf("\n");
    expect(overlays!.ranges[1]).toBe(line_one_end);
  });

  test("wildcard anchor: half-open pair `users...` ... `...*` spans to closer's line end", () => {
    // mirrors the "wrap a block" usage: opener anchors to a name, closer
    // is a bare `...*` on the line where the block ends. range covers
    // from the anchor down to (and including) the closer's line.
    const input =
      `const my_users = [ // [!em my_users...]\n` +
      `  { name: "ada" },\n` +
      `  { name: "alan" },\n` +
      `]; // [!em ...*]\n` +
      `next();\n`;
    const { overlays, issues } = quiet_extract(input, [em_plugin()]);
    expect(issues).toEqual([]);
    expect(overlays).toBeDefined();
    expect(overlays!.ranges[0]).toBe(input.indexOf("my_users"));
    // range ends at the \n that terminates the closer marker's line —
    // i.e., the FOURTH \n in the source.
    let nth = -1;
    for (let i = 0, count = 0; i < input.length; i++) {
      if (input.charCodeAt(i) === 10) {
        count++;
        if (count === 4) {
          nth = i;
          break;
        }
      }
    }
    expect(overlays!.ranges[1]).toBe(nth);
  });

  test("wildcard anchor: `*..*` is rejected", () => {
    // both wildcards have no anchor reference, so the range cannot be
    // resolved. the resolver reports anchor_not_found and emits no overlay.
    const input = `foo bar\n// [!em *..*]\n`;
    const { overlays, issues } = quiet_extract(input, [em_plugin()]);
    expect(overlays).toBeDefined();
    expect(overlays!.ranges.length).toBe(0);
    expect(issues.length).toBe(1);
    expect(issues[0].kind).toBe("anchor_not_found");
  });

  test("anchor not found is reported, no overlay emitted", () => {
    const input = `foo bar // [!em foo...zzz]\n`;
    const { overlays, issues } = quiet_extract(input, [em_plugin()]);
    // overlay collection ends up empty (and the marker bytes still skipped),
    // so finalize returns a result with empty ranges.
    expect(overlays).toBeDefined();
    expect(overlays!.ranges.length).toBe(0);
    expect(issues.length).toBe(1);
    expect(issues[0].kind).toBe("anchor_not_found");
  });

  test("set form: `=anchor` emits one overlay per occurrence", () => {
    // set form is line-bound: only matches on the marker's own line.
    const input = `foo bar foo baz foo // [!em =foo]\n`;
    const { overlays } = quiet_extract(input, [em_plugin()]);
    expect(overlays).toBeDefined();
    // 3 occurrences of foo on the marker line → 3 4-tuples.
    expect(overlays!.ranges.length).toBe(12);
    const starts = [overlays!.ranges[0], overlays!.ranges[4], overlays!.ranges[8]];
    expect(starts).toEqual([0, 8, 16]);
  });

  test("set form: zero matches reports anchor_not_found", () => {
    const input = `foo bar // [!em =never]\n`;
    const { issues } = quiet_extract(input, [em_plugin()]);
    expect(issues.length).toBe(1);
    expect(issues[0].kind).toBe("anchor_not_found");
  });

  test("half-open pair: opening and closing markers compose into one range", () => {
    // opener anchor on opener's line, closer anchor on closer's line —
    // half-open pairs are the only cross-line case allowed.
    const input = `start middle // [!em start...]\nfinish stuff // [!em ...finish]\n`;
    const { overlays, issues } = quiet_extract(input, [em_plugin()]);
    expect(issues).toEqual([]);
    expect(overlays).toBeDefined();
    expect(overlays!.ranges.length).toBe(4);
    expect(overlays!.ranges[0]).toBe(0); // start of "start"
    expect(overlays!.ranges[1]).toBe(input.indexOf("finish") + "finish".length);
  });

  test("half-open pair: id scopes pairing", () => {
    // outer pair (#a) wraps inner pair (#b). without ids the closer would
    // pair with the most recently pushed open (LIFO), which is wrong here.
    // each anchor sits on its own marker's line.
    const input =
      `alpha // [!em#a alpha...]\n` +
      `beta // [!em#b beta...]\n` +
      `gamma // [!em#b ...gamma]\n` +
      `delta // [!em#a ...delta]\n`;
    const { overlays, issues } = quiet_extract(input, [em_plugin()]);
    expect(issues).toEqual([]);
    expect(overlays).toBeDefined();
    expect(overlays!.ranges.length).toBe(8); // 2 ranges * 4
  });

  test("unmatched open is reported", () => {
    const input = `foo bar // [!em foo...]\n`;
    const { issues } = quiet_extract(input, [em_plugin()]);
    expect(issues.length).toBe(1);
    expect(issues[0].kind).toBe("unmatched_pair");
  });

  test("unmatched close is reported", () => {
    const input = `foo bar // [!em ...bar]\n`;
    const { issues } = quiet_extract(input, [em_plugin()]);
    expect(issues.length).toBe(1);
    expect(issues[0].kind).toBe("unmatched_pair");
  });

  test("set form with wildcard is rejected", () => {
    const input = `foo\n// [!em =*]\n`;
    const { issues } = quiet_extract(input, [em_plugin()]);
    expect(issues.length).toBe(1);
    expect(issues[0].kind).toBe("malformed");
  });

  test("anchor search is bounded to marker's line — earlier-line anchors are not reachable", () => {
    // closed range marker on line 4 references `render`, which only appears
    // on line 1. under the line-bound rule the marker can't reach back; the
    // resolver reports anchor_not_found.
    const input = `function render() {\n` + `  do_thing();\n` + `}\n` + `// [!em render...*]\n`;
    const { overlays, issues } = quiet_extract(input, [em_plugin()]);
    expect(overlays).toBeDefined();
    expect(overlays!.ranges.length).toBe(0);
    expect(issues.length).toBe(1);
    expect(issues[0].kind).toBe("anchor_not_found");
  });

  test("`***` emits a single overlay covering the whole marker line", () => {
    // shorthand for `*..*` (which the parser rejects because it has no
    // anchor reference). produces a single range from line start to line
    // end of the marker's own line. token-mode vs line-mode is decided by
    // the plugin (style_plugin's auto-mode renders this as token-mode);
    // the framework only enforces the range.
    const input = `foo bar baz // [!em ***]\nnext line\n`;
    const { overlays, issues } = quiet_extract(input, [em_plugin()]);
    expect(issues).toEqual([]);
    expect(overlays).toBeDefined();
    expect(overlays!.ranges.length).toBe(4);
    expect(overlays!.ranges[0]).toBe(0);
    expect(overlays!.ranges[1]).toBe(input.indexOf("\n"));
  });

  test("`***` on an unterminated final line covers to end of input", () => {
    const input = `let x = 1; // [!em ***]`;
    const { overlays } = quiet_extract(input, [em_plugin()]);
    expect(overlays).toBeDefined();
    expect(overlays!.ranges[0]).toBe(0);
    expect(overlays!.ranges[1]).toBe(input.length);
  });

  test("anchor search starts from line start, not marker byte", () => {
    // anchor appears BEFORE the marker on the SAME line. resolution starts
    // at the line start, so the same-line anchor is reachable. the in-marker
    // text "console" must be ignored (comment-skipping); the real `console`
    // after `foo()` and before the marker bounds the range.
    const input = `const v = foo(); console.log(v); // [!em foo...console]\n`;
    const { overlays } = quiet_extract(input, [em_plugin()]);
    expect(overlays).toBeDefined();
    expect(overlays!.ranges[0]).toBe(input.indexOf("foo"));
    // first occurrence of `console` (the real one) bounds the range.
    expect(overlays!.ranges[1]).toBe(input.indexOf("console") + "console".length);
  });
});

// ---------------------------------------------------------------------------
// raw plugins
// ---------------------------------------------------------------------------

describe("raw plugins", () => {
  type Handle = AnnotationPlugin["handle"];

  function raw_plugin(handle: Handle): AnnotationPlugin {
    return { verbs: ["code"], parse: "raw", handle };
  }

  function run(input: string, plugin: AnnotationPlugin, on_error?: (issue: any) => void) {
    const result = tokenize(input, grammar);
    const extractor = build_annotation_extractor(
      { plugins: [plugin], on_error },
      result.token_types,
    );
    return extractor(input, result);
  }

  test("args is the text after the verb with trailing whitespace trimmed", () => {
    const seen: unknown[] = [];
    run(
      "// [!code highlight:2]\n// [!code]\n// [!code  spaced  ]\nabc\n",
      raw_plugin((i) => {
        seen.push(i.args);
      }),
    );
    expect(seen).toEqual(["highlight:2", "", " spaced"]);
  });

  test("a raw argument is not parsed: half-open syntax does not pair", () => {
    const issues: any[] = [];
    let id: string | undefined;
    run(
      "// [!code#x foo..]\nabc\n",
      raw_plugin((i) => {
        id = i.id;
      }),
      (issue) => issues.push(issue),
    );
    expect(id).toBe("x");
    expect(issues).toEqual([]);
  });

  test("the marker bytes are hidden and a marker-only line is elided", () => {
    const input = "// [!code x]\nabc // [!code y]\n";
    const overlays = run(
      input,
      raw_plugin(() => ({})),
    );
    expect(overlays).toBeDefined();
    expect(overlays!.elided_lines[0]).toBe(1);
    expect(overlays!.elided_lines[1]).toBe(0);
    expect(overlays!.skip_ranges.length).toBe(4);
  });

  test("consumed: false leaves the marker in place", () => {
    const overlays = run(
      "// [!code nope]\nabc\n",
      raw_plugin(() => ({ consumed: false })),
    );
    expect(overlays).toBeUndefined();
  });

  test("`\\]` inside raw args does not close the marker", () => {
    let seen: unknown;
    run(
      "// [!code word:a\\]b]\nabc\n",
      raw_plugin((i) => {
        seen = i.args;
      }),
    );
    expect(seen).toBe("word:a\\]b");
  });

  test('resolve("+2") returns the two lines below the marker', () => {
    const input = "// [!code x]\nabc\ndef\nghi\n";
    let range: any;
    run(
      input,
      raw_plugin((i) => {
        range = i.resolve("+2");
      }),
    );
    expect(range).toEqual({
      start: input.indexOf("abc"),
      end: input.indexOf("ghi"),
      start_line: 2,
      end_line: 3,
    });
  });

  test('resolve("foo..bar") returns the anchor range on the marker\'s line', () => {
    const input = "foo x bar // [!code y]\n";
    let range: any;
    run(
      input,
      raw_plugin((i) => {
        range = i.resolve("foo..bar");
      }),
    );
    expect(range).toEqual({ start: 3, end: 6, start_line: 1, end_line: 1 });
  });

  test("resolve_all with a scoped set returns every occurrence in scope", () => {
    const input = "// [!code w]\nabc abc\nabc\nabc\n";
    let ranges: any[] = [];
    run(
      input,
      raw_plugin((i) => {
        ranges = i.resolve_all('="abc" +2');
      }),
    );
    expect(ranges.map((r) => r.start_line)).toEqual([2, 2, 3]);
  });

  test("a failed resolve surfaces under the marker's position", () => {
    const issues: any[] = [];
    run(
      "// [!code x]\nabc\n",
      raw_plugin((i) => {
        i.resolve("nope..nope");
      }),
      (issue) => issues.push(issue),
    );
    expect(issues).toHaveLength(1);
    expect(issues[0].kind).toBe("anchor_not_found");
    expect(issues[0].position.line).toBe(1);
  });

  test("plugin issues reach on_error at the marker position and the marker is hidden", () => {
    const issues: any[] = [];
    const input = "abc // [!code highlight:0]\n";
    const overlays = run(
      input,
      raw_plugin(() => ({ issues: [{ kind: "malformed", message: "bad count" }] })),
      (issue) => issues.push(issue),
    );
    expect(issues).toEqual([
      {
        kind: "malformed",
        message: "bad count",
        position: { start: input.indexOf("[!"), end: input.indexOf("]") + 1, line: 1 },
      },
    ]);
    expect(overlays!.skip_ranges[0]).toBe(input.indexOf("//"));
  });

  test("an overlay outside the source is a RangeError naming the verb", () => {
    const input = "abc // [!code x]\n";
    expect(() =>
      run(
        input,
        raw_plugin(() => ({
          overlays: [{ start: 0, end: input.length + 5, classification: "x" }],
        })),
      ),
    ).toThrow(/RangeError|"code"/);
  });

  test("standalone is true only for a line that holds nothing but markers", () => {
    const seen: boolean[] = [];
    run(
      "// [!code a]\nabc // [!code b]\n// note [!code c]\n// [!code d] [!code e]\n",
      raw_plugin((i) => {
        seen.push(i.standalone);
      }),
    );
    expect(seen).toEqual([true, false, false, true, true]);
  });

  test("range for a raw marker is the marker's own line", () => {
    const input = "abc\ndef // [!code x]\nghi\n";
    let range: any;
    run(
      input,
      raw_plugin((i) => {
        range = i.range;
      }),
    );
    expect(range).toEqual({ start: 4, end: input.indexOf("\nghi"), start_line: 2, end_line: 2 });
  });
});

// ---------------------------------------------------------------------------
// scoped set form
// ---------------------------------------------------------------------------

describe("scoped set form", () => {
  function tok_plugin(): AnnotationPlugin {
    return {
      verbs: ["hl"],
      handle: ({ range }) => ({
        overlays: [{ start: range.start, end: range.end, classification: "x" }],
      }),
    };
  }

  function starts(input: string, on_error?: (issue: any) => void): number[] {
    const result = tokenize(input, grammar);
    const extractor = build_annotation_extractor(
      { plugins: [tok_plugin()], on_error },
      result.token_types,
    );
    const overlays = extractor(input, result);
    if (overlays === undefined) return [];
    const out: number[] = [];
    for (let i = 0; i < overlays.ranges.length; i += 4) out.push(overlays.ranges[i]);
    return out;
  }

  const body = "Hello\nsay Hello Hello\nHello\n";

  test("=Hello +2 wraps the two lines below and not the third", () => {
    const input = "// [!hl =Hello +2]\n" + body;
    expect(starts(input)).toEqual([19, 29, 35]);
  });

  test("=Hello :* wraps every occurrence", () => {
    const input = "// [!hl =Hello :*]\n" + body;
    expect(starts(input)).toHaveLength(4);
  });

  test("=Hello :3 wraps only line 3", () => {
    const input = "// [!hl =Hello :3]\n" + body;
    expect(starts(input)).toEqual([29, 35]);
  });

  test("=Hello :2...4 and :1..4 follow the line ref rules", () => {
    expect(starts("// [!hl =Hello :2...4]\n" + body)).toHaveLength(4);
    expect(starts("// [!hl =Hello :1..4]\n" + body)).toHaveLength(3);
  });

  test("unscoped set form keeps the marker's own line", () => {
    const input = "Hello // [!hl =Hello]\nHello\n";
    expect(starts(input)).toEqual([0]);
  });

  test("=Nope +2 reports anchor_not_found", () => {
    const issues: any[] = [];
    starts("// [!hl =Nope +2]\n" + body, (i) => issues.push(i));
    expect(issues.map((i) => i.kind)).toEqual(["anchor_not_found"]);
  });

  test("=Hello * and =Hello + are malformed", () => {
    const issues: any[] = [];
    starts("// [!hl =Hello *]\n// [!hl =Hello +]\n" + body, (i) => issues.push(i));
    expect(issues.map((i) => i.kind)).toEqual(["malformed", "malformed"]);
  });

  test("+N reaching past the last line takes the lines that exist", () => {
    const issues: any[] = [];
    const input = "// [!hl =Hello +9]\n" + body;
    expect(starts(input, (i) => issues.push(i))).toHaveLength(4);
    expect(issues).toEqual([]);
  });

  test(":N past the last line is malformed", () => {
    const issues: any[] = [];
    starts("// [!hl =Hello :9]\n" + body, (i) => issues.push(i));
    expect(issues.map((i) => i.kind)).toEqual(["malformed"]);
  });

  test("a marker-only line inside the scope never matches the anchor", () => {
    const input = "// [!hl =Hello :*]\nHello\n// [!em =Hello]\n";
    expect(starts(input)).toEqual([19]);
  });

  test("a quoted anchor matches substrings across the scope", () => {
    expect(starts('// [!hl ="ell" +2]\n' + body)).toEqual([20, 30, 36]);
  });

  test("the scope reaches the plugin as parsed args", () => {
    const scope_of = (args_text: string) => {
      const seen: any[] = [];
      const plugin: AnnotationPlugin = {
        verbs: ["hl"],
        handle: ({ args }) => {
          seen.push(args);
          return {};
        },
      };
      const input = `// [!hl ${args_text}]\n` + body;
      const result = tokenize(input, grammar);
      build_annotation_extractor({ plugins: [plugin] }, result.token_types)(input, result);
      return seen[0];
    };
    expect(scope_of("=Hello +2").scope).toEqual({ kind: "lineCount", count: 2 });
    expect(scope_of("=Hello :*").scope).toEqual({ kind: "all" });
    expect(scope_of("=Hello :2...3").scope).toEqual({
      kind: "lineRef",
      from: 2,
      to: 3,
      inclusive: true,
    });
    expect(scope_of("=Hello :3").scope).toEqual({ kind: "lineRef", from: 3 });
  });

  test("an unscoped set form reaches the plugin with no scope", () => {
    const seen: any[] = [];
    const plugin: AnnotationPlugin = {
      verbs: ["hl"],
      handle: ({ args }) => {
        seen.push(args);
        return {};
      },
    };
    const input = "Hello // [!hl =Hello]\n";
    const result = tokenize(input, grammar);
    build_annotation_extractor({ plugins: [plugin] }, result.token_types)(input, result);
    expect(seen).toEqual([{ kind: "set", anchor: { kind: "word", value: "Hello" } }]);
  });
});

describe("open input", () => {
  function run(input: string, plugins: AnnotationPlugin[], open: boolean) {
    const result = tokenize(input, grammar);
    const issues: any[] = [];
    const extractor = build_annotation_extractor(
      { plugins, on_error: (i) => issues.push(i) },
      result.token_types,
    );
    return { overlays: extractor(input, result, open), issues };
  }

  test("a marker cut off by the end of input is hidden, not drawn as a comment", () => {
    const input = `a = 1\n// [!em`;
    expect(run(input, [em_plugin()], false).overlays).toBeUndefined();
    const { overlays, issues } = run(input, [em_plugin()], true);
    expect(issues).toEqual([]);
    expect(Array.from(overlays!.skip_ranges)).toEqual([6, input.length]);
    expect(Array.from(overlays!.elided_lines)).toEqual([0, 1]);
  });

  test("every cut point inside a marker hides it", () => {
    const marker = `// [!em#one "a]b"..c]`;
    for (let cut = 4; cut < marker.length; cut++) {
      const input = `x\n` + marker.slice(0, cut);
      const { overlays, issues } = run(input, [em_plugin()], true);
      expect(issues).toEqual([]);
      expect(Array.from(overlays!.skip_ranges), input).toEqual([2, input.length]);
    }
  });

  test("a comment ending in `[` may be one character short of a marker", () => {
    const input = `a\n// [`;
    expect(run(input, [em_plugin()], false).overlays).toBeUndefined();
    expect(Array.from(run(input, [em_plugin()], true).overlays!.skip_ranges)).toEqual([2, 6]);
  });

  test("a comment with no words yet is hidden until it is decided", () => {
    for (const comment of ["//", "// ", "/*", "/* \n * ", "// \\["]) {
      const input = "a\n" + comment;
      expect(run(input, [em_plugin()], false).overlays, comment).toBeUndefined();
      const { overlays, issues } = run(input, [em_plugin()], true);
      expect(issues).toEqual([]);
      const hidden = Array.from(overlays!.skip_ranges);
      expect([hidden[0], hidden.at(-1)], comment).toEqual([2, input.length]);
    }
  });

  test("the first word or the line break decides a comment is ordinary", () => {
    expect(run("a\n// h", [em_plugin()], true).overlays).toBeUndefined();
    expect(run("a\n//\n", [em_plugin()], true).overlays).toBeUndefined();
    expect(run("a\n//\nb //", [em_plugin()], true).overlays!.skip_ranges.length).toBe(2);
    expect(run("a\n/* */ b", [em_plugin()], true).overlays).toBeUndefined();
  });

  test("only the cut marker is hidden when the comment has other text", () => {
    const input = `a // note [!em :`;
    const { overlays } = run(input, [em_plugin()], true);
    expect(Array.from(overlays!.skip_ranges)).toEqual([10, input.length]);
  });

  test("text that can no longer become a marker stays a comment", () => {
    expect(run(`a // [!em:`, [em_plugin()], true).overlays).toBeUndefined();
    expect(run(`a // [!9`, [em_plugin()], true).overlays).toBeUndefined();
    expect(run(`/* [!em */ a`, [em_plugin()], true).overlays).toBeUndefined();
  });

  test("an unmatched open runs to the end of the input", () => {
    const input = `foo bar // [!em foo...]\nbaz\n`;
    expect(run(input, [em_plugin()], false).issues[0].kind).toBe("unmatched_pair");
    const { overlays, issues } = run(input, [em_plugin()], true);
    expect(issues).toEqual([]);
    expect(Array.from(overlays!.ranges).slice(0, 2)).toEqual([0, input.length]);
  });

  test("a line that has not arrived yet is not an error", () => {
    const input = `a // [!em :5]\n`;
    expect(run(input, [em_plugin()], false).issues[0].kind).toBe("malformed");
    const { overlays, issues } = run(input, [em_plugin()], true);
    expect(issues).toEqual([]);
    expect(overlays!.ranges.length).toBe(0);
    expect(Array.from(overlays!.skip_ranges)).toEqual([2, 13]);
  });

  test("a missing anchor is only forgiven on the line still being written", () => {
    expect(run(`fo // [!em foo..bar]`, [em_plugin()], true).issues).toEqual([]);
    expect(run(`fo // [!em foo..bar]`, [em_plugin()], false).issues[0].kind).toBe(
      "anchor_not_found",
    );
    expect(run(`fo // [!em foo..bar]\n`, [em_plugin()], true).issues[0].kind).toBe(
      "anchor_not_found",
    );
  });

  test("a plugin overlay past the end is clamped", () => {
    const far: AnnotationPlugin = {
      verbs: ["far"],
      parse: "raw",
      handle: () => ({ overlays: [{ start: 0, end: 9999, classification: "far" }] }),
    };
    const input = `a // [!far]\n`;
    expect(() => run(input, [far], false)).toThrow(RangeError);
    const { overlays } = run(input, [far], true);
    expect(Array.from(overlays!.ranges).slice(0, 2)).toEqual([0, input.length]);
  });

  test("decided mistakes are still reported", () => {
    expect(run(`a // [!em ...b]\nc`, [em_plugin()], true).issues[0].kind).toBe("unmatched_pair");
    expect(run(`a // [!em =*]\nc`, [em_plugin()], true).issues[0].kind).toBe("malformed");
  });

  test("no prefix of a valid document reports anything", () => {
    const doc = [
      `// [!em]`,
      `foo bar baz // [!em foo..baz]`,
      `// [!hl +2]`,
      `one`,
      `two // [!em :9]`,
      `alpha beta // [!hl alpha...]`,
      `gamma // [!hl ...gamma]`,
      `/* [!em#x :2..4] */ x // [!hl =x :*]`,
      `last // [!em ***]`,
      ``,
    ].join("\n");
    expect(run(doc, [em_plugin(), hl_plugin()], false).issues).toEqual([]);
    for (let cut = 0; cut <= doc.length; cut++) {
      const { issues } = run(doc.slice(0, cut), [em_plugin(), hl_plugin()], true);
      expect(issues, JSON.stringify(doc.slice(0, cut))).toEqual([]);
    }
  });
});
