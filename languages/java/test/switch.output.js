export const test = [
	{
		"type": "keyword",
		"start": 0,
		"end": 6,
		"match": "sealed"
	},
	{
		"type": "keyword",
		"start": 7,
		"end": 16,
		"match": "interface"
	},
	{
		"type": "class_name",
		"start": 17,
		"end": 21,
		"match": "Expr"
	},
	{
		"type": "keyword",
		"start": 22,
		"end": 29,
		"match": "permits"
	},
	{
		"type": "class_name",
		"start": 30,
		"end": 33,
		"match": "Num"
	},
	{
		"type": "punctuation",
		"start": 33,
		"end": 34,
		"match": ","
	},
	{
		"type": "class_name",
		"start": 35,
		"end": 38,
		"match": "Add"
	},
	{
		"type": "punctuation",
		"start": 38,
		"end": 39,
		"match": ","
	},
	{
		"type": "class_name",
		"start": 40,
		"end": 43,
		"match": "Neg"
	},
	{
		"type": "punctuation",
		"start": 44,
		"end": 46,
		"match": "{}"
	},
	{
		"type": "keyword",
		"start": 47,
		"end": 53,
		"match": "record"
	},
	{
		"type": "class_name",
		"start": 54,
		"end": 57,
		"match": "Num"
	},
	{
		"type": "punctuation",
		"start": 57,
		"end": 58,
		"match": "("
	},
	{
		"type": "keyword",
		"start": 58,
		"end": 61,
		"match": "int"
	},
	{
		"type": "identifier",
		"start": 62,
		"end": 67,
		"match": "value"
	},
	{
		"type": "punctuation",
		"start": 67,
		"end": 68,
		"match": ")"
	},
	{
		"type": "keyword",
		"start": 69,
		"end": 79,
		"match": "implements"
	},
	{
		"type": "class_name",
		"start": 80,
		"end": 84,
		"match": "Expr"
	},
	{
		"type": "punctuation",
		"start": 85,
		"end": 87,
		"match": "{}"
	},
	{
		"type": "keyword",
		"start": 88,
		"end": 94,
		"match": "record"
	},
	{
		"type": "class_name",
		"start": 95,
		"end": 98,
		"match": "Add"
	},
	{
		"type": "punctuation",
		"start": 98,
		"end": 99,
		"match": "("
	},
	{
		"type": "class_name",
		"start": 99,
		"end": 103,
		"match": "Expr"
	},
	{
		"type": "identifier",
		"start": 104,
		"end": 108,
		"match": "left"
	},
	{
		"type": "punctuation",
		"start": 108,
		"end": 109,
		"match": ","
	},
	{
		"type": "class_name",
		"start": 110,
		"end": 114,
		"match": "Expr"
	},
	{
		"type": "identifier",
		"start": 115,
		"end": 120,
		"match": "right"
	},
	{
		"type": "punctuation",
		"start": 120,
		"end": 121,
		"match": ")"
	},
	{
		"type": "keyword",
		"start": 122,
		"end": 132,
		"match": "implements"
	},
	{
		"type": "class_name",
		"start": 133,
		"end": 137,
		"match": "Expr"
	},
	{
		"type": "punctuation",
		"start": 138,
		"end": 140,
		"match": "{}"
	},
	{
		"type": "keyword",
		"start": 141,
		"end": 147,
		"match": "record"
	},
	{
		"type": "class_name",
		"start": 148,
		"end": 151,
		"match": "Neg"
	},
	{
		"type": "punctuation",
		"start": 151,
		"end": 152,
		"match": "("
	},
	{
		"type": "class_name",
		"start": 152,
		"end": 156,
		"match": "Expr"
	},
	{
		"type": "identifier",
		"start": 157,
		"end": 162,
		"match": "inner"
	},
	{
		"type": "punctuation",
		"start": 162,
		"end": 163,
		"match": ")"
	},
	{
		"type": "keyword",
		"start": 164,
		"end": 174,
		"match": "implements"
	},
	{
		"type": "class_name",
		"start": 175,
		"end": 179,
		"match": "Expr"
	},
	{
		"type": "punctuation",
		"start": 180,
		"end": 182,
		"match": "{}"
	},
	{
		"type": "keyword",
		"start": 184,
		"end": 189,
		"match": "class"
	},
	{
		"type": "class_name",
		"start": 190,
		"end": 194,
		"match": "Eval"
	},
	{
		"type": "punctuation",
		"start": 195,
		"end": 196,
		"match": "{"
	},
	{
		"type": "keyword",
		"start": 201,
		"end": 207,
		"match": "static"
	},
	{
		"type": "keyword",
		"start": 208,
		"end": 211,
		"match": "int"
	},
	{
		"type": "function",
		"start": 212,
		"end": 216,
		"match": "eval"
	},
	{
		"type": "punctuation",
		"start": 216,
		"end": 217,
		"match": "("
	},
	{
		"type": "class_name",
		"start": 217,
		"end": 221,
		"match": "Expr"
	},
	{
		"type": "identifier",
		"start": 222,
		"end": 223,
		"match": "e"
	},
	{
		"type": "punctuation",
		"start": 223,
		"end": 224,
		"match": ")"
	},
	{
		"type": "punctuation",
		"start": 225,
		"end": 226,
		"match": "{"
	},
	{
		"type": "keyword",
		"start": 235,
		"end": 241,
		"match": "return"
	},
	{
		"type": "keyword",
		"start": 242,
		"end": 248,
		"match": "switch"
	},
	{
		"type": "punctuation",
		"start": 249,
		"end": 250,
		"match": "("
	},
	{
		"type": "identifier",
		"start": 250,
		"end": 251,
		"match": "e"
	},
	{
		"type": "punctuation",
		"start": 251,
		"end": 252,
		"match": ")"
	},
	{
		"type": "punctuation",
		"start": 253,
		"end": 254,
		"match": "{"
	},
	{
		"type": "keyword",
		"start": 267,
		"end": 271,
		"match": "case"
	},
	{
		"type": "class_name",
		"start": 272,
		"end": 275,
		"match": "Num"
	},
	{
		"type": "identifier",
		"start": 276,
		"end": 277,
		"match": "n"
	},
	{
		"type": "operator",
		"start": 278,
		"end": 280,
		"match": "->"
	},
	{
		"type": "identifier",
		"start": 281,
		"end": 282,
		"match": "n"
	},
	{
		"type": "punctuation",
		"start": 282,
		"end": 283,
		"match": "."
	},
	{
		"type": "function",
		"start": 283,
		"end": 288,
		"match": "value"
	},
	{
		"type": "punctuation",
		"start": 288,
		"end": 291,
		"match": "();"
	},
	{
		"type": "keyword",
		"start": 304,
		"end": 308,
		"match": "case"
	},
	{
		"type": "class_name",
		"start": 309,
		"end": 312,
		"match": "Add"
	},
	{
		"type": "punctuation",
		"start": 312,
		"end": 313,
		"match": "("
	},
	{
		"type": "class_name",
		"start": 313,
		"end": 316,
		"match": "Num"
	},
	{
		"type": "punctuation",
		"start": 316,
		"end": 317,
		"match": "("
	},
	{
		"type": "keyword",
		"start": 317,
		"end": 320,
		"match": "var"
	},
	{
		"type": "identifier",
		"start": 321,
		"end": 322,
		"match": "a"
	},
	{
		"type": "punctuation",
		"start": 322,
		"end": 324,
		"match": "),"
	},
	{
		"type": "class_name",
		"start": 325,
		"end": 328,
		"match": "Num"
	},
	{
		"type": "punctuation",
		"start": 328,
		"end": 329,
		"match": "("
	},
	{
		"type": "keyword",
		"start": 329,
		"end": 332,
		"match": "var"
	},
	{
		"type": "identifier",
		"start": 333,
		"end": 334,
		"match": "b"
	},
	{
		"type": "punctuation",
		"start": 334,
		"end": 336,
		"match": "))"
	},
	{
		"type": "keyword",
		"start": 337,
		"end": 341,
		"match": "when"
	},
	{
		"type": "identifier",
		"start": 342,
		"end": 343,
		"match": "a"
	},
	{
		"type": "operator",
		"start": 344,
		"end": 345,
		"match": ">"
	},
	{
		"type": "number",
		"start": 346,
		"end": 347,
		"match": "0"
	},
	{
		"type": "operator",
		"start": 348,
		"end": 350,
		"match": "&&"
	},
	{
		"type": "identifier",
		"start": 351,
		"end": 352,
		"match": "b"
	},
	{
		"type": "operator",
		"start": 353,
		"end": 354,
		"match": ">"
	},
	{
		"type": "number",
		"start": 355,
		"end": 356,
		"match": "0"
	},
	{
		"type": "operator",
		"start": 357,
		"end": 359,
		"match": "->"
	},
	{
		"type": "identifier",
		"start": 360,
		"end": 361,
		"match": "a"
	},
	{
		"type": "operator",
		"start": 362,
		"end": 363,
		"match": "+"
	},
	{
		"type": "identifier",
		"start": 364,
		"end": 365,
		"match": "b"
	},
	{
		"type": "punctuation",
		"start": 365,
		"end": 366,
		"match": ";"
	},
	{
		"type": "keyword",
		"start": 379,
		"end": 383,
		"match": "case"
	},
	{
		"type": "class_name",
		"start": 384,
		"end": 387,
		"match": "Add"
	},
	{
		"type": "punctuation",
		"start": 387,
		"end": 388,
		"match": "("
	},
	{
		"type": "class_name",
		"start": 388,
		"end": 392,
		"match": "Expr"
	},
	{
		"type": "identifier",
		"start": 393,
		"end": 394,
		"match": "l"
	},
	{
		"type": "punctuation",
		"start": 394,
		"end": 395,
		"match": ","
	},
	{
		"type": "class_name",
		"start": 396,
		"end": 400,
		"match": "Expr"
	},
	{
		"type": "identifier",
		"start": 401,
		"end": 402,
		"match": "r"
	},
	{
		"type": "punctuation",
		"start": 402,
		"end": 403,
		"match": ")"
	},
	{
		"type": "operator",
		"start": 404,
		"end": 406,
		"match": "->"
	},
	{
		"type": "function",
		"start": 407,
		"end": 411,
		"match": "eval"
	},
	{
		"type": "punctuation",
		"start": 411,
		"end": 412,
		"match": "("
	},
	{
		"type": "identifier",
		"start": 412,
		"end": 413,
		"match": "l"
	},
	{
		"type": "punctuation",
		"start": 413,
		"end": 414,
		"match": ")"
	},
	{
		"type": "operator",
		"start": 415,
		"end": 416,
		"match": "+"
	},
	{
		"type": "function",
		"start": 417,
		"end": 421,
		"match": "eval"
	},
	{
		"type": "punctuation",
		"start": 421,
		"end": 422,
		"match": "("
	},
	{
		"type": "identifier",
		"start": 422,
		"end": 423,
		"match": "r"
	},
	{
		"type": "punctuation",
		"start": 423,
		"end": 425,
		"match": ");"
	},
	{
		"type": "keyword",
		"start": 438,
		"end": 442,
		"match": "case"
	},
	{
		"type": "class_name",
		"start": 443,
		"end": 446,
		"match": "Neg"
	},
	{
		"type": "punctuation",
		"start": 446,
		"end": 447,
		"match": "("
	},
	{
		"type": "keyword",
		"start": 447,
		"end": 450,
		"match": "var"
	},
	{
		"type": "identifier",
		"start": 451,
		"end": 456,
		"match": "inner"
	},
	{
		"type": "punctuation",
		"start": 456,
		"end": 457,
		"match": ")"
	},
	{
		"type": "keyword",
		"start": 458,
		"end": 462,
		"match": "when"
	},
	{
		"type": "identifier",
		"start": 463,
		"end": 468,
		"match": "inner"
	},
	{
		"type": "keyword",
		"start": 469,
		"end": 479,
		"match": "instanceof"
	},
	{
		"type": "class_name",
		"start": 480,
		"end": 483,
		"match": "Num"
	},
	{
		"type": "punctuation",
		"start": 483,
		"end": 484,
		"match": "("
	},
	{
		"type": "keyword",
		"start": 484,
		"end": 487,
		"match": "int"
	},
	{
		"type": "identifier",
		"start": 488,
		"end": 489,
		"match": "v"
	},
	{
		"type": "punctuation",
		"start": 489,
		"end": 490,
		"match": ")"
	},
	{
		"type": "operator",
		"start": 491,
		"end": 493,
		"match": "->"
	},
	{
		"type": "operator",
		"start": 494,
		"end": 495,
		"match": "-"
	},
	{
		"type": "identifier",
		"start": 495,
		"end": 496,
		"match": "v"
	},
	{
		"type": "punctuation",
		"start": 496,
		"end": 497,
		"match": ";"
	},
	{
		"type": "keyword",
		"start": 510,
		"end": 514,
		"match": "case"
	},
	{
		"type": "class_name",
		"start": 515,
		"end": 518,
		"match": "Neg"
	},
	{
		"type": "identifier",
		"start": 519,
		"end": 520,
		"match": "n"
	},
	{
		"type": "operator",
		"start": 521,
		"end": 523,
		"match": "->"
	},
	{
		"type": "punctuation",
		"start": 524,
		"end": 525,
		"match": "{"
	},
	{
		"type": "keyword",
		"start": 542,
		"end": 545,
		"match": "int"
	},
	{
		"type": "identifier",
		"start": 546,
		"end": 547,
		"match": "v"
	},
	{
		"type": "operator",
		"start": 548,
		"end": 549,
		"match": "="
	},
	{
		"type": "function",
		"start": 550,
		"end": 554,
		"match": "eval"
	},
	{
		"type": "punctuation",
		"start": 554,
		"end": 555,
		"match": "("
	},
	{
		"type": "identifier",
		"start": 555,
		"end": 556,
		"match": "n"
	},
	{
		"type": "punctuation",
		"start": 556,
		"end": 557,
		"match": "."
	},
	{
		"type": "function",
		"start": 557,
		"end": 562,
		"match": "inner"
	},
	{
		"type": "punctuation",
		"start": 562,
		"end": 566,
		"match": "());"
	},
	{
		"type": "keyword",
		"start": 583,
		"end": 588,
		"match": "yield"
	},
	{
		"type": "operator",
		"start": 589,
		"end": 590,
		"match": "-"
	},
	{
		"type": "identifier",
		"start": 590,
		"end": 591,
		"match": "v"
	},
	{
		"type": "punctuation",
		"start": 591,
		"end": 592,
		"match": ";"
	},
	{
		"type": "punctuation",
		"start": 605,
		"end": 606,
		"match": "}"
	},
	{
		"type": "punctuation",
		"start": 615,
		"end": 617,
		"match": "};"
	},
	{
		"type": "punctuation",
		"start": 622,
		"end": 623,
		"match": "}"
	},
	{
		"type": "keyword",
		"start": 629,
		"end": 635,
		"match": "static"
	},
	{
		"type": "class_name",
		"start": 636,
		"end": 642,
		"match": "String"
	},
	{
		"type": "function",
		"start": 643,
		"end": 646,
		"match": "day"
	},
	{
		"type": "punctuation",
		"start": 646,
		"end": 647,
		"match": "("
	},
	{
		"type": "keyword",
		"start": 647,
		"end": 650,
		"match": "int"
	},
	{
		"type": "identifier",
		"start": 651,
		"end": 652,
		"match": "d"
	},
	{
		"type": "punctuation",
		"start": 652,
		"end": 653,
		"match": ")"
	},
	{
		"type": "punctuation",
		"start": 654,
		"end": 655,
		"match": "{"
	},
	{
		"type": "class_name",
		"start": 664,
		"end": 670,
		"match": "String"
	},
	{
		"type": "identifier",
		"start": 671,
		"end": 677,
		"match": "result"
	},
	{
		"type": "punctuation",
		"start": 677,
		"end": 678,
		"match": ";"
	},
	{
		"type": "keyword",
		"start": 687,
		"end": 693,
		"match": "switch"
	},
	{
		"type": "punctuation",
		"start": 694,
		"end": 695,
		"match": "("
	},
	{
		"type": "identifier",
		"start": 695,
		"end": 696,
		"match": "d"
	},
	{
		"type": "punctuation",
		"start": 696,
		"end": 697,
		"match": ")"
	},
	{
		"type": "punctuation",
		"start": 698,
		"end": 699,
		"match": "{"
	},
	{
		"type": "keyword",
		"start": 712,
		"end": 716,
		"match": "case"
	},
	{
		"type": "number",
		"start": 717,
		"end": 718,
		"match": "1"
	},
	{
		"type": "punctuation",
		"start": 718,
		"end": 719,
		"match": ","
	},
	{
		"type": "number",
		"start": 720,
		"end": 721,
		"match": "7"
	},
	{
		"type": "operator",
		"start": 721,
		"end": 722,
		"match": ":"
	},
	{
		"type": "identifier",
		"start": 739,
		"end": 745,
		"match": "result"
	},
	{
		"type": "operator",
		"start": 746,
		"end": 747,
		"match": "="
	},
	{
		"type": "string",
		"start": 748,
		"end": 757,
		"match": "\"weekend\""
	},
	{
		"type": "punctuation",
		"start": 757,
		"end": 758,
		"match": ";"
	},
	{
		"type": "keyword",
		"start": 775,
		"end": 780,
		"match": "break"
	},
	{
		"type": "punctuation",
		"start": 780,
		"end": 781,
		"match": ";"
	},
	{
		"type": "keyword",
		"start": 794,
		"end": 798,
		"match": "case"
	},
	{
		"type": "number",
		"start": 799,
		"end": 800,
		"match": "2"
	},
	{
		"type": "operator",
		"start": 800,
		"end": 801,
		"match": ":"
	},
	{
		"type": "keyword",
		"start": 802,
		"end": 806,
		"match": "case"
	},
	{
		"type": "number",
		"start": 807,
		"end": 808,
		"match": "3"
	},
	{
		"type": "operator",
		"start": 808,
		"end": 809,
		"match": ":"
	},
	{
		"type": "identifier",
		"start": 826,
		"end": 832,
		"match": "result"
	},
	{
		"type": "operator",
		"start": 833,
		"end": 834,
		"match": "="
	},
	{
		"type": "string",
		"start": 835,
		"end": 842,
		"match": "\"early\""
	},
	{
		"type": "punctuation",
		"start": 842,
		"end": 843,
		"match": ";"
	},
	{
		"type": "keyword",
		"start": 860,
		"end": 865,
		"match": "break"
	},
	{
		"type": "punctuation",
		"start": 865,
		"end": 866,
		"match": ";"
	},
	{
		"type": "keyword",
		"start": 879,
		"end": 886,
		"match": "default"
	},
	{
		"type": "operator",
		"start": 886,
		"end": 887,
		"match": ":"
	},
	{
		"type": "identifier",
		"start": 904,
		"end": 910,
		"match": "result"
	},
	{
		"type": "operator",
		"start": 911,
		"end": 912,
		"match": "="
	},
	{
		"type": "string",
		"start": 913,
		"end": 919,
		"match": "\"late\""
	},
	{
		"type": "punctuation",
		"start": 919,
		"end": 920,
		"match": ";"
	},
	{
		"type": "punctuation",
		"start": 929,
		"end": 930,
		"match": "}"
	},
	{
		"type": "keyword",
		"start": 939,
		"end": 942,
		"match": "var"
	},
	{
		"type": "identifier",
		"start": 943,
		"end": 947,
		"match": "kind"
	},
	{
		"type": "operator",
		"start": 948,
		"end": 949,
		"match": "="
	},
	{
		"type": "keyword",
		"start": 950,
		"end": 956,
		"match": "switch"
	},
	{
		"type": "punctuation",
		"start": 957,
		"end": 958,
		"match": "("
	},
	{
		"type": "identifier",
		"start": 958,
		"end": 959,
		"match": "d"
	},
	{
		"type": "punctuation",
		"start": 959,
		"end": 960,
		"match": ")"
	},
	{
		"type": "punctuation",
		"start": 961,
		"end": 962,
		"match": "{"
	},
	{
		"type": "keyword",
		"start": 975,
		"end": 979,
		"match": "case"
	},
	{
		"type": "number",
		"start": 980,
		"end": 981,
		"match": "1"
	},
	{
		"type": "operator",
		"start": 982,
		"end": 984,
		"match": "->"
	},
	{
		"type": "string",
		"start": 985,
		"end": 990,
		"match": "\"one\""
	},
	{
		"type": "punctuation",
		"start": 990,
		"end": 991,
		"match": ";"
	},
	{
		"type": "keyword",
		"start": 1004,
		"end": 1008,
		"match": "case"
	},
	{
		"type": "keyword",
		"start": 1009,
		"end": 1012,
		"match": "int"
	},
	{
		"type": "identifier",
		"start": 1013,
		"end": 1014,
		"match": "i"
	},
	{
		"type": "keyword",
		"start": 1015,
		"end": 1019,
		"match": "when"
	},
	{
		"type": "identifier",
		"start": 1020,
		"end": 1021,
		"match": "i"
	},
	{
		"type": "operator",
		"start": 1022,
		"end": 1023,
		"match": ">"
	},
	{
		"type": "number",
		"start": 1024,
		"end": 1025,
		"match": "5"
	},
	{
		"type": "operator",
		"start": 1026,
		"end": 1028,
		"match": "->"
	},
	{
		"type": "string",
		"start": 1029,
		"end": 1034,
		"match": "\"big\""
	},
	{
		"type": "punctuation",
		"start": 1034,
		"end": 1035,
		"match": ";"
	},
	{
		"type": "keyword",
		"start": 1048,
		"end": 1055,
		"match": "default"
	},
	{
		"type": "operator",
		"start": 1056,
		"end": 1058,
		"match": "->"
	},
	{
		"type": "punctuation",
		"start": 1059,
		"end": 1060,
		"match": "{"
	},
	{
		"type": "keyword",
		"start": 1061,
		"end": 1066,
		"match": "yield"
	},
	{
		"type": "string",
		"start": 1067,
		"end": 1074,
		"match": "\"other\""
	},
	{
		"type": "punctuation",
		"start": 1074,
		"end": 1075,
		"match": ";"
	},
	{
		"type": "punctuation",
		"start": 1076,
		"end": 1077,
		"match": "}"
	},
	{
		"type": "punctuation",
		"start": 1086,
		"end": 1088,
		"match": "};"
	},
	{
		"type": "class_name",
		"start": 1097,
		"end": 1103,
		"match": "Object"
	},
	{
		"type": "identifier",
		"start": 1104,
		"end": 1105,
		"match": "o"
	},
	{
		"type": "operator",
		"start": 1106,
		"end": 1107,
		"match": "="
	},
	{
		"type": "identifier",
		"start": 1108,
		"end": 1112,
		"match": "kind"
	},
	{
		"type": "punctuation",
		"start": 1112,
		"end": 1113,
		"match": ";"
	},
	{
		"type": "keyword",
		"start": 1122,
		"end": 1124,
		"match": "if"
	},
	{
		"type": "punctuation",
		"start": 1125,
		"end": 1126,
		"match": "("
	},
	{
		"type": "identifier",
		"start": 1126,
		"end": 1127,
		"match": "o"
	},
	{
		"type": "keyword",
		"start": 1128,
		"end": 1138,
		"match": "instanceof"
	},
	{
		"type": "class_name",
		"start": 1139,
		"end": 1145,
		"match": "String"
	},
	{
		"type": "identifier",
		"start": 1146,
		"end": 1147,
		"match": "s"
	},
	{
		"type": "operator",
		"start": 1148,
		"end": 1150,
		"match": "&&"
	},
	{
		"type": "operator",
		"start": 1151,
		"end": 1152,
		"match": "!"
	},
	{
		"type": "identifier",
		"start": 1152,
		"end": 1153,
		"match": "s"
	},
	{
		"type": "punctuation",
		"start": 1153,
		"end": 1154,
		"match": "."
	},
	{
		"type": "function",
		"start": 1154,
		"end": 1161,
		"match": "isEmpty"
	},
	{
		"type": "punctuation",
		"start": 1161,
		"end": 1164,
		"match": "())"
	},
	{
		"type": "keyword",
		"start": 1165,
		"end": 1171,
		"match": "return"
	},
	{
		"type": "identifier",
		"start": 1172,
		"end": 1173,
		"match": "s"
	},
	{
		"type": "punctuation",
		"start": 1173,
		"end": 1174,
		"match": ";"
	},
	{
		"type": "keyword",
		"start": 1183,
		"end": 1185,
		"match": "if"
	},
	{
		"type": "punctuation",
		"start": 1186,
		"end": 1187,
		"match": "("
	},
	{
		"type": "operator",
		"start": 1187,
		"end": 1188,
		"match": "!"
	},
	{
		"type": "punctuation",
		"start": 1188,
		"end": 1189,
		"match": "("
	},
	{
		"type": "identifier",
		"start": 1189,
		"end": 1190,
		"match": "o"
	},
	{
		"type": "keyword",
		"start": 1191,
		"end": 1201,
		"match": "instanceof"
	},
	{
		"type": "class_name",
		"start": 1202,
		"end": 1214,
		"match": "CharSequence"
	},
	{
		"type": "identifier",
		"start": 1215,
		"end": 1217,
		"match": "cs"
	},
	{
		"type": "punctuation",
		"start": 1217,
		"end": 1219,
		"match": "))"
	},
	{
		"type": "keyword",
		"start": 1220,
		"end": 1226,
		"match": "return"
	},
	{
		"type": "null",
		"start": 1227,
		"end": 1231,
		"match": "null"
	},
	{
		"type": "punctuation",
		"start": 1231,
		"end": 1232,
		"match": ";"
	},
	{
		"type": "keyword",
		"start": 1241,
		"end": 1247,
		"match": "return"
	},
	{
		"type": "identifier",
		"start": 1248,
		"end": 1254,
		"match": "result"
	},
	{
		"type": "operator",
		"start": 1255,
		"end": 1256,
		"match": "+"
	},
	{
		"type": "identifier",
		"start": 1257,
		"end": 1259,
		"match": "cs"
	},
	{
		"type": "punctuation",
		"start": 1259,
		"end": 1260,
		"match": ";"
	},
	{
		"type": "punctuation",
		"start": 1265,
		"end": 1266,
		"match": "}"
	},
	{
		"type": "keyword",
		"start": 1272,
		"end": 1276,
		"match": "enum"
	},
	{
		"type": "class_name",
		"start": 1277,
		"end": 1282,
		"match": "Color"
	},
	{
		"type": "punctuation",
		"start": 1283,
		"end": 1284,
		"match": "{"
	},
	{
		"type": "constant",
		"start": 1285,
		"end": 1288,
		"match": "RED"
	},
	{
		"type": "punctuation",
		"start": 1288,
		"end": 1289,
		"match": ","
	},
	{
		"type": "constant",
		"start": 1290,
		"end": 1295,
		"match": "GREEN"
	},
	{
		"type": "punctuation",
		"start": 1295,
		"end": 1296,
		"match": "("
	},
	{
		"type": "number",
		"start": 1296,
		"end": 1297,
		"match": "2"
	},
	{
		"type": "punctuation",
		"start": 1297,
		"end": 1299,
		"match": "),"
	},
	{
		"type": "constant",
		"start": 1300,
		"end": 1304,
		"match": "BLUE"
	},
	{
		"type": "punctuation",
		"start": 1305,
		"end": 1306,
		"match": "{"
	},
	{
		"type": "keyword",
		"start": 1307,
		"end": 1310,
		"match": "int"
	},
	{
		"type": "function",
		"start": 1311,
		"end": 1312,
		"match": "x"
	},
	{
		"type": "punctuation",
		"start": 1312,
		"end": 1314,
		"match": "()"
	},
	{
		"type": "punctuation",
		"start": 1315,
		"end": 1316,
		"match": "{"
	},
	{
		"type": "keyword",
		"start": 1317,
		"end": 1323,
		"match": "return"
	},
	{
		"type": "number",
		"start": 1324,
		"end": 1325,
		"match": "3"
	},
	{
		"type": "punctuation",
		"start": 1325,
		"end": 1326,
		"match": ";"
	},
	{
		"type": "punctuation",
		"start": 1327,
		"end": 1328,
		"match": "}"
	},
	{
		"type": "punctuation",
		"start": 1329,
		"end": 1331,
		"match": "};"
	},
	{
		"type": "class_name",
		"start": 1332,
		"end": 1337,
		"match": "Color"
	},
	{
		"type": "punctuation",
		"start": 1337,
		"end": 1339,
		"match": "()"
	},
	{
		"type": "punctuation",
		"start": 1340,
		"end": 1342,
		"match": "{}"
	},
	{
		"type": "class_name",
		"start": 1343,
		"end": 1348,
		"match": "Color"
	},
	{
		"type": "punctuation",
		"start": 1348,
		"end": 1349,
		"match": "("
	},
	{
		"type": "keyword",
		"start": 1349,
		"end": 1352,
		"match": "int"
	},
	{
		"type": "identifier",
		"start": 1353,
		"end": 1354,
		"match": "x"
	},
	{
		"type": "punctuation",
		"start": 1354,
		"end": 1355,
		"match": ")"
	},
	{
		"type": "punctuation",
		"start": 1356,
		"end": 1358,
		"match": "{}"
	},
	{
		"type": "punctuation",
		"start": 1359,
		"end": 1360,
		"match": "}"
	},
	{
		"type": "punctuation",
		"start": 1361,
		"end": 1362,
		"match": "}"
	}
];
