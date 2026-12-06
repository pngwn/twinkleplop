<script lang="ts">
	import ArticleMain from "$lib/docs/components/ArticleMain.svelte";
	import Section from "$lib/docs/components/Section.svelte";
	import CodeBlock from "$lib/docs/components/CodeBlock.svelte";
	import ParamTable from "$lib/docs/components/ParamTable.svelte";
	import Callout from "$lib/docs/components/Callout.svelte";
	import { twoslash, bash } from "$lib/docs/snippets";

	const install = bash`pnpm add @twinkleplop/typescript`;

	const usage = twoslash`import { language } from "@twinkleplop/typescript";

const ts = language();`;

	const markdown_usage = twoslash`import { language } from "@twinkleplop/markdown";
import { tokenize as js } from "@twinkleplop/javascript";
import { tokenize as yaml } from "@twinkleplop/yaml";

const javascript = js();
const md = language({
  languages: { js: javascript, javascript },
  front_matter: yaml(),
});`;

	type row = { name: string; notes: string };

	const languages: row[] = [
		{ name: "bash", notes: "Variables, expansions, here-docs, builtins." },
		{ name: "c", notes: "C23 syntax with selectable type, constant, function, parameter and member highlighting. The explore lab maps c and h fences to C." },
		{ name: "cpp", notes: "C++23 syntax including raw strings, with selectable types, constants, functions, parameters, members and namespaces. Use cpp, c++ or cc fences for C++ headers." },
		{ name: "css", notes: "Selectors, at-rules, custom properties, units. Probe-based selector disambiguation." },
		{ name: "diff", notes: "Unified, context and normal diff, plus git metadata. Combined diff at a basic level." },
		{ name: "diff-basic", notes: "Minimal line-level overlay: +/- prefixes, ! changed, @@ hunk headers. Built to compose with another grammar, so file and git headers are deliberately omitted." },
		{ name: "dockerfile", notes: "Dockerfile, Dockerfile.* and *.dockerfile; dockerfile and docker fences. Instructions, build options, directives, JSON forms and variable expansion. Heredoc bodies are not tracked." },
		{ name: "dotenv", notes: ".env files as read by dotenv, godotenv and Docker Compose: export prefixes, quoted values, $VAR and ${VAR:-default} interpolation, $( ) commands. Whole-value numbers and booleans promoted." },
		{ name: "go", notes: "Predeclared types and builtins at lex time; UPPER_SNAKE constants promoted after." },
		{ name: "graphql", notes: "GraphQL executable documents and schemas (.graphql, .gql; fences graphql and gql): contextual keywords, fragments, directives, nested values and types, block strings and descriptions." },
		{ name: "html", notes: "Embeds css and javascript in style and script elements." },
		{ name: "http", notes: "Raw HTTP/1.x messages and REST Client / JetBrains request files: headers, {{variables}}, ### separators. Embeds json and html bodies, javascript scripts and bash curl requests." },
		{ name: "ini", notes: "One reading across php.ini, configparser, git config, systemd, .desktop and .editorconfig: inline comments, quoted git subsections, glob headers, indented continuation lines." },
		{ name: "javascript", notes: "Regex-vs-division disambiguation, template literals, tagged-template embedding of html and css." },
		{ name: "json", notes: "RFC 8259. No JSON5 extensions: no comments, trailing commas or single quotes." },
		{ name: "jsonc", notes: "JSON with Comments: json plus // and /* */ comments, as in tsconfig and VS Code settings. Object keys promoted to property." },
		{ name: "markdown", notes: "CommonMark constructs, front matter, fenced code containers. Embeds the languages you pass in fences and front matter." },
		{ name: "mdsvex", notes: "mdsvex@next documents (.svx, .pfm): Penguin-Flavoured Markdown with Svelte tags, blocks and expressions, directives and footnotes. Embeds yaml front matter, javascript and css, and the fence languages you pass in." },
		{ name: "powershell", notes: "Scripts, modules and data files: variables, nested interpolation, here-strings, types, attributes and PowerShell 7 operators." },
		{ name: "python", notes: "F-strings, soft keywords, decorators." },
		{ name: "rust", notes: "Lifetimes, attributes, generics disambiguation, macros." },
		{ name: "sass", notes: "Sass indented syntax (.sass; fence sass): indentation nesting, `=` and `+` mixin shorthands, comments that go on over indented lines, every Sass at-rule, interpolation and maps over lines. Tells declarations from nested rules as dart-sass does." },
		{ name: "scss", notes: "SCSS (.scss; fence scss): nesting, the parent selector, variables, interpolation, maps, module members and every Sass at-rule. Tells declarations from nested rules as dart-sass does." },
		{ name: "shellsession", notes: "Terminal transcripts: prompts, prefixes and output. Embeds bash, joining continuation lines into one command." },
		{ name: "sql", notes: "Case-insensitive keywords resolved in the reclassifier." },
		{ name: "svelte", notes: "Blocks, directives and expressions. Embeds css and javascript." },
		{ name: "toml", notes: "Tables, array tables, datetimes." },
		{ name: "tsx", notes: "TypeScript plus JSX. Reuses the typescript pipeline." },
		{ name: "typescript", notes: "JavaScript plus types, interfaces, enums and generics." },
		{ name: "whitespace", notes: "Grammar only. Exports no language or tokenize factory." },
		{ name: "yaml", notes: "Block and flow collections, anchors, aliases, scalars." },
	];

	const rows = languages.map((l) => [
		{ kind: "name" as const, value: `@twinkleplop/${l.name}` },
		{ kind: "desc" as const, value: l.notes },
	]);
</script>

<ArticleMain
	pane_path="docs / reference / languages"
	title="language reference"
	subtitle="Supported languages and their packages."
>
	<p>
		Install and import each language package separately. See <a href="/docs/languages">languages</a> for
		usage and exports.
	</p>
	<CodeBlock fname="terminal" html={install} />
	<CodeBlock fname="usage.ts" html={usage} />

	<Section id="list" title="packages" num="§ 01">
		<ParamTable headers={["package", "notes"]} {rows} />
		<Callout mark="▸">
			Grammars highlight invalid source code too. They do not validate language syntax.
		</Callout>
	</Section>

	<Section id="embedding" title="embedded languages" num="§ 02">
		<p>Embedded languages are installed as dependencies of the parent language package.</p>
		<ParamTable
			headers={["host", "embeds", "where"]}
			rows={[
				[
					{ kind: "name", value: "html" },
					{ kind: "type", value: "css, javascript" },
					{
						kind: "desc",
						value: `<code>&lt;style&gt;</code> and <code>&lt;script&gt;</code> elements`,
					},
				],
				[
					{ kind: "name", value: "svelte" },
					{ kind: "type", value: "css, javascript" },
					{ kind: "desc", value: `style and script blocks, and expressions` },
				],
				[
					{ kind: "name", value: "http" },
					{ kind: "type", value: "json, html, javascript, bash" },
					{
						kind: "desc",
						value: `request and response bodies, <code>{% %}</code> scripts and <code>curl</code> requests`,
					},
				],
				[
					{ kind: "name", value: "shellsession" },
					{ kind: "type", value: "bash" },
					{ kind: "desc", value: `commands after the prompt, with continuation lines joined` },
				],
				[
					{ kind: "name", value: "javascript" },
					{ kind: "type", value: "html, css" },
					{ kind: "desc", value: `tagged templates, with interpolation holes preserved` },
				],
				[
					{ kind: "name", value: "typescript" },
					{ kind: "type", value: "javascript" },
					{ kind: "desc", value: `inherits the pipeline and adds type-position passes` },
				],
				[
					{ kind: "name", value: "tsx" },
					{ kind: "type", value: "typescript" },
					{ kind: "desc", value: `reuses the typescript pipeline verbatim` },
				],
				[
					{ kind: "name", value: "markdown" },
					{ kind: "type", value: "the languages you pass" },
					{ kind: "desc", value: `fenced code blocks and front matter` },
				],
			]}
		/>
		<p>
			Markdown depends on no language. Pass the tokenizers it should use, keyed by the fence's
			language, and one for front matter:
		</p>
		<CodeBlock fname="markdown.ts" html={markdown_usage} />
		<p>
			Embedded languages are highlighted at every
			<a href="/docs/fidelity">fidelity</a> setting.
		</p>
	</Section>

	<Section id="missing" title="requesting a language" num="§ 03">
		<p>
			Check the
			<a href="https://github.com/pngwn/twinkleplop/issues">GitHub issues</a> for planned languages,
			or
			<a href="https://github.com/pngwn/twinkleplop/issues/new">open one</a> if yours is not listed.
			To write a grammar yourself, see
			<a href="/docs/grammar">grammars</a>.
		</p>
	</Section>
</ArticleMain>
