export const test = [
	{
		"type": "comment",
		"start": 0,
		"end": 33,
		"match": "<!-- a comment before the blocks "
	},
	{
		"type": "comment",
		"start": 33,
		"end": 36,
		"match": "-->"
	},
	{
		"type": "punctuation",
		"start": 68,
		"end": 69,
		"match": "<"
	},
	{
		"type": "tag_name",
		"start": 69,
		"end": 77,
		"match": "template"
	},
	{
		"type": "attr_name",
		"start": 78,
		"end": 82,
		"match": "lang"
	},
	{
		"type": "operator",
		"start": 82,
		"end": 83,
		"match": "="
	},
	{
		"type": "string",
		"start": 83,
		"end": 88,
		"match": "\"pug\""
	},
	{
		"type": "punctuation",
		"start": 88,
		"end": 89,
		"match": ">"
	},
	{
		"type": "punctuation",
		"start": 128,
		"end": 130,
		"match": "</"
	},
	{
		"type": "tag_name",
		"start": 130,
		"end": 138,
		"match": "template"
	},
	{
		"type": "punctuation",
		"start": 138,
		"end": 139,
		"match": ">"
	},
	{
		"type": "punctuation",
		"start": 141,
		"end": 142,
		"match": "<"
	},
	{
		"type": "tag_name",
		"start": 142,
		"end": 148,
		"match": "script"
	},
	{
		"type": "attr_name",
		"start": 149,
		"end": 153,
		"match": "lang"
	},
	{
		"type": "operator",
		"start": 153,
		"end": 154,
		"match": "="
	},
	{
		"type": "string",
		"start": 154,
		"end": 159,
		"match": "\"tsx\""
	},
	{
		"type": "punctuation",
		"start": 159,
		"end": 160,
		"match": ">"
	},
	{
		"type": "raw_script",
		"start": 160,
		"end": 217,
		"match": "\nexport const view = () => <div class=\"x\">{count}</div>;\n"
	},
	{
		"type": "punctuation",
		"start": 217,
		"end": 219,
		"match": "</"
	},
	{
		"type": "tag_name",
		"start": 219,
		"end": 225,
		"match": "script"
	},
	{
		"type": "punctuation",
		"start": 225,
		"end": 226,
		"match": ">"
	},
	{
		"type": "punctuation",
		"start": 228,
		"end": 229,
		"match": "<"
	},
	{
		"type": "tag_name",
		"start": 229,
		"end": 235,
		"match": "script"
	},
	{
		"type": "attr_name",
		"start": 236,
		"end": 241,
		"match": "setup"
	},
	{
		"type": "attr_name",
		"start": 242,
		"end": 246,
		"match": "lang"
	},
	{
		"type": "operator",
		"start": 246,
		"end": 247,
		"match": "="
	},
	{
		"type": "string",
		"start": 247,
		"end": 252,
		"match": "\"jsx\""
	},
	{
		"type": "punctuation",
		"start": 252,
		"end": 253,
		"match": ">"
	},
	{
		"type": "raw_script",
		"start": 253,
		"end": 277,
		"match": "\nconst label = \"ready\";\n"
	},
	{
		"type": "punctuation",
		"start": 277,
		"end": 279,
		"match": "</"
	},
	{
		"type": "tag_name",
		"start": 279,
		"end": 285,
		"match": "script"
	},
	{
		"type": "punctuation",
		"start": 285,
		"end": 286,
		"match": ">"
	},
	{
		"type": "punctuation",
		"start": 288,
		"end": 289,
		"match": "<"
	},
	{
		"type": "tag_name",
		"start": 289,
		"end": 294,
		"match": "style"
	},
	{
		"type": "attr_name",
		"start": 295,
		"end": 299,
		"match": "lang"
	},
	{
		"type": "operator",
		"start": 299,
		"end": 300,
		"match": "="
	},
	{
		"type": "string",
		"start": 300,
		"end": 306,
		"match": "\"scss\""
	},
	{
		"type": "attr_name",
		"start": 307,
		"end": 313,
		"match": "module"
	},
	{
		"type": "punctuation",
		"start": 313,
		"end": 314,
		"match": ">"
	},
	{
		"type": "raw_style",
		"start": 314,
		"end": 354,
		"match": "\n$gap: 4px;\n.a { .b { margin: $gap; } }\n"
	},
	{
		"type": "punctuation",
		"start": 354,
		"end": 356,
		"match": "</"
	},
	{
		"type": "tag_name",
		"start": 356,
		"end": 361,
		"match": "style"
	},
	{
		"type": "punctuation",
		"start": 361,
		"end": 362,
		"match": ">"
	},
	{
		"type": "punctuation",
		"start": 364,
		"end": 365,
		"match": "<"
	},
	{
		"type": "tag_name",
		"start": 365,
		"end": 370,
		"match": "style"
	},
	{
		"type": "attr_name",
		"start": 371,
		"end": 375,
		"match": "lang"
	},
	{
		"type": "operator",
		"start": 375,
		"end": 376,
		"match": "="
	},
	{
		"type": "string",
		"start": 376,
		"end": 384,
		"match": "\"stylus\""
	},
	{
		"type": "punctuation",
		"start": 384,
		"end": 385,
		"match": ">"
	},
	{
		"type": "raw_style",
		"start": 385,
		"end": 401,
		"match": "\n.a\n  color red\n"
	},
	{
		"type": "punctuation",
		"start": 401,
		"end": 403,
		"match": "</"
	},
	{
		"type": "tag_name",
		"start": 403,
		"end": 408,
		"match": "style"
	},
	{
		"type": "punctuation",
		"start": 408,
		"end": 409,
		"match": ">"
	},
	{
		"type": "punctuation",
		"start": 411,
		"end": 412,
		"match": "<"
	},
	{
		"type": "tag_name",
		"start": 412,
		"end": 416,
		"match": "i18n"
	},
	{
		"type": "attr_name",
		"start": 417,
		"end": 421,
		"match": "lang"
	},
	{
		"type": "operator",
		"start": 421,
		"end": 422,
		"match": "="
	},
	{
		"type": "string",
		"start": 422,
		"end": 428,
		"match": "\"json\""
	},
	{
		"type": "punctuation",
		"start": 428,
		"end": 429,
		"match": ">"
	},
	{
		"type": "punctuation",
		"start": 468,
		"end": 470,
		"match": "</"
	},
	{
		"type": "tag_name",
		"start": 470,
		"end": 474,
		"match": "i18n"
	},
	{
		"type": "punctuation",
		"start": 474,
		"end": 475,
		"match": ">"
	},
	{
		"type": "punctuation",
		"start": 477,
		"end": 478,
		"match": "<"
	},
	{
		"type": "tag_name",
		"start": 478,
		"end": 482,
		"match": "docs"
	},
	{
		"type": "punctuation",
		"start": 482,
		"end": 483,
		"match": ">"
	},
	{
		"type": "punctuation",
		"start": 536,
		"end": 538,
		"match": "</"
	},
	{
		"type": "tag_name",
		"start": 538,
		"end": 542,
		"match": "docs"
	},
	{
		"type": "punctuation",
		"start": 542,
		"end": 543,
		"match": ">"
	}
];
