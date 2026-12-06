export const test = [
	{
		"type": "keyword",
		"start": 0,
		"end": 4,
		"match": "@use"
	},
	{
		"type": "string",
		"start": 5,
		"end": 16,
		"match": "\"sass:math\""
	},
	{
		"type": "keyword",
		"start": 17,
		"end": 21,
		"match": "@use"
	},
	{
		"type": "string",
		"start": 22,
		"end": 30,
		"match": "\"config\""
	},
	{
		"type": "keyword",
		"start": 31,
		"end": 33,
		"match": "as"
	},
	{
		"type": "namespace",
		"start": 34,
		"end": 37,
		"match": "cfg"
	},
	{
		"type": "keyword",
		"start": 38,
		"end": 42,
		"match": "with"
	},
	{
		"type": "punctuation",
		"start": 43,
		"end": 44,
		"match": "("
	},
	{
		"type": "variable",
		"start": 44,
		"end": 51,
		"match": "$radius"
	},
	{
		"type": "punctuation",
		"start": 51,
		"end": 52,
		"match": ":"
	},
	{
		"type": "number",
		"start": 53,
		"end": 54,
		"match": "4"
	},
	{
		"type": "unit",
		"start": 54,
		"end": 56,
		"match": "px"
	},
	{
		"type": "punctuation",
		"start": 56,
		"end": 57,
		"match": ","
	},
	{
		"type": "variable",
		"start": 58,
		"end": 62,
		"match": "$gap"
	},
	{
		"type": "punctuation",
		"start": 62,
		"end": 63,
		"match": ":"
	},
	{
		"type": "number",
		"start": 64,
		"end": 65,
		"match": "8"
	},
	{
		"type": "unit",
		"start": 65,
		"end": 67,
		"match": "px"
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
		"end": 73,
		"match": "@use"
	},
	{
		"type": "string",
		"start": 74,
		"end": 81,
		"match": "\"theme\""
	},
	{
		"type": "keyword",
		"start": 82,
		"end": 86,
		"match": "with"
	},
	{
		"type": "punctuation",
		"start": 89,
		"end": 90,
		"match": "("
	},
	{
		"type": "variable",
		"start": 90,
		"end": 98,
		"match": "$primary"
	},
	{
		"type": "punctuation",
		"start": 98,
		"end": 99,
		"match": ":"
	},
	{
		"type": "identifier",
		"start": 100,
		"end": 104,
		"match": "blue"
	},
	{
		"type": "punctuation",
		"start": 104,
		"end": 105,
		"match": ")"
	},
	{
		"type": "keyword",
		"start": 106,
		"end": 114,
		"match": "@forward"
	},
	{
		"type": "string",
		"start": 115,
		"end": 125,
		"match": "\"src/list\""
	},
	{
		"type": "keyword",
		"start": 126,
		"end": 128,
		"match": "as"
	},
	{
		"type": "namespace",
		"start": 129,
		"end": 134,
		"match": "list-"
	},
	{
		"type": "operator",
		"start": 134,
		"end": 135,
		"match": "*"
	},
	{
		"type": "keyword",
		"start": 136,
		"end": 140,
		"match": "hide"
	},
	{
		"type": "function",
		"start": 141,
		"end": 151,
		"match": "list-reset"
	},
	{
		"type": "punctuation",
		"start": 151,
		"end": 152,
		"match": ","
	},
	{
		"type": "variable",
		"start": 153,
		"end": 173,
		"match": "$horizontal-list-gap"
	},
	{
		"type": "keyword",
		"start": 174,
		"end": 181,
		"match": "@import"
	},
	{
		"type": "string",
		"start": 182,
		"end": 185,
		"match": "\"a\""
	},
	{
		"type": "punctuation",
		"start": 185,
		"end": 186,
		"match": ","
	},
	{
		"type": "string",
		"start": 187,
		"end": 190,
		"match": "\"b\""
	},
	{
		"type": "variable",
		"start": 192,
		"end": 199,
		"match": "$spacer"
	},
	{
		"type": "punctuation",
		"start": 199,
		"end": 200,
		"match": ":"
	},
	{
		"type": "number",
		"start": 201,
		"end": 202,
		"match": "1"
	},
	{
		"type": "unit",
		"start": 202,
		"end": 205,
		"match": "rem"
	},
	{
		"type": "keyword",
		"start": 206,
		"end": 214,
		"match": "!default"
	},
	{
		"type": "variable",
		"start": 215,
		"end": 221,
		"match": "$sizes"
	},
	{
		"type": "punctuation",
		"start": 221,
		"end": 222,
		"match": ":"
	},
	{
		"type": "punctuation",
		"start": 223,
		"end": 224,
		"match": "("
	},
	{
		"type": "property",
		"start": 224,
		"end": 226,
		"match": "sm"
	},
	{
		"type": "punctuation",
		"start": 226,
		"end": 227,
		"match": ":"
	},
	{
		"type": "number",
		"start": 228,
		"end": 231,
		"match": "576"
	},
	{
		"type": "unit",
		"start": 231,
		"end": 233,
		"match": "px"
	},
	{
		"type": "punctuation",
		"start": 233,
		"end": 234,
		"match": ","
	},
	{
		"type": "string",
		"start": 235,
		"end": 239,
		"match": "\"md\""
	},
	{
		"type": "punctuation",
		"start": 239,
		"end": 240,
		"match": ":"
	},
	{
		"type": "number",
		"start": 241,
		"end": 244,
		"match": "768"
	},
	{
		"type": "unit",
		"start": 244,
		"end": 246,
		"match": "px"
	},
	{
		"type": "punctuation",
		"start": 246,
		"end": 247,
		"match": ","
	},
	{
		"type": "property",
		"start": 250,
		"end": 252,
		"match": "lg"
	},
	{
		"type": "punctuation",
		"start": 252,
		"end": 253,
		"match": ":"
	},
	{
		"type": "number",
		"start": 254,
		"end": 257,
		"match": "992"
	},
	{
		"type": "unit",
		"start": 257,
		"end": 259,
		"match": "px"
	},
	{
		"type": "punctuation",
		"start": 259,
		"end": 260,
		"match": ","
	},
	{
		"type": "property",
		"start": 263,
		"end": 265,
		"match": "xl"
	},
	{
		"type": "punctuation",
		"start": 265,
		"end": 266,
		"match": ":"
	},
	{
		"type": "number",
		"start": 267,
		"end": 271,
		"match": "1200"
	},
	{
		"type": "unit",
		"start": 271,
		"end": 273,
		"match": "px"
	},
	{
		"type": "punctuation",
		"start": 273,
		"end": 274,
		"match": ")"
	},
	{
		"type": "variable",
		"start": 275,
		"end": 281,
		"match": "$total"
	},
	{
		"type": "punctuation",
		"start": 281,
		"end": 282,
		"match": ":"
	},
	{
		"type": "variable",
		"start": 283,
		"end": 290,
		"match": "$spacer"
	},
	{
		"type": "operator",
		"start": 291,
		"end": 292,
		"match": "+"
	},
	{
		"type": "number",
		"start": 295,
		"end": 296,
		"match": "2"
	},
	{
		"type": "unit",
		"start": 296,
		"end": 298,
		"match": "px"
	},
	{
		"type": "namespace",
		"start": 299,
		"end": 302,
		"match": "cfg"
	},
	{
		"type": "punctuation",
		"start": 302,
		"end": 303,
		"match": "."
	},
	{
		"type": "variable",
		"start": 303,
		"end": 310,
		"match": "$radius"
	},
	{
		"type": "punctuation",
		"start": 310,
		"end": 311,
		"match": ":"
	},
	{
		"type": "number",
		"start": 312,
		"end": 313,
		"match": "2"
	},
	{
		"type": "unit",
		"start": 313,
		"end": 315,
		"match": "px"
	},
	{
		"type": "selector_class",
		"start": 317,
		"end": 322,
		"match": ".grid"
	},
	{
		"type": "property",
		"start": 325,
		"end": 330,
		"match": "width"
	},
	{
		"type": "punctuation",
		"start": 330,
		"end": 331,
		"match": ":"
	},
	{
		"type": "namespace",
		"start": 332,
		"end": 336,
		"match": "math"
	},
	{
		"type": "punctuation",
		"start": 336,
		"end": 337,
		"match": "."
	},
	{
		"type": "function",
		"start": 337,
		"end": 340,
		"match": "div"
	},
	{
		"type": "punctuation",
		"start": 340,
		"end": 341,
		"match": "("
	},
	{
		"type": "number",
		"start": 341,
		"end": 344,
		"match": "100"
	},
	{
		"type": "unit",
		"start": 344,
		"end": 345,
		"match": "%"
	},
	{
		"type": "punctuation",
		"start": 345,
		"end": 346,
		"match": ","
	},
	{
		"type": "number",
		"start": 347,
		"end": 348,
		"match": "3"
	},
	{
		"type": "punctuation",
		"start": 348,
		"end": 349,
		"match": ")"
	},
	{
		"type": "property",
		"start": 352,
		"end": 355,
		"match": "gap"
	},
	{
		"type": "punctuation",
		"start": 355,
		"end": 356,
		"match": ":"
	},
	{
		"type": "namespace",
		"start": 357,
		"end": 360,
		"match": "cfg"
	},
	{
		"type": "punctuation",
		"start": 360,
		"end": 361,
		"match": "."
	},
	{
		"type": "variable",
		"start": 361,
		"end": 365,
		"match": "$gap"
	},
	{
		"type": "property",
		"start": 368,
		"end": 378,
		"match": "background"
	},
	{
		"type": "punctuation",
		"start": 378,
		"end": 379,
		"match": ":"
	},
	{
		"type": "function",
		"start": 380,
		"end": 383,
		"match": "url"
	},
	{
		"type": "punctuation",
		"start": 383,
		"end": 384,
		"match": "("
	},
	{
		"type": "string",
		"start": 384,
		"end": 398,
		"match": "/img/noise.png"
	},
	{
		"type": "punctuation",
		"start": 398,
		"end": 399,
		"match": ")"
	},
	{
		"type": "identifier",
		"start": 400,
		"end": 406,
		"match": "repeat"
	},
	{
		"type": "punctuation",
		"start": 406,
		"end": 407,
		"match": ","
	},
	{
		"type": "function",
		"start": 408,
		"end": 411,
		"match": "url"
	},
	{
		"type": "punctuation",
		"start": 411,
		"end": 412,
		"match": "("
	},
	{
		"type": "string",
		"start": 412,
		"end": 419,
		"match": "\"a.png\""
	},
	{
		"type": "punctuation",
		"start": 419,
		"end": 420,
		"match": ")"
	},
	{
		"type": "property",
		"start": 423,
		"end": 428,
		"match": "color"
	},
	{
		"type": "punctuation",
		"start": 428,
		"end": 429,
		"match": ":"
	},
	{
		"type": "number",
		"start": 430,
		"end": 434,
		"match": "#fff"
	},
	{
		"type": "number",
		"start": 435,
		"end": 440,
		"match": "#abcd"
	},
	{
		"type": "identifier",
		"start": 441,
		"end": 444,
		"match": "#ab"
	},
	{
		"type": "property",
		"start": 447,
		"end": 453,
		"match": "margin"
	},
	{
		"type": "punctuation",
		"start": 453,
		"end": 454,
		"match": ":"
	},
	{
		"type": "operator",
		"start": 455,
		"end": 456,
		"match": "-"
	},
	{
		"type": "variable",
		"start": 456,
		"end": 463,
		"match": "$spacer"
	},
	{
		"type": "number",
		"start": 464,
		"end": 465,
		"match": "1"
	},
	{
		"type": "unit",
		"start": 465,
		"end": 467,
		"match": "px"
	},
	{
		"type": "operator",
		"start": 467,
		"end": 468,
		"match": "-"
	},
	{
		"type": "number",
		"start": 468,
		"end": 469,
		"match": "2"
	},
	{
		"type": "unit",
		"start": 469,
		"end": 471,
		"match": "px"
	},
	{
		"type": "number",
		"start": 472,
		"end": 474,
		"match": "10"
	},
	{
		"type": "unit",
		"start": 474,
		"end": 475,
		"match": "%"
	},
	{
		"type": "property",
		"start": 478,
		"end": 488,
		"match": "transition"
	},
	{
		"type": "punctuation",
		"start": 488,
		"end": 489,
		"match": ":"
	},
	{
		"type": "identifier",
		"start": 490,
		"end": 497,
		"match": "opacity"
	},
	{
		"type": "number",
		"start": 498,
		"end": 500,
		"match": ".3"
	},
	{
		"type": "unit",
		"start": 500,
		"end": 501,
		"match": "s"
	},
	{
		"type": "identifier",
		"start": 502,
		"end": 513,
		"match": "ease-in-out"
	},
	{
		"type": "keyword",
		"start": 514,
		"end": 524,
		"match": "!important"
	}
];
