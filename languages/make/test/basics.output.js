export const test = [
	{
		"type": "comment",
		"start": 0,
		"end": 33,
		"match": "# Build settings for a small tool"
	},
	{
		"type": "variable",
		"start": 34,
		"end": 41,
		"match": "PROGRAM"
	},
	{
		"type": "operator",
		"start": 43,
		"end": 44,
		"match": "="
	},
	{
		"type": "variable",
		"start": 53,
		"end": 60,
		"match": "SOURCES"
	},
	{
		"type": "operator",
		"start": 61,
		"end": 63,
		"match": ":="
	},
	{
		"type": "variable",
		"start": 86,
		"end": 93,
		"match": "OBJECTS"
	},
	{
		"type": "operator",
		"start": 95,
		"end": 96,
		"match": "="
	},
	{
		"type": "variable",
		"start": 97,
		"end": 106,
		"match": "$(SOURCES"
	},
	{
		"type": "operator",
		"start": 106,
		"end": 107,
		"match": ":"
	},
	{
		"type": "operator",
		"start": 109,
		"end": 110,
		"match": "="
	},
	{
		"type": "variable",
		"start": 112,
		"end": 113,
		"match": ")"
	},
	{
		"type": "variable",
		"start": 114,
		"end": 120,
		"match": "PREFIX"
	},
	{
		"type": "operator",
		"start": 122,
		"end": 124,
		"match": "?="
	},
	{
		"type": "variable",
		"start": 136,
		"end": 142,
		"match": "CFLAGS"
	},
	{
		"type": "operator",
		"start": 144,
		"end": 146,
		"match": "+="
	},
	{
		"type": "variable",
		"start": 157,
		"end": 162,
		"match": "STAMP"
	},
	{
		"type": "operator",
		"start": 165,
		"end": 167,
		"match": "!="
	},
	{
		"type": "variable",
		"start": 181,
		"end": 186,
		"match": "EAGER"
	},
	{
		"type": "operator",
		"start": 188,
		"end": 191,
		"match": "::="
	},
	{
		"type": "variable",
		"start": 192,
		"end": 202,
		"match": "$(PROGRAM)"
	},
	{
		"type": "variable",
		"start": 203,
		"end": 211,
		"match": "$(STAMP)"
	},
	{
		"type": "variable",
		"start": 212,
		"end": 216,
		"match": "LATE"
	},
	{
		"type": "operator",
		"start": 218,
		"end": 222,
		"match": ":::="
	},
	{
		"type": "variable",
		"start": 223,
		"end": 231,
		"match": "$(EAGER)"
	},
	{
		"type": "comment",
		"start": 232,
		"end": 267,
		"match": "# an immediate value with a comment"
	},
	{
		"type": "builtin",
		"start": 269,
		"end": 275,
		"match": ".PHONY"
	},
	{
		"type": "operator",
		"start": 275,
		"end": 276,
		"match": ":"
	},
	{
		"type": "function",
		"start": 296,
		"end": 299,
		"match": "all"
	},
	{
		"type": "operator",
		"start": 299,
		"end": 300,
		"match": ":"
	},
	{
		"type": "variable",
		"start": 301,
		"end": 311,
		"match": "$(PROGRAM)"
	},
	{
		"type": "variable",
		"start": 313,
		"end": 323,
		"match": "$(PROGRAM)"
	},
	{
		"type": "operator",
		"start": 323,
		"end": 324,
		"match": ":"
	},
	{
		"type": "variable",
		"start": 325,
		"end": 335,
		"match": "$(OBJECTS)"
	},
	{
		"type": "variable",
		"start": 337,
		"end": 342,
		"match": "$(CC)"
	},
	{
		"type": "variable",
		"start": 343,
		"end": 353,
		"match": "$(LDFLAGS)"
	},
	{
		"type": "variable",
		"start": 357,
		"end": 359,
		"match": "$@"
	},
	{
		"type": "variable",
		"start": 360,
		"end": 362,
		"match": "$^"
	},
	{
		"type": "variable",
		"start": 363,
		"end": 372,
		"match": "$(LDLIBS)"
	},
	{
		"type": "constant",
		"start": 374,
		"end": 375,
		"match": "%"
	},
	{
		"type": "function",
		"start": 375,
		"end": 377,
		"match": ".o"
	},
	{
		"type": "operator",
		"start": 377,
		"end": 378,
		"match": ":"
	},
	{
		"type": "constant",
		"start": 379,
		"end": 380,
		"match": "%"
	},
	{
		"type": "operator",
		"start": 392,
		"end": 393,
		"match": "@"
	},
	{
		"type": "variable",
		"start": 409,
		"end": 411,
		"match": "$<"
	},
	{
		"type": "variable",
		"start": 414,
		"end": 419,
		"match": "$(CC)"
	},
	{
		"type": "variable",
		"start": 420,
		"end": 429,
		"match": "$(CFLAGS)"
	},
	{
		"type": "variable",
		"start": 433,
		"end": 435,
		"match": "$<"
	},
	{
		"type": "variable",
		"start": 439,
		"end": 441,
		"match": "$@"
	},
	{
		"type": "function",
		"start": 443,
		"end": 448,
		"match": "clean"
	},
	{
		"type": "operator",
		"start": 448,
		"end": 449,
		"match": ":"
	},
	{
		"type": "operator",
		"start": 451,
		"end": 452,
		"match": "-"
	},
	{
		"type": "variable",
		"start": 458,
		"end": 468,
		"match": "$(PROGRAM)"
	},
	{
		"type": "variable",
		"start": 469,
		"end": 479,
		"match": "$(OBJECTS)"
	},
	{
		"type": "function",
		"start": 481,
		"end": 488,
		"match": "install"
	},
	{
		"type": "operator",
		"start": 488,
		"end": 489,
		"match": ":"
	},
	{
		"type": "operator",
		"start": 495,
		"end": 496,
		"match": "+"
	},
	{
		"type": "variable",
		"start": 496,
		"end": 503,
		"match": "$(MAKE)"
	},
	{
		"type": "variable",
		"start": 536,
		"end": 546,
		"match": "$(PROGRAM)"
	},
	{
		"type": "variable",
		"start": 547,
		"end": 557,
		"match": "$(DESTDIR)"
	},
	{
		"type": "variable",
		"start": 557,
		"end": 566,
		"match": "$(PREFIX)"
	},
	{
		"type": "variable",
		"start": 571,
		"end": 581,
		"match": "$(PROGRAM)"
	}
];
