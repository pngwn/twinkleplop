export const test = [
	{
		"type": "keyword",
		"start": 0,
		"end": 3,
		"match": "let"
	},
	{
		"type": "identifier",
		"start": 4,
		"end": 9,
		"match": "plain"
	},
	{
		"type": "operator",
		"start": 10,
		"end": 11,
		"match": "="
	},
	{
		"type": "string",
		"start": 12,
		"end": 16,
		"match": "\"tab"
	},
	{
		"type": "string_escape",
		"start": 16,
		"end": 18,
		"match": "\\t"
	},
	{
		"type": "string",
		"start": 18,
		"end": 21,
		"match": "new"
	},
	{
		"type": "string_escape",
		"start": 21,
		"end": 23,
		"match": "\\n"
	},
	{
		"type": "string",
		"start": 23,
		"end": 28,
		"match": "quote"
	},
	{
		"type": "string_escape",
		"start": 28,
		"end": 30,
		"match": "\\\""
	},
	{
		"type": "string",
		"start": 30,
		"end": 34,
		"match": "back"
	},
	{
		"type": "string_escape",
		"start": 34,
		"end": 36,
		"match": "\\\\"
	},
	{
		"type": "string",
		"start": 36,
		"end": 39,
		"match": "nul"
	},
	{
		"type": "string_escape",
		"start": 39,
		"end": 41,
		"match": "\\0"
	},
	{
		"type": "string",
		"start": 41,
		"end": 42,
		"match": " "
	},
	{
		"type": "string_escape",
		"start": 42,
		"end": 51,
		"match": "\\u{1F331}"
	},
	{
		"type": "string",
		"start": 51,
		"end": 52,
		"match": "\""
	},
	{
		"type": "keyword",
		"start": 53,
		"end": 56,
		"match": "let"
	},
	{
		"type": "identifier",
		"start": 57,
		"end": 69,
		"match": "interpolated"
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
		"end": 79,
		"match": "\"rows: "
	},
	{
		"type": "punctuation",
		"start": 79,
		"end": 81,
		"match": "\\("
	},
	{
		"type": "identifier",
		"start": 81,
		"end": 85,
		"match": "plot"
	},
	{
		"type": "punctuation",
		"start": 85,
		"end": 86,
		"match": "."
	},
	{
		"type": "identifier",
		"start": 86,
		"end": 90,
		"match": "rows"
	},
	{
		"type": "punctuation",
		"start": 90,
		"end": 91,
		"match": "."
	},
	{
		"type": "identifier",
		"start": 91,
		"end": 96,
		"match": "count"
	},
	{
		"type": "punctuation",
		"start": 96,
		"end": 97,
		"match": ")"
	},
	{
		"type": "string",
		"start": 97,
		"end": 105,
		"match": ", name: "
	},
	{
		"type": "punctuation",
		"start": 105,
		"end": 107,
		"match": "\\("
	},
	{
		"type": "identifier",
		"start": 107,
		"end": 111,
		"match": "plot"
	},
	{
		"type": "punctuation",
		"start": 111,
		"end": 112,
		"match": "."
	},
	{
		"type": "identifier",
		"start": 112,
		"end": 116,
		"match": "name"
	},
	{
		"type": "punctuation",
		"start": 116,
		"end": 117,
		"match": "."
	},
	{
		"type": "function",
		"start": 117,
		"end": 127,
		"match": "uppercased"
	},
	{
		"type": "punctuation",
		"start": 127,
		"end": 130,
		"match": "())"
	},
	{
		"type": "string",
		"start": 130,
		"end": 131,
		"match": "\""
	},
	{
		"type": "keyword",
		"start": 132,
		"end": 135,
		"match": "let"
	},
	{
		"type": "identifier",
		"start": 136,
		"end": 142,
		"match": "nested"
	},
	{
		"type": "operator",
		"start": 143,
		"end": 144,
		"match": "="
	},
	{
		"type": "string",
		"start": 145,
		"end": 152,
		"match": "\"outer "
	},
	{
		"type": "punctuation",
		"start": 152,
		"end": 154,
		"match": "\\("
	},
	{
		"type": "string",
		"start": 154,
		"end": 161,
		"match": "\"inner "
	},
	{
		"type": "punctuation",
		"start": 161,
		"end": 163,
		"match": "\\("
	},
	{
		"type": "identifier",
		"start": 163,
		"end": 168,
		"match": "depth"
	},
	{
		"type": "operator",
		"start": 169,
		"end": 170,
		"match": "+"
	},
	{
		"type": "number",
		"start": 171,
		"end": 172,
		"match": "1"
	},
	{
		"type": "punctuation",
		"start": 172,
		"end": 173,
		"match": ")"
	},
	{
		"type": "string",
		"start": 173,
		"end": 179,
		"match": " done\""
	},
	{
		"type": "punctuation",
		"start": 179,
		"end": 180,
		"match": ")"
	},
	{
		"type": "string",
		"start": 180,
		"end": 185,
		"match": " end\""
	},
	{
		"type": "keyword",
		"start": 186,
		"end": 189,
		"match": "let"
	},
	{
		"type": "identifier",
		"start": 190,
		"end": 194,
		"match": "call"
	},
	{
		"type": "operator",
		"start": 195,
		"end": 196,
		"match": "="
	},
	{
		"type": "string",
		"start": 197,
		"end": 202,
		"match": "\"sum "
	},
	{
		"type": "punctuation",
		"start": 202,
		"end": 204,
		"match": "\\("
	},
	{
		"type": "identifier",
		"start": 204,
		"end": 210,
		"match": "values"
	},
	{
		"type": "punctuation",
		"start": 210,
		"end": 211,
		"match": "."
	},
	{
		"type": "function",
		"start": 211,
		"end": 217,
		"match": "reduce"
	},
	{
		"type": "punctuation",
		"start": 217,
		"end": 218,
		"match": "("
	},
	{
		"type": "number",
		"start": 218,
		"end": 219,
		"match": "0"
	},
	{
		"type": "punctuation",
		"start": 219,
		"end": 220,
		"match": ","
	},
	{
		"type": "punctuation",
		"start": 221,
		"end": 222,
		"match": "{"
	},
	{
		"type": "variable",
		"start": 223,
		"end": 225,
		"match": "$0"
	},
	{
		"type": "operator",
		"start": 226,
		"end": 227,
		"match": "+"
	},
	{
		"type": "variable",
		"start": 228,
		"end": 230,
		"match": "$1"
	},
	{
		"type": "punctuation",
		"start": 231,
		"end": 234,
		"match": "}))"
	},
	{
		"type": "string",
		"start": 234,
		"end": 239,
		"match": " and "
	},
	{
		"type": "punctuation",
		"start": 239,
		"end": 241,
		"match": "\\("
	},
	{
		"type": "function",
		"start": 241,
		"end": 242,
		"match": "f"
	},
	{
		"type": "punctuation",
		"start": 242,
		"end": 243,
		"match": "("
	},
	{
		"type": "function",
		"start": 243,
		"end": 244,
		"match": "g"
	},
	{
		"type": "punctuation",
		"start": 244,
		"end": 245,
		"match": "("
	},
	{
		"type": "number",
		"start": 245,
		"end": 246,
		"match": "1"
	},
	{
		"type": "punctuation",
		"start": 246,
		"end": 248,
		"match": "),"
	},
	{
		"type": "function",
		"start": 249,
		"end": 250,
		"match": "h"
	},
	{
		"type": "punctuation",
		"start": 250,
		"end": 251,
		"match": "("
	},
	{
		"type": "string",
		"start": 251,
		"end": 254,
		"match": "\"x\""
	},
	{
		"type": "punctuation",
		"start": 254,
		"end": 257,
		"match": ")))"
	},
	{
		"type": "string",
		"start": 257,
		"end": 258,
		"match": "\""
	},
	{
		"type": "keyword",
		"start": 259,
		"end": 262,
		"match": "let"
	},
	{
		"type": "identifier",
		"start": 263,
		"end": 266,
		"match": "raw"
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
		"end": 283,
		"match": "#\"a \\n stays, "
	},
	{
		"type": "string_escape",
		"start": 283,
		"end": 286,
		"match": "\\#n"
	},
	{
		"type": "string",
		"start": 286,
		"end": 296,
		"match": " escapes, "
	},
	{
		"type": "punctuation",
		"start": 296,
		"end": 299,
		"match": "\\#("
	},
	{
		"type": "identifier",
		"start": 299,
		"end": 304,
		"match": "value"
	},
	{
		"type": "punctuation",
		"start": 304,
		"end": 305,
		"match": ")"
	},
	{
		"type": "string",
		"start": 305,
		"end": 311,
		"match": " reads"
	},
	{
		"type": "string",
		"start": 311,
		"end": 313,
		"match": "\"#"
	},
	{
		"type": "keyword",
		"start": 314,
		"end": 317,
		"match": "let"
	},
	{
		"type": "identifier",
		"start": 318,
		"end": 323,
		"match": "rawer"
	},
	{
		"type": "operator",
		"start": 324,
		"end": 325,
		"match": "="
	},
	{
		"type": "string",
		"start": 326,
		"end": 351,
		"match": "##\"one #\"quote\"# inside, "
	},
	{
		"type": "punctuation",
		"start": 351,
		"end": 355,
		"match": "\\##("
	},
	{
		"type": "identifier",
		"start": 355,
		"end": 356,
		"match": "x"
	},
	{
		"type": "punctuation",
		"start": 356,
		"end": 357,
		"match": ")"
	},
	{
		"type": "string",
		"start": 357,
		"end": 362,
		"match": " here"
	},
	{
		"type": "string",
		"start": 362,
		"end": 365,
		"match": "\"##"
	},
	{
		"type": "keyword",
		"start": 366,
		"end": 369,
		"match": "let"
	},
	{
		"type": "identifier",
		"start": 370,
		"end": 376,
		"match": "single"
	},
	{
		"type": "operator",
		"start": 377,
		"end": 378,
		"match": "="
	},
	{
		"type": "string",
		"start": 379,
		"end": 382,
		"match": "#\"\""
	},
	{
		"type": "string",
		"start": 382,
		"end": 384,
		"match": "\"#"
	},
	{
		"type": "keyword",
		"start": 385,
		"end": 388,
		"match": "let"
	},
	{
		"type": "identifier",
		"start": 389,
		"end": 394,
		"match": "empty"
	},
	{
		"type": "operator",
		"start": 395,
		"end": 396,
		"match": "="
	},
	{
		"type": "string",
		"start": 397,
		"end": 399,
		"match": "#\""
	},
	{
		"type": "string",
		"start": 399,
		"end": 401,
		"match": "\"#"
	},
	{
		"type": "keyword",
		"start": 402,
		"end": 405,
		"match": "let"
	},
	{
		"type": "identifier",
		"start": 406,
		"end": 411,
		"match": "multi"
	},
	{
		"type": "operator",
		"start": 412,
		"end": 413,
		"match": "="
	},
	{
		"type": "string",
		"start": 414,
		"end": 458,
		"match": "\"\"\"\n    first line\n    second \"quoted\" with "
	},
	{
		"type": "punctuation",
		"start": 458,
		"end": 460,
		"match": "\\("
	},
	{
		"type": "identifier",
		"start": 460,
		"end": 465,
		"match": "count"
	},
	{
		"type": "punctuation",
		"start": 465,
		"end": 466,
		"match": ")"
	},
	{
		"type": "string",
		"start": 466,
		"end": 471,
		"match": " and "
	},
	{
		"type": "string_escape",
		"start": 471,
		"end": 472,
		"match": "\\"
	},
	{
		"type": "string",
		"start": 472,
		"end": 491,
		"match": "\n    continued\n    "
	},
	{
		"type": "string",
		"start": 491,
		"end": 494,
		"match": "\"\"\""
	},
	{
		"type": "keyword",
		"start": 495,
		"end": 498,
		"match": "let"
	},
	{
		"type": "identifier",
		"start": 499,
		"end": 507,
		"match": "rawMulti"
	},
	{
		"type": "operator",
		"start": 508,
		"end": 509,
		"match": "="
	},
	{
		"type": "string",
		"start": 510,
		"end": 538,
		"match": "#\"\"\"\n    keeps \\n but reads "
	},
	{
		"type": "punctuation",
		"start": 538,
		"end": 541,
		"match": "\\#("
	},
	{
		"type": "identifier",
		"start": 541,
		"end": 542,
		"match": "x"
	},
	{
		"type": "punctuation",
		"start": 542,
		"end": 543,
		"match": ")"
	},
	{
		"type": "string",
		"start": 543,
		"end": 562,
		"match": "\n    ends here\n    "
	},
	{
		"type": "string",
		"start": 562,
		"end": 566,
		"match": "\"\"\"#"
	},
	{
		"type": "keyword",
		"start": 567,
		"end": 570,
		"match": "let"
	},
	{
		"type": "identifier",
		"start": 571,
		"end": 581,
		"match": "manyPounds"
	},
	{
		"type": "operator",
		"start": 582,
		"end": 583,
		"match": "="
	},
	{
		"type": "string",
		"start": 584,
		"end": 604,
		"match": "####\"deep \"### still"
	},
	{
		"type": "string",
		"start": 604,
		"end": 609,
		"match": "\"####"
	},
	{
		"type": "keyword",
		"start": 610,
		"end": 613,
		"match": "let"
	},
	{
		"type": "identifier",
		"start": 614,
		"end": 621,
		"match": "unicode"
	},
	{
		"type": "operator",
		"start": 622,
		"end": 623,
		"match": "="
	},
	{
		"type": "string",
		"start": 624,
		"end": 625,
		"match": "\""
	},
	{
		"type": "string_escape",
		"start": 625,
		"end": 631,
		"match": "\\u{41}"
	},
	{
		"type": "string_escape",
		"start": 631,
		"end": 640,
		"match": "\\u{1F600}"
	},
	{
		"type": "string",
		"start": 640,
		"end": 641,
		"match": "\""
	},
	{
		"type": "keyword",
		"start": 642,
		"end": 645,
		"match": "let"
	},
	{
		"type": "identifier",
		"start": 646,
		"end": 651,
		"match": "after"
	},
	{
		"type": "operator",
		"start": 652,
		"end": 653,
		"match": "="
	},
	{
		"type": "number",
		"start": 654,
		"end": 655,
		"match": "1"
	}
];
