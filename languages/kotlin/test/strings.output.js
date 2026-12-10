export const test = [
	{
		"type": "keyword",
		"start": 0,
		"end": 3,
		"match": "val"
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
		"end": 25,
		"match": "\"seed packet\""
	},
	{
		"type": "keyword",
		"start": 26,
		"end": 29,
		"match": "val"
	},
	{
		"type": "identifier",
		"start": 30,
		"end": 37,
		"match": "escapes"
	},
	{
		"type": "operator",
		"start": 38,
		"end": 39,
		"match": "="
	},
	{
		"type": "string",
		"start": 40,
		"end": 44,
		"match": "\"tab"
	},
	{
		"type": "string_escape",
		"start": 44,
		"end": 46,
		"match": "\\t"
	},
	{
		"type": "string",
		"start": 46,
		"end": 51,
		"match": "here "
	},
	{
		"type": "string_escape",
		"start": 51,
		"end": 53,
		"match": "\\\""
	},
	{
		"type": "string",
		"start": 53,
		"end": 59,
		"match": "quoted"
	},
	{
		"type": "string_escape",
		"start": 59,
		"end": 61,
		"match": "\\\""
	},
	{
		"type": "string",
		"start": 61,
		"end": 62,
		"match": " "
	},
	{
		"type": "string_escape",
		"start": 62,
		"end": 64,
		"match": "\\\\"
	},
	{
		"type": "string",
		"start": 64,
		"end": 70,
		"match": " back "
	},
	{
		"type": "string_escape",
		"start": 70,
		"end": 72,
		"match": "\\$"
	},
	{
		"type": "string",
		"start": 72,
		"end": 76,
		"match": "5 é "
	},
	{
		"type": "string_escape",
		"start": 76,
		"end": 78,
		"match": "\\n"
	},
	{
		"type": "string",
		"start": 78,
		"end": 79,
		"match": "\""
	},
	{
		"type": "keyword",
		"start": 80,
		"end": 83,
		"match": "val"
	},
	{
		"type": "identifier",
		"start": 84,
		"end": 88,
		"match": "char"
	},
	{
		"type": "operator",
		"start": 89,
		"end": 90,
		"match": "="
	},
	{
		"type": "string",
		"start": 91,
		"end": 94,
		"match": "'a'"
	},
	{
		"type": "keyword",
		"start": 95,
		"end": 98,
		"match": "val"
	},
	{
		"type": "identifier",
		"start": 99,
		"end": 104,
		"match": "chars"
	},
	{
		"type": "operator",
		"start": 105,
		"end": 106,
		"match": "="
	},
	{
		"type": "function",
		"start": 107,
		"end": 113,
		"match": "listOf"
	},
	{
		"type": "punctuation",
		"start": 113,
		"end": 114,
		"match": "("
	},
	{
		"type": "string",
		"start": 114,
		"end": 115,
		"match": "'"
	},
	{
		"type": "string_escape",
		"start": 115,
		"end": 117,
		"match": "\\'"
	},
	{
		"type": "string",
		"start": 117,
		"end": 118,
		"match": "'"
	},
	{
		"type": "punctuation",
		"start": 118,
		"end": 119,
		"match": ","
	},
	{
		"type": "string",
		"start": 120,
		"end": 121,
		"match": "'"
	},
	{
		"type": "string_escape",
		"start": 121,
		"end": 123,
		"match": "\\\\"
	},
	{
		"type": "string",
		"start": 123,
		"end": 124,
		"match": "'"
	},
	{
		"type": "punctuation",
		"start": 124,
		"end": 125,
		"match": ","
	},
	{
		"type": "string",
		"start": 126,
		"end": 127,
		"match": "'"
	},
	{
		"type": "string_escape",
		"start": 127,
		"end": 129,
		"match": "\\n"
	},
	{
		"type": "string",
		"start": 129,
		"end": 130,
		"match": "'"
	},
	{
		"type": "punctuation",
		"start": 130,
		"end": 131,
		"match": ","
	},
	{
		"type": "string",
		"start": 132,
		"end": 135,
		"match": "'A'"
	},
	{
		"type": "punctuation",
		"start": 135,
		"end": 136,
		"match": ","
	},
	{
		"type": "string",
		"start": 137,
		"end": 140,
		"match": "'$'"
	},
	{
		"type": "punctuation",
		"start": 140,
		"end": 141,
		"match": ")"
	},
	{
		"type": "keyword",
		"start": 142,
		"end": 145,
		"match": "val"
	},
	{
		"type": "identifier",
		"start": 146,
		"end": 150,
		"match": "name"
	},
	{
		"type": "operator",
		"start": 151,
		"end": 152,
		"match": "="
	},
	{
		"type": "string",
		"start": 153,
		"end": 158,
		"match": "\"Ada\""
	},
	{
		"type": "keyword",
		"start": 159,
		"end": 162,
		"match": "val"
	},
	{
		"type": "identifier",
		"start": 163,
		"end": 168,
		"match": "short"
	},
	{
		"type": "operator",
		"start": 169,
		"end": 170,
		"match": "="
	},
	{
		"type": "string",
		"start": 171,
		"end": 178,
		"match": "\"hello "
	},
	{
		"type": "variable",
		"start": 178,
		"end": 183,
		"match": "$name"
	},
	{
		"type": "string",
		"start": 183,
		"end": 188,
		"match": " and "
	},
	{
		"type": "variable",
		"start": 188,
		"end": 193,
		"match": "$this"
	},
	{
		"type": "string",
		"start": 193,
		"end": 213,
		"match": ", not $5 or $ alone\""
	},
	{
		"type": "keyword",
		"start": 214,
		"end": 217,
		"match": "val"
	},
	{
		"type": "identifier",
		"start": 218,
		"end": 222,
		"match": "long"
	},
	{
		"type": "operator",
		"start": 223,
		"end": 224,
		"match": "="
	},
	{
		"type": "string",
		"start": 225,
		"end": 233,
		"match": "\"sum is "
	},
	{
		"type": "punctuation",
		"start": 233,
		"end": 235,
		"match": "${"
	},
	{
		"type": "number",
		"start": 235,
		"end": 236,
		"match": "1"
	},
	{
		"type": "operator",
		"start": 237,
		"end": 238,
		"match": "+"
	},
	{
		"type": "number",
		"start": 239,
		"end": 240,
		"match": "2"
	},
	{
		"type": "punctuation",
		"start": 240,
		"end": 241,
		"match": "}"
	},
	{
		"type": "string",
		"start": 241,
		"end": 246,
		"match": " and "
	},
	{
		"type": "punctuation",
		"start": 246,
		"end": 248,
		"match": "${"
	},
	{
		"type": "identifier",
		"start": 248,
		"end": 252,
		"match": "name"
	},
	{
		"type": "punctuation",
		"start": 252,
		"end": 253,
		"match": "."
	},
	{
		"type": "identifier",
		"start": 253,
		"end": 259,
		"match": "length"
	},
	{
		"type": "punctuation",
		"start": 259,
		"end": 260,
		"match": "}"
	},
	{
		"type": "string",
		"start": 260,
		"end": 269,
		"match": " letters\""
	},
	{
		"type": "keyword",
		"start": 270,
		"end": 273,
		"match": "val"
	},
	{
		"type": "identifier",
		"start": 274,
		"end": 280,
		"match": "nested"
	},
	{
		"type": "operator",
		"start": 281,
		"end": 282,
		"match": "="
	},
	{
		"type": "string",
		"start": 283,
		"end": 290,
		"match": "\"outer "
	},
	{
		"type": "punctuation",
		"start": 290,
		"end": 292,
		"match": "${"
	},
	{
		"type": "keyword",
		"start": 292,
		"end": 294,
		"match": "if"
	},
	{
		"type": "punctuation",
		"start": 295,
		"end": 296,
		"match": "("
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
		"type": "function",
		"start": 301,
		"end": 308,
		"match": "isEmpty"
	},
	{
		"type": "punctuation",
		"start": 308,
		"end": 311,
		"match": "())"
	},
	{
		"type": "string",
		"start": 312,
		"end": 318,
		"match": "\"none\""
	},
	{
		"type": "keyword",
		"start": 319,
		"end": 323,
		"match": "else"
	},
	{
		"type": "string",
		"start": 324,
		"end": 331,
		"match": "\"inner "
	},
	{
		"type": "punctuation",
		"start": 331,
		"end": 333,
		"match": "${"
	},
	{
		"type": "identifier",
		"start": 333,
		"end": 337,
		"match": "name"
	},
	{
		"type": "punctuation",
		"start": 337,
		"end": 338,
		"match": "."
	},
	{
		"type": "function",
		"start": 338,
		"end": 347,
		"match": "uppercase"
	},
	{
		"type": "punctuation",
		"start": 347,
		"end": 350,
		"match": "()}"
	},
	{
		"type": "string",
		"start": 350,
		"end": 351,
		"match": "\""
	},
	{
		"type": "punctuation",
		"start": 351,
		"end": 352,
		"match": "}"
	},
	{
		"type": "string",
		"start": 352,
		"end": 358,
		"match": " done\""
	},
	{
		"type": "keyword",
		"start": 359,
		"end": 362,
		"match": "val"
	},
	{
		"type": "identifier",
		"start": 363,
		"end": 369,
		"match": "braces"
	},
	{
		"type": "operator",
		"start": 370,
		"end": 371,
		"match": "="
	},
	{
		"type": "string",
		"start": 372,
		"end": 379,
		"match": "\"count "
	},
	{
		"type": "punctuation",
		"start": 379,
		"end": 381,
		"match": "${"
	},
	{
		"type": "function",
		"start": 381,
		"end": 387,
		"match": "listOf"
	},
	{
		"type": "punctuation",
		"start": 387,
		"end": 388,
		"match": "("
	},
	{
		"type": "number",
		"start": 388,
		"end": 389,
		"match": "1"
	},
	{
		"type": "punctuation",
		"start": 389,
		"end": 390,
		"match": ","
	},
	{
		"type": "number",
		"start": 391,
		"end": 392,
		"match": "2"
	},
	{
		"type": "punctuation",
		"start": 392,
		"end": 394,
		"match": ")."
	},
	{
		"type": "function",
		"start": 394,
		"end": 397,
		"match": "map"
	},
	{
		"type": "punctuation",
		"start": 398,
		"end": 399,
		"match": "{"
	},
	{
		"type": "builtin",
		"start": 400,
		"end": 402,
		"match": "it"
	},
	{
		"type": "operator",
		"start": 403,
		"end": 404,
		"match": "*"
	},
	{
		"type": "number",
		"start": 405,
		"end": 406,
		"match": "2"
	},
	{
		"type": "punctuation",
		"start": 407,
		"end": 409,
		"match": "}."
	},
	{
		"type": "function",
		"start": 409,
		"end": 412,
		"match": "sum"
	},
	{
		"type": "punctuation",
		"start": 412,
		"end": 415,
		"match": "()}"
	},
	{
		"type": "string",
		"start": 415,
		"end": 422,
		"match": " items\""
	},
	{
		"type": "keyword",
		"start": 423,
		"end": 426,
		"match": "val"
	},
	{
		"type": "identifier",
		"start": 427,
		"end": 430,
		"match": "map"
	},
	{
		"type": "operator",
		"start": 431,
		"end": 432,
		"match": "="
	},
	{
		"type": "string",
		"start": 433,
		"end": 434,
		"match": "\""
	},
	{
		"type": "punctuation",
		"start": 434,
		"end": 436,
		"match": "${"
	},
	{
		"type": "function",
		"start": 436,
		"end": 441,
		"match": "mapOf"
	},
	{
		"type": "punctuation",
		"start": 441,
		"end": 442,
		"match": "("
	},
	{
		"type": "string",
		"start": 442,
		"end": 445,
		"match": "\"a\""
	},
	{
		"type": "identifier",
		"start": 446,
		"end": 448,
		"match": "to"
	},
	{
		"type": "number",
		"start": 449,
		"end": 450,
		"match": "1"
	},
	{
		"type": "punctuation",
		"start": 450,
		"end": 452,
		"match": ")["
	},
	{
		"type": "string",
		"start": 452,
		"end": 455,
		"match": "\"a\""
	},
	{
		"type": "punctuation",
		"start": 455,
		"end": 457,
		"match": "]}"
	},
	{
		"type": "string",
		"start": 457,
		"end": 458,
		"match": "\""
	},
	{
		"type": "keyword",
		"start": 459,
		"end": 462,
		"match": "val"
	},
	{
		"type": "identifier",
		"start": 463,
		"end": 466,
		"match": "raw"
	},
	{
		"type": "operator",
		"start": 467,
		"end": 468,
		"match": "="
	},
	{
		"type": "string",
		"start": 469,
		"end": 483,
		"match": "\"\"\"\n    |Dear "
	},
	{
		"type": "variable",
		"start": 483,
		"end": 488,
		"match": "$name"
	},
	{
		"type": "string",
		"start": 488,
		"end": 502,
		"match": ",\n    |total: "
	},
	{
		"type": "punctuation",
		"start": 502,
		"end": 504,
		"match": "${"
	},
	{
		"type": "number",
		"start": 504,
		"end": 505,
		"match": "3"
	},
	{
		"type": "operator",
		"start": 506,
		"end": 507,
		"match": "*"
	},
	{
		"type": "number",
		"start": 508,
		"end": 509,
		"match": "4"
	},
	{
		"type": "punctuation",
		"start": 509,
		"end": 510,
		"match": "}"
	},
	{
		"type": "string",
		"start": 510,
		"end": 549,
		"match": "\n    |a \"quote\" and \\n stays as is\n    "
	},
	{
		"type": "string",
		"start": 549,
		"end": 552,
		"match": "\"\"\""
	},
	{
		"type": "punctuation",
		"start": 552,
		"end": 553,
		"match": "."
	},
	{
		"type": "function",
		"start": 553,
		"end": 563,
		"match": "trimMargin"
	},
	{
		"type": "punctuation",
		"start": 563,
		"end": 565,
		"match": "()"
	},
	{
		"type": "keyword",
		"start": 566,
		"end": 569,
		"match": "val"
	},
	{
		"type": "identifier",
		"start": 570,
		"end": 584,
		"match": "trailingQuotes"
	},
	{
		"type": "operator",
		"start": 585,
		"end": 586,
		"match": "="
	},
	{
		"type": "string",
		"start": 587,
		"end": 606,
		"match": "\"\"\"ends with quotes"
	},
	{
		"type": "string",
		"start": 606,
		"end": 611,
		"match": "\"\"\"\"\""
	},
	{
		"type": "keyword",
		"start": 612,
		"end": 615,
		"match": "val"
	},
	{
		"type": "identifier",
		"start": 616,
		"end": 624,
		"match": "emptyRaw"
	},
	{
		"type": "operator",
		"start": 625,
		"end": 626,
		"match": "="
	},
	{
		"type": "string",
		"start": 627,
		"end": 630,
		"match": "\"\"\""
	},
	{
		"type": "string",
		"start": 630,
		"end": 633,
		"match": "\"\"\""
	},
	{
		"type": "keyword",
		"start": 634,
		"end": 637,
		"match": "val"
	},
	{
		"type": "identifier",
		"start": 638,
		"end": 645,
		"match": "dollars"
	},
	{
		"type": "operator",
		"start": 646,
		"end": 647,
		"match": "="
	},
	{
		"type": "string",
		"start": 648,
		"end": 671,
		"match": "$$\"\"\"\n    {\"$schema\": \""
	},
	{
		"type": "variable",
		"start": 671,
		"end": 677,
		"match": "$$name"
	},
	{
		"type": "string",
		"start": 677,
		"end": 687,
		"match": "\", \"id\": \""
	},
	{
		"type": "punctuation",
		"start": 687,
		"end": 690,
		"match": "$${"
	},
	{
		"type": "identifier",
		"start": 690,
		"end": 694,
		"match": "name"
	},
	{
		"type": "punctuation",
		"start": 694,
		"end": 695,
		"match": "."
	},
	{
		"type": "identifier",
		"start": 695,
		"end": 701,
		"match": "length"
	},
	{
		"type": "punctuation",
		"start": 701,
		"end": 702,
		"match": "}"
	},
	{
		"type": "string",
		"start": 702,
		"end": 709,
		"match": "\"}\n    "
	},
	{
		"type": "string",
		"start": 709,
		"end": 712,
		"match": "\"\"\""
	},
	{
		"type": "keyword",
		"start": 713,
		"end": 716,
		"match": "val"
	},
	{
		"type": "identifier",
		"start": 717,
		"end": 724,
		"match": "oneLine"
	},
	{
		"type": "operator",
		"start": 725,
		"end": 726,
		"match": "="
	},
	{
		"type": "string",
		"start": 727,
		"end": 747,
		"match": "$$\"price: $5, real: "
	},
	{
		"type": "variable",
		"start": 747,
		"end": 753,
		"match": "$$name"
	},
	{
		"type": "string",
		"start": 753,
		"end": 754,
		"match": "\""
	},
	{
		"type": "keyword",
		"start": 755,
		"end": 758,
		"match": "val"
	},
	{
		"type": "identifier",
		"start": 759,
		"end": 764,
		"match": "three"
	},
	{
		"type": "operator",
		"start": 765,
		"end": 766,
		"match": "="
	},
	{
		"type": "string",
		"start": 767,
		"end": 790,
		"match": "$$$\"keep $$it but read "
	},
	{
		"type": "variable",
		"start": 790,
		"end": 797,
		"match": "$$$name"
	},
	{
		"type": "string",
		"start": 797,
		"end": 798,
		"match": "\""
	},
	{
		"type": "keyword",
		"start": 799,
		"end": 802,
		"match": "val"
	},
	{
		"type": "identifier",
		"start": 803,
		"end": 811,
		"match": "backtick"
	},
	{
		"type": "operator",
		"start": 812,
		"end": 813,
		"match": "="
	},
	{
		"type": "string",
		"start": 814,
		"end": 815,
		"match": "\""
	},
	{
		"type": "punctuation",
		"start": 815,
		"end": 817,
		"match": "${"
	},
	{
		"type": "identifier",
		"start": 817,
		"end": 824,
		"match": "`class`"
	},
	{
		"type": "punctuation",
		"start": 824,
		"end": 825,
		"match": "}"
	},
	{
		"type": "string",
		"start": 825,
		"end": 830,
		"match": " and "
	},
	{
		"type": "variable",
		"start": 830,
		"end": 838,
		"match": "$`class`"
	},
	{
		"type": "string",
		"start": 838,
		"end": 839,
		"match": "\""
	}
];
