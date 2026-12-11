export const test = [
	{
		"type": "comment",
		"start": 0,
		"end": 73,
		"match": "<!-- documented grammar-level limitations. the expression body skips `\"` "
	},
	{
		"type": "comment",
		"start": 73,
		"end": 76,
		"match": "-->"
	},
	{
		"type": "comment",
		"start": 77,
		"end": 151,
		"match": "<!-- and `'` strings, template literals, regex literals and comments, and "
	},
	{
		"type": "comment",
		"start": 151,
		"end": 154,
		"match": "-->"
	},
	{
		"type": "comment",
		"start": 155,
		"end": 229,
		"match": "<!-- nests `{ }` and `${ }`. from a `/` after a `)`, a `>` after a value, "
	},
	{
		"type": "comment",
		"start": 229,
		"end": 232,
		"match": "-->"
	},
	{
		"type": "comment",
		"start": 233,
		"end": 307,
		"match": "<!-- or `of` to the `}` that closes its `{ }` or `${ }`, it tracks nested "
	},
	{
		"type": "comment",
		"start": 307,
		"end": 310,
		"match": "-->"
	},
	{
		"type": "comment",
		"start": 311,
		"end": 381,
		"match": "<!-- `{...}` by counting and reads a backtick or regex as plain text. "
	},
	{
		"type": "comment",
		"start": 381,
		"end": 384,
		"match": "-->"
	},
	{
		"type": "comment",
		"start": 386,
		"end": 460,
		"match": "<!-- 1. a regex whose first `/` sits immediately after `{` is read as the "
	},
	{
		"type": "comment",
		"start": 460,
		"end": 463,
		"match": "-->"
	},
	{
		"type": "comment",
		"start": 464,
		"end": 526,
		"match": "<!-- close-block sigil (shared with `{/if}`, `{/each}`, etc). "
	},
	{
		"type": "comment",
		"start": 526,
		"end": 529,
		"match": "-->"
	},
	{
		"type": "punctuation",
		"start": 530,
		"end": 531,
		"match": "<"
	},
	{
		"type": "tag_name",
		"start": 531,
		"end": 532,
		"match": "p"
	},
	{
		"type": "punctuation",
		"start": 532,
		"end": 533,
		"match": ">"
	},
	{
		"type": "expression",
		"start": 533,
		"end": 534,
		"match": "{"
	},
	{
		"type": "punctuation",
		"start": 534,
		"end": 535,
		"match": "/"
	},
	{
		"type": "raw_svelte_expression",
		"start": 535,
		"end": 546,
		"match": "ab/.test(s)"
	},
	{
		"type": "expression",
		"start": 546,
		"end": 547,
		"match": "}"
	},
	{
		"type": "punctuation",
		"start": 547,
		"end": 549,
		"match": "</"
	},
	{
		"type": "tag_name",
		"start": 549,
		"end": 550,
		"match": "p"
	},
	{
		"type": "punctuation",
		"start": 550,
		"end": 551,
		"match": ">"
	},
	{
		"type": "comment",
		"start": 553,
		"end": 628,
		"match": "<!-- 2. a regex literal containing `}` does not close the expression early "
	},
	{
		"type": "comment",
		"start": 628,
		"end": 631,
		"match": "-->"
	},
	{
		"type": "comment",
		"start": 632,
		"end": 683,
		"match": "<!-- when the `/` is not at the start of the body. "
	},
	{
		"type": "comment",
		"start": 683,
		"end": 686,
		"match": "-->"
	},
	{
		"type": "punctuation",
		"start": 687,
		"end": 688,
		"match": "<"
	},
	{
		"type": "tag_name",
		"start": 688,
		"end": 689,
		"match": "p"
	},
	{
		"type": "punctuation",
		"start": 689,
		"end": 690,
		"match": ">"
	},
	{
		"type": "expression",
		"start": 690,
		"end": 691,
		"match": "{"
	},
	{
		"type": "raw_svelte_expression",
		"start": 691,
		"end": 703,
		"match": "x.match(/}/)"
	},
	{
		"type": "expression",
		"start": 703,
		"end": 704,
		"match": "}"
	},
	{
		"type": "punctuation",
		"start": 704,
		"end": 706,
		"match": "</"
	},
	{
		"type": "tag_name",
		"start": 706,
		"end": 707,
		"match": "p"
	},
	{
		"type": "punctuation",
		"start": 707,
		"end": 708,
		"match": ">"
	}
];
