export const test = [
	{
		"type": "keyword",
		"start": 0,
		"end": 5,
		"match": "class"
	},
	{
		"type": "class_name",
		"start": 6,
		"end": 13,
		"match": "Strings"
	},
	{
		"type": "punctuation",
		"start": 14,
		"end": 15,
		"match": "{"
	},
	{
		"type": "class_name",
		"start": 20,
		"end": 26,
		"match": "String"
	},
	{
		"type": "identifier",
		"start": 27,
		"end": 32,
		"match": "plain"
	},
	{
		"type": "operator",
		"start": 33,
		"end": 34,
		"match": "="
	},
	{
		"type": "string",
		"start": 35,
		"end": 49,
		"match": "\"hello, world\""
	},
	{
		"type": "punctuation",
		"start": 49,
		"end": 50,
		"match": ";"
	},
	{
		"type": "class_name",
		"start": 55,
		"end": 61,
		"match": "String"
	},
	{
		"type": "identifier",
		"start": 62,
		"end": 69,
		"match": "escapes"
	},
	{
		"type": "operator",
		"start": 70,
		"end": 71,
		"match": "="
	},
	{
		"type": "string",
		"start": 72,
		"end": 76,
		"match": "\"tab"
	},
	{
		"type": "string_escape",
		"start": 76,
		"end": 78,
		"match": "\\t"
	},
	{
		"type": "string",
		"start": 78,
		"end": 82,
		"match": "here"
	},
	{
		"type": "string_escape",
		"start": 82,
		"end": 84,
		"match": "\\n"
	},
	{
		"type": "string",
		"start": 84,
		"end": 88,
		"match": "new "
	},
	{
		"type": "string_escape",
		"start": 88,
		"end": 90,
		"match": "\\\""
	},
	{
		"type": "string",
		"start": 90,
		"end": 96,
		"match": "quoted"
	},
	{
		"type": "string_escape",
		"start": 96,
		"end": 98,
		"match": "\\\""
	},
	{
		"type": "string",
		"start": 98,
		"end": 103,
		"match": " back"
	},
	{
		"type": "string_escape",
		"start": 103,
		"end": 105,
		"match": "\\\\"
	},
	{
		"type": "string",
		"start": 105,
		"end": 111,
		"match": "slash "
	},
	{
		"type": "string_escape",
		"start": 111,
		"end": 113,
		"match": "\\'"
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
		"match": "\\s"
	},
	{
		"type": "string",
		"start": 116,
		"end": 121,
		"match": " end\""
	},
	{
		"type": "punctuation",
		"start": 121,
		"end": 122,
		"match": ";"
	},
	{
		"type": "class_name",
		"start": 127,
		"end": 133,
		"match": "String"
	},
	{
		"type": "identifier",
		"start": 134,
		"end": 139,
		"match": "octal"
	},
	{
		"type": "operator",
		"start": 140,
		"end": 141,
		"match": "="
	},
	{
		"type": "string",
		"start": 142,
		"end": 143,
		"match": "\""
	},
	{
		"type": "string_escape",
		"start": 143,
		"end": 145,
		"match": "\\0"
	},
	{
		"type": "string",
		"start": 145,
		"end": 146,
		"match": " "
	},
	{
		"type": "string_escape",
		"start": 146,
		"end": 148,
		"match": "\\7"
	},
	{
		"type": "string",
		"start": 148,
		"end": 149,
		"match": " "
	},
	{
		"type": "string_escape",
		"start": 149,
		"end": 152,
		"match": "\\12"
	},
	{
		"type": "string",
		"start": 152,
		"end": 153,
		"match": " "
	},
	{
		"type": "string_escape",
		"start": 153,
		"end": 157,
		"match": "\\101"
	},
	{
		"type": "string",
		"start": 157,
		"end": 158,
		"match": " "
	},
	{
		"type": "string_escape",
		"start": 158,
		"end": 162,
		"match": "\\377"
	},
	{
		"type": "string",
		"start": 162,
		"end": 163,
		"match": " "
	},
	{
		"type": "string_escape",
		"start": 163,
		"end": 166,
		"match": "\\40"
	},
	{
		"type": "string",
		"start": 166,
		"end": 168,
		"match": "0\""
	},
	{
		"type": "punctuation",
		"start": 168,
		"end": 169,
		"match": ";"
	},
	{
		"type": "class_name",
		"start": 174,
		"end": 180,
		"match": "String"
	},
	{
		"type": "identifier",
		"start": 181,
		"end": 188,
		"match": "unicode"
	},
	{
		"type": "operator",
		"start": 189,
		"end": 190,
		"match": "="
	},
	{
		"type": "string",
		"start": 191,
		"end": 192,
		"match": "\""
	},
	{
		"type": "string_escape",
		"start": 192,
		"end": 198,
		"match": "\\u0041"
	},
	{
		"type": "string",
		"start": 198,
		"end": 199,
		"match": " "
	},
	{
		"type": "string_escape",
		"start": 199,
		"end": 207,
		"match": "\\uuu00e9"
	},
	{
		"type": "string",
		"start": 207,
		"end": 208,
		"match": " "
	},
	{
		"type": "string_escape",
		"start": 208,
		"end": 220,
		"match": "\\uD83D\\uDE00"
	},
	{
		"type": "string",
		"start": 220,
		"end": 221,
		"match": " "
	},
	{
		"type": "string_escape",
		"start": 221,
		"end": 225,
		"match": "\\u12"
	},
	{
		"type": "string",
		"start": 225,
		"end": 231,
		"match": " é 😀\""
	},
	{
		"type": "punctuation",
		"start": 231,
		"end": 232,
		"match": ";"
	},
	{
		"type": "class_name",
		"start": 237,
		"end": 243,
		"match": "String"
	},
	{
		"type": "identifier",
		"start": 244,
		"end": 249,
		"match": "empty"
	},
	{
		"type": "operator",
		"start": 250,
		"end": 251,
		"match": "="
	},
	{
		"type": "string",
		"start": 252,
		"end": 254,
		"match": "\"\""
	},
	{
		"type": "punctuation",
		"start": 254,
		"end": 255,
		"match": ";"
	},
	{
		"type": "keyword",
		"start": 260,
		"end": 264,
		"match": "char"
	},
	{
		"type": "identifier",
		"start": 265,
		"end": 266,
		"match": "a"
	},
	{
		"type": "operator",
		"start": 267,
		"end": 268,
		"match": "="
	},
	{
		"type": "string",
		"start": 269,
		"end": 272,
		"match": "'a'"
	},
	{
		"type": "punctuation",
		"start": 272,
		"end": 273,
		"match": ","
	},
	{
		"type": "identifier",
		"start": 274,
		"end": 279,
		"match": "quote"
	},
	{
		"type": "operator",
		"start": 280,
		"end": 281,
		"match": "="
	},
	{
		"type": "string",
		"start": 282,
		"end": 283,
		"match": "'"
	},
	{
		"type": "string_escape",
		"start": 283,
		"end": 285,
		"match": "\\'"
	},
	{
		"type": "string",
		"start": 285,
		"end": 286,
		"match": "'"
	},
	{
		"type": "punctuation",
		"start": 286,
		"end": 287,
		"match": ","
	},
	{
		"type": "identifier",
		"start": 288,
		"end": 290,
		"match": "nl"
	},
	{
		"type": "operator",
		"start": 291,
		"end": 292,
		"match": "="
	},
	{
		"type": "string",
		"start": 293,
		"end": 294,
		"match": "'"
	},
	{
		"type": "string_escape",
		"start": 294,
		"end": 296,
		"match": "\\n"
	},
	{
		"type": "string",
		"start": 296,
		"end": 297,
		"match": "'"
	},
	{
		"type": "punctuation",
		"start": 297,
		"end": 298,
		"match": ","
	},
	{
		"type": "identifier",
		"start": 299,
		"end": 302,
		"match": "oct"
	},
	{
		"type": "operator",
		"start": 303,
		"end": 304,
		"match": "="
	},
	{
		"type": "string",
		"start": 305,
		"end": 306,
		"match": "'"
	},
	{
		"type": "string_escape",
		"start": 306,
		"end": 310,
		"match": "\\177"
	},
	{
		"type": "string",
		"start": 310,
		"end": 311,
		"match": "'"
	},
	{
		"type": "punctuation",
		"start": 311,
		"end": 312,
		"match": ","
	},
	{
		"type": "identifier",
		"start": 313,
		"end": 316,
		"match": "uni"
	},
	{
		"type": "operator",
		"start": 317,
		"end": 318,
		"match": "="
	},
	{
		"type": "string",
		"start": 319,
		"end": 320,
		"match": "'"
	},
	{
		"type": "string_escape",
		"start": 320,
		"end": 326,
		"match": "\\u00e9"
	},
	{
		"type": "string",
		"start": 326,
		"end": 327,
		"match": "'"
	},
	{
		"type": "punctuation",
		"start": 327,
		"end": 328,
		"match": ","
	},
	{
		"type": "identifier",
		"start": 329,
		"end": 331,
		"match": "dq"
	},
	{
		"type": "operator",
		"start": 332,
		"end": 333,
		"match": "="
	},
	{
		"type": "string",
		"start": 334,
		"end": 337,
		"match": "'\"'"
	},
	{
		"type": "punctuation",
		"start": 337,
		"end": 338,
		"match": ";"
	},
	{
		"type": "class_name",
		"start": 343,
		"end": 349,
		"match": "String"
	},
	{
		"type": "identifier",
		"start": 350,
		"end": 355,
		"match": "block"
	},
	{
		"type": "operator",
		"start": 356,
		"end": 357,
		"match": "="
	},
	{
		"type": "string",
		"start": 358,
		"end": 402,
		"match": "\"\"\"\n        Dear \"user\",\n          indented "
	},
	{
		"type": "string_escape",
		"start": 402,
		"end": 404,
		"match": "\\\""
	},
	{
		"type": "string",
		"start": 404,
		"end": 412,
		"match": "\"\"  and "
	},
	{
		"type": "string_escape",
		"start": 412,
		"end": 414,
		"match": "\\t"
	},
	{
		"type": "string",
		"start": 414,
		"end": 440,
		"match": " escapes\n        line one "
	},
	{
		"type": "string_escape",
		"start": 440,
		"end": 441,
		"match": "\\"
	},
	{
		"type": "string",
		"start": 441,
		"end": 482,
		"match": "\n        continued, then a trailing space"
	},
	{
		"type": "string_escape",
		"start": 482,
		"end": 484,
		"match": "\\s"
	},
	{
		"type": "string",
		"start": 484,
		"end": 493,
		"match": "\n        "
	},
	{
		"type": "string",
		"start": 493,
		"end": 496,
		"match": "\"\"\""
	},
	{
		"type": "punctuation",
		"start": 496,
		"end": 497,
		"match": ";"
	},
	{
		"type": "class_name",
		"start": 502,
		"end": 508,
		"match": "String"
	},
	{
		"type": "identifier",
		"start": 509,
		"end": 515,
		"match": "inline"
	},
	{
		"type": "operator",
		"start": 516,
		"end": 517,
		"match": "="
	},
	{
		"type": "string",
		"start": 518,
		"end": 533,
		"match": "\"\"\"\n        one"
	},
	{
		"type": "string",
		"start": 533,
		"end": 536,
		"match": "\"\"\""
	},
	{
		"type": "operator",
		"start": 537,
		"end": 538,
		"match": "+"
	},
	{
		"type": "string",
		"start": 539,
		"end": 544,
		"match": "\"two\""
	},
	{
		"type": "punctuation",
		"start": 544,
		"end": 545,
		"match": ";"
	},
	{
		"type": "class_name",
		"start": 550,
		"end": 556,
		"match": "String"
	},
	{
		"type": "identifier",
		"start": 557,
		"end": 561,
		"match": "keys"
	},
	{
		"type": "operator",
		"start": 562,
		"end": 563,
		"match": "="
	},
	{
		"type": "string",
		"start": 564,
		"end": 592,
		"match": "\"\"\"\n        {\"key\": \"value\"}"
	},
	{
		"type": "string",
		"start": 592,
		"end": 595,
		"match": "\"\"\""
	},
	{
		"type": "punctuation",
		"start": 595,
		"end": 596,
		"match": ";"
	},
	{
		"type": "punctuation",
		"start": 597,
		"end": 598,
		"match": "}"
	}
];
