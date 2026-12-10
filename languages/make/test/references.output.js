export const test = [
	{
		"type": "variable",
		"start": 0,
		"end": 3,
		"match": "SRC"
	},
	{
		"type": "operator",
		"start": 8,
		"end": 10,
		"match": ":="
	},
	{
		"type": "variable",
		"start": 11,
		"end": 13,
		"match": "$("
	},
	{
		"type": "builtin",
		"start": 13,
		"end": 21,
		"match": "wildcard"
	},
	{
		"type": "variable",
		"start": 40,
		"end": 41,
		"match": ")"
	},
	{
		"type": "variable",
		"start": 42,
		"end": 45,
		"match": "OBJ"
	},
	{
		"type": "operator",
		"start": 51,
		"end": 52,
		"match": "="
	},
	{
		"type": "variable",
		"start": 53,
		"end": 55,
		"match": "$("
	},
	{
		"type": "builtin",
		"start": 55,
		"end": 63,
		"match": "patsubst"
	},
	{
		"type": "constant",
		"start": 68,
		"end": 69,
		"match": "%"
	},
	{
		"type": "punctuation",
		"start": 71,
		"end": 72,
		"match": ","
	},
	{
		"type": "constant",
		"start": 78,
		"end": 79,
		"match": "%"
	},
	{
		"type": "punctuation",
		"start": 81,
		"end": 82,
		"match": ","
	},
	{
		"type": "variable",
		"start": 82,
		"end": 89,
		"match": "$(SRC))"
	},
	{
		"type": "variable",
		"start": 90,
		"end": 94,
		"match": "DEPS"
	},
	{
		"type": "operator",
		"start": 99,
		"end": 100,
		"match": "="
	},
	{
		"type": "variable",
		"start": 101,
		"end": 106,
		"match": "${OBJ"
	},
	{
		"type": "operator",
		"start": 106,
		"end": 107,
		"match": ":"
	},
	{
		"type": "constant",
		"start": 107,
		"end": 108,
		"match": "%"
	},
	{
		"type": "operator",
		"start": 110,
		"end": 111,
		"match": "="
	},
	{
		"type": "constant",
		"start": 111,
		"end": 112,
		"match": "%"
	},
	{
		"type": "variable",
		"start": 114,
		"end": 115,
		"match": "}"
	},
	{
		"type": "variable",
		"start": 116,
		"end": 121,
		"match": "NAMES"
	},
	{
		"type": "operator",
		"start": 125,
		"end": 126,
		"match": "="
	},
	{
		"type": "variable",
		"start": 127,
		"end": 129,
		"match": "$("
	},
	{
		"type": "builtin",
		"start": 129,
		"end": 135,
		"match": "notdir"
	},
	{
		"type": "variable",
		"start": 136,
		"end": 138,
		"match": "$("
	},
	{
		"type": "builtin",
		"start": 138,
		"end": 146,
		"match": "basename"
	},
	{
		"type": "variable",
		"start": 147,
		"end": 155,
		"match": "$(SRC)))"
	},
	{
		"type": "variable",
		"start": 156,
		"end": 161,
		"match": "UPPER"
	},
	{
		"type": "operator",
		"start": 165,
		"end": 166,
		"match": "="
	},
	{
		"type": "variable",
		"start": 167,
		"end": 169,
		"match": "$("
	},
	{
		"type": "builtin",
		"start": 169,
		"end": 174,
		"match": "shell"
	},
	{
		"type": "variable",
		"start": 180,
		"end": 188,
		"match": "$(NAMES)"
	},
	{
		"type": "variable",
		"start": 201,
		"end": 202,
		"match": ")"
	},
	{
		"type": "variable",
		"start": 203,
		"end": 208,
		"match": "FIRST"
	},
	{
		"type": "operator",
		"start": 212,
		"end": 213,
		"match": "="
	},
	{
		"type": "variable",
		"start": 214,
		"end": 216,
		"match": "$("
	},
	{
		"type": "builtin",
		"start": 216,
		"end": 225,
		"match": "firstword"
	},
	{
		"type": "variable",
		"start": 226,
		"end": 228,
		"match": "$("
	},
	{
		"type": "builtin",
		"start": 228,
		"end": 238,
		"match": "filter-out"
	},
	{
		"type": "punctuation",
		"start": 243,
		"end": 244,
		"match": ","
	},
	{
		"type": "variable",
		"start": 244,
		"end": 254,
		"match": "$(NAMES)))"
	},
	{
		"type": "variable",
		"start": 255,
		"end": 259,
		"match": "PICK"
	},
	{
		"type": "operator",
		"start": 264,
		"end": 265,
		"match": "="
	},
	{
		"type": "variable",
		"start": 266,
		"end": 268,
		"match": "$("
	},
	{
		"type": "builtin",
		"start": 268,
		"end": 272,
		"match": "word"
	},
	{
		"type": "punctuation",
		"start": 274,
		"end": 275,
		"match": ","
	},
	{
		"type": "variable",
		"start": 275,
		"end": 284,
		"match": "$(NAMES))"
	},
	{
		"type": "variable",
		"start": 285,
		"end": 291,
		"match": "JOINED"
	},
	{
		"type": "operator",
		"start": 294,
		"end": 295,
		"match": "="
	},
	{
		"type": "variable",
		"start": 296,
		"end": 298,
		"match": "$("
	},
	{
		"type": "builtin",
		"start": 298,
		"end": 303,
		"match": "subst"
	},
	{
		"type": "variable",
		"start": 304,
		"end": 312,
		"match": "$(space)"
	},
	{
		"type": "punctuation",
		"start": 312,
		"end": 313,
		"match": ","
	},
	{
		"type": "variable",
		"start": 313,
		"end": 321,
		"match": "$(comma)"
	},
	{
		"type": "punctuation",
		"start": 321,
		"end": 322,
		"match": ","
	},
	{
		"type": "variable",
		"start": 322,
		"end": 324,
		"match": "$("
	},
	{
		"type": "builtin",
		"start": 324,
		"end": 329,
		"match": "strip"
	},
	{
		"type": "variable",
		"start": 330,
		"end": 340,
		"match": "$(NAMES)))"
	},
	{
		"type": "variable",
		"start": 341,
		"end": 346,
		"match": "MAYBE"
	},
	{
		"type": "operator",
		"start": 350,
		"end": 351,
		"match": "="
	},
	{
		"type": "variable",
		"start": 352,
		"end": 354,
		"match": "$("
	},
	{
		"type": "builtin",
		"start": 354,
		"end": 356,
		"match": "if"
	},
	{
		"type": "variable",
		"start": 357,
		"end": 365,
		"match": "$(DEBUG)"
	},
	{
		"type": "punctuation",
		"start": 365,
		"end": 366,
		"match": ","
	},
	{
		"type": "punctuation",
		"start": 368,
		"end": 369,
		"match": ","
	},
	{
		"type": "variable",
		"start": 372,
		"end": 373,
		"match": ")"
	},
	{
		"type": "variable",
		"start": 374,
		"end": 380,
		"match": "EITHER"
	},
	{
		"type": "operator",
		"start": 383,
		"end": 384,
		"match": "="
	},
	{
		"type": "variable",
		"start": 385,
		"end": 387,
		"match": "$("
	},
	{
		"type": "builtin",
		"start": 387,
		"end": 389,
		"match": "or"
	},
	{
		"type": "variable",
		"start": 390,
		"end": 404,
		"match": "$(CC_OVERRIDE)"
	},
	{
		"type": "punctuation",
		"start": 404,
		"end": 405,
		"match": ","
	},
	{
		"type": "variable",
		"start": 405,
		"end": 410,
		"match": "$(CC)"
	},
	{
		"type": "punctuation",
		"start": 410,
		"end": 411,
		"match": ","
	},
	{
		"type": "variable",
		"start": 413,
		"end": 414,
		"match": ")"
	},
	{
		"type": "variable",
		"start": 415,
		"end": 419,
		"match": "SAME"
	},
	{
		"type": "operator",
		"start": 424,
		"end": 425,
		"match": "="
	},
	{
		"type": "variable",
		"start": 426,
		"end": 428,
		"match": "$("
	},
	{
		"type": "builtin",
		"start": 428,
		"end": 434,
		"match": "intcmp"
	},
	{
		"type": "variable",
		"start": 435,
		"end": 443,
		"match": "$(LEVEL)"
	},
	{
		"type": "punctuation",
		"start": 443,
		"end": 444,
		"match": ","
	},
	{
		"type": "punctuation",
		"start": 445,
		"end": 446,
		"match": ","
	},
	{
		"type": "punctuation",
		"start": 451,
		"end": 452,
		"match": ","
	},
	{
		"type": "punctuation",
		"start": 457,
		"end": 458,
		"match": ","
	},
	{
		"type": "variable",
		"start": 464,
		"end": 465,
		"match": ")"
	},
	{
		"type": "variable",
		"start": 466,
		"end": 471,
		"match": "WHERE"
	},
	{
		"type": "operator",
		"start": 475,
		"end": 476,
		"match": "="
	},
	{
		"type": "variable",
		"start": 477,
		"end": 479,
		"match": "$("
	},
	{
		"type": "builtin",
		"start": 479,
		"end": 485,
		"match": "origin"
	},
	{
		"type": "variable",
		"start": 488,
		"end": 489,
		"match": ")"
	},
	{
		"type": "variable",
		"start": 490,
		"end": 492,
		"match": "$("
	},
	{
		"type": "builtin",
		"start": 492,
		"end": 498,
		"match": "flavor"
	},
	{
		"type": "variable",
		"start": 502,
		"end": 503,
		"match": ")"
	},
	{
		"type": "variable",
		"start": 504,
		"end": 506,
		"match": "$("
	},
	{
		"type": "builtin",
		"start": 506,
		"end": 511,
		"match": "value"
	},
	{
		"type": "variable",
		"start": 515,
		"end": 516,
		"match": ")"
	},
	{
		"type": "variable",
		"start": 517,
		"end": 522,
		"match": "empty"
	},
	{
		"type": "operator",
		"start": 525,
		"end": 527,
		"match": ":="
	},
	{
		"type": "variable",
		"start": 528,
		"end": 533,
		"match": "space"
	},
	{
		"type": "operator",
		"start": 536,
		"end": 538,
		"match": ":="
	},
	{
		"type": "variable",
		"start": 539,
		"end": 547,
		"match": "$(empty)"
	},
	{
		"type": "variable",
		"start": 548,
		"end": 556,
		"match": "$(empty)"
	},
	{
		"type": "variable",
		"start": 557,
		"end": 562,
		"match": "comma"
	},
	{
		"type": "operator",
		"start": 565,
		"end": 567,
		"match": ":="
	},
	{
		"type": "keyword",
		"start": 571,
		"end": 577,
		"match": "define"
	},
	{
		"type": "variable",
		"start": 578,
		"end": 590,
		"match": "compile_rule"
	},
	{
		"type": "variable",
		"start": 591,
		"end": 595,
		"match": "$(1)"
	},
	{
		"type": "variable",
		"start": 599,
		"end": 603,
		"match": "$(1)"
	},
	{
		"type": "string_escape",
		"start": 607,
		"end": 609,
		"match": "$$"
	},
	{
		"type": "string_escape",
		"start": 617,
		"end": 619,
		"match": "$$"
	},
	{
		"type": "string_escape",
		"start": 624,
		"end": 626,
		"match": "$$"
	},
	{
		"type": "keyword",
		"start": 628,
		"end": 633,
		"match": "endef"
	},
	{
		"type": "variable",
		"start": 635,
		"end": 637,
		"match": "$("
	},
	{
		"type": "builtin",
		"start": 637,
		"end": 644,
		"match": "foreach"
	},
	{
		"type": "punctuation",
		"start": 649,
		"end": 650,
		"match": ","
	},
	{
		"type": "variable",
		"start": 650,
		"end": 658,
		"match": "$(NAMES)"
	},
	{
		"type": "punctuation",
		"start": 658,
		"end": 659,
		"match": ","
	},
	{
		"type": "variable",
		"start": 659,
		"end": 661,
		"match": "$("
	},
	{
		"type": "builtin",
		"start": 661,
		"end": 665,
		"match": "eval"
	},
	{
		"type": "variable",
		"start": 666,
		"end": 668,
		"match": "$("
	},
	{
		"type": "builtin",
		"start": 668,
		"end": 672,
		"match": "call"
	},
	{
		"type": "punctuation",
		"start": 685,
		"end": 686,
		"match": ","
	},
	{
		"type": "variable",
		"start": 686,
		"end": 696,
		"match": "$(name))))"
	},
	{
		"type": "variable",
		"start": 697,
		"end": 699,
		"match": "$("
	},
	{
		"type": "builtin",
		"start": 699,
		"end": 703,
		"match": "info"
	},
	{
		"type": "variable",
		"start": 713,
		"end": 720,
		"match": "$(SRC))"
	},
	{
		"type": "variable",
		"start": 721,
		"end": 723,
		"match": "$("
	},
	{
		"type": "builtin",
		"start": 723,
		"end": 730,
		"match": "warning"
	},
	{
		"type": "variable",
		"start": 731,
		"end": 733,
		"match": "$("
	},
	{
		"type": "builtin",
		"start": 733,
		"end": 738,
		"match": "words"
	},
	{
		"type": "variable",
		"start": 739,
		"end": 746,
		"match": "$(SRC))"
	},
	{
		"type": "variable",
		"start": 752,
		"end": 753,
		"match": ")"
	},
	{
		"type": "function",
		"start": 755,
		"end": 759,
		"match": "show"
	},
	{
		"type": "operator",
		"start": 759,
		"end": 760,
		"match": ":"
	},
	{
		"type": "operator",
		"start": 762,
		"end": 763,
		"match": "@"
	},
	{
		"type": "variable",
		"start": 768,
		"end": 770,
		"match": "$@"
	},
	{
		"type": "variable",
		"start": 771,
		"end": 773,
		"match": "$<"
	},
	{
		"type": "variable",
		"start": 774,
		"end": 776,
		"match": "$^"
	},
	{
		"type": "variable",
		"start": 777,
		"end": 779,
		"match": "$+"
	},
	{
		"type": "variable",
		"start": 780,
		"end": 782,
		"match": "$*"
	},
	{
		"type": "variable",
		"start": 783,
		"end": 785,
		"match": "$?"
	},
	{
		"type": "variable",
		"start": 786,
		"end": 788,
		"match": "$|"
	},
	{
		"type": "variable",
		"start": 789,
		"end": 794,
		"match": "$(@D)"
	},
	{
		"type": "variable",
		"start": 795,
		"end": 800,
		"match": "$(@F)"
	},
	{
		"type": "variable",
		"start": 801,
		"end": 806,
		"match": "${<D}"
	},
	{
		"type": "operator",
		"start": 808,
		"end": 809,
		"match": "@"
	},
	{
		"type": "string_escape",
		"start": 815,
		"end": 817,
		"match": "$$"
	},
	{
		"type": "string_escape",
		"start": 826,
		"end": 828,
		"match": "$$"
	},
	{
		"type": "variable",
		"start": 836,
		"end": 838,
		"match": "$("
	},
	{
		"type": "builtin",
		"start": 838,
		"end": 843,
		"match": "shell"
	},
	{
		"type": "punctuation",
		"start": 844,
		"end": 845,
		"match": "("
	},
	{
		"type": "punctuation",
		"start": 857,
		"end": 858,
		"match": ")"
	},
	{
		"type": "variable",
		"start": 858,
		"end": 859,
		"match": ")"
	},
	{
		"type": "operator",
		"start": 861,
		"end": 862,
		"match": "@"
	},
	{
		"type": "variable",
		"start": 876,
		"end": 882,
		"match": "$(SRC)"
	}
];
