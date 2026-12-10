export const test = [
	{
		"type": "keyword",
		"start": 0,
		"end": 3,
		"match": "var"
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
		"end": 35,
		"match": " back"
	},
	{
		"type": "string_escape",
		"start": 35,
		"end": 37,
		"match": "\\\\"
	},
	{
		"type": "string",
		"start": 37,
		"end": 41,
		"match": " hex"
	},
	{
		"type": "string_escape",
		"start": 41,
		"end": 45,
		"match": "\\x41"
	},
	{
		"type": "string",
		"start": 45,
		"end": 46,
		"match": " "
	},
	{
		"type": "string_escape",
		"start": 46,
		"end": 52,
		"match": "\\u00e9"
	},
	{
		"type": "string",
		"start": 52,
		"end": 53,
		"match": " "
	},
	{
		"type": "string_escape",
		"start": 53,
		"end": 63,
		"match": "\\U0001F600"
	},
	{
		"type": "string",
		"start": 63,
		"end": 68,
		"match": " null"
	},
	{
		"type": "string_escape",
		"start": 68,
		"end": 70,
		"match": "\\0"
	},
	{
		"type": "string",
		"start": 70,
		"end": 71,
		"match": "\""
	},
	{
		"type": "punctuation",
		"start": 71,
		"end": 72,
		"match": ";"
	},
	{
		"type": "keyword",
		"start": 73,
		"end": 76,
		"match": "var"
	},
	{
		"type": "identifier",
		"start": 77,
		"end": 82,
		"match": "bytes"
	},
	{
		"type": "operator",
		"start": 83,
		"end": 84,
		"match": "="
	},
	{
		"type": "string",
		"start": 85,
		"end": 92,
		"match": "\"ascii\""
	},
	{
		"type": "string",
		"start": 92,
		"end": 94,
		"match": "u8"
	},
	{
		"type": "punctuation",
		"start": 94,
		"end": 95,
		"match": ";"
	},
	{
		"type": "keyword",
		"start": 96,
		"end": 99,
		"match": "var"
	},
	{
		"type": "identifier",
		"start": 100,
		"end": 104,
		"match": "path"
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
		"end": 118,
		"match": "@\"C:\\files\\"
	},
	{
		"type": "string_escape",
		"start": 118,
		"end": 120,
		"match": "\"\""
	},
	{
		"type": "string",
		"start": 120,
		"end": 126,
		"match": "quoted"
	},
	{
		"type": "string_escape",
		"start": 126,
		"end": 128,
		"match": "\"\""
	},
	{
		"type": "string",
		"start": 128,
		"end": 133,
		"match": "\\end\""
	},
	{
		"type": "punctuation",
		"start": 133,
		"end": 134,
		"match": ";"
	},
	{
		"type": "keyword",
		"start": 135,
		"end": 138,
		"match": "var"
	},
	{
		"type": "identifier",
		"start": 139,
		"end": 144,
		"match": "lines"
	},
	{
		"type": "operator",
		"start": 145,
		"end": 146,
		"match": "="
	},
	{
		"type": "string",
		"start": 147,
		"end": 162,
		"match": "@\"first\nsecond "
	},
	{
		"type": "string_escape",
		"start": 162,
		"end": 164,
		"match": "\"\""
	},
	{
		"type": "string",
		"start": 164,
		"end": 170,
		"match": "quoted"
	},
	{
		"type": "string_escape",
		"start": 170,
		"end": 172,
		"match": "\"\""
	},
	{
		"type": "string",
		"start": 172,
		"end": 179,
		"match": "\nthird\""
	},
	{
		"type": "punctuation",
		"start": 179,
		"end": 180,
		"match": ";"
	},
	{
		"type": "keyword",
		"start": 181,
		"end": 184,
		"match": "var"
	},
	{
		"type": "identifier",
		"start": 185,
		"end": 187,
		"match": "ch"
	},
	{
		"type": "operator",
		"start": 188,
		"end": 189,
		"match": "="
	},
	{
		"type": "string",
		"start": 190,
		"end": 193,
		"match": "'a'"
	},
	{
		"type": "punctuation",
		"start": 193,
		"end": 194,
		"match": ";"
	},
	{
		"type": "keyword",
		"start": 195,
		"end": 198,
		"match": "var"
	},
	{
		"type": "identifier",
		"start": 199,
		"end": 202,
		"match": "esc"
	},
	{
		"type": "operator",
		"start": 203,
		"end": 204,
		"match": "="
	},
	{
		"type": "string",
		"start": 205,
		"end": 206,
		"match": "'"
	},
	{
		"type": "string_escape",
		"start": 206,
		"end": 208,
		"match": "\\'"
	},
	{
		"type": "string",
		"start": 208,
		"end": 209,
		"match": "'"
	},
	{
		"type": "punctuation",
		"start": 209,
		"end": 210,
		"match": ";"
	},
	{
		"type": "keyword",
		"start": 211,
		"end": 214,
		"match": "var"
	},
	{
		"type": "identifier",
		"start": 215,
		"end": 218,
		"match": "uni"
	},
	{
		"type": "operator",
		"start": 219,
		"end": 220,
		"match": "="
	},
	{
		"type": "string",
		"start": 221,
		"end": 222,
		"match": "'"
	},
	{
		"type": "string_escape",
		"start": 222,
		"end": 228,
		"match": "\\u0041"
	},
	{
		"type": "string",
		"start": 228,
		"end": 229,
		"match": "'"
	},
	{
		"type": "punctuation",
		"start": 229,
		"end": 230,
		"match": ";"
	},
	{
		"type": "keyword",
		"start": 231,
		"end": 234,
		"match": "var"
	},
	{
		"type": "identifier",
		"start": 235,
		"end": 239,
		"match": "name"
	},
	{
		"type": "operator",
		"start": 240,
		"end": 241,
		"match": "="
	},
	{
		"type": "string",
		"start": 242,
		"end": 249,
		"match": "\"World\""
	},
	{
		"type": "punctuation",
		"start": 249,
		"end": 250,
		"match": ";"
	},
	{
		"type": "keyword",
		"start": 251,
		"end": 254,
		"match": "var"
	},
	{
		"type": "identifier",
		"start": 255,
		"end": 260,
		"match": "greet"
	},
	{
		"type": "operator",
		"start": 261,
		"end": 262,
		"match": "="
	},
	{
		"type": "string",
		"start": 263,
		"end": 272,
		"match": "$\"Hello, "
	},
	{
		"type": "punctuation",
		"start": 272,
		"end": 273,
		"match": "{"
	},
	{
		"type": "identifier",
		"start": 273,
		"end": 277,
		"match": "name"
	},
	{
		"type": "punctuation",
		"start": 277,
		"end": 278,
		"match": "}"
	},
	{
		"type": "string",
		"start": 278,
		"end": 280,
		"match": "! "
	},
	{
		"type": "string_escape",
		"start": 280,
		"end": 282,
		"match": "{{"
	},
	{
		"type": "string",
		"start": 282,
		"end": 292,
		"match": "not a hole"
	},
	{
		"type": "string_escape",
		"start": 292,
		"end": 294,
		"match": "}}"
	},
	{
		"type": "string",
		"start": 294,
		"end": 295,
		"match": " "
	},
	{
		"type": "punctuation",
		"start": 295,
		"end": 296,
		"match": "{"
	},
	{
		"type": "identifier",
		"start": 296,
		"end": 300,
		"match": "name"
	},
	{
		"type": "punctuation",
		"start": 300,
		"end": 301,
		"match": "."
	},
	{
		"type": "identifier",
		"start": 301,
		"end": 307,
		"match": "Length"
	},
	{
		"type": "punctuation",
		"start": 307,
		"end": 308,
		"match": ","
	},
	{
		"type": "number",
		"start": 308,
		"end": 309,
		"match": "5"
	},
	{
		"type": "punctuation",
		"start": 309,
		"end": 310,
		"match": ":"
	},
	{
		"type": "string",
		"start": 310,
		"end": 312,
		"match": "D3"
	},
	{
		"type": "punctuation",
		"start": 312,
		"end": 313,
		"match": "}"
	},
	{
		"type": "string",
		"start": 313,
		"end": 314,
		"match": " "
	},
	{
		"type": "punctuation",
		"start": 314,
		"end": 316,
		"match": "{("
	},
	{
		"type": "identifier",
		"start": 316,
		"end": 320,
		"match": "name"
	},
	{
		"type": "keyword",
		"start": 321,
		"end": 323,
		"match": "is"
	},
	{
		"type": "null",
		"start": 324,
		"end": 328,
		"match": "null"
	},
	{
		"type": "operator",
		"start": 329,
		"end": 330,
		"match": "?"
	},
	{
		"type": "string",
		"start": 331,
		"end": 334,
		"match": "\"?\""
	},
	{
		"type": "punctuation",
		"start": 335,
		"end": 336,
		"match": ":"
	},
	{
		"type": "identifier",
		"start": 337,
		"end": 341,
		"match": "name"
	},
	{
		"type": "punctuation",
		"start": 341,
		"end": 343,
		"match": ")}"
	},
	{
		"type": "string",
		"start": 343,
		"end": 344,
		"match": "\""
	},
	{
		"type": "punctuation",
		"start": 344,
		"end": 345,
		"match": ";"
	},
	{
		"type": "keyword",
		"start": 346,
		"end": 349,
		"match": "var"
	},
	{
		"type": "identifier",
		"start": 350,
		"end": 356,
		"match": "nested"
	},
	{
		"type": "operator",
		"start": 357,
		"end": 358,
		"match": "="
	},
	{
		"type": "string",
		"start": 359,
		"end": 367,
		"match": "$\"outer "
	},
	{
		"type": "punctuation",
		"start": 367,
		"end": 368,
		"match": "{"
	},
	{
		"type": "string",
		"start": 368,
		"end": 376,
		"match": "$\"inner "
	},
	{
		"type": "punctuation",
		"start": 376,
		"end": 377,
		"match": "{"
	},
	{
		"type": "identifier",
		"start": 377,
		"end": 381,
		"match": "name"
	},
	{
		"type": "punctuation",
		"start": 381,
		"end": 382,
		"match": "}"
	},
	{
		"type": "string",
		"start": 382,
		"end": 383,
		"match": "\""
	},
	{
		"type": "punctuation",
		"start": 383,
		"end": 384,
		"match": "}"
	},
	{
		"type": "string",
		"start": 384,
		"end": 390,
		"match": " done\""
	},
	{
		"type": "punctuation",
		"start": 390,
		"end": 391,
		"match": ";"
	},
	{
		"type": "keyword",
		"start": 392,
		"end": 395,
		"match": "var"
	},
	{
		"type": "identifier",
		"start": 396,
		"end": 408,
		"match": "verbatimHole"
	},
	{
		"type": "operator",
		"start": 409,
		"end": 410,
		"match": "="
	},
	{
		"type": "string",
		"start": 411,
		"end": 417,
		"match": "$@\"C:\\"
	},
	{
		"type": "punctuation",
		"start": 417,
		"end": 418,
		"match": "{"
	},
	{
		"type": "identifier",
		"start": 418,
		"end": 422,
		"match": "name"
	},
	{
		"type": "punctuation",
		"start": 422,
		"end": 423,
		"match": "}"
	},
	{
		"type": "string",
		"start": 423,
		"end": 424,
		"match": "\\"
	},
	{
		"type": "string_escape",
		"start": 424,
		"end": 426,
		"match": "\"\""
	},
	{
		"type": "string",
		"start": 426,
		"end": 427,
		"match": "x"
	},
	{
		"type": "string_escape",
		"start": 427,
		"end": 429,
		"match": "\"\""
	},
	{
		"type": "string",
		"start": 429,
		"end": 430,
		"match": "\""
	},
	{
		"type": "punctuation",
		"start": 430,
		"end": 431,
		"match": ";"
	},
	{
		"type": "keyword",
		"start": 432,
		"end": 435,
		"match": "var"
	},
	{
		"type": "identifier",
		"start": 436,
		"end": 449,
		"match": "verbatimHole2"
	},
	{
		"type": "operator",
		"start": 450,
		"end": 451,
		"match": "="
	},
	{
		"type": "string",
		"start": 452,
		"end": 455,
		"match": "@$\""
	},
	{
		"type": "punctuation",
		"start": 455,
		"end": 456,
		"match": "{"
	},
	{
		"type": "identifier",
		"start": 456,
		"end": 460,
		"match": "name"
	},
	{
		"type": "punctuation",
		"start": 460,
		"end": 461,
		"match": "}"
	},
	{
		"type": "string",
		"start": 461,
		"end": 467,
		"match": "\nnext "
	},
	{
		"type": "punctuation",
		"start": 467,
		"end": 468,
		"match": "{"
	},
	{
		"type": "identifier",
		"start": 468,
		"end": 472,
		"match": "name"
	},
	{
		"type": "punctuation",
		"start": 472,
		"end": 473,
		"match": "."
	},
	{
		"type": "function",
		"start": 473,
		"end": 480,
		"match": "ToUpper"
	},
	{
		"type": "punctuation",
		"start": 480,
		"end": 483,
		"match": "()}"
	},
	{
		"type": "string",
		"start": 483,
		"end": 484,
		"match": "\""
	},
	{
		"type": "punctuation",
		"start": 484,
		"end": 485,
		"match": ";"
	},
	{
		"type": "keyword",
		"start": 486,
		"end": 489,
		"match": "var"
	},
	{
		"type": "identifier",
		"start": 490,
		"end": 493,
		"match": "fmt"
	},
	{
		"type": "operator",
		"start": 494,
		"end": 495,
		"match": "="
	},
	{
		"type": "string",
		"start": 496,
		"end": 498,
		"match": "$\""
	},
	{
		"type": "punctuation",
		"start": 498,
		"end": 499,
		"match": "{"
	},
	{
		"type": "identifier",
		"start": 499,
		"end": 507,
		"match": "DateTime"
	},
	{
		"type": "punctuation",
		"start": 507,
		"end": 508,
		"match": "."
	},
	{
		"type": "identifier",
		"start": 508,
		"end": 511,
		"match": "Now"
	},
	{
		"type": "punctuation",
		"start": 511,
		"end": 512,
		"match": ":"
	},
	{
		"type": "string",
		"start": 512,
		"end": 528,
		"match": "yyyy-MM-dd HH:mm"
	},
	{
		"type": "punctuation",
		"start": 528,
		"end": 529,
		"match": "}"
	},
	{
		"type": "string",
		"start": 529,
		"end": 530,
		"match": "\""
	},
	{
		"type": "punctuation",
		"start": 530,
		"end": 531,
		"match": ";"
	},
	{
		"type": "keyword",
		"start": 532,
		"end": 535,
		"match": "var"
	},
	{
		"type": "identifier",
		"start": 536,
		"end": 543,
		"match": "aligned"
	},
	{
		"type": "operator",
		"start": 544,
		"end": 545,
		"match": "="
	},
	{
		"type": "string",
		"start": 546,
		"end": 548,
		"match": "$\""
	},
	{
		"type": "punctuation",
		"start": 548,
		"end": 549,
		"match": "{"
	},
	{
		"type": "identifier",
		"start": 549,
		"end": 553,
		"match": "name"
	},
	{
		"type": "punctuation",
		"start": 553,
		"end": 554,
		"match": ","
	},
	{
		"type": "operator",
		"start": 554,
		"end": 555,
		"match": "-"
	},
	{
		"type": "number",
		"start": 555,
		"end": 557,
		"match": "10"
	},
	{
		"type": "punctuation",
		"start": 557,
		"end": 558,
		"match": "}"
	},
	{
		"type": "string",
		"start": 558,
		"end": 560,
		"match": "|\""
	},
	{
		"type": "punctuation",
		"start": 560,
		"end": 561,
		"match": ";"
	},
	{
		"type": "keyword",
		"start": 562,
		"end": 565,
		"match": "var"
	},
	{
		"type": "identifier",
		"start": 566,
		"end": 572,
		"match": "braces"
	},
	{
		"type": "operator",
		"start": 573,
		"end": 574,
		"match": "="
	},
	{
		"type": "string",
		"start": 575,
		"end": 577,
		"match": "$\""
	},
	{
		"type": "punctuation",
		"start": 577,
		"end": 578,
		"match": "{"
	},
	{
		"type": "keyword",
		"start": 578,
		"end": 581,
		"match": "new"
	},
	{
		"type": "punctuation",
		"start": 582,
		"end": 583,
		"match": "{"
	},
	{
		"type": "identifier",
		"start": 584,
		"end": 585,
		"match": "A"
	},
	{
		"type": "operator",
		"start": 586,
		"end": 587,
		"match": "="
	},
	{
		"type": "number",
		"start": 588,
		"end": 589,
		"match": "1"
	},
	{
		"type": "punctuation",
		"start": 590,
		"end": 592,
		"match": "}."
	},
	{
		"type": "identifier",
		"start": 592,
		"end": 593,
		"match": "A"
	},
	{
		"type": "punctuation",
		"start": 593,
		"end": 594,
		"match": "}"
	},
	{
		"type": "string",
		"start": 594,
		"end": 595,
		"match": "\""
	},
	{
		"type": "punctuation",
		"start": 595,
		"end": 596,
		"match": ";"
	},
	{
		"type": "keyword",
		"start": 597,
		"end": 600,
		"match": "var"
	},
	{
		"type": "identifier",
		"start": 601,
		"end": 605,
		"match": "call"
	},
	{
		"type": "operator",
		"start": 606,
		"end": 607,
		"match": "="
	},
	{
		"type": "string",
		"start": 608,
		"end": 610,
		"match": "$\""
	},
	{
		"type": "punctuation",
		"start": 610,
		"end": 611,
		"match": "{"
	},
	{
		"type": "keyword",
		"start": 611,
		"end": 617,
		"match": "string"
	},
	{
		"type": "punctuation",
		"start": 617,
		"end": 618,
		"match": "."
	},
	{
		"type": "function",
		"start": 618,
		"end": 622,
		"match": "Join"
	},
	{
		"type": "punctuation",
		"start": 622,
		"end": 623,
		"match": "("
	},
	{
		"type": "string",
		"start": 623,
		"end": 627,
		"match": "\", \""
	},
	{
		"type": "punctuation",
		"start": 627,
		"end": 628,
		"match": ","
	},
	{
		"type": "keyword",
		"start": 629,
		"end": 632,
		"match": "new"
	},
	{
		"type": "punctuation",
		"start": 632,
		"end": 634,
		"match": "[]"
	},
	{
		"type": "punctuation",
		"start": 635,
		"end": 636,
		"match": "{"
	},
	{
		"type": "string",
		"start": 637,
		"end": 640,
		"match": "\"a\""
	},
	{
		"type": "punctuation",
		"start": 640,
		"end": 641,
		"match": ","
	},
	{
		"type": "string",
		"start": 642,
		"end": 645,
		"match": "\"b\""
	},
	{
		"type": "punctuation",
		"start": 646,
		"end": 649,
		"match": "})}"
	},
	{
		"type": "string",
		"start": 649,
		"end": 650,
		"match": "\""
	},
	{
		"type": "punctuation",
		"start": 650,
		"end": 651,
		"match": ";"
	},
	{
		"type": "keyword",
		"start": 652,
		"end": 655,
		"match": "var"
	},
	{
		"type": "identifier",
		"start": 656,
		"end": 661,
		"match": "emoji"
	},
	{
		"type": "operator",
		"start": 662,
		"end": 663,
		"match": "="
	},
	{
		"type": "string",
		"start": 664,
		"end": 670,
		"match": "\"😀 é\""
	},
	{
		"type": "punctuation",
		"start": 670,
		"end": 671,
		"match": ";"
	}
];
