export const test = [
	{
		"type": "punctuation",
		"start": 0,
		"end": 1,
		"match": "{"
	},
	{
		"type": "property",
		"start": 4,
		"end": 10,
		"match": "double"
	},
	{
		"type": "punctuation",
		"start": 10,
		"end": 11,
		"match": ":"
	},
	{
		"type": "string",
		"start": 12,
		"end": 22,
		"match": "\"she said "
	},
	{
		"type": "string_escape",
		"start": 22,
		"end": 24,
		"match": "\\\""
	},
	{
		"type": "string",
		"start": 24,
		"end": 26,
		"match": "hi"
	},
	{
		"type": "string_escape",
		"start": 26,
		"end": 28,
		"match": "\\\""
	},
	{
		"type": "string",
		"start": 28,
		"end": 38,
		"match": " and left\""
	},
	{
		"type": "punctuation",
		"start": 38,
		"end": 39,
		"match": ","
	},
	{
		"type": "property",
		"start": 42,
		"end": 48,
		"match": "single"
	},
	{
		"type": "punctuation",
		"start": 48,
		"end": 49,
		"match": ":"
	},
	{
		"type": "string",
		"start": 50,
		"end": 53,
		"match": "'it"
	},
	{
		"type": "string_escape",
		"start": 53,
		"end": 55,
		"match": "\\'"
	},
	{
		"type": "string",
		"start": 55,
		"end": 73,
		"match": "s a \"quoted\" word'"
	},
	{
		"type": "punctuation",
		"start": 73,
		"end": 74,
		"match": ","
	},
	{
		"type": "property",
		"start": 77,
		"end": 84,
		"match": "escapes"
	},
	{
		"type": "punctuation",
		"start": 84,
		"end": 85,
		"match": ":"
	},
	{
		"type": "string",
		"start": 86,
		"end": 87,
		"match": "'"
	},
	{
		"type": "string_escape",
		"start": 87,
		"end": 89,
		"match": "\\b"
	},
	{
		"type": "string",
		"start": 89,
		"end": 90,
		"match": " "
	},
	{
		"type": "string_escape",
		"start": 90,
		"end": 92,
		"match": "\\f"
	},
	{
		"type": "string",
		"start": 92,
		"end": 93,
		"match": " "
	},
	{
		"type": "string_escape",
		"start": 93,
		"end": 95,
		"match": "\\n"
	},
	{
		"type": "string",
		"start": 95,
		"end": 96,
		"match": " "
	},
	{
		"type": "string_escape",
		"start": 96,
		"end": 98,
		"match": "\\r"
	},
	{
		"type": "string",
		"start": 98,
		"end": 99,
		"match": " "
	},
	{
		"type": "string_escape",
		"start": 99,
		"end": 101,
		"match": "\\t"
	},
	{
		"type": "string",
		"start": 101,
		"end": 102,
		"match": " "
	},
	{
		"type": "string_escape",
		"start": 102,
		"end": 104,
		"match": "\\v"
	},
	{
		"type": "string",
		"start": 104,
		"end": 105,
		"match": " "
	},
	{
		"type": "string_escape",
		"start": 105,
		"end": 107,
		"match": "\\0"
	},
	{
		"type": "string",
		"start": 107,
		"end": 108,
		"match": " "
	},
	{
		"type": "string_escape",
		"start": 108,
		"end": 110,
		"match": "\\\\"
	},
	{
		"type": "string",
		"start": 110,
		"end": 111,
		"match": " "
	},
	{
		"type": "string_escape",
		"start": 111,
		"end": 113,
		"match": "\\/"
	},
	{
		"type": "string",
		"start": 113,
		"end": 114,
		"match": " "
	},
	{
		"type": "string_escape",
		"start": 114,
		"end": 116,
		"match": "\\a"
	},
	{
		"type": "string",
		"start": 116,
		"end": 117,
		"match": " "
	},
	{
		"type": "string_escape",
		"start": 117,
		"end": 119,
		"match": "\\%"
	},
	{
		"type": "string",
		"start": 119,
		"end": 120,
		"match": "'"
	},
	{
		"type": "punctuation",
		"start": 120,
		"end": 121,
		"match": ","
	},
	{
		"type": "property",
		"start": 124,
		"end": 127,
		"match": "hex"
	},
	{
		"type": "punctuation",
		"start": 127,
		"end": 128,
		"match": ":"
	},
	{
		"type": "string",
		"start": 129,
		"end": 130,
		"match": "\""
	},
	{
		"type": "string_escape",
		"start": 130,
		"end": 138,
		"match": "\\x41\\x7e"
	},
	{
		"type": "string",
		"start": 138,
		"end": 139,
		"match": " "
	},
	{
		"type": "string_escape",
		"start": 139,
		"end": 142,
		"match": "\\x4"
	},
	{
		"type": "string",
		"start": 142,
		"end": 143,
		"match": " "
	},
	{
		"type": "string_escape",
		"start": 143,
		"end": 145,
		"match": "\\x"
	},
	{
		"type": "string",
		"start": 145,
		"end": 148,
		"match": "ZZ\""
	},
	{
		"type": "punctuation",
		"start": 148,
		"end": 149,
		"match": ","
	},
	{
		"type": "property",
		"start": 152,
		"end": 159,
		"match": "unicode"
	},
	{
		"type": "punctuation",
		"start": 159,
		"end": 160,
		"match": ":"
	},
	{
		"type": "string",
		"start": 161,
		"end": 162,
		"match": "'"
	},
	{
		"type": "string_escape",
		"start": 162,
		"end": 174,
		"match": "\\u00e9\\u20AC"
	},
	{
		"type": "string",
		"start": 174,
		"end": 175,
		"match": " "
	},
	{
		"type": "string_escape",
		"start": 175,
		"end": 179,
		"match": "\\u12"
	},
	{
		"type": "string",
		"start": 179,
		"end": 180,
		"match": " "
	},
	{
		"type": "string_escape",
		"start": 180,
		"end": 192,
		"match": "\\uD83D\\uDE00"
	},
	{
		"type": "string",
		"start": 192,
		"end": 193,
		"match": "'"
	},
	{
		"type": "punctuation",
		"start": 193,
		"end": 194,
		"match": ","
	},
	{
		"type": "property",
		"start": 197,
		"end": 206,
		"match": "continued"
	},
	{
		"type": "punctuation",
		"start": 206,
		"end": 207,
		"match": ":"
	},
	{
		"type": "string",
		"start": 208,
		"end": 223,
		"match": "\"one long line "
	},
	{
		"type": "string_escape",
		"start": 223,
		"end": 225,
		"match": "\\\n"
	},
	{
		"type": "string",
		"start": 225,
		"end": 242,
		"match": "that keeps going "
	},
	{
		"type": "string_escape",
		"start": 242,
		"end": 244,
		"match": "\\\n"
	},
	{
		"type": "string",
		"start": 244,
		"end": 258,
		"match": "and ends here\""
	},
	{
		"type": "punctuation",
		"start": 258,
		"end": 259,
		"match": ","
	},
	{
		"type": "property",
		"start": 262,
		"end": 267,
		"match": "empty"
	},
	{
		"type": "punctuation",
		"start": 267,
		"end": 268,
		"match": ":"
	},
	{
		"type": "punctuation",
		"start": 269,
		"end": 270,
		"match": "["
	},
	{
		"type": "string",
		"start": 270,
		"end": 272,
		"match": "''"
	},
	{
		"type": "punctuation",
		"start": 272,
		"end": 273,
		"match": ","
	},
	{
		"type": "string",
		"start": 274,
		"end": 276,
		"match": "\"\""
	},
	{
		"type": "punctuation",
		"start": 276,
		"end": 278,
		"match": "],"
	},
	{
		"type": "property",
		"start": 281,
		"end": 286,
		"match": "mixed"
	},
	{
		"type": "punctuation",
		"start": 286,
		"end": 287,
		"match": ":"
	},
	{
		"type": "string",
		"start": 288,
		"end": 298,
		"match": "'\"nested\" "
	},
	{
		"type": "string_escape",
		"start": 298,
		"end": 300,
		"match": "\\'"
	},
	{
		"type": "string",
		"start": 300,
		"end": 306,
		"match": "quotes"
	},
	{
		"type": "string_escape",
		"start": 306,
		"end": 308,
		"match": "\\'"
	},
	{
		"type": "string",
		"start": 308,
		"end": 309,
		"match": "'"
	},
	{
		"type": "punctuation",
		"start": 309,
		"end": 310,
		"match": ","
	},
	{
		"type": "property",
		"start": 313,
		"end": 323,
		"match": "separators"
	},
	{
		"type": "punctuation",
		"start": 323,
		"end": 324,
		"match": ":"
	},
	{
		"type": "string",
		"start": 325,
		"end": 366,
		"match": "'a line separator, a paragraph separator'"
	},
	{
		"type": "punctuation",
		"start": 366,
		"end": 367,
		"match": ","
	},
	{
		"type": "property",
		"start": 370,
		"end": 375,
		"match": "emoji"
	},
	{
		"type": "punctuation",
		"start": 375,
		"end": 376,
		"match": ":"
	},
	{
		"type": "string",
		"start": 377,
		"end": 392,
		"match": "\"café ☕ 日本語 😀\""
	},
	{
		"type": "punctuation",
		"start": 392,
		"end": 393,
		"match": ","
	},
	{
		"type": "punctuation",
		"start": 394,
		"end": 395,
		"match": "}"
	}
];
