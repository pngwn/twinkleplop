export const test = [
	{
		"type": "keyword",
		"start": 0,
		"end": 1,
		"match": "="
	},
	{
		"type": "function",
		"start": 1,
		"end": 8,
		"match": "respond"
	},
	{
		"type": "punctuation",
		"start": 8,
		"end": 9,
		"match": "("
	},
	{
		"type": "variable",
		"start": 9,
		"end": 14,
		"match": "$name"
	},
	{
		"type": "punctuation",
		"start": 14,
		"end": 15,
		"match": ")"
	},
	{
		"type": "keyword",
		"start": 18,
		"end": 24,
		"match": "@media"
	},
	{
		"type": "punctuation",
		"start": 25,
		"end": 26,
		"match": "("
	},
	{
		"type": "property",
		"start": 26,
		"end": 35,
		"match": "min-width"
	},
	{
		"type": "punctuation",
		"start": 35,
		"end": 36,
		"match": ":"
	},
	{
		"type": "function",
		"start": 37,
		"end": 44,
		"match": "map-get"
	},
	{
		"type": "punctuation",
		"start": 44,
		"end": 45,
		"match": "("
	},
	{
		"type": "variable",
		"start": 45,
		"end": 51,
		"match": "$sizes"
	},
	{
		"type": "punctuation",
		"start": 51,
		"end": 52,
		"match": ","
	},
	{
		"type": "variable",
		"start": 53,
		"end": 58,
		"match": "$name"
	},
	{
		"type": "punctuation",
		"start": 58,
		"end": 60,
		"match": "))"
	},
	{
		"type": "keyword",
		"start": 65,
		"end": 73,
		"match": "@content"
	},
	{
		"type": "keyword",
		"start": 75,
		"end": 81,
		"match": "@mixin"
	},
	{
		"type": "function",
		"start": 82,
		"end": 87,
		"match": "theme"
	},
	{
		"type": "punctuation",
		"start": 87,
		"end": 88,
		"match": "("
	},
	{
		"type": "variable",
		"start": 88,
		"end": 94,
		"match": "$color"
	},
	{
		"type": "punctuation",
		"start": 94,
		"end": 95,
		"match": ":"
	},
	{
		"type": "identifier",
		"start": 96,
		"end": 100,
		"match": "blue"
	},
	{
		"type": "punctuation",
		"start": 100,
		"end": 101,
		"match": ","
	},
	{
		"type": "variable",
		"start": 102,
		"end": 107,
		"match": "$args"
	},
	{
		"type": "operator",
		"start": 107,
		"end": 110,
		"match": "..."
	},
	{
		"type": "punctuation",
		"start": 110,
		"end": 111,
		"match": ")"
	},
	{
		"type": "property",
		"start": 114,
		"end": 119,
		"match": "color"
	},
	{
		"type": "punctuation",
		"start": 119,
		"end": 120,
		"match": ":"
	},
	{
		"type": "variable",
		"start": 121,
		"end": 127,
		"match": "$color"
	},
	{
		"type": "keyword",
		"start": 129,
		"end": 138,
		"match": "@function"
	},
	{
		"type": "function",
		"start": 139,
		"end": 142,
		"match": "rem"
	},
	{
		"type": "punctuation",
		"start": 142,
		"end": 143,
		"match": "("
	},
	{
		"type": "variable",
		"start": 143,
		"end": 146,
		"match": "$px"
	},
	{
		"type": "punctuation",
		"start": 146,
		"end": 147,
		"match": ","
	},
	{
		"type": "variable",
		"start": 148,
		"end": 153,
		"match": "$base"
	},
	{
		"type": "punctuation",
		"start": 153,
		"end": 154,
		"match": ":"
	},
	{
		"type": "number",
		"start": 155,
		"end": 157,
		"match": "16"
	},
	{
		"type": "unit",
		"start": 157,
		"end": 159,
		"match": "px"
	},
	{
		"type": "punctuation",
		"start": 159,
		"end": 160,
		"match": ")"
	},
	{
		"type": "keyword",
		"start": 163,
		"end": 170,
		"match": "@return"
	},
	{
		"type": "namespace",
		"start": 171,
		"end": 175,
		"match": "math"
	},
	{
		"type": "punctuation",
		"start": 175,
		"end": 176,
		"match": "."
	},
	{
		"type": "function",
		"start": 176,
		"end": 179,
		"match": "div"
	},
	{
		"type": "punctuation",
		"start": 179,
		"end": 180,
		"match": "("
	},
	{
		"type": "variable",
		"start": 180,
		"end": 183,
		"match": "$px"
	},
	{
		"type": "punctuation",
		"start": 183,
		"end": 184,
		"match": ","
	},
	{
		"type": "variable",
		"start": 185,
		"end": 190,
		"match": "$base"
	},
	{
		"type": "punctuation",
		"start": 190,
		"end": 191,
		"match": ")"
	},
	{
		"type": "operator",
		"start": 192,
		"end": 193,
		"match": "*"
	},
	{
		"type": "number",
		"start": 194,
		"end": 195,
		"match": "1"
	},
	{
		"type": "unit",
		"start": 195,
		"end": 198,
		"match": "rem"
	},
	{
		"type": "selector_class",
		"start": 200,
		"end": 207,
		"match": ".button"
	},
	{
		"type": "keyword",
		"start": 210,
		"end": 211,
		"match": "+"
	},
	{
		"type": "function",
		"start": 211,
		"end": 218,
		"match": "respond"
	},
	{
		"type": "punctuation",
		"start": 218,
		"end": 219,
		"match": "("
	},
	{
		"type": "identifier",
		"start": 219,
		"end": 221,
		"match": "md"
	},
	{
		"type": "punctuation",
		"start": 221,
		"end": 222,
		"match": ")"
	},
	{
		"type": "property",
		"start": 227,
		"end": 234,
		"match": "padding"
	},
	{
		"type": "punctuation",
		"start": 234,
		"end": 235,
		"match": ":"
	},
	{
		"type": "number",
		"start": 236,
		"end": 237,
		"match": "0"
	},
	{
		"type": "keyword",
		"start": 240,
		"end": 248,
		"match": "@include"
	},
	{
		"type": "function",
		"start": 249,
		"end": 254,
		"match": "theme"
	},
	{
		"type": "punctuation",
		"start": 254,
		"end": 255,
		"match": "("
	},
	{
		"type": "variable",
		"start": 255,
		"end": 261,
		"match": "$color"
	},
	{
		"type": "punctuation",
		"start": 261,
		"end": 262,
		"match": ":"
	},
	{
		"type": "identifier",
		"start": 263,
		"end": 266,
		"match": "red"
	},
	{
		"type": "punctuation",
		"start": 266,
		"end": 267,
		"match": ")"
	},
	{
		"type": "operator",
		"start": 270,
		"end": 271,
		"match": "+"
	},
	{
		"type": "selector_class",
		"start": 272,
		"end": 280,
		"match": ".sibling"
	},
	{
		"type": "property",
		"start": 285,
		"end": 296,
		"match": "margin-left"
	},
	{
		"type": "punctuation",
		"start": 296,
		"end": 297,
		"match": ":"
	},
	{
		"type": "number",
		"start": 298,
		"end": 299,
		"match": "1"
	},
	{
		"type": "unit",
		"start": 299,
		"end": 301,
		"match": "px"
	},
	{
		"type": "keyword",
		"start": 304,
		"end": 309,
		"match": "@each"
	},
	{
		"type": "variable",
		"start": 310,
		"end": 315,
		"match": "$name"
	},
	{
		"type": "punctuation",
		"start": 315,
		"end": 316,
		"match": ","
	},
	{
		"type": "variable",
		"start": 317,
		"end": 323,
		"match": "$glyph"
	},
	{
		"type": "keyword",
		"start": 324,
		"end": 326,
		"match": "in"
	},
	{
		"type": "variable",
		"start": 327,
		"end": 333,
		"match": "$icons"
	},
	{
		"type": "selector_class",
		"start": 338,
		"end": 344,
		"match": ".icon-"
	},
	{
		"type": "punctuation",
		"start": 344,
		"end": 346,
		"match": "#{"
	},
	{
		"type": "variable",
		"start": 346,
		"end": 351,
		"match": "$name"
	},
	{
		"type": "punctuation",
		"start": 351,
		"end": 352,
		"match": "}"
	},
	{
		"type": "selector_pseudo",
		"start": 352,
		"end": 359,
		"match": ":before"
	},
	{
		"type": "property",
		"start": 366,
		"end": 373,
		"match": "content"
	},
	{
		"type": "punctuation",
		"start": 373,
		"end": 374,
		"match": ":"
	},
	{
		"type": "variable",
		"start": 375,
		"end": 381,
		"match": "$glyph"
	},
	{
		"type": "keyword",
		"start": 384,
		"end": 388,
		"match": "@for"
	},
	{
		"type": "variable",
		"start": 389,
		"end": 391,
		"match": "$i"
	},
	{
		"type": "keyword",
		"start": 392,
		"end": 396,
		"match": "from"
	},
	{
		"type": "number",
		"start": 397,
		"end": 398,
		"match": "1"
	},
	{
		"type": "keyword",
		"start": 399,
		"end": 406,
		"match": "through"
	},
	{
		"type": "number",
		"start": 407,
		"end": 408,
		"match": "3"
	},
	{
		"type": "selector_class",
		"start": 413,
		"end": 419,
		"match": ".item-"
	},
	{
		"type": "punctuation",
		"start": 419,
		"end": 421,
		"match": "#{"
	},
	{
		"type": "variable",
		"start": 421,
		"end": 423,
		"match": "$i"
	},
	{
		"type": "punctuation",
		"start": 423,
		"end": 424,
		"match": "}"
	},
	{
		"type": "property",
		"start": 431,
		"end": 436,
		"match": "width"
	},
	{
		"type": "punctuation",
		"start": 436,
		"end": 437,
		"match": ":"
	},
	{
		"type": "number",
		"start": 438,
		"end": 439,
		"match": "2"
	},
	{
		"type": "unit",
		"start": 439,
		"end": 441,
		"match": "em"
	},
	{
		"type": "operator",
		"start": 442,
		"end": 443,
		"match": "*"
	},
	{
		"type": "variable",
		"start": 444,
		"end": 446,
		"match": "$i"
	},
	{
		"type": "keyword",
		"start": 449,
		"end": 452,
		"match": "@if"
	},
	{
		"type": "variable",
		"start": 453,
		"end": 455,
		"match": "$a"
	},
	{
		"type": "operator",
		"start": 456,
		"end": 458,
		"match": "=="
	},
	{
		"type": "number",
		"start": 459,
		"end": 460,
		"match": "1"
	},
	{
		"type": "keyword",
		"start": 461,
		"end": 464,
		"match": "and"
	},
	{
		"type": "keyword",
		"start": 465,
		"end": 468,
		"match": "not"
	},
	{
		"type": "variable",
		"start": 469,
		"end": 471,
		"match": "$b"
	},
	{
		"type": "property",
		"start": 476,
		"end": 477,
		"match": "x"
	},
	{
		"type": "punctuation",
		"start": 477,
		"end": 478,
		"match": ":"
	},
	{
		"type": "identifier",
		"start": 479,
		"end": 480,
		"match": "y"
	},
	{
		"type": "keyword",
		"start": 483,
		"end": 488,
		"match": "@else"
	},
	{
		"type": "keyword",
		"start": 489,
		"end": 491,
		"match": "if"
	},
	{
		"type": "variable",
		"start": 492,
		"end": 494,
		"match": "$a"
	},
	{
		"type": "operator",
		"start": 495,
		"end": 496,
		"match": ">"
	},
	{
		"type": "number",
		"start": 497,
		"end": 498,
		"match": "2"
	},
	{
		"type": "property",
		"start": 503,
		"end": 504,
		"match": "x"
	},
	{
		"type": "punctuation",
		"start": 504,
		"end": 505,
		"match": ":"
	},
	{
		"type": "identifier",
		"start": 506,
		"end": 507,
		"match": "z"
	},
	{
		"type": "keyword",
		"start": 510,
		"end": 515,
		"match": "@else"
	},
	{
		"type": "property",
		"start": 520,
		"end": 521,
		"match": "x"
	},
	{
		"type": "punctuation",
		"start": 521,
		"end": 522,
		"match": ":"
	},
	{
		"type": "identifier",
		"start": 523,
		"end": 524,
		"match": "w"
	},
	{
		"type": "keyword",
		"start": 527,
		"end": 533,
		"match": "@while"
	},
	{
		"type": "variable",
		"start": 534,
		"end": 536,
		"match": "$i"
	},
	{
		"type": "operator",
		"start": 537,
		"end": 538,
		"match": ">"
	},
	{
		"type": "number",
		"start": 539,
		"end": 540,
		"match": "0"
	},
	{
		"type": "variable",
		"start": 545,
		"end": 547,
		"match": "$i"
	},
	{
		"type": "punctuation",
		"start": 547,
		"end": 548,
		"match": ":"
	},
	{
		"type": "variable",
		"start": 549,
		"end": 551,
		"match": "$i"
	},
	{
		"type": "operator",
		"start": 552,
		"end": 553,
		"match": "-"
	},
	{
		"type": "number",
		"start": 554,
		"end": 555,
		"match": "1"
	},
	{
		"type": "keyword",
		"start": 556,
		"end": 563,
		"match": "!global"
	},
	{
		"type": "keyword",
		"start": 566,
		"end": 572,
		"match": "@debug"
	},
	{
		"type": "string",
		"start": 573,
		"end": 581,
		"match": "\"value: "
	},
	{
		"type": "punctuation",
		"start": 581,
		"end": 583,
		"match": "#{"
	},
	{
		"type": "variable",
		"start": 583,
		"end": 585,
		"match": "$i"
	},
	{
		"type": "punctuation",
		"start": 585,
		"end": 586,
		"match": "}"
	},
	{
		"type": "string",
		"start": 586,
		"end": 587,
		"match": "\""
	},
	{
		"type": "keyword",
		"start": 590,
		"end": 595,
		"match": "@warn"
	},
	{
		"type": "string",
		"start": 596,
		"end": 605,
		"match": "'careful'"
	},
	{
		"type": "keyword",
		"start": 608,
		"end": 616,
		"match": "@at-root"
	},
	{
		"type": "selector_class",
		"start": 617,
		"end": 622,
		"match": ".root"
	},
	{
		"type": "property",
		"start": 627,
		"end": 628,
		"match": "a"
	},
	{
		"type": "punctuation",
		"start": 628,
		"end": 629,
		"match": ":"
	},
	{
		"type": "identifier",
		"start": 630,
		"end": 631,
		"match": "b"
	}
];
