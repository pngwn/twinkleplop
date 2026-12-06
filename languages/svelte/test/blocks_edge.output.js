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
		"end": 235,
		"match": "<!-- close the head. this holds only for a head with no nested `{`, no `${` "
	},
	{
		"type": "comment",
		"start": 235,
		"end": 238,
		"match": "-->"
	},
	{
		"type": "comment",
		"start": 239,
		"end": 310,
		"match": "<!-- hole and no `/` after a `}`, a `)`, a `>` after a value, or `of`. "
	},
	{
		"type": "comment",
		"start": 310,
		"end": 313,
		"match": "-->"
	},
	{
		"type": "comment",
		"start": 315,
		"end": 374,
		"match": "<!-- 1. regex literal containing `}` inside an `#if` head. "
	},
	{
		"type": "comment",
		"start": 374,
		"end": 377,
		"match": "-->"
	},
	{
		"type": "expression",
		"start": 378,
		"end": 379,
		"match": "{"
	},
	{
		"type": "punctuation",
		"start": 379,
		"end": 380,
		"match": "#"
	},
	{
		"type": "svelte_block",
		"start": 380,
		"end": 382,
		"match": "if"
	},
	{
		"type": "raw_svelte_expression",
		"start": 382,
		"end": 394,
		"match": " /}/.test(s)"
	},
	{
		"type": "expression",
		"start": 394,
		"end": 395,
		"match": "}"
	},
	{
		"type": "punctuation",
		"start": 397,
		"end": 398,
		"match": "<"
	},
	{
		"type": "tag_name",
		"start": 398,
		"end": 399,
		"match": "p"
	},
	{
		"type": "punctuation",
		"start": 399,
		"end": 400,
		"match": ">"
	},
	{
		"type": "punctuation",
		"start": 407,
		"end": 409,
		"match": "</"
	},
	{
		"type": "tag_name",
		"start": 409,
		"end": 410,
		"match": "p"
	},
	{
		"type": "punctuation",
		"start": 410,
		"end": 411,
		"match": ">"
	},
	{
		"type": "expression",
		"start": 412,
		"end": 413,
		"match": "{"
	},
	{
		"type": "punctuation",
		"start": 413,
		"end": 414,
		"match": "/"
	},
	{
		"type": "svelte_block",
		"start": 414,
		"end": 416,
		"match": "if"
	},
	{
		"type": "expression",
		"start": 416,
		"end": 417,
		"match": "}"
	},
	{
		"type": "comment",
		"start": 419,
		"end": 464,
		"match": "<!-- 2. the same inside an `#each` iterable. "
	},
	{
		"type": "comment",
		"start": 464,
		"end": 467,
		"match": "-->"
	},
	{
		"type": "expression",
		"start": 468,
		"end": 469,
		"match": "{"
	},
	{
		"type": "punctuation",
		"start": 469,
		"end": 470,
		"match": "#"
	},
	{
		"type": "svelte_block",
		"start": 470,
		"end": 474,
		"match": "each"
	},
	{
		"type": "raw_svelte_expression",
		"start": 474,
		"end": 515,
		"match": " items.filter((x) => /}/.test(x)) as item"
	},
	{
		"type": "expression",
		"start": 515,
		"end": 516,
		"match": "}"
	},
	{
		"type": "punctuation",
		"start": 518,
		"end": 519,
		"match": "<"
	},
	{
		"type": "tag_name",
		"start": 519,
		"end": 521,
		"match": "li"
	},
	{
		"type": "punctuation",
		"start": 521,
		"end": 522,
		"match": ">"
	},
	{
		"type": "expression",
		"start": 522,
		"end": 523,
		"match": "{"
	},
	{
		"type": "raw_svelte_expression",
		"start": 523,
		"end": 527,
		"match": "item"
	},
	{
		"type": "expression",
		"start": 527,
		"end": 528,
		"match": "}"
	},
	{
		"type": "punctuation",
		"start": 528,
		"end": 530,
		"match": "</"
	},
	{
		"type": "tag_name",
		"start": 530,
		"end": 532,
		"match": "li"
	},
	{
		"type": "punctuation",
		"start": 532,
		"end": 533,
		"match": ">"
	},
	{
		"type": "expression",
		"start": 534,
		"end": 535,
		"match": "{"
	},
	{
		"type": "punctuation",
		"start": 535,
		"end": 536,
		"match": "/"
	},
	{
		"type": "svelte_block",
		"start": 536,
		"end": 540,
		"match": "each"
	},
	{
		"type": "expression",
		"start": 540,
		"end": 541,
		"match": "}"
	},
	{
		"type": "comment",
		"start": 543,
		"end": 585,
		"match": "<!-- 3. the same inside an `@const` body. "
	},
	{
		"type": "comment",
		"start": 585,
		"end": 588,
		"match": "-->"
	},
	{
		"type": "expression",
		"start": 589,
		"end": 590,
		"match": "{"
	},
	{
		"type": "punctuation",
		"start": 590,
		"end": 591,
		"match": "@"
	},
	{
		"type": "svelte_block",
		"start": 591,
		"end": 596,
		"match": "const"
	},
	{
		"type": "raw_svelte_expression",
		"start": 596,
		"end": 609,
		"match": " marker = /}/"
	},
	{
		"type": "expression",
		"start": 609,
		"end": 610,
		"match": "}"
	}
];
