export const test = [
	{
		"type": "comment",
		"start": 0,
		"end": 76,
		"match": "<!-- block heads are read as `{expression}` is: strings, template literals, "
	},
	{
		"type": "comment",
		"start": 76,
		"end": 79,
		"match": "-->"
	},
	{
		"type": "comment",
		"start": 80,
		"end": 155,
		"match": "<!-- regex literals and comments are skipped, so a `}` in a regex does not "
	},
	{
		"type": "comment",
		"start": 155,
		"end": 158,
		"match": "-->"
	},
	{
		"type": "comment",
		"start": 159,
		"end": 233,
		"match": "<!-- close the head, and `{ }` and `${ }` nest. from a `/` after a `)`, a "
	},
	{
		"type": "comment",
		"start": 233,
		"end": 236,
		"match": "-->"
	},
	{
		"type": "comment",
		"start": 237,
		"end": 311,
		"match": "<!-- `>` after a value, or `of`, the rest of its `{ }` is read as before. "
	},
	{
		"type": "comment",
		"start": 311,
		"end": 314,
		"match": "-->"
	},
	{
		"type": "comment",
		"start": 316,
		"end": 375,
		"match": "<!-- 1. regex literal containing `}` inside an `#if` head. "
	},
	{
		"type": "comment",
		"start": 375,
		"end": 378,
		"match": "-->"
	},
	{
		"type": "expression",
		"start": 379,
		"end": 380,
		"match": "{"
	},
	{
		"type": "punctuation",
		"start": 380,
		"end": 381,
		"match": "#"
	},
	{
		"type": "svelte_block",
		"start": 381,
		"end": 383,
		"match": "if"
	},
	{
		"type": "raw_svelte_expression",
		"start": 383,
		"end": 395,
		"match": " /}/.test(s)"
	},
	{
		"type": "expression",
		"start": 395,
		"end": 396,
		"match": "}"
	},
	{
		"type": "punctuation",
		"start": 398,
		"end": 399,
		"match": "<"
	},
	{
		"type": "tag_name",
		"start": 399,
		"end": 400,
		"match": "p"
	},
	{
		"type": "punctuation",
		"start": 400,
		"end": 401,
		"match": ">"
	},
	{
		"type": "punctuation",
		"start": 408,
		"end": 410,
		"match": "</"
	},
	{
		"type": "tag_name",
		"start": 410,
		"end": 411,
		"match": "p"
	},
	{
		"type": "punctuation",
		"start": 411,
		"end": 412,
		"match": ">"
	},
	{
		"type": "expression",
		"start": 413,
		"end": 414,
		"match": "{"
	},
	{
		"type": "punctuation",
		"start": 414,
		"end": 415,
		"match": "/"
	},
	{
		"type": "svelte_block",
		"start": 415,
		"end": 417,
		"match": "if"
	},
	{
		"type": "expression",
		"start": 417,
		"end": 418,
		"match": "}"
	},
	{
		"type": "comment",
		"start": 420,
		"end": 465,
		"match": "<!-- 2. the same inside an `#each` iterable. "
	},
	{
		"type": "comment",
		"start": 465,
		"end": 468,
		"match": "-->"
	},
	{
		"type": "expression",
		"start": 469,
		"end": 470,
		"match": "{"
	},
	{
		"type": "punctuation",
		"start": 470,
		"end": 471,
		"match": "#"
	},
	{
		"type": "svelte_block",
		"start": 471,
		"end": 475,
		"match": "each"
	},
	{
		"type": "raw_svelte_expression",
		"start": 475,
		"end": 516,
		"match": " items.filter((x) => /}/.test(x)) as item"
	},
	{
		"type": "expression",
		"start": 516,
		"end": 517,
		"match": "}"
	},
	{
		"type": "punctuation",
		"start": 519,
		"end": 520,
		"match": "<"
	},
	{
		"type": "tag_name",
		"start": 520,
		"end": 522,
		"match": "li"
	},
	{
		"type": "punctuation",
		"start": 522,
		"end": 523,
		"match": ">"
	},
	{
		"type": "expression",
		"start": 523,
		"end": 524,
		"match": "{"
	},
	{
		"type": "raw_svelte_expression",
		"start": 524,
		"end": 528,
		"match": "item"
	},
	{
		"type": "expression",
		"start": 528,
		"end": 529,
		"match": "}"
	},
	{
		"type": "punctuation",
		"start": 529,
		"end": 531,
		"match": "</"
	},
	{
		"type": "tag_name",
		"start": 531,
		"end": 533,
		"match": "li"
	},
	{
		"type": "punctuation",
		"start": 533,
		"end": 534,
		"match": ">"
	},
	{
		"type": "expression",
		"start": 535,
		"end": 536,
		"match": "{"
	},
	{
		"type": "punctuation",
		"start": 536,
		"end": 537,
		"match": "/"
	},
	{
		"type": "svelte_block",
		"start": 537,
		"end": 541,
		"match": "each"
	},
	{
		"type": "expression",
		"start": 541,
		"end": 542,
		"match": "}"
	},
	{
		"type": "comment",
		"start": 544,
		"end": 586,
		"match": "<!-- 3. the same inside an `@const` body. "
	},
	{
		"type": "comment",
		"start": 586,
		"end": 589,
		"match": "-->"
	},
	{
		"type": "expression",
		"start": 590,
		"end": 591,
		"match": "{"
	},
	{
		"type": "punctuation",
		"start": 591,
		"end": 592,
		"match": "@"
	},
	{
		"type": "svelte_block",
		"start": 592,
		"end": 597,
		"match": "const"
	},
	{
		"type": "raw_svelte_expression",
		"start": 597,
		"end": 610,
		"match": " marker = /}/"
	},
	{
		"type": "expression",
		"start": 610,
		"end": 611,
		"match": "}"
	}
];
