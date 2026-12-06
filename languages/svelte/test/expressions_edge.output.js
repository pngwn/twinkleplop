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
		"match": "<!-- and `'` strings, template literals, regex literals and comments only "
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
		"end": 230,
		"match": "<!-- for an expression with no nested `{`, no `${` hole and no `/` after a "
	},
	{
		"type": "comment",
		"start": 230,
		"end": 233,
		"match": "-->"
	},
	{
		"type": "comment",
		"start": 234,
		"end": 309,
		"match": "<!-- `}`, a `)`, a `>` after a value, or `of`. any other expression tracks "
	},
	{
		"type": "comment",
		"start": 309,
		"end": 312,
		"match": "-->"
	},
	{
		"type": "comment",
		"start": 313,
		"end": 390,
		"match": "<!-- nested `{...}` by counting and reads a backtick or regex as plain text. "
	},
	{
		"type": "comment",
		"start": 390,
		"end": 393,
		"match": "-->"
	},
	{
		"type": "comment",
		"start": 395,
		"end": 469,
		"match": "<!-- 1. a regex whose first `/` sits immediately after `{` is read as the "
	},
	{
		"type": "comment",
		"start": 469,
		"end": 472,
		"match": "-->"
	},
	{
		"type": "comment",
		"start": 473,
		"end": 535,
		"match": "<!-- close-block sigil (shared with `{/if}`, `{/each}`, etc). "
	},
	{
		"type": "comment",
		"start": 535,
		"end": 538,
		"match": "-->"
	},
	{
		"type": "punctuation",
		"start": 539,
		"end": 540,
		"match": "<"
	},
	{
		"type": "tag_name",
		"start": 540,
		"end": 541,
		"match": "p"
	},
	{
		"type": "punctuation",
		"start": 541,
		"end": 542,
		"match": ">"
	},
	{
		"type": "expression",
		"start": 542,
		"end": 543,
		"match": "{"
	},
	{
		"type": "punctuation",
		"start": 543,
		"end": 544,
		"match": "/"
	},
	{
		"type": "raw_svelte_expression",
		"start": 544,
		"end": 555,
		"match": "ab/.test(s)"
	},
	{
		"type": "expression",
		"start": 555,
		"end": 556,
		"match": "}"
	},
	{
		"type": "punctuation",
		"start": 556,
		"end": 558,
		"match": "</"
	},
	{
		"type": "tag_name",
		"start": 558,
		"end": 559,
		"match": "p"
	},
	{
		"type": "punctuation",
		"start": 559,
		"end": 560,
		"match": ">"
	},
	{
		"type": "comment",
		"start": 562,
		"end": 637,
		"match": "<!-- 2. a regex literal containing `}` does not close the expression early "
	},
	{
		"type": "comment",
		"start": 637,
		"end": 640,
		"match": "-->"
	},
	{
		"type": "comment",
		"start": 641,
		"end": 692,
		"match": "<!-- when the `/` is not at the start of the body. "
	},
	{
		"type": "comment",
		"start": 692,
		"end": 695,
		"match": "-->"
	},
	{
		"type": "punctuation",
		"start": 696,
		"end": 697,
		"match": "<"
	},
	{
		"type": "tag_name",
		"start": 697,
		"end": 698,
		"match": "p"
	},
	{
		"type": "punctuation",
		"start": 698,
		"end": 699,
		"match": ">"
	},
	{
		"type": "expression",
		"start": 699,
		"end": 700,
		"match": "{"
	},
	{
		"type": "raw_svelte_expression",
		"start": 700,
		"end": 712,
		"match": "x.match(/}/)"
	},
	{
		"type": "expression",
		"start": 712,
		"end": 713,
		"match": "}"
	},
	{
		"type": "punctuation",
		"start": 713,
		"end": 715,
		"match": "</"
	},
	{
		"type": "tag_name",
		"start": 715,
		"end": 716,
		"match": "p"
	},
	{
		"type": "punctuation",
		"start": 716,
		"end": 717,
		"match": ">"
	}
];
