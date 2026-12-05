<script lang="ts">
	import ArticleMain from "$lib/docs/components/ArticleMain.svelte";
	import Section from "$lib/docs/components/Section.svelte";
	import SubSection from "$lib/docs/components/SubSection.svelte";
	import CodeBlock from "$lib/docs/components/CodeBlock.svelte";
	import Signature from "$lib/docs/components/Signature.svelte";
	import ParamTable from "$lib/docs/components/ParamTable.svelte";
	import Callout from "$lib/docs/components/Callout.svelte";
	import { twoslash } from "$lib/docs/snippets";

	const language_sig = `<span class="kw">function</span> <span class="name">language</span><span class="punct">(</span><span class="param">options</span><span class="punct">?:</span> <span class="type">LanguageOptions</span><span class="punct">)</span><span class="punct">:</span> <span class="punct">(</span><span class="param">code</span><span class="punct">:</span> <span class="type">string</span><span class="punct">,</span> <span class="param">render</span><span class="punct">?:</span> <span class="type">RenderOptions</span><span class="punct">)</span> <span class="punct">=&gt;</span> <span class="type">string</span>`;

	const tokenize_sig = `<span class="kw">function</span> <span class="name">tokenize</span><span class="punct">(</span><span class="param">options</span><span class="punct">?:</span> <span class="type">LanguageOptions</span><span class="punct">)</span><span class="punct">:</span> <span class="punct">(</span><span class="param">code</span><span class="punct">:</span> <span class="type">string</span><span class="punct">)</span> <span class="punct">=&gt;</span> <span class="type">TokenizeResult</span>`;

	const to_html_sig = `<span class="kw">function</span> <span class="name">to_html</span><span class="punct">(</span>
  <span class="param">input</span><span class="punct">:</span> <span class="type">string</span><span class="punct">,</span>
  <span class="param">result</span><span class="punct">:</span> <span class="type">TokenizeResult</span><span class="punct">,</span>
  <span class="param">options</span><span class="punct">?:</span> <span class="type">RenderOptions</span>
<span class="punct">)</span><span class="punct">:</span> <span class="type">string</span>`;

	const to_parts_sig = `<span class="kw">function</span> <span class="name">to_parts</span><span class="punct">(</span>
  <span class="param">input</span><span class="punct">:</span> <span class="type">string</span><span class="punct">,</span>
  <span class="param">result</span><span class="punct">:</span> <span class="type">TokenizeResult</span><span class="punct">,</span>
  <span class="param">options</span><span class="punct">?:</span> <span class="type">RenderOptions</span>
<span class="punct">)</span><span class="punct">:</span> <span class="type">BlockParts</span>`;

	const visible_text_sig = `<span class="kw">function</span> <span class="name">visible_text</span><span class="punct">(</span>
  <span class="param">input</span><span class="punct">:</span> <span class="type">string</span><span class="punct">,</span>
  <span class="param">result</span><span class="punct">:</span> <span class="type">TokenizeResult</span><span class="punct">,</span>
  <span class="param">options</span><span class="punct">?:</span> <span class="type">RenderOptions</span>
<span class="punct">)</span><span class="punct">:</span> <span class="type">string</span>`;

	const visible_text_map_sig = `<span class="kw">function</span> <span class="name">visible_text_map</span><span class="punct">(</span>
  <span class="param">input</span><span class="punct">:</span> <span class="type">string</span><span class="punct">,</span>
  <span class="param">result</span><span class="punct">:</span> <span class="type">TokenizeResult</span><span class="punct">,</span>
  <span class="param">options</span><span class="punct">?:</span> <span class="type">RenderOptions</span>
<span class="punct">)</span><span class="punct">:</span> <span class="punct">{</span> <span class="param">text</span><span class="punct">:</span> <span class="type">string</span><span class="punct">;</span> <span class="param">segments</span><span class="punct">:</span> <span class="type">Uint32Array</span> <span class="punct">}</span>`;

	const create_language_sig = `<span class="kw">function</span> <span class="name">create_language</span><span class="punct">(</span>
  <span class="param">grammar</span><span class="punct">:</span> <span class="type">CompiledGrammar</span><span class="punct">,</span>
  <span class="param">pipeline</span><span class="punct">?:</span> <span class="type">LanguagePipeline</span>
<span class="punct">)</span><span class="punct">:</span> <span class="type">LanguageFactory</span>`;

	const language_example = twoslash`import { language } from "@twinkleplop/typescript";

const ts = language();
const html = ts("const x = 1;");

// with configuration and per-call render options
const low = language({ fidelity: "low" });
const numbered = low("const x = 1;", { line_numbers: true });`;

	const tokenize_example = twoslash`import { tokenize } from "@twinkleplop/typescript";

const code = "const x = 1;";
const result = tokenize()(code);

result.tokens;       // Uint32Array of [type, start, end] triplets
result.token_types;  // string[] — index by the type integer
result.overlays;     // present only when annotation extraction ran
result.frames;       // present only when a frame_track stage ran`;

	const to_html_example = twoslash`import { to_html } from "@twinkleplop/core";
import { tokenize } from "@twinkleplop/typescript";

const code = "const x = 1;";
const result = tokenize()(code);
const html = to_html(code, result, { line_numbers: true });`;

	const to_parts_example = twoslash`import { to_parts } from "@twinkleplop/core";
import { tokenize } from "@twinkleplop/typescript";

const code = "const x = 1;";
const { attributes, body } = to_parts(code, tokenize()(code), { line_numbers: true });

attributes; // { class: "twinkleplop" }, then the attributes option in order
body;       // "<code>...</code>"`;

	const create_language_example = twoslash`import type { Reclassifier } from "@twinkleplop/core";
declare const my_pass: Reclassifier;
declare const code: string;
// ---cut---
import { create_language, tag } from "@twinkleplop/core";
import { grammar, reclassifiers } from "@twinkleplop/javascript";

const my_tokenize = create_language(grammar, [
  ...reclassifiers,
  tag(my_pass, ["type"]),
]);

const result = my_tokenize()(code);`;

	const overlays_example = twoslash`declare const source: string;
// ---cut---
import { overlays } from "@twinkleplop/core";

const result = overlays(source, [
  { start: 0, end: 12, class: "highlight" },
  { line: 3, class: "diff-add" },
]);`;

	const visible_text_example = twoslash`declare const code: string;
// ---cut---
import { to_html, visible_text } from "@twinkleplop/core";
import { hl } from "@twinkleplop/annotation";
import { tokenize } from "@twinkleplop/typescript";

const result = tokenize({ annotation: { plugins: [hl] } })(code);
const options = { line_numbers: true };
const html = to_html(code, result, options);
// what the reader sees, ready for a copy button
const copy = visible_text(code, result, options);`;

	const language_options_rows = [
		[
			{ kind: "name" as const, value: "fidelity" },
			{ kind: "type" as const, value: `"high" | "low" | string[]` },
			{ kind: "def" as const, value: `"high"` },
			{
				kind: "desc" as const,
				value: `How much of the reclassifier pipeline runs. See <a href="/docs/fidelity">fidelity</a>.`,
			},
		],
		[
			{ kind: "name" as const, value: "annotation" },
			{ kind: "type" as const, value: "AnnotationConfig" },
			{ kind: "def" as const, value: "—" },
			{
				kind: "desc" as const,
				value: `Marker plugins to run over comments. See <a href="/docs/directives">directives</a>.`,
			},
		],
	];

	const render_options_rows = [
		[
			{ kind: "name" as const, value: "class_name" },
			{ kind: "type" as const, value: "string" },
			{ kind: "def" as const, value: `"twinkleplop"` },
			{ kind: "desc" as const, value: `Replaces the class on <code>&lt;pre&gt;</code>.` },
		],
		[
			{ kind: "name" as const, value: "line_numbers" },
			{ kind: "type" as const, value: "boolean | &#123; start?: number &#125;" },
			{ kind: "def" as const, value: "false" },
			{
				kind: "desc" as const,
				value: `<code>true</code> numbers from 1; <code>&#123; start &#125;</code> from <code>start</code>. Counts visible lines only.`,
			},
		],
		[
			{ kind: "name" as const, value: "attributes" },
			{ kind: "type" as const, value: "Record&lt;string, string | number | boolean&gt;" },
			{ kind: "def" as const, value: "—" },
			{
				kind: "desc" as const,
				value: `Emitted on <code>&lt;pre&gt;</code> in order. <code>true</code> is a bare name, <code>false</code> emits nothing.`,
			},
		],
		[
			{ kind: "name" as const, value: "has_classes" },
			{ kind: "type" as const, value: "boolean" },
			{ kind: "def" as const, value: "true" },
			{
				kind: "desc" as const,
				value: `Adds <code>has-&lt;classification&gt;</code> to <code>&lt;pre&gt;</code> for every overlay present.`,
			},
		],
		[
			{ kind: "name" as const, value: "overlays" },
			{ kind: "type" as const, value: "OverlayItem[]" },
			{ kind: "def" as const, value: "—" },
			{
				kind: "desc" as const,
				value: `Programmatic overlays, merged with any from markers. See <a href="/docs/render_options">render options</a>.`,
			},
		],
		[
			{ kind: "name" as const, value: "structure" },
			{ kind: "type" as const, value: `"classic" | "inline"` },
			{ kind: "def" as const, value: `"classic"` },
			{
				kind: "desc" as const,
				value: `<code>inline</code> emits no block or line elements and <code>&lt;br&gt;</code> between lines.`,
			},
		],
		[
			{ kind: "name" as const, value: "line" },
			{ kind: "type" as const, value: "(n, source_line) =&gt; HookResult | void" },
			{ kind: "def" as const, value: "—" },
			{ kind: "desc" as const, value: `Per-line hook. Not called in inline mode.` },
		],
		[
			{ kind: "name" as const, value: "token" },
			{ kind: "type" as const, value: "(type, start, end) =&gt; HookResult | void" },
			{ kind: "def" as const, value: "—" },
			{ kind: "desc" as const, value: `Per-token hook. A decorated token is never merged.` },
		],
		[
			{ kind: "name" as const, value: "whitespace" },
			{ kind: "type" as const, value: `"all" | "boundary" | "leading" | "trailing"` },
			{ kind: "def" as const, value: "—" },
			{
				kind: "desc" as const,
				value: `Wraps spaces and tabs between tokens, one span per character.`,
			},
		],
		[
			{ kind: "name" as const, value: "indent_guides" },
			{ kind: "type" as const, value: "boolean | &#123; size?: number &#125;" },
			{ kind: "def" as const, value: "false" },
			{
				kind: "desc" as const,
				value: `Splits leading indentation into <code>&lt;span class="indent"&gt;</code> levels. Default size 2.`,
			},
		],
		[
			{ kind: "name" as const, value: "escape" },
			{ kind: "type" as const, value: "Record&lt;string, string&gt;" },
			{ kind: "def" as const, value: "—" },
			{
				kind: "desc" as const,
				value: `Extra characters to encode wherever text is escaped, each mapped to the text written in its place.`,
			},
		],
		[
			{ kind: "name" as const, value: "range" },
			{ kind: "type" as const, value: "&#123; from?: number; to?: number &#125;" },
			{ kind: "def" as const, value: "all lines" },
			{
				kind: "desc" as const,
				value: `Draws only the lines that start between two offsets, each the start of a line. Line numbers, hooks and overlays read as they do for the whole input, so the lines of consecutive ranges add up to the whole. <code>to_lines</code> returns them without the <code>&lt;pre&gt;</code> and <code>&lt;code&gt;</code> elements.`,
			},
		],
		[
			{ kind: "name" as const, value: "held_tail" },
			{ kind: "type" as const, value: `"plain" | "hide"` },
			{ kind: "def" as const, value: "drawn" },
			{
				kind: "desc" as const,
				value: `What to do with the text after <code>stable_end</code> of an open input, which may still change. <code>"plain"</code> draws it without tokens, <code>"hide"</code> leaves it out. By default it is drawn like the rest.`,
			},
		],
		[
			{ kind: "name" as const, value: "open" },
			{ kind: "type" as const, value: "boolean" },
			{ kind: "def" as const, value: "false" },
			{
				kind: "desc" as const,
				value: `The input is an unfinished prefix, as when a fence is still streaming in. <code>overlays</code> items past the current end are clamped or dropped instead of throwing, and directives that later text could still complete are held back without a report. See <a href="/docs/directives">directives</a>.`,
			},
		],
	];
</script>

<ArticleMain
	pane_path="docs / reference / api"
	title="api reference"
	subtitle="Functions and options exported by language packages and @twinkleplop/core."
>
	<Section id="language" title="language()" num="§ 01">
		<p>Creates a highlight function that takes source code and returns an HTML string.</p>
		<Signature html={language_sig} />
		<CodeBlock fname="language.ts" html={language_example} />
		<p>
			Create the highlighter once and reuse it. The grammar is compiled when the package is
			imported. The factory configures the reclassifier pipeline.
		</p>
	</Section>

	<Section id="tokenize" title="tokenize()" num="§ 02">
		<p>
			Takes the same options as <code>language()</code> and returns a function that produces tokens. Use
			it for a custom renderer.
		</p>
		<Signature html={tokenize_sig} />
		<CodeBlock fname="tokenize.ts" html={tokenize_example} />

		<SubSection id="tokenize-result" title="TokenizeResult">
			<ParamTable
				headers={["field", "type", "", "meaning"]}
				rows={[
					[
						{ kind: "name", value: "tokens" },
						{ kind: "type", value: "Uint32Array" },
						{ kind: "def", value: "always" },
						{ kind: "desc", value: "Flat [type, start, end] triplets." },
					],
					[
						{ kind: "name", value: "token_types" },
						{ kind: "type", value: "string[]" },
						{ kind: "def", value: "always" },
						{ kind: "desc", value: "Index by the type integer to get the name." },
					],
					[
						{ kind: "name", value: "overlays" },
						{ kind: "type", value: "OverlayResult" },
						{ kind: "def", value: "optional" },
						{ kind: "desc", value: "Present only when annotation extraction ran." },
					],
					[
						{ kind: "name", value: "frames" },
						{ kind: "type", value: "FrameTable" },
						{ kind: "def", value: "optional" },
						{ kind: "desc", value: "Present only when a frame_track stage ran." },
					],
					[
						{ kind: "name", value: "stable_end" },
						{ kind: "type", value: "number" },
						{ kind: "def", value: "optional" },
						{
							kind: "desc",
							value:
								"Present only for an open input. The start of the first line that can still change: text before it will not be hidden later and the grammar's tokens ending before it are final. Passes that wait for a closer, such as an embedded template body, can still retype tokens before it.",
						},
					],
				]}
			/>
		</SubSection>
	</Section>

	<Section id="to_html" title="to_html()" num="§ 03">
		<p>
			Renders a token stream. It takes the original source because token positions are offsets into
			it.
		</p>
		<Signature html={to_html_sig} />
		<CodeBlock fname="to-html.ts" html={to_html_example} />

		<SubSection id="to_parts" title="to_parts()">
			<p>
				Renders the same block as <code>to_html</code>, split for a component that takes the
				<code>&lt;pre&gt;</code> attributes as props and the <code>&lt;code&gt;</code> element as
				children. <code>attributes</code> holds <code>class</code> first, then the
				<code>attributes</code> option in order with <code>false</code> values dropped. Values are
				not escaped. <code>true</code> stands for a bare attribute, which some frameworks render as
				<code>="true"</code> on attributes that are not boolean. <code>structure: "inline"</code> has no <code>&lt;pre&gt;</code> and throws a
				<code>TypeError</code>.
			</p>
			<Signature html={to_parts_sig} />
			<CodeBlock fname="to-parts.ts" html={to_parts_example} />
		</SubSection>
	</Section>

	<Section id="language_options" title="LanguageOptions" num="§ 04">
		<p>
			Pass these options to <code>language()</code> or <code>tokenize()</code> when creating a highlighter.
		</p>
		<ParamTable headers={["option", "type", "default", "meaning"]} rows={language_options_rows} />
	</Section>

	<Section id="render_options" title="RenderOptions" num="§ 05">
		<p>
			Pass these options as the second argument to a highlight function, or the third argument to <code
				>to_html</code
			>.
		</p>
		<ParamTable headers={["option", "type", "default", "meaning"]} rows={render_options_rows} />
		<Callout mark="▸" variant="warn">
			<code>class</code> and <code>style</code> are reserved keys in
			<code>attributes</code> and throw a <code>TypeError</code>, as does an invalid attribute name.
			A non-integer <code>line_numbers.start</code> or a non-positive
			<code>indent_guides.size</code>
			throws a
			<code>RangeError</code>. <code>escape</code> throws a <code>TypeError</code> unless it is a
			plain object whose keys are each one UTF-16 code unit (not a lone surrogate, line break, space
			or tab) and whose values are strings.
		</Callout>
	</Section>

	<Section id="core" title="@twinkleplop/core" num="§ 06">
		<p>
			Language packages provide the functions needed for highlighting. Import from core when
			building a custom pipeline or working with tokens directly.
		</p>

		<SubSection id="create_language" title="create_language()">
			<p>Composes a grammar and a reclassifier pipeline into a factory.</p>
			<Signature html={create_language_sig} />
			<CodeBlock fname="compose.ts" html={create_language_example} />
		</SubSection>

		<SubSection id="overlays_fn" title="overlays()">
			<p>
				Builds an <code>OverlayResult</code> from items, optionally merging with an existing one.
			</p>
			<CodeBlock fname="overlays.ts" html={overlays_example} />
		</SubSection>

		<SubSection id="visible_text" title="visible_text()">
			<p>
				Returns the text a render shows, without line numbers. A marker is removed with the
				whitespace around it, leaving one gap inside a line, lines left empty by markers or
				<code>hide</code> ranges are dropped, and <code>hide</code> ranges inside a line become
				spaces. Pass the same render options you pass to
				<code>to_html</code>, because option overlays and the whitespace options change the result.
			</p>
			<Signature html={visible_text_sig} />
			<CodeBlock fname="copy.ts" html={visible_text_example} />
			<Callout mark="▸" variant="warn">
				Once a snippet has any overlay, every line loses its trailing whitespace, including a
				<code>\r</code> before the newline, just as the render does. The same code copies with CRLF
				line endings without annotations and LF with them. Set <code>whitespace</code> to keep
				trailing whitespace on lines with nothing hidden at the end.
			</Callout>
			<Signature html={visible_text_map_sig} />
			<p>
				<code>visible_text_map()</code> also returns <code>segments</code>, a
				<code>Uint32Array</code> of <code>[source_start, source_end, text_start]</code> triples, one
				for each run copied unchanged from the source. Use it to find where a source range lands in
				the visible text. A verbatim range always falls inside one segment, and spaces that replace
				hidden bytes are not part of any segment.
			</p>
		</SubSection>

		<SubSection id="subpaths" title="subpath exports">
			<ParamTable
				headers={["subpath", "exports"]}
				rows={[
					[
						{ kind: "name", value: "@twinkleplop/core" },
						{
							kind: "desc",
							value: `<code>tokenize</code>, <code>to_html</code>, <code>to_parts</code>, <code>to_lines</code>, <code>create_language</code>, <code>reclassify</code>, <code>overlays</code>, <code>visible_text</code>, the DSL, the reclassifier helpers, and all types.`,
						},
					],
					[
						{ kind: "name", value: "@twinkleplop/core/debug" },
						{ kind: "desc", value: `The same exports, with debugging support enabled.` },
					],
					[
						{ kind: "name", value: "@twinkleplop/core/compile" },
						{
							kind: "desc",
							value: `<code>compile</code>, <code>define_grammar</code>, <code>verify</code>, and the character-class symbols.`,
						},
					],
					[
						{ kind: "name", value: "@twinkleplop/core/tokens" },
						{ kind: "desc", value: `The standard token names.` },
					],
					[
						{ kind: "name", value: "@twinkleplop/core/introspector" },
						{ kind: "desc", value: `<code>TokenizerIntrospector</code>.` },
					],
					[
						{ kind: "name", value: "@twinkleplop/core/grammar-mapper" },
						{
							kind: "desc",
							value: `<code>GrammarMapper</code>, <code>create_grammar_mapper</code>.`,
						},
					],
					[
						{ kind: "name", value: "@twinkleplop/core/types" },
						{ kind: "desc", value: `Type definitions.` },
					],
				]}
			/>
		</SubSection>
	</Section>
</ArticleMain>
