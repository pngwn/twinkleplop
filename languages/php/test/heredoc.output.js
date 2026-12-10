export const test = [
	{
		"type": "keyword",
		"start": 0,
		"end": 5,
		"match": "<?php"
	},
	{
		"type": "variable",
		"start": 6,
		"end": 10,
		"match": "$sql"
	},
	{
		"type": "operator",
		"start": 11,
		"end": 12,
		"match": "="
	},
	{
		"type": "string",
		"start": 13,
		"end": 19,
		"match": "<<<SQL"
	},
	{
		"type": "string",
		"start": 19,
		"end": 74,
		"match": "\n    SELECT id, name\n    FROM plants\n    WHERE owner = "
	},
	{
		"type": "punctuation",
		"start": 74,
		"end": 75,
		"match": "{"
	},
	{
		"type": "variable",
		"start": 75,
		"end": 81,
		"match": "$owner"
	},
	{
		"type": "operator",
		"start": 81,
		"end": 83,
		"match": "->"
	},
	{
		"type": "property",
		"start": 83,
		"end": 85,
		"match": "id"
	},
	{
		"type": "punctuation",
		"start": 85,
		"end": 86,
		"match": "}"
	},
	{
		"type": "string",
		"start": 86,
		"end": 91,
		"match": "\n    "
	},
	{
		"type": "string",
		"start": 91,
		"end": 94,
		"match": "SQL"
	},
	{
		"type": "punctuation",
		"start": 94,
		"end": 95,
		"match": ";"
	},
	{
		"type": "variable",
		"start": 97,
		"end": 102,
		"match": "$html"
	},
	{
		"type": "operator",
		"start": 103,
		"end": 104,
		"match": "="
	},
	{
		"type": "string",
		"start": 105,
		"end": 114,
		"match": "<<<\"HTML\""
	},
	{
		"type": "string",
		"start": 114,
		"end": 115,
		"match": "\n"
	},
	{
		"type": "string",
		"start": 115,
		"end": 127,
		"match": "<div class=\""
	},
	{
		"type": "variable",
		"start": 127,
		"end": 133,
		"match": "$class"
	},
	{
		"type": "string",
		"start": 133,
		"end": 161,
		"match": "\">\n  SELECT;\n  HTMLX\n</div>\n"
	},
	{
		"type": "string",
		"start": 161,
		"end": 165,
		"match": "HTML"
	},
	{
		"type": "operator",
		"start": 166,
		"end": 167,
		"match": "."
	},
	{
		"type": "string",
		"start": 168,
		"end": 169,
		"match": "\""
	},
	{
		"type": "string_escape",
		"start": 169,
		"end": 171,
		"match": "\\n"
	},
	{
		"type": "string",
		"start": 171,
		"end": 172,
		"match": "\""
	},
	{
		"type": "punctuation",
		"start": 172,
		"end": 173,
		"match": ";"
	},
	{
		"type": "variable",
		"start": 175,
		"end": 179,
		"match": "$raw"
	},
	{
		"type": "operator",
		"start": 180,
		"end": 181,
		"match": "="
	},
	{
		"type": "string",
		"start": 182,
		"end": 191,
		"match": "<<<'TEXT'"
	},
	{
		"type": "string",
		"start": 191,
		"end": 221,
		"match": "\nNo $interpolation {$here} \\n\n"
	},
	{
		"type": "string",
		"start": 221,
		"end": 225,
		"match": "TEXT"
	},
	{
		"type": "punctuation",
		"start": 225,
		"end": 226,
		"match": ";"
	},
	{
		"type": "variable",
		"start": 228,
		"end": 233,
		"match": "$args"
	},
	{
		"type": "operator",
		"start": 234,
		"end": 235,
		"match": "="
	},
	{
		"type": "function",
		"start": 236,
		"end": 239,
		"match": "foo"
	},
	{
		"type": "punctuation",
		"start": 239,
		"end": 240,
		"match": "("
	},
	{
		"type": "string",
		"start": 240,
		"end": 244,
		"match": "<<<A"
	},
	{
		"type": "string",
		"start": 244,
		"end": 245,
		"match": "\n"
	},
	{
		"type": "string",
		"start": 245,
		"end": 253,
		"match": "  first\n"
	},
	{
		"type": "string",
		"start": 253,
		"end": 255,
		"match": "  "
	},
	{
		"type": "string",
		"start": 255,
		"end": 256,
		"match": "A"
	},
	{
		"type": "punctuation",
		"start": 256,
		"end": 257,
		"match": ","
	},
	{
		"type": "string",
		"start": 258,
		"end": 262,
		"match": "<<<B"
	},
	{
		"type": "string",
		"start": 262,
		"end": 263,
		"match": "\n"
	},
	{
		"type": "string",
		"start": 263,
		"end": 272,
		"match": "  second\n"
	},
	{
		"type": "string",
		"start": 272,
		"end": 274,
		"match": "  "
	},
	{
		"type": "string",
		"start": 274,
		"end": 275,
		"match": "B"
	},
	{
		"type": "punctuation",
		"start": 275,
		"end": 277,
		"match": ");"
	},
	{
		"type": "variable",
		"start": 279,
		"end": 285,
		"match": "$after"
	},
	{
		"type": "operator",
		"start": 286,
		"end": 287,
		"match": "="
	},
	{
		"type": "string",
		"start": 288,
		"end": 309,
		"match": "\"code after heredocs\""
	},
	{
		"type": "punctuation",
		"start": 309,
		"end": 310,
		"match": ";"
	}
];
