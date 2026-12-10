export const test = [
	{
		"type": "comment",
		"start": 0,
		"end": 47,
		"match": "/**\n * Comments go anywhere whitespace can.\n */"
	},
	{
		"type": "punctuation",
		"start": 48,
		"end": 49,
		"match": "{"
	},
	{
		"type": "comment",
		"start": 52,
		"end": 69,
		"match": "// a line comment"
	},
	{
		"type": "property",
		"start": 72,
		"end": 73,
		"match": "a"
	},
	{
		"type": "punctuation",
		"start": 73,
		"end": 74,
		"match": ":"
	},
	{
		"type": "number",
		"start": 75,
		"end": 76,
		"match": "1"
	},
	{
		"type": "punctuation",
		"start": 76,
		"end": 77,
		"match": ","
	},
	{
		"type": "comment",
		"start": 78,
		"end": 94,
		"match": "// after a value"
	},
	{
		"type": "property",
		"start": 97,
		"end": 98,
		"match": "b"
	},
	{
		"type": "punctuation",
		"start": 98,
		"end": 99,
		"match": ":"
	},
	{
		"type": "comment",
		"start": 100,
		"end": 112,
		"match": "/* inside */"
	},
	{
		"type": "number",
		"start": 113,
		"end": 114,
		"match": "2"
	},
	{
		"type": "punctuation",
		"start": 114,
		"end": 115,
		"match": ","
	},
	{
		"type": "property",
		"start": 118,
		"end": 119,
		"match": "c"
	},
	{
		"type": "punctuation",
		"start": 119,
		"end": 120,
		"match": ":"
	},
	{
		"type": "punctuation",
		"start": 121,
		"end": 122,
		"match": "["
	},
	{
		"type": "comment",
		"start": 122,
		"end": 133,
		"match": "/* empty */"
	},
	{
		"type": "punctuation",
		"start": 133,
		"end": 135,
		"match": "],"
	},
	{
		"type": "property",
		"start": 138,
		"end": 139,
		"match": "d"
	},
	{
		"type": "punctuation",
		"start": 139,
		"end": 140,
		"match": ":"
	},
	{
		"type": "string",
		"start": 141,
		"end": 159,
		"match": "'// not a comment'"
	},
	{
		"type": "punctuation",
		"start": 159,
		"end": 160,
		"match": ","
	},
	{
		"type": "property",
		"start": 163,
		"end": 164,
		"match": "e"
	},
	{
		"type": "punctuation",
		"start": 164,
		"end": 165,
		"match": ":"
	},
	{
		"type": "string",
		"start": 166,
		"end": 187,
		"match": "\"/* not a comment */\""
	},
	{
		"type": "punctuation",
		"start": 187,
		"end": 188,
		"match": ","
	},
	{
		"type": "comment",
		"start": 191,
		"end": 218,
		"match": "/* * stars ** inside *** */"
	},
	{
		"type": "property",
		"start": 221,
		"end": 222,
		"match": "f"
	},
	{
		"type": "punctuation",
		"start": 222,
		"end": 223,
		"match": ":"
	},
	{
		"type": "number",
		"start": 224,
		"end": 225,
		"match": "3"
	},
	{
		"type": "comment",
		"start": 226,
		"end": 230,
		"match": "/**/"
	},
	{
		"type": "punctuation",
		"start": 230,
		"end": 231,
		"match": ","
	},
	{
		"type": "comment",
		"start": 234,
		"end": 261,
		"match": "// a trailing comma follows"
	},
	{
		"type": "property",
		"start": 264,
		"end": 265,
		"match": "g"
	},
	{
		"type": "punctuation",
		"start": 265,
		"end": 266,
		"match": ":"
	},
	{
		"type": "number",
		"start": 267,
		"end": 268,
		"match": "4"
	},
	{
		"type": "punctuation",
		"start": 268,
		"end": 269,
		"match": ","
	},
	{
		"type": "punctuation",
		"start": 270,
		"end": 271,
		"match": "}"
	},
	{
		"type": "comment",
		"start": 272,
		"end": 289,
		"match": "// after the root"
	}
];
