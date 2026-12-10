export const test = [
	{
		"type": "punctuation",
		"start": 0,
		"end": 1,
		"match": "<"
	},
	{
		"type": "tag_name",
		"start": 1,
		"end": 7,
		"match": "script"
	},
	{
		"type": "punctuation",
		"start": 7,
		"end": 8,
		"match": ">"
	},
	{
		"type": "raw_script",
		"start": 8,
		"end": 141,
		"match": "\n  const button = document.querySelector<HTMLButtonElement>(\"button\");\n  button?.addEventListener(\"click\", () => console.log(\"hi\"));\n"
	},
	{
		"type": "punctuation",
		"start": 141,
		"end": 143,
		"match": "</"
	},
	{
		"type": "tag_name",
		"start": 143,
		"end": 149,
		"match": "script"
	},
	{
		"type": "punctuation",
		"start": 149,
		"end": 150,
		"match": ">"
	},
	{
		"type": "punctuation",
		"start": 151,
		"end": 152,
		"match": "<"
	},
	{
		"type": "tag_name",
		"start": 152,
		"end": 158,
		"match": "script"
	},
	{
		"type": "attr_name",
		"start": 159,
		"end": 161,
		"match": "is"
	},
	{
		"type": "punctuation",
		"start": 161,
		"end": 162,
		"match": ":"
	},
	{
		"type": "attr_name",
		"start": 162,
		"end": 168,
		"match": "inline"
	},
	{
		"type": "attr_name",
		"start": 169,
		"end": 172,
		"match": "src"
	},
	{
		"type": "operator",
		"start": 172,
		"end": 173,
		"match": "="
	},
	{
		"type": "string",
		"start": 173,
		"end": 188,
		"match": "\"/analytics.js\""
	},
	{
		"type": "punctuation",
		"start": 188,
		"end": 189,
		"match": ">"
	},
	{
		"type": "punctuation",
		"start": 189,
		"end": 191,
		"match": "</"
	},
	{
		"type": "tag_name",
		"start": 191,
		"end": 197,
		"match": "script"
	},
	{
		"type": "punctuation",
		"start": 197,
		"end": 198,
		"match": ">"
	},
	{
		"type": "punctuation",
		"start": 199,
		"end": 200,
		"match": "<"
	},
	{
		"type": "tag_name",
		"start": 200,
		"end": 206,
		"match": "script"
	},
	{
		"type": "attr_name",
		"start": 207,
		"end": 211,
		"match": "type"
	},
	{
		"type": "operator",
		"start": 211,
		"end": 212,
		"match": "="
	},
	{
		"type": "string",
		"start": 212,
		"end": 233,
		"match": "\"application/ld+json\""
	},
	{
		"type": "punctuation",
		"start": 233,
		"end": 234,
		"match": ">"
	},
	{
		"type": "raw_script",
		"start": 234,
		"end": 267,
		"match": "{ \"@type\": \"Thing\", \"name\": \"x\" }"
	},
	{
		"type": "punctuation",
		"start": 267,
		"end": 269,
		"match": "</"
	},
	{
		"type": "tag_name",
		"start": 269,
		"end": 275,
		"match": "script"
	},
	{
		"type": "punctuation",
		"start": 275,
		"end": 276,
		"match": ">"
	},
	{
		"type": "punctuation",
		"start": 277,
		"end": 278,
		"match": "<"
	},
	{
		"type": "tag_name",
		"start": 278,
		"end": 283,
		"match": "style"
	},
	{
		"type": "attr_name",
		"start": 284,
		"end": 288,
		"match": "lang"
	},
	{
		"type": "operator",
		"start": 288,
		"end": 289,
		"match": "="
	},
	{
		"type": "string",
		"start": 289,
		"end": 295,
		"match": "\"scss\""
	},
	{
		"type": "punctuation",
		"start": 295,
		"end": 296,
		"match": ">"
	},
	{
		"type": "raw_style",
		"start": 296,
		"end": 325,
		"match": "\n  .a { .b { color: red; } }\n"
	},
	{
		"type": "punctuation",
		"start": 325,
		"end": 327,
		"match": "</"
	},
	{
		"type": "tag_name",
		"start": 327,
		"end": 332,
		"match": "style"
	},
	{
		"type": "punctuation",
		"start": 332,
		"end": 333,
		"match": ">"
	},
	{
		"type": "punctuation",
		"start": 334,
		"end": 335,
		"match": "<"
	},
	{
		"type": "tag_name",
		"start": 335,
		"end": 340,
		"match": "style"
	},
	{
		"type": "attr_name",
		"start": 341,
		"end": 343,
		"match": "is"
	},
	{
		"type": "punctuation",
		"start": 343,
		"end": 344,
		"match": ":"
	},
	{
		"type": "attr_name",
		"start": 344,
		"end": 350,
		"match": "global"
	},
	{
		"type": "punctuation",
		"start": 350,
		"end": 351,
		"match": ">"
	},
	{
		"type": "raw_style",
		"start": 351,
		"end": 374,
		"match": "\n  body { margin: 0; }\n"
	},
	{
		"type": "punctuation",
		"start": 374,
		"end": 376,
		"match": "</"
	},
	{
		"type": "tag_name",
		"start": 376,
		"end": 381,
		"match": "style"
	},
	{
		"type": "punctuation",
		"start": 381,
		"end": 382,
		"match": ">"
	},
	{
		"type": "punctuation",
		"start": 383,
		"end": 384,
		"match": "<"
	},
	{
		"type": "tag_name",
		"start": 384,
		"end": 387,
		"match": "pre"
	},
	{
		"type": "attr_name",
		"start": 388,
		"end": 390,
		"match": "is"
	},
	{
		"type": "punctuation",
		"start": 390,
		"end": 391,
		"match": ":"
	},
	{
		"type": "attr_name",
		"start": 391,
		"end": 394,
		"match": "raw"
	},
	{
		"type": "punctuation",
		"start": 394,
		"end": 395,
		"match": ">"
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
		"end": 436,
		"match": "pre"
	},
	{
		"type": "punctuation",
		"start": 436,
		"end": 437,
		"match": ">"
	},
	{
		"type": "punctuation",
		"start": 438,
		"end": 439,
		"match": "<"
	},
	{
		"type": "tag_name",
		"start": 439,
		"end": 447,
		"match": "textarea"
	},
	{
		"type": "punctuation",
		"start": 447,
		"end": 448,
		"match": ">"
	},
	{
		"type": "expression",
		"start": 448,
		"end": 449,
		"match": "{"
	},
	{
		"type": "raw_astro_expression",
		"start": 449,
		"end": 454,
		"match": "value"
	},
	{
		"type": "expression",
		"start": 454,
		"end": 455,
		"match": "}"
	},
	{
		"type": "punctuation",
		"start": 467,
		"end": 469,
		"match": "</"
	},
	{
		"type": "tag_name",
		"start": 469,
		"end": 477,
		"match": "textarea"
	},
	{
		"type": "punctuation",
		"start": 477,
		"end": 478,
		"match": ">"
	},
	{
		"type": "punctuation",
		"start": 479,
		"end": 480,
		"match": "<"
	},
	{
		"type": "tag_name",
		"start": 480,
		"end": 485,
		"match": "title"
	},
	{
		"type": "punctuation",
		"start": 485,
		"end": 486,
		"match": ">"
	},
	{
		"type": "expression",
		"start": 491,
		"end": 492,
		"match": "{"
	},
	{
		"type": "raw_astro_expression",
		"start": 492,
		"end": 497,
		"match": "title"
	},
	{
		"type": "expression",
		"start": 497,
		"end": 498,
		"match": "}"
	},
	{
		"type": "punctuation",
		"start": 498,
		"end": 500,
		"match": "</"
	},
	{
		"type": "tag_name",
		"start": 500,
		"end": 505,
		"match": "title"
	},
	{
		"type": "punctuation",
		"start": 505,
		"end": 506,
		"match": ">"
	}
];
