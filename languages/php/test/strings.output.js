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
		"end": 12,
		"match": "$plain"
	},
	{
		"type": "operator",
		"start": 13,
		"end": 14,
		"match": "="
	},
	{
		"type": "string",
		"start": 15,
		"end": 18,
		"match": "'it"
	},
	{
		"type": "string_escape",
		"start": 18,
		"end": 20,
		"match": "\\'"
	},
	{
		"type": "string",
		"start": 20,
		"end": 24,
		"match": "s a "
	},
	{
		"type": "string_escape",
		"start": 24,
		"end": 26,
		"match": "\\\\"
	},
	{
		"type": "string",
		"start": 26,
		"end": 34,
		"match": " path\\n'"
	},
	{
		"type": "punctuation",
		"start": 34,
		"end": 35,
		"match": ";"
	},
	{
		"type": "variable",
		"start": 36,
		"end": 43,
		"match": "$double"
	},
	{
		"type": "operator",
		"start": 44,
		"end": 45,
		"match": "="
	},
	{
		"type": "string",
		"start": 46,
		"end": 50,
		"match": "\"tab"
	},
	{
		"type": "string_escape",
		"start": 50,
		"end": 52,
		"match": "\\t"
	},
	{
		"type": "string",
		"start": 52,
		"end": 57,
		"match": "here "
	},
	{
		"type": "string_escape",
		"start": 57,
		"end": 61,
		"match": "\\x41"
	},
	{
		"type": "string_escape",
		"start": 61,
		"end": 65,
		"match": "\\101"
	},
	{
		"type": "string_escape",
		"start": 65,
		"end": 74,
		"match": "\\u{1F331}"
	},
	{
		"type": "string",
		"start": 74,
		"end": 75,
		"match": " "
	},
	{
		"type": "string_escape",
		"start": 75,
		"end": 77,
		"match": "\\$"
	},
	{
		"type": "string",
		"start": 77,
		"end": 81,
		"match": "not "
	},
	{
		"type": "string_escape",
		"start": 81,
		"end": 83,
		"match": "\\\""
	},
	{
		"type": "string",
		"start": 83,
		"end": 89,
		"match": "quoted"
	},
	{
		"type": "string_escape",
		"start": 89,
		"end": 91,
		"match": "\\\""
	},
	{
		"type": "string",
		"start": 91,
		"end": 95,
		"match": " \\q\""
	},
	{
		"type": "punctuation",
		"start": 95,
		"end": 96,
		"match": ";"
	},
	{
		"type": "variable",
		"start": 97,
		"end": 104,
		"match": "$simple"
	},
	{
		"type": "operator",
		"start": 105,
		"end": 106,
		"match": "="
	},
	{
		"type": "string",
		"start": 107,
		"end": 111,
		"match": "\"hi "
	},
	{
		"type": "variable",
		"start": 111,
		"end": 116,
		"match": "$name"
	},
	{
		"type": "string",
		"start": 116,
		"end": 123,
		"match": ", item "
	},
	{
		"type": "variable",
		"start": 123,
		"end": 128,
		"match": "$list"
	},
	{
		"type": "punctuation",
		"start": 128,
		"end": 129,
		"match": "["
	},
	{
		"type": "number",
		"start": 129,
		"end": 130,
		"match": "0"
	},
	{
		"type": "punctuation",
		"start": 130,
		"end": 131,
		"match": "]"
	},
	{
		"type": "string",
		"start": 131,
		"end": 136,
		"match": " and "
	},
	{
		"type": "variable",
		"start": 136,
		"end": 141,
		"match": "$list"
	},
	{
		"type": "punctuation",
		"start": 141,
		"end": 142,
		"match": "["
	},
	{
		"type": "operator",
		"start": 142,
		"end": 143,
		"match": "-"
	},
	{
		"type": "number",
		"start": 143,
		"end": 144,
		"match": "1"
	},
	{
		"type": "punctuation",
		"start": 144,
		"end": 145,
		"match": "]"
	},
	{
		"type": "string",
		"start": 145,
		"end": 150,
		"match": " and "
	},
	{
		"type": "variable",
		"start": 150,
		"end": 154,
		"match": "$map"
	},
	{
		"type": "punctuation",
		"start": 154,
		"end": 155,
		"match": "["
	},
	{
		"type": "string",
		"start": 155,
		"end": 158,
		"match": "key"
	},
	{
		"type": "punctuation",
		"start": 158,
		"end": 159,
		"match": "]"
	},
	{
		"type": "string",
		"start": 159,
		"end": 164,
		"match": " and "
	},
	{
		"type": "variable",
		"start": 164,
		"end": 168,
		"match": "$map"
	},
	{
		"type": "punctuation",
		"start": 168,
		"end": 169,
		"match": "["
	},
	{
		"type": "variable",
		"start": 169,
		"end": 171,
		"match": "$i"
	},
	{
		"type": "punctuation",
		"start": 171,
		"end": 172,
		"match": "]"
	},
	{
		"type": "string",
		"start": 172,
		"end": 173,
		"match": "\""
	},
	{
		"type": "punctuation",
		"start": 173,
		"end": 174,
		"match": ";"
	},
	{
		"type": "variable",
		"start": 175,
		"end": 181,
		"match": "$props"
	},
	{
		"type": "operator",
		"start": 182,
		"end": 183,
		"match": "="
	},
	{
		"type": "string",
		"start": 184,
		"end": 192,
		"match": "\"owner: "
	},
	{
		"type": "variable",
		"start": 192,
		"end": 197,
		"match": "$user"
	},
	{
		"type": "operator",
		"start": 197,
		"end": 199,
		"match": "->"
	},
	{
		"type": "property",
		"start": 199,
		"end": 203,
		"match": "name"
	},
	{
		"type": "string",
		"start": 203,
		"end": 211,
		"match": ", maybe "
	},
	{
		"type": "variable",
		"start": 211,
		"end": 216,
		"match": "$user"
	},
	{
		"type": "operator",
		"start": 216,
		"end": 219,
		"match": "?->"
	},
	{
		"type": "property",
		"start": 219,
		"end": 224,
		"match": "email"
	},
	{
		"type": "string",
		"start": 224,
		"end": 230,
		"match": ", not "
	},
	{
		"type": "variable",
		"start": 230,
		"end": 235,
		"match": "$user"
	},
	{
		"type": "string",
		"start": 235,
		"end": 238,
		"match": "->\""
	},
	{
		"type": "punctuation",
		"start": 238,
		"end": 239,
		"match": ";"
	},
	{
		"type": "variable",
		"start": 240,
		"end": 248,
		"match": "$complex"
	},
	{
		"type": "operator",
		"start": 249,
		"end": 250,
		"match": "="
	},
	{
		"type": "string",
		"start": 251,
		"end": 258,
		"match": "\"total "
	},
	{
		"type": "punctuation",
		"start": 258,
		"end": 259,
		"match": "{"
	},
	{
		"type": "variable",
		"start": 259,
		"end": 265,
		"match": "$order"
	},
	{
		"type": "operator",
		"start": 265,
		"end": 267,
		"match": "->"
	},
	{
		"type": "function",
		"start": 267,
		"end": 272,
		"match": "total"
	},
	{
		"type": "punctuation",
		"start": 272,
		"end": 275,
		"match": "()}"
	},
	{
		"type": "string",
		"start": 275,
		"end": 280,
		"match": " for "
	},
	{
		"type": "punctuation",
		"start": 280,
		"end": 281,
		"match": "{"
	},
	{
		"type": "variable",
		"start": 281,
		"end": 287,
		"match": "$items"
	},
	{
		"type": "punctuation",
		"start": 287,
		"end": 288,
		"match": "["
	},
	{
		"type": "string",
		"start": 288,
		"end": 295,
		"match": "'first'"
	},
	{
		"type": "punctuation",
		"start": 295,
		"end": 297,
		"match": "]}"
	},
	{
		"type": "string",
		"start": 297,
		"end": 302,
		"match": " and "
	},
	{
		"type": "punctuation",
		"start": 302,
		"end": 303,
		"match": "{"
	},
	{
		"type": "variable",
		"start": 303,
		"end": 305,
		"match": "$a"
	},
	{
		"type": "punctuation",
		"start": 305,
		"end": 306,
		"match": "["
	},
	{
		"type": "string",
		"start": 306,
		"end": 309,
		"match": "\"b\""
	},
	{
		"type": "punctuation",
		"start": 309,
		"end": 311,
		"match": "]}"
	},
	{
		"type": "string",
		"start": 311,
		"end": 312,
		"match": "\""
	},
	{
		"type": "punctuation",
		"start": 312,
		"end": 313,
		"match": ";"
	},
	{
		"type": "variable",
		"start": 314,
		"end": 321,
		"match": "$dollar"
	},
	{
		"type": "operator",
		"start": 322,
		"end": 323,
		"match": "="
	},
	{
		"type": "string",
		"start": 324,
		"end": 325,
		"match": "\""
	},
	{
		"type": "punctuation",
		"start": 325,
		"end": 327,
		"match": "${"
	},
	{
		"type": "variable",
		"start": 327,
		"end": 331,
		"match": "name"
	},
	{
		"type": "punctuation",
		"start": 331,
		"end": 332,
		"match": "}"
	},
	{
		"type": "string",
		"start": 332,
		"end": 337,
		"match": " and "
	},
	{
		"type": "punctuation",
		"start": 337,
		"end": 339,
		"match": "${"
	},
	{
		"type": "identifier",
		"start": 340,
		"end": 344,
		"match": "expr"
	},
	{
		"type": "punctuation",
		"start": 345,
		"end": 346,
		"match": "}"
	},
	{
		"type": "string",
		"start": 346,
		"end": 374,
		"match": " and $ alone and {not code}\""
	},
	{
		"type": "punctuation",
		"start": 374,
		"end": 375,
		"match": ";"
	},
	{
		"type": "variable",
		"start": 376,
		"end": 382,
		"match": "$shell"
	},
	{
		"type": "operator",
		"start": 383,
		"end": 384,
		"match": "="
	},
	{
		"type": "string",
		"start": 385,
		"end": 393,
		"match": "`ls -la "
	},
	{
		"type": "variable",
		"start": 393,
		"end": 397,
		"match": "$dir"
	},
	{
		"type": "string",
		"start": 397,
		"end": 398,
		"match": "`"
	},
	{
		"type": "punctuation",
		"start": 398,
		"end": 399,
		"match": ";"
	},
	{
		"type": "variable",
		"start": 400,
		"end": 407,
		"match": "$binary"
	},
	{
		"type": "operator",
		"start": 408,
		"end": 409,
		"match": "="
	},
	{
		"type": "string",
		"start": 410,
		"end": 422,
		"match": "b'raw bytes'"
	},
	{
		"type": "operator",
		"start": 423,
		"end": 424,
		"match": "."
	},
	{
		"type": "string",
		"start": 425,
		"end": 432,
		"match": "B\"more "
	},
	{
		"type": "variable",
		"start": 432,
		"end": 438,
		"match": "$bytes"
	},
	{
		"type": "string",
		"start": 438,
		"end": 439,
		"match": "\""
	},
	{
		"type": "punctuation",
		"start": 439,
		"end": 440,
		"match": ";"
	},
	{
		"type": "variable",
		"start": 441,
		"end": 447,
		"match": "$multi"
	},
	{
		"type": "operator",
		"start": 448,
		"end": 449,
		"match": "="
	},
	{
		"type": "string",
		"start": 450,
		"end": 469,
		"match": "\"line one\nline two "
	},
	{
		"type": "variable",
		"start": 469,
		"end": 471,
		"match": "$x"
	},
	{
		"type": "string",
		"start": 471,
		"end": 472,
		"match": "\""
	},
	{
		"type": "punctuation",
		"start": 472,
		"end": 473,
		"match": ";"
	}
];
