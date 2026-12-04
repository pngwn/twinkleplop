export const test = [
	{
		"type": "comment",
		"start": 0,
		"end": 75,
		"match": "<!-- block heads share the same brace-tracking as `{expression}`: strings, "
	},
	{
		"type": "comment",
		"start": 75,
		"end": 78,
		"match": "-->"
	},
	{
		"type": "comment",
		"start": 79,
		"end": 150,
		"match": "<!-- `//…\\n` / `/*…*/` comments, regex literals and nested `{...}` are "
	},
	{
		"type": "comment",
		"start": 150,
		"end": 153,
		"match": "-->"
	},
	{
		"type": "comment",
		"start": 154,
		"end": 213,
		"match": "<!-- handled, so a `}` in a regex does not close the head. "
	},
	{
		"type": "comment",
		"start": 213,
		"end": 216,
		"match": "-->"
	},
	{
		"type": "comment",
		"start": 218,
		"end": 277,
		"match": "<!-- 1. regex literal containing `}` inside an `#if` head. "
	},
	{
		"type": "comment",
		"start": 277,
		"end": 280,
		"match": "-->"
	},
	{
		"type": "expression",
		"start": 281,
		"end": 282,
		"match": "{"
	},
	{
		"type": "punctuation",
		"start": 282,
		"end": 283,
		"match": "#"
	},
	{
		"type": "svelte_block",
		"start": 283,
		"end": 285,
		"match": "if"
	},
	{
		"type": "raw_svelte_expression",
		"start": 285,
		"end": 297,
		"match": " /}/.test(s)"
	},
	{
		"type": "expression",
		"start": 297,
		"end": 298,
		"match": "}"
	},
	{
		"type": "punctuation",
		"start": 300,
		"end": 301,
		"match": "<"
	},
	{
		"type": "tag_name",
		"start": 301,
		"end": 302,
		"match": "p"
	},
	{
		"type": "punctuation",
		"start": 302,
		"end": 303,
		"match": ">"
	},
	{
		"type": "punctuation",
		"start": 310,
		"end": 312,
		"match": "</"
	},
	{
		"type": "tag_name",
		"start": 312,
		"end": 313,
		"match": "p"
	},
	{
		"type": "punctuation",
		"start": 313,
		"end": 314,
		"match": ">"
	},
	{
		"type": "expression",
		"start": 315,
		"end": 316,
		"match": "{"
	},
	{
		"type": "punctuation",
		"start": 316,
		"end": 317,
		"match": "/"
	},
	{
		"type": "svelte_block",
		"start": 317,
		"end": 319,
		"match": "if"
	},
	{
		"type": "expression",
		"start": 319,
		"end": 320,
		"match": "}"
	},
	{
		"type": "comment",
		"start": 322,
		"end": 367,
		"match": "<!-- 2. the same inside an `#each` iterable. "
	},
	{
		"type": "comment",
		"start": 367,
		"end": 370,
		"match": "-->"
	},
	{
		"type": "expression",
		"start": 371,
		"end": 372,
		"match": "{"
	},
	{
		"type": "punctuation",
		"start": 372,
		"end": 373,
		"match": "#"
	},
	{
		"type": "svelte_block",
		"start": 373,
		"end": 377,
		"match": "each"
	},
	{
		"type": "raw_svelte_expression",
		"start": 377,
		"end": 418,
		"match": " items.filter((x) => /}/.test(x)) as item"
	},
	{
		"type": "expression",
		"start": 418,
		"end": 419,
		"match": "}"
	},
	{
		"type": "punctuation",
		"start": 421,
		"end": 422,
		"match": "<"
	},
	{
		"type": "tag_name",
		"start": 422,
		"end": 424,
		"match": "li"
	},
	{
		"type": "punctuation",
		"start": 424,
		"end": 425,
		"match": ">"
	},
	{
		"type": "expression",
		"start": 425,
		"end": 426,
		"match": "{"
	},
	{
		"type": "raw_svelte_expression",
		"start": 426,
		"end": 430,
		"match": "item"
	},
	{
		"type": "expression",
		"start": 430,
		"end": 431,
		"match": "}"
	},
	{
		"type": "punctuation",
		"start": 431,
		"end": 433,
		"match": "</"
	},
	{
		"type": "tag_name",
		"start": 433,
		"end": 435,
		"match": "li"
	},
	{
		"type": "punctuation",
		"start": 435,
		"end": 436,
		"match": ">"
	},
	{
		"type": "expression",
		"start": 437,
		"end": 438,
		"match": "{"
	},
	{
		"type": "punctuation",
		"start": 438,
		"end": 439,
		"match": "/"
	},
	{
		"type": "svelte_block",
		"start": 439,
		"end": 443,
		"match": "each"
	},
	{
		"type": "expression",
		"start": 443,
		"end": 444,
		"match": "}"
	},
	{
		"type": "comment",
		"start": 446,
		"end": 488,
		"match": "<!-- 3. the same inside an `@const` body. "
	},
	{
		"type": "comment",
		"start": 488,
		"end": 491,
		"match": "-->"
	},
	{
		"type": "expression",
		"start": 492,
		"end": 493,
		"match": "{"
	},
	{
		"type": "punctuation",
		"start": 493,
		"end": 494,
		"match": "@"
	},
	{
		"type": "svelte_block",
		"start": 494,
		"end": 499,
		"match": "const"
	},
	{
		"type": "raw_svelte_expression",
		"start": 499,
		"end": 512,
		"match": " marker = /}/"
	},
	{
		"type": "expression",
		"start": 512,
		"end": 513,
		"match": "}"
	}
];
