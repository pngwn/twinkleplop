export const test = [
	{
		"type": "punctuation",
		"start": 0,
		"end": 2,
		"match": "<?"
	},
	{
		"type": "tag_name",
		"start": 2,
		"end": 5,
		"match": "xml"
	},
	{
		"type": "attr_name",
		"start": 6,
		"end": 13,
		"match": "version"
	},
	{
		"type": "operator",
		"start": 13,
		"end": 14,
		"match": "="
	},
	{
		"type": "string",
		"start": 14,
		"end": 19,
		"match": "'1.1'"
	},
	{
		"type": "attr_name",
		"start": 20,
		"end": 28,
		"match": "encoding"
	},
	{
		"type": "operator",
		"start": 28,
		"end": 29,
		"match": "="
	},
	{
		"type": "string",
		"start": 29,
		"end": 41,
		"match": "'ISO-8859-1'"
	},
	{
		"type": "punctuation",
		"start": 41,
		"end": 43,
		"match": "?>"
	},
	{
		"type": "punctuation",
		"start": 44,
		"end": 46,
		"match": "<?"
	},
	{
		"type": "tag_name",
		"start": 46,
		"end": 60,
		"match": "xml-stylesheet"
	},
	{
		"type": "attr_name",
		"start": 61,
		"end": 65,
		"match": "type"
	},
	{
		"type": "operator",
		"start": 65,
		"end": 66,
		"match": "="
	},
	{
		"type": "string",
		"start": 66,
		"end": 76,
		"match": "\"text/xsl\""
	},
	{
		"type": "attr_name",
		"start": 77,
		"end": 81,
		"match": "href"
	},
	{
		"type": "operator",
		"start": 81,
		"end": 82,
		"match": "="
	},
	{
		"type": "string",
		"start": 82,
		"end": 93,
		"match": "\"style.xsl\""
	},
	{
		"type": "punctuation",
		"start": 93,
		"end": 95,
		"match": "?>"
	},
	{
		"type": "punctuation",
		"start": 96,
		"end": 98,
		"match": "<?"
	},
	{
		"type": "tag_name",
		"start": 98,
		"end": 106,
		"match": "app-hint"
	},
	{
		"type": "attr_name",
		"start": 107,
		"end": 111,
		"match": "mode"
	},
	{
		"type": "operator",
		"start": 111,
		"end": 112,
		"match": "="
	},
	{
		"type": "attr_name",
		"start": 112,
		"end": 116,
		"match": "fast"
	},
	{
		"type": "punctuation",
		"start": 117,
		"end": 119,
		"match": "?>"
	},
	{
		"type": "punctuation",
		"start": 120,
		"end": 121,
		"match": "<"
	},
	{
		"type": "tag_name",
		"start": 121,
		"end": 124,
		"match": "doc"
	},
	{
		"type": "punctuation",
		"start": 124,
		"end": 125,
		"match": ">"
	},
	{
		"type": "comment",
		"start": 128,
		"end": 166,
		"match": "<!-- a comment with <tags> & \"quotes\" "
	},
	{
		"type": "comment",
		"start": 166,
		"end": 169,
		"match": "-->"
	},
	{
		"type": "comment",
		"start": 172,
		"end": 176,
		"match": "<!--"
	},
	{
		"type": "comment",
		"start": 176,
		"end": 179,
		"match": "-->"
	},
	{
		"type": "comment",
		"start": 182,
		"end": 218,
		"match": "<!--\n    a comment\n    over lines\n  "
	},
	{
		"type": "comment",
		"start": 218,
		"end": 221,
		"match": "-->"
	},
	{
		"type": "punctuation",
		"start": 224,
		"end": 225,
		"match": "<"
	},
	{
		"type": "tag_name",
		"start": 225,
		"end": 229,
		"match": "code"
	},
	{
		"type": "punctuation",
		"start": 229,
		"end": 230,
		"match": ">"
	},
	{
		"type": "punctuation",
		"start": 230,
		"end": 239,
		"match": "<![CDATA["
	},
	{
		"type": "string",
		"start": 239,
		"end": 275,
		"match": "if (a < b && c > d) { return \"]]\"; }"
	},
	{
		"type": "punctuation",
		"start": 275,
		"end": 278,
		"match": "]]>"
	},
	{
		"type": "punctuation",
		"start": 278,
		"end": 280,
		"match": "</"
	},
	{
		"type": "tag_name",
		"start": 280,
		"end": 284,
		"match": "code"
	},
	{
		"type": "punctuation",
		"start": 284,
		"end": 285,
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
		"match": "empty"
	},
	{
		"type": "punctuation",
		"start": 294,
		"end": 295,
		"match": ">"
	},
	{
		"type": "punctuation",
		"start": 295,
		"end": 304,
		"match": "<![CDATA["
	},
	{
		"type": "punctuation",
		"start": 304,
		"end": 307,
		"match": "]]>"
	},
	{
		"type": "punctuation",
		"start": 307,
		"end": 309,
		"match": "</"
	},
	{
		"type": "tag_name",
		"start": 309,
		"end": 314,
		"match": "empty"
	},
	{
		"type": "punctuation",
		"start": 314,
		"end": 315,
		"match": ">"
	},
	{
		"type": "punctuation",
		"start": 318,
		"end": 320,
		"match": "<?"
	},
	{
		"type": "tag_name",
		"start": 320,
		"end": 326,
		"match": "inline"
	},
	{
		"type": "attr_name",
		"start": 327,
		"end": 333,
		"match": "target"
	},
	{
		"type": "attr_name",
		"start": 334,
		"end": 338,
		"match": "with"
	},
	{
		"type": "attr_name",
		"start": 339,
		"end": 344,
		"match": "words"
	},
	{
		"type": "string",
		"start": 345,
		"end": 350,
		"match": "'and'"
	},
	{
		"type": "string",
		"start": 351,
		"end": 360,
		"match": "\"strings\""
	},
	{
		"type": "punctuation",
		"start": 361,
		"end": 363,
		"match": "?>"
	},
	{
		"type": "punctuation",
		"start": 366,
		"end": 368,
		"match": "<?"
	},
	{
		"type": "tag_name",
		"start": 368,
		"end": 375,
		"match": "no-body"
	},
	{
		"type": "punctuation",
		"start": 375,
		"end": 377,
		"match": "?>"
	},
	{
		"type": "punctuation",
		"start": 378,
		"end": 380,
		"match": "</"
	},
	{
		"type": "tag_name",
		"start": 380,
		"end": 383,
		"match": "doc"
	},
	{
		"type": "punctuation",
		"start": 383,
		"end": 384,
		"match": ">"
	}
];
