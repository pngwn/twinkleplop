export const test = [
	{
		"type": "identifier",
		"start": 0,
		"end": 4,
		"match": "name"
	},
	{
		"type": "operator",
		"start": 5,
		"end": 6,
		"match": "="
	},
	{
		"type": "string",
		"start": 7,
		"end": 14,
		"match": "\"world\""
	},
	{
		"type": "identifier",
		"start": 15,
		"end": 20,
		"match": "plain"
	},
	{
		"type": "operator",
		"start": 21,
		"end": 22,
		"match": "="
	},
	{
		"type": "string",
		"start": 23,
		"end": 38,
		"match": "'single #{not} "
	},
	{
		"type": "string_escape",
		"start": 38,
		"end": 40,
		"match": "\\'"
	},
	{
		"type": "string",
		"start": 40,
		"end": 48,
		"match": " quoted'"
	},
	{
		"type": "identifier",
		"start": 49,
		"end": 54,
		"match": "greet"
	},
	{
		"type": "operator",
		"start": 55,
		"end": 56,
		"match": "="
	},
	{
		"type": "string",
		"start": 57,
		"end": 65,
		"match": "\"hello, "
	},
	{
		"type": "punctuation",
		"start": 65,
		"end": 67,
		"match": "#{"
	},
	{
		"type": "identifier",
		"start": 67,
		"end": 71,
		"match": "name"
	},
	{
		"type": "punctuation",
		"start": 71,
		"end": 72,
		"match": "}"
	},
	{
		"type": "string",
		"start": 72,
		"end": 74,
		"match": "! "
	},
	{
		"type": "punctuation",
		"start": 74,
		"end": 76,
		"match": "#{"
	},
	{
		"type": "string",
		"start": 76,
		"end": 84,
		"match": "\"nested "
	},
	{
		"type": "punctuation",
		"start": 84,
		"end": 86,
		"match": "#{"
	},
	{
		"type": "identifier",
		"start": 86,
		"end": 90,
		"match": "name"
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
		"end": 97,
		"match": "upcase"
	},
	{
		"type": "punctuation",
		"start": 97,
		"end": 98,
		"match": "}"
	},
	{
		"type": "string",
		"start": 98,
		"end": 103,
		"match": " too\""
	},
	{
		"type": "punctuation",
		"start": 103,
		"end": 104,
		"match": "}"
	},
	{
		"type": "string",
		"start": 104,
		"end": 105,
		"match": "\""
	},
	{
		"type": "identifier",
		"start": 106,
		"end": 113,
		"match": "escapes"
	},
	{
		"type": "operator",
		"start": 114,
		"end": 115,
		"match": "="
	},
	{
		"type": "string",
		"start": 116,
		"end": 120,
		"match": "\"tab"
	},
	{
		"type": "string_escape",
		"start": 120,
		"end": 122,
		"match": "\\t"
	},
	{
		"type": "string",
		"start": 122,
		"end": 130,
		"match": " newline"
	},
	{
		"type": "string_escape",
		"start": 130,
		"end": 132,
		"match": "\\n"
	},
	{
		"type": "string",
		"start": 132,
		"end": 143,
		"match": " unicode é "
	},
	{
		"type": "string_escape",
		"start": 143,
		"end": 144,
		"match": "\\"
	},
	{
		"type": "string_escape",
		"start": 144,
		"end": 158,
		"match": "u{1F600 1F601}"
	},
	{
		"type": "string",
		"start": 158,
		"end": 163,
		"match": " hex "
	},
	{
		"type": "string_escape",
		"start": 163,
		"end": 167,
		"match": "\\x41"
	},
	{
		"type": "string",
		"start": 167,
		"end": 174,
		"match": " octal "
	},
	{
		"type": "string_escape",
		"start": 174,
		"end": 178,
		"match": "\\101"
	},
	{
		"type": "string",
		"start": 178,
		"end": 184,
		"match": " ctrl "
	},
	{
		"type": "string_escape",
		"start": 184,
		"end": 185,
		"match": "\\"
	},
	{
		"type": "string_escape",
		"start": 185,
		"end": 188,
		"match": "C-a"
	},
	{
		"type": "string",
		"start": 188,
		"end": 189,
		"match": " "
	},
	{
		"type": "string_escape",
		"start": 189,
		"end": 190,
		"match": "\\"
	},
	{
		"type": "string_escape",
		"start": 190,
		"end": 193,
		"match": "M-a"
	},
	{
		"type": "string",
		"start": 193,
		"end": 194,
		"match": " "
	},
	{
		"type": "string_escape",
		"start": 194,
		"end": 197,
		"match": "\\cx"
	},
	{
		"type": "string",
		"start": 197,
		"end": 198,
		"match": "\""
	},
	{
		"type": "identifier",
		"start": 199,
		"end": 206,
		"match": "globals"
	},
	{
		"type": "operator",
		"start": 207,
		"end": 208,
		"match": "="
	},
	{
		"type": "string",
		"start": 209,
		"end": 210,
		"match": "\""
	},
	{
		"type": "variable",
		"start": 210,
		"end": 216,
		"match": "#@name"
	},
	{
		"type": "string",
		"start": 216,
		"end": 217,
		"match": " "
	},
	{
		"type": "variable",
		"start": 217,
		"end": 225,
		"match": "#@@count"
	},
	{
		"type": "string",
		"start": 225,
		"end": 226,
		"match": " "
	},
	{
		"type": "variable",
		"start": 226,
		"end": 234,
		"match": "#$stdout"
	},
	{
		"type": "string",
		"start": 234,
		"end": 235,
		"match": " "
	},
	{
		"type": "variable",
		"start": 235,
		"end": 238,
		"match": "#$1"
	},
	{
		"type": "string",
		"start": 238,
		"end": 239,
		"match": "\""
	},
	{
		"type": "identifier",
		"start": 240,
		"end": 243,
		"match": "cmd"
	},
	{
		"type": "operator",
		"start": 244,
		"end": 245,
		"match": "="
	},
	{
		"type": "string",
		"start": 246,
		"end": 250,
		"match": "`ls "
	},
	{
		"type": "punctuation",
		"start": 250,
		"end": 252,
		"match": "#{"
	},
	{
		"type": "identifier",
		"start": 252,
		"end": 255,
		"match": "dir"
	},
	{
		"type": "punctuation",
		"start": 255,
		"end": 256,
		"match": "}"
	},
	{
		"type": "string",
		"start": 256,
		"end": 257,
		"match": "`"
	},
	{
		"type": "identifier",
		"start": 258,
		"end": 261,
		"match": "sym"
	},
	{
		"type": "operator",
		"start": 262,
		"end": 263,
		"match": "="
	},
	{
		"type": "constant",
		"start": 264,
		"end": 270,
		"match": ":plain"
	},
	{
		"type": "identifier",
		"start": 271,
		"end": 281,
		"match": "quoted_sym"
	},
	{
		"type": "operator",
		"start": 282,
		"end": 283,
		"match": "="
	},
	{
		"type": "constant",
		"start": 284,
		"end": 291,
		"match": ":\"with "
	},
	{
		"type": "punctuation",
		"start": 291,
		"end": 293,
		"match": "#{"
	},
	{
		"type": "identifier",
		"start": 293,
		"end": 297,
		"match": "name"
	},
	{
		"type": "punctuation",
		"start": 297,
		"end": 298,
		"match": "}"
	},
	{
		"type": "constant",
		"start": 298,
		"end": 305,
		"match": " space\""
	},
	{
		"type": "identifier",
		"start": 306,
		"end": 316,
		"match": "single_sym"
	},
	{
		"type": "operator",
		"start": 317,
		"end": 318,
		"match": "="
	},
	{
		"type": "constant",
		"start": 319,
		"end": 329,
		"match": ":'raw sym'"
	},
	{
		"type": "identifier",
		"start": 330,
		"end": 333,
		"match": "ops"
	},
	{
		"type": "operator",
		"start": 334,
		"end": 335,
		"match": "="
	},
	{
		"type": "punctuation",
		"start": 336,
		"end": 337,
		"match": "["
	},
	{
		"type": "constant",
		"start": 337,
		"end": 339,
		"match": ":+"
	},
	{
		"type": "punctuation",
		"start": 339,
		"end": 340,
		"match": ","
	},
	{
		"type": "constant",
		"start": 341,
		"end": 342,
		"match": ":"
	},
	{
		"type": "constant",
		"start": 342,
		"end": 344,
		"match": "-@"
	},
	{
		"type": "punctuation",
		"start": 344,
		"end": 345,
		"match": ","
	},
	{
		"type": "constant",
		"start": 346,
		"end": 347,
		"match": ":"
	},
	{
		"type": "constant",
		"start": 347,
		"end": 350,
		"match": "[]="
	},
	{
		"type": "punctuation",
		"start": 350,
		"end": 351,
		"match": ","
	},
	{
		"type": "constant",
		"start": 352,
		"end": 353,
		"match": ":"
	},
	{
		"type": "constant",
		"start": 353,
		"end": 356,
		"match": "<=>"
	},
	{
		"type": "punctuation",
		"start": 356,
		"end": 357,
		"match": ","
	},
	{
		"type": "constant",
		"start": 358,
		"end": 359,
		"match": ":"
	},
	{
		"type": "constant",
		"start": 359,
		"end": 361,
		"match": "=="
	},
	{
		"type": "punctuation",
		"start": 361,
		"end": 362,
		"match": ","
	},
	{
		"type": "constant",
		"start": 363,
		"end": 365,
		"match": ":!"
	},
	{
		"type": "punctuation",
		"start": 365,
		"end": 366,
		"match": ","
	},
	{
		"type": "constant",
		"start": 367,
		"end": 373,
		"match": ":call?"
	},
	{
		"type": "punctuation",
		"start": 373,
		"end": 374,
		"match": ","
	},
	{
		"type": "constant",
		"start": 375,
		"end": 380,
		"match": ":set="
	},
	{
		"type": "punctuation",
		"start": 380,
		"end": 381,
		"match": ","
	},
	{
		"type": "constant",
		"start": 382,
		"end": 388,
		"match": ":@ivar"
	},
	{
		"type": "punctuation",
		"start": 388,
		"end": 389,
		"match": ","
	},
	{
		"type": "constant",
		"start": 390,
		"end": 391,
		"match": ":"
	},
	{
		"type": "constant",
		"start": 391,
		"end": 397,
		"match": "@@cvar"
	},
	{
		"type": "punctuation",
		"start": 397,
		"end": 398,
		"match": ","
	},
	{
		"type": "constant",
		"start": 399,
		"end": 405,
		"match": ":$gvar"
	},
	{
		"type": "punctuation",
		"start": 405,
		"end": 406,
		"match": ","
	},
	{
		"type": "constant",
		"start": 407,
		"end": 410,
		"match": ":$1"
	},
	{
		"type": "punctuation",
		"start": 410,
		"end": 411,
		"match": "]"
	},
	{
		"type": "identifier",
		"start": 412,
		"end": 416,
		"match": "hash"
	},
	{
		"type": "operator",
		"start": 417,
		"end": 418,
		"match": "="
	},
	{
		"type": "punctuation",
		"start": 419,
		"end": 420,
		"match": "{"
	},
	{
		"type": "property",
		"start": 421,
		"end": 424,
		"match": "key"
	},
	{
		"type": "property",
		"start": 424,
		"end": 425,
		"match": ":"
	},
	{
		"type": "number",
		"start": 426,
		"end": 427,
		"match": "1"
	},
	{
		"type": "punctuation",
		"start": 427,
		"end": 428,
		"match": ","
	},
	{
		"type": "property",
		"start": 429,
		"end": 441,
		"match": "\"quoted key\""
	},
	{
		"type": "property",
		"start": 441,
		"end": 442,
		"match": ":"
	},
	{
		"type": "number",
		"start": 443,
		"end": 444,
		"match": "2"
	},
	{
		"type": "punctuation",
		"start": 444,
		"end": 445,
		"match": ","
	},
	{
		"type": "property",
		"start": 446,
		"end": 454,
		"match": "'single'"
	},
	{
		"type": "property",
		"start": 454,
		"end": 455,
		"match": ":"
	},
	{
		"type": "number",
		"start": 456,
		"end": 457,
		"match": "3"
	},
	{
		"type": "punctuation",
		"start": 457,
		"end": 458,
		"match": ","
	},
	{
		"type": "property",
		"start": 459,
		"end": 464,
		"match": "Const"
	},
	{
		"type": "property",
		"start": 464,
		"end": 465,
		"match": ":"
	},
	{
		"type": "number",
		"start": 466,
		"end": 467,
		"match": "4"
	},
	{
		"type": "punctuation",
		"start": 467,
		"end": 468,
		"match": ","
	},
	{
		"type": "property",
		"start": 469,
		"end": 472,
		"match": "if:"
	},
	{
		"type": "number",
		"start": 473,
		"end": 474,
		"match": "5"
	},
	{
		"type": "punctuation",
		"start": 474,
		"end": 475,
		"match": ","
	},
	{
		"type": "property",
		"start": 476,
		"end": 477,
		"match": "\""
	},
	{
		"type": "punctuation",
		"start": 477,
		"end": 479,
		"match": "#{"
	},
	{
		"type": "identifier",
		"start": 479,
		"end": 483,
		"match": "name"
	},
	{
		"type": "punctuation",
		"start": 483,
		"end": 484,
		"match": "}"
	},
	{
		"type": "property",
		"start": 484,
		"end": 485,
		"match": "\""
	},
	{
		"type": "property",
		"start": 485,
		"end": 486,
		"match": ":"
	},
	{
		"type": "number",
		"start": 487,
		"end": 488,
		"match": "6"
	},
	{
		"type": "punctuation",
		"start": 489,
		"end": 490,
		"match": "}"
	},
	{
		"type": "function",
		"start": 491,
		"end": 495,
		"match": "call"
	},
	{
		"type": "punctuation",
		"start": 495,
		"end": 496,
		"match": "("
	},
	{
		"type": "property",
		"start": 496,
		"end": 499,
		"match": "key"
	},
	{
		"type": "property",
		"start": 499,
		"end": 500,
		"match": ":"
	},
	{
		"type": "number",
		"start": 501,
		"end": 502,
		"match": "1"
	},
	{
		"type": "punctuation",
		"start": 502,
		"end": 503,
		"match": ","
	},
	{
		"type": "property",
		"start": 504,
		"end": 509,
		"match": "other"
	},
	{
		"type": "property",
		"start": 509,
		"end": 510,
		"match": ":"
	},
	{
		"type": "identifier",
		"start": 511,
		"end": 516,
		"match": "value"
	},
	{
		"type": "punctuation",
		"start": 516,
		"end": 517,
		"match": ")"
	},
	{
		"type": "identifier",
		"start": 518,
		"end": 523,
		"match": "chars"
	},
	{
		"type": "operator",
		"start": 524,
		"end": 525,
		"match": "="
	},
	{
		"type": "punctuation",
		"start": 526,
		"end": 527,
		"match": "["
	},
	{
		"type": "string",
		"start": 527,
		"end": 529,
		"match": "?a"
	},
	{
		"type": "punctuation",
		"start": 529,
		"end": 530,
		"match": ","
	},
	{
		"type": "string",
		"start": 531,
		"end": 532,
		"match": "?"
	},
	{
		"type": "string_escape",
		"start": 532,
		"end": 534,
		"match": "\\n"
	},
	{
		"type": "punctuation",
		"start": 534,
		"end": 535,
		"match": ","
	},
	{
		"type": "string",
		"start": 536,
		"end": 538,
		"match": "?é"
	},
	{
		"type": "punctuation",
		"start": 538,
		"end": 539,
		"match": ","
	},
	{
		"type": "string",
		"start": 540,
		"end": 542,
		"match": "?\""
	},
	{
		"type": "punctuation",
		"start": 542,
		"end": 543,
		"match": ","
	},
	{
		"type": "string",
		"start": 544,
		"end": 546,
		"match": "?#"
	},
	{
		"type": "punctuation",
		"start": 546,
		"end": 547,
		"match": ","
	},
	{
		"type": "string",
		"start": 548,
		"end": 550,
		"match": "?é"
	},
	{
		"type": "punctuation",
		"start": 550,
		"end": 551,
		"match": "]"
	},
	{
		"type": "identifier",
		"start": 552,
		"end": 557,
		"match": "words"
	},
	{
		"type": "operator",
		"start": 558,
		"end": 559,
		"match": "="
	},
	{
		"type": "string",
		"start": 560,
		"end": 580,
		"match": "%w[one two #{three}]"
	},
	{
		"type": "identifier",
		"start": 581,
		"end": 587,
		"match": "iwords"
	},
	{
		"type": "operator",
		"start": 588,
		"end": 589,
		"match": "="
	},
	{
		"type": "string",
		"start": 590,
		"end": 597,
		"match": "%W(one "
	},
	{
		"type": "punctuation",
		"start": 597,
		"end": 599,
		"match": "#{"
	},
	{
		"type": "identifier",
		"start": 599,
		"end": 603,
		"match": "name"
	},
	{
		"type": "punctuation",
		"start": 603,
		"end": 604,
		"match": "}"
	},
	{
		"type": "string",
		"start": 604,
		"end": 611,
		"match": " three)"
	},
	{
		"type": "identifier",
		"start": 612,
		"end": 616,
		"match": "syms"
	},
	{
		"type": "operator",
		"start": 617,
		"end": 618,
		"match": "="
	},
	{
		"type": "constant",
		"start": 619,
		"end": 628,
		"match": "%i<a b c>"
	},
	{
		"type": "identifier",
		"start": 629,
		"end": 634,
		"match": "isyms"
	},
	{
		"type": "operator",
		"start": 635,
		"end": 636,
		"match": "="
	},
	{
		"type": "constant",
		"start": 637,
		"end": 642,
		"match": "%I{a "
	},
	{
		"type": "punctuation",
		"start": 642,
		"end": 644,
		"match": "#{"
	},
	{
		"type": "identifier",
		"start": 644,
		"end": 648,
		"match": "name"
	},
	{
		"type": "punctuation",
		"start": 648,
		"end": 649,
		"match": "}"
	},
	{
		"type": "constant",
		"start": 649,
		"end": 652,
		"match": " c}"
	},
	{
		"type": "identifier",
		"start": 653,
		"end": 659,
		"match": "single"
	},
	{
		"type": "operator",
		"start": 660,
		"end": 661,
		"match": "="
	},
	{
		"type": "string",
		"start": 662,
		"end": 693,
		"match": "%q(it's (nested (parens)) here)"
	},
	{
		"type": "identifier",
		"start": 694,
		"end": 700,
		"match": "double"
	},
	{
		"type": "operator",
		"start": 701,
		"end": 702,
		"match": "="
	},
	{
		"type": "string",
		"start": 703,
		"end": 712,
		"match": "%Q[value "
	},
	{
		"type": "punctuation",
		"start": 712,
		"end": 714,
		"match": "#{"
	},
	{
		"type": "identifier",
		"start": 714,
		"end": 718,
		"match": "name"
	},
	{
		"type": "punctuation",
		"start": 718,
		"end": 719,
		"match": "}"
	},
	{
		"type": "string",
		"start": 719,
		"end": 729,
		"match": " [nested]]"
	},
	{
		"type": "identifier",
		"start": 730,
		"end": 734,
		"match": "bare"
	},
	{
		"type": "operator",
		"start": 735,
		"end": 736,
		"match": "="
	},
	{
		"type": "string",
		"start": 737,
		"end": 744,
		"match": "%(also "
	},
	{
		"type": "punctuation",
		"start": 744,
		"end": 746,
		"match": "#{"
	},
	{
		"type": "identifier",
		"start": 746,
		"end": 750,
		"match": "name"
	},
	{
		"type": "punctuation",
		"start": 750,
		"end": 751,
		"match": "}"
	},
	{
		"type": "string",
		"start": 751,
		"end": 758,
		"match": " works)"
	},
	{
		"type": "identifier",
		"start": 759,
		"end": 764,
		"match": "regex"
	},
	{
		"type": "operator",
		"start": 765,
		"end": 766,
		"match": "="
	},
	{
		"type": "regex",
		"start": 767,
		"end": 785,
		"match": "%r{^/path/(\\d+)$}i"
	},
	{
		"type": "identifier",
		"start": 786,
		"end": 792,
		"match": "symbol"
	},
	{
		"type": "operator",
		"start": 793,
		"end": 794,
		"match": "="
	},
	{
		"type": "constant",
		"start": 795,
		"end": 805,
		"match": "%s(symbol)"
	},
	{
		"type": "identifier",
		"start": 806,
		"end": 811,
		"match": "shell"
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
		"end": 822,
		"match": "%x(echo "
	},
	{
		"type": "punctuation",
		"start": 822,
		"end": 824,
		"match": "#{"
	},
	{
		"type": "identifier",
		"start": 824,
		"end": 828,
		"match": "name"
	},
	{
		"type": "punctuation",
		"start": 828,
		"end": 829,
		"match": "}"
	},
	{
		"type": "string",
		"start": 829,
		"end": 830,
		"match": ")"
	},
	{
		"type": "identifier",
		"start": 831,
		"end": 835,
		"match": "same"
	},
	{
		"type": "operator",
		"start": 836,
		"end": 837,
		"match": "="
	},
	{
		"type": "string",
		"start": 838,
		"end": 847,
		"match": "%w|a b c|"
	},
	{
		"type": "operator",
		"start": 848,
		"end": 849,
		"match": "+"
	},
	{
		"type": "string",
		"start": 850,
		"end": 858,
		"match": "%q!bang!"
	},
	{
		"type": "operator",
		"start": 859,
		"end": 860,
		"match": "+"
	},
	{
		"type": "string",
		"start": 861,
		"end": 870,
		"match": "%Q^caret "
	},
	{
		"type": "punctuation",
		"start": 870,
		"end": 872,
		"match": "#{"
	},
	{
		"type": "identifier",
		"start": 872,
		"end": 876,
		"match": "name"
	},
	{
		"type": "punctuation",
		"start": 876,
		"end": 877,
		"match": "}"
	},
	{
		"type": "string",
		"start": 877,
		"end": 878,
		"match": "^"
	},
	{
		"type": "identifier",
		"start": 879,
		"end": 885,
		"match": "concat"
	},
	{
		"type": "operator",
		"start": 886,
		"end": 887,
		"match": "="
	},
	{
		"type": "string",
		"start": 888,
		"end": 893,
		"match": "\"one\""
	},
	{
		"type": "string",
		"start": 894,
		"end": 899,
		"match": "\"two\""
	},
	{
		"type": "string",
		"start": 904,
		"end": 911,
		"match": "\"three\""
	}
];
