// Merge twinkleplop tokens with twoslash nodes into a single HTML string.
//
// twoslash nodes become a markup layer that core's renderer writes with the
// tokens, so every render option a language takes works here too:
//
//   - hovers, errors and highlights wrap their range, outside the token spans
//     and token-mode overlays and inside the line. a hover's popover is part of
//     its close, so it stays a sibling of `.twoslash-target`.
//   - completions (`^|`) are zero-length, so they are points: an empty host at
//     the caret, inside the wraps and outside the token span.
//   - queries, tags and error messages come after their line's break, before
//     the next line opens.
//
// `twinkleplop` is the class the themes bind token colours to; `twoslash`
// carries the popover and query styling. `@twinkleplop/twoslash/style.css`
// carries the layout and visibility rules that turn the popover spans into
// tooltips and the query/error spans into block-level callouts; it is
// colour-free, so a theme supplies the token colours.

import { language } from "./language.js";
import type {
  DocTag,
  Wrapper,
  CompletionPoint,
  LineAnnotation,
  HighlightOptions,
} from "./types.js";

import type { TwoslashReturn } from "twoslash";
import { escape_html, to_html } from "@twinkleplop/core";
import type { MarkupLayer, RenderOptions, TokenizeResult } from "@twinkleplop/core";

/**
 * Tokenize a short TypeScript fragment (a hover's type string, a query's
 * type readout, …) and return raw `<span class="type">…</span>` HTML with
 * no `<pre><code>` wrapper. Used to syntax-highlight tooltip / query
 * payloads the same way the main snippet is highlighted.
 *
 * Twoslash's type strings are valid TypeScript fragments (e.g.
 * `const x: { a: number; b: string }`), so running them through the same
 * `language` function gives consistent colors across code and tooltips.
 */
function highlight_fragment(text: string, ctx: RenderContext): string {
  if (!text) return "";
  const kind = QUICKINFO_KIND.exec(text);
  if (!kind) return highlight_tokens(text, "", ctx);
  // quickinfo after the kind label is not typescript alone, a throwaway
  // declaration keyword gives its annotation a type position
  const rest = text.substring(kind[0].length);
  const context = DECLARATION_START.test(rest)
    ? ""
    : CALLABLE_KINDS.has(kind[1])
      ? "function "
      : "let ";
  return highlight_tokens(kind[0], "", ctx) + highlight_tokens(rest, context, ctx);
}

const QUICKINFO_KIND = /^\(([a-z][a-z ]*)\) /;
const CALLABLE_KINDS = new Set(["method", "function", "local function", "constructor"]);
const DECLARATION_START =
  /^(?:type|interface|class|enum|namespace|module|const|let|var|function|import|export|declare)\b/;

/**
 * Highlight `text` as if `context` preceded it, emitting spans for `text`
 * only.
 */
function highlight_tokens(text: string, context: string, ctx: RenderContext): string {
  const { tokens, token_types } = language(context + text);
  const offset = context.length;
  let out = "";
  let last_end = 0;
  for (let i = 0; i < tokens.length; i += 3) {
    const type_id = tokens[i];
    const start = tokens[i + 1] - offset;
    const end = tokens[i + 2] - offset;
    if (end <= 0) continue;
    if (start > last_end) {
      out += ctx.escape(text.substring(last_end, start));
    }
    out += `<span class="tok ${token_types[type_id]}">${ctx.escape(
      text.substring(Math.max(start, 0), end),
    )}</span>`;
    last_end = end;
  }
  if (last_end < text.length) {
    out += ctx.escape(text.substring(last_end));
  }
  return out;
}

/**
 * the caller hooks, resolved once per call so the walk below can reach for
 * them unconditionally; an absent one resolves to what was hard coded before.
 */
interface RenderContext {
  escape: (text: string) => string;
  render_docs: (markdown: string) => string;
  process_type: (type: string) => string;
  split_tags: boolean;
}

function resolve_render_context(options: HighlightOptions): RenderContext {
  const map = options.escape;
  const escape = (text: string) => escape_html(text, map);
  return {
    escape,
    render_docs: options.render_docs ?? escape,
    process_type: options.process_type ?? ((type) => type),
    split_tags: (options.docs_tags ?? "split") === "split",
  };
}

// jsdoc tags whose value opens with the name of what they document; that
// name is lifted out of the prose into its own element.
const NAMED_TAGS = new Set([
  "param",
  "arg",
  "argument",
  "prop",
  "property",
  "template",
  "typeparam",
]);

function is_tag_space(code: number): boolean {
  return code === 32 || code === 9;
}

// `prefix` is the enclosing block's class stem (`twoslash-popover`,
// `twoslash-query`) so tags sit in the same family as its type and docs.
function render_doc_tags(tags: DocTag[] | undefined, prefix: string, ctx: RenderContext): string {
  if (!ctx.split_tags || !tags || tags.length === 0) return "";
  let out = `<span class="${prefix}-tags">`;
  for (const [name, text] of tags) {
    out +=
      `<span class="${prefix}-tag" data-tag="${ctx.escape(name)}">` +
      render_doc_tag_value(name, text, prefix, ctx) +
      `</span>`;
  }
  return out + `</span>`;
}

function render_doc_tag_value(
  name: string,
  text: string | undefined,
  prefix: string,
  ctx: RenderContext,
): string {
  // `@deprecated` carries no value, and a tag's boolean form reports `true`.
  if (typeof text !== "string" || text.length === 0) return "";
  if (!NAMED_TAGS.has(name.toLowerCase())) return ctx.render_docs(text);

  let name_end = 0;
  while (name_end < text.length && !is_tag_space(text.charCodeAt(name_end))) name_end++;
  let rest_start = name_end;
  while (rest_start < text.length && is_tag_space(text.charCodeAt(rest_start))) rest_start++;

  const named = `<span class="${prefix}-tag-name">${ctx.escape(
    text.substring(0, name_end),
  )}</span>`;
  if (rest_start >= text.length) return named;
  return `${named} ${ctx.render_docs(text.substring(rest_start))}`;
}

/**
 * Translate a wrapper descriptor into its `open` / `close` HTML strings.
 * For hovers the close string also carries the popover payload so the
 * whole tooltip structure is baked into a single close event.
 */
function wrapper_tags(w: Wrapper, ctx: RenderContext): { open: string; close: string } {
  switch (w.kind) {
    case "hover": {
      const open = `<span class="twoslash-hover"><span class="twoslash-target">`;
      let popover = `<span class="twoslash-popover-type">${highlight_fragment(
        ctx.process_type(w.text ?? ""),
        ctx,
      )}</span>`;
      if (w.docs) {
        popover += `<span class="twoslash-popover-docs">${ctx.render_docs(w.docs)}</span>`;
      }
      popover += render_doc_tags(w.tags, "twoslash-popover", ctx);
      const close = `</span><span class="twoslash-popover" aria-hidden="true">${popover}</span></span>`;
      return { open, close };
    }
    case "error": {
      let attrs = "";
      if (w.code != null) attrs += ` data-error-code="${ctx.escape(String(w.code))}"`;
      if (w.level) attrs += ` data-error-level="${ctx.escape(w.level)}"`;
      return {
        open: `<span class="twoslash-error"${attrs}>`,
        close: `</span>`,
      };
    }
    case "highlight": {
      const attr = w.text ? ` data-highlight-text="${ctx.escape(w.text)}"` : "";
      return {
        open: `<span class="twoslash-highlight"${attr}>`,
        close: `</span>`,
      };
    }
  }
  return { open: "", close: "" };
}

/**
 * Render a completion list as a single self-contained element: an empty
 * host, which `.twoslash-completion { position: relative }` and the
 * absolutely positioned `.twoslash-completions` turn into a dropdown at the
 * caret. A completion the compiler returned nothing for has nothing to
 * anchor, so it emits nothing at all.
 */
function render_completion(point: CompletionPoint, ctx: RenderContext): string {
  const entries = point.completions;
  if (!Array.isArray(entries) || entries.length === 0) return "";
  const prefix_attr = point.prefix ? ` data-prefix="${ctx.escape(point.prefix)}"` : "";
  let inner = "";
  for (const c of entries) {
    inner += `<span class="twoslash-completion-entry"${
      c.kind ? ` data-kind="${ctx.escape(c.kind)}"` : ""
    }>${ctx.escape(c.name)}${
      c.docs ? `<span class="twoslash-completion-docs">${ctx.render_docs(c.docs)}</span>` : ""
    }</span>`;
  }
  return (
    `<span class="twoslash-completion"${prefix_attr}>` +
    `<span class="twoslash-completions">${inner}</span>` +
    `</span>`
  );
}

function render_line_annotation(ann: LineAnnotation, ctx: RenderContext) {
  switch (ann.kind) {
    case "query": {
      let out = `<span class="twoslash-query"><span class="twoslash-query-type">${highlight_fragment(
        ctx.process_type(ann.text ?? ""),
        ctx,
      )}</span>`;
      if (ann.docs) {
        out += `<span class="twoslash-query-docs">${ctx.render_docs(ann.docs)}</span>`;
      }
      out += render_doc_tags(ann.tags, "twoslash-query", ctx);
      out += `</span>`;
      return out;
    }
    case "error-line": {
      let attrs = "";
      if (ann.code != null) attrs += ` data-error-code="${ctx.escape(String(ann.code))}"`;
      if (ann.level) attrs += ` data-error-level="${ctx.escape(ann.level)}"`;
      return `<span class="twoslash-error-line"${attrs}>${ctx.escape(ann.text ?? "")}</span>`;
    }
    case "tag": {
      return `<span class="twoslash-tag" data-tag-name="${ctx.escape(
        ann.name,
      )}">${ctx.escape(ann.text ?? "")}</span>`;
    }
  }
  return "";
}

export function render(
  input: string,
  token_result: TokenizeResult,
  twoslash_result: TwoslashReturn,
  options: HighlightOptions = {},
  render_options: RenderOptions = {},
) {
  const nodes = twoslash_result.nodes ?? [];
  const escape = render_options.escape ?? options.escape;
  const ctx = resolve_render_context(escape === options.escape ? options : { ...options, escape });

  const wraps: MarkupLayer["wraps"] = [];
  const points: MarkupLayer["points"] = [];
  const after_line: MarkupLayer["after_line"] = [];
  // twoslash counts lines from 0
  const line_annotation = (line: number, ann: LineAnnotation) =>
    after_line.push({ line: line + 1, html: render_line_annotation(ann, ctx) });
  const wrap = (w: Wrapper) => wraps.push({ start: w.start, end: w.end, ...wrapper_tags(w, ctx) });

  for (const node of nodes) {
    const start = node.start;
    const end = node.start + node.length;
    switch (node.type) {
      case "hover":
        wrap({ start, end, kind: "hover", text: node.text, docs: node.docs, tags: node.tags });
        break;
      case "error":
        wrap({ start, end, kind: "error", code: node.code, level: node.level });
        line_annotation(node.line, {
          kind: "error-line",
          text: node.text,
          code: node.code,
          level: node.level,
        });
        break;
      case "highlight":
        wrap({ start, end, kind: "highlight", text: node.text });
        break;
      case "completion": {
        // `start` is the caret the `^|` marker points at; `length` is always
        // 0, so this is a position, not a range.
        const html = render_completion(
          { prefix: node.completionsPrefix, completions: node.completions },
          ctx,
        );
        if (html !== "") points.push({ at: Math.min(start, input.length), html });
        break;
      }
      case "query":
        line_annotation(node.line, {
          kind: "query",
          text: node.text,
          docs: node.docs,
          tags: node.tags,
        });
        break;
      case "tag":
        line_annotation(node.line, {
          kind: "tag",
          name: node.name,
          // `// @log` with no value reports `true` rather than a string.
          text: typeof node.text === "string" ? node.text : undefined,
        });
        break;
    }
  }

  const markup: MarkupLayer = { wraps, points, after_line };
  return to_html(
    input,
    { ...token_result, markup },
    {
      ...render_options,
      class_name: options.class_name ?? "twinkleplop twoslash",
      escape,
    },
  );
}
