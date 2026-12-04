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
		"end": 153,
		"match": "<!-- and `'` strings, regex literals plus `//…\\n` and `/*…*/` comments, and "
	},
	{
		"type": "comment",
		"start": 153,
		"end": 156,
		"match": "-->"
	},
	{
		"type": "comment",
		"start": 157,
		"end": 204,
		"match": "<!-- tracks nested `{...}` via brace counting. "
	},
	{
		"type": "comment",
		"start": 204,
		"end": 207,
		"match": "-->"
	},
	{
		"type": "comment",
		"start": 209,
		"end": 283,
		"match": "<!-- 1. a regex whose first `/` sits immediately after `{` is read as the "
	},
	{
		"type": "comment",
		"start": 283,
		"end": 286,
		"match": "-->"
	},
	{
		"type": "comment",
		"start": 287,
		"end": 349,
		"match": "<!-- close-block sigil (shared with `{/if}`, `{/each}`, etc). "
	},
	{
		"type": "comment",
		"start": 349,
		"end": 352,
		"match": "-->"
	},
	{
		"type": "punctuation",
		"start": 353,
		"end": 354,
		"match": "<"
	},
	{
		"type": "tag_name",
		"start": 354,
		"end": 355,
		"match": "p"
	},
	{
		"type": "punctuation",
		"start": 355,
		"end": 356,
		"match": ">"
	},
	{
		"type": "expression",
		"start": 356,
		"end": 357,
		"match": "{"
	},
	{
		"type": "punctuation",
		"start": 357,
		"end": 358,
		"match": "/"
	},
	{
		"type": "raw_svelte_expression",
		"start": 358,
		"end": 369,
		"match": "ab/.test(s)"
	},
	{
		"type": "expression",
		"start": 369,
		"end": 370,
		"match": "}"
	},
	{
		"type": "punctuation",
		"start": 370,
		"end": 372,
		"match": "</"
	},
	{
		"type": "tag_name",
		"start": 372,
		"end": 373,
		"match": "p"
	},
	{
		"type": "punctuation",
		"start": 373,
		"end": 374,
		"match": ">"
	},
	{
		"type": "comment",
		"start": 376,
		"end": 451,
		"match": "<!-- 2. a regex literal containing `}` does not close the expression early "
	},
	{
		"type": "comment",
		"start": 451,
		"end": 454,
		"match": "-->"
	},
	{
		"type": "comment",
		"start": 455,
		"end": 506,
		"match": "<!-- when the `/` is not at the start of the body. "
	},
	{
		"type": "comment",
		"start": 506,
		"end": 509,
		"match": "-->"
	},
	{
		"type": "punctuation",
		"start": 510,
		"end": 511,
		"match": "<"
	},
	{
		"type": "tag_name",
		"start": 511,
		"end": 512,
		"match": "p"
	},
	{
		"type": "punctuation",
		"start": 512,
		"end": 513,
		"match": ">"
	},
	{
		"type": "expression",
		"start": 513,
		"end": 514,
		"match": "{"
	},
	{
		"type": "raw_svelte_expression",
		"start": 514,
		"end": 526,
		"match": "x.match(/}/)"
	},
	{
		"type": "expression",
		"start": 526,
		"end": 527,
		"match": "}"
	},
	{
		"type": "punctuation",
		"start": 527,
		"end": 529,
		"match": "</"
	},
	{
		"type": "tag_name",
		"start": 529,
		"end": 530,
		"match": "p"
	},
	{
		"type": "punctuation",
		"start": 530,
		"end": 531,
		"match": ">"
	}
];
