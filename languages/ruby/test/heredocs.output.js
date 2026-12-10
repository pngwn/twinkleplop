export const test = [
	{
		"type": "identifier",
		"start": 0,
		"end": 4,
		"match": "text"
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
		"match": "<<~TEXT"
	},
	{
		"type": "string",
		"start": 15,
		"end": 36,
		"match": "  Indented body with "
	},
	{
		"type": "punctuation",
		"start": 36,
		"end": 38,
		"match": "#{"
	},
	{
		"type": "identifier",
		"start": 38,
		"end": 42,
		"match": "name"
	},
	{
		"type": "punctuation",
		"start": 42,
		"end": 43,
		"match": "}"
	},
	{
		"type": "string",
		"start": 43,
		"end": 48,
		"match": " and "
	},
	{
		"type": "punctuation",
		"start": 48,
		"end": 50,
		"match": "#{"
	},
	{
		"type": "string",
		"start": 50,
		"end": 58,
		"match": "\"nested "
	},
	{
		"type": "punctuation",
		"start": 58,
		"end": 60,
		"match": "#{"
	},
	{
		"type": "identifier",
		"start": 60,
		"end": 64,
		"match": "deep"
	},
	{
		"type": "punctuation",
		"start": 64,
		"end": 65,
		"match": "}"
	},
	{
		"type": "string",
		"start": 65,
		"end": 66,
		"match": "\""
	},
	{
		"type": "punctuation",
		"start": 66,
		"end": 67,
		"match": "}"
	},
	{
		"type": "string",
		"start": 67,
		"end": 95,
		"match": "\n    keeps its inner indent\n"
	},
	{
		"type": "string",
		"start": 95,
		"end": 99,
		"match": "TEXT"
	},
	{
		"type": "identifier",
		"start": 101,
		"end": 104,
		"match": "raw"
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
		"end": 115,
		"match": "<<~'RAW'"
	},
	{
		"type": "string",
		"start": 116,
		"end": 146,
		"match": "  No #{interpolation} here \\n\n"
	},
	{
		"type": "string",
		"start": 146,
		"end": 149,
		"match": "RAW"
	},
	{
		"type": "identifier",
		"start": 151,
		"end": 155,
		"match": "dash"
	},
	{
		"type": "operator",
		"start": 156,
		"end": 157,
		"match": "="
	},
	{
		"type": "string",
		"start": 158,
		"end": 165,
		"match": "<<-DASH"
	},
	{
		"type": "string",
		"start": 166,
		"end": 175,
		"match": "    body\n"
	},
	{
		"type": "string",
		"start": 179,
		"end": 183,
		"match": "DASH"
	},
	{
		"type": "identifier",
		"start": 185,
		"end": 190,
		"match": "plain"
	},
	{
		"type": "operator",
		"start": 191,
		"end": 192,
		"match": "="
	},
	{
		"type": "string",
		"start": 193,
		"end": 200,
		"match": "<<PLAIN"
	},
	{
		"type": "string",
		"start": 201,
		"end": 216,
		"match": "at column zero "
	},
	{
		"type": "variable",
		"start": 216,
		"end": 222,
		"match": "#@ivar"
	},
	{
		"type": "string",
		"start": 222,
		"end": 223,
		"match": "\n"
	},
	{
		"type": "string",
		"start": 223,
		"end": 228,
		"match": "PLAIN"
	},
	{
		"type": "identifier",
		"start": 230,
		"end": 234,
		"match": "pair"
	},
	{
		"type": "operator",
		"start": 235,
		"end": 236,
		"match": "="
	},
	{
		"type": "function",
		"start": 237,
		"end": 242,
		"match": "merge"
	},
	{
		"type": "punctuation",
		"start": 242,
		"end": 243,
		"match": "("
	},
	{
		"type": "string",
		"start": 243,
		"end": 249,
		"match": "<<~ONE"
	},
	{
		"type": "punctuation",
		"start": 249,
		"end": 250,
		"match": ","
	},
	{
		"type": "string",
		"start": 251,
		"end": 257,
		"match": "<<~TWO"
	},
	{
		"type": "punctuation",
		"start": 257,
		"end": 258,
		"match": ")"
	},
	{
		"type": "string",
		"start": 259,
		"end": 272,
		"match": "  first body\n"
	},
	{
		"type": "string",
		"start": 272,
		"end": 275,
		"match": "ONE"
	},
	{
		"type": "string",
		"start": 276,
		"end": 290,
		"match": "  second body\n"
	},
	{
		"type": "string",
		"start": 290,
		"end": 293,
		"match": "TWO"
	},
	{
		"type": "identifier",
		"start": 295,
		"end": 301,
		"match": "quoted"
	},
	{
		"type": "operator",
		"start": 302,
		"end": 303,
		"match": "="
	},
	{
		"type": "string",
		"start": 304,
		"end": 315,
		"match": "<<~\"QUOTED\""
	},
	{
		"type": "punctuation",
		"start": 315,
		"end": 316,
		"match": "."
	},
	{
		"type": "identifier",
		"start": 316,
		"end": 321,
		"match": "strip"
	},
	{
		"type": "string",
		"start": 322,
		"end": 342,
		"match": "  with \"quotes\" and "
	},
	{
		"type": "punctuation",
		"start": 342,
		"end": 344,
		"match": "#{"
	},
	{
		"type": "number",
		"start": 344,
		"end": 345,
		"match": "1"
	},
	{
		"type": "operator",
		"start": 346,
		"end": 347,
		"match": "+"
	},
	{
		"type": "number",
		"start": 348,
		"end": 349,
		"match": "2"
	},
	{
		"type": "punctuation",
		"start": 349,
		"end": 350,
		"match": "}"
	},
	{
		"type": "string",
		"start": 350,
		"end": 351,
		"match": "\n"
	},
	{
		"type": "string",
		"start": 351,
		"end": 357,
		"match": "QUOTED"
	},
	{
		"type": "identifier",
		"start": 359,
		"end": 366,
		"match": "command"
	},
	{
		"type": "operator",
		"start": 367,
		"end": 368,
		"match": "="
	},
	{
		"type": "string",
		"start": 369,
		"end": 377,
		"match": "<<~`CMD`"
	},
	{
		"type": "string",
		"start": 378,
		"end": 385,
		"match": "  echo "
	},
	{
		"type": "punctuation",
		"start": 385,
		"end": 387,
		"match": "#{"
	},
	{
		"type": "identifier",
		"start": 387,
		"end": 390,
		"match": "dir"
	},
	{
		"type": "punctuation",
		"start": 390,
		"end": 391,
		"match": "}"
	},
	{
		"type": "string",
		"start": 391,
		"end": 392,
		"match": "\n"
	},
	{
		"type": "string",
		"start": 392,
		"end": 395,
		"match": "CMD"
	},
	{
		"type": "identifier",
		"start": 397,
		"end": 402,
		"match": "items"
	},
	{
		"type": "punctuation",
		"start": 402,
		"end": 403,
		"match": "."
	},
	{
		"type": "identifier",
		"start": 403,
		"end": 407,
		"match": "each"
	},
	{
		"type": "keyword",
		"start": 408,
		"end": 410,
		"match": "do"
	},
	{
		"type": "punctuation",
		"start": 411,
		"end": 412,
		"match": "|"
	},
	{
		"type": "parameter",
		"start": 412,
		"end": 416,
		"match": "item"
	},
	{
		"type": "punctuation",
		"start": 416,
		"end": 417,
		"match": "|"
	},
	{
		"type": "identifier",
		"start": 420,
		"end": 423,
		"match": "log"
	},
	{
		"type": "string",
		"start": 424,
		"end": 430,
		"match": "<<~LOG"
	},
	{
		"type": "punctuation",
		"start": 430,
		"end": 431,
		"match": ","
	},
	{
		"type": "identifier",
		"start": 432,
		"end": 436,
		"match": "item"
	},
	{
		"type": "string",
		"start": 437,
		"end": 446,
		"match": "    item "
	},
	{
		"type": "punctuation",
		"start": 446,
		"end": 448,
		"match": "#{"
	},
	{
		"type": "identifier",
		"start": 448,
		"end": 452,
		"match": "item"
	},
	{
		"type": "punctuation",
		"start": 452,
		"end": 453,
		"match": "."
	},
	{
		"type": "identifier",
		"start": 453,
		"end": 455,
		"match": "id"
	},
	{
		"type": "punctuation",
		"start": 455,
		"end": 456,
		"match": "}"
	},
	{
		"type": "string",
		"start": 456,
		"end": 457,
		"match": "\n"
	},
	{
		"type": "string",
		"start": 459,
		"end": 462,
		"match": "LOG"
	},
	{
		"type": "keyword",
		"start": 463,
		"end": 466,
		"match": "end"
	},
	{
		"type": "identifier",
		"start": 468,
		"end": 474,
		"match": "config"
	},
	{
		"type": "operator",
		"start": 475,
		"end": 476,
		"match": "="
	},
	{
		"type": "punctuation",
		"start": 477,
		"end": 478,
		"match": "{"
	},
	{
		"type": "property",
		"start": 479,
		"end": 482,
		"match": "sql"
	},
	{
		"type": "property",
		"start": 482,
		"end": 483,
		"match": ":"
	},
	{
		"type": "string",
		"start": 484,
		"end": 490,
		"match": "<<~SQL"
	},
	{
		"type": "punctuation",
		"start": 490,
		"end": 491,
		"match": ","
	},
	{
		"type": "property",
		"start": 492,
		"end": 496,
		"match": "mode"
	},
	{
		"type": "property",
		"start": 496,
		"end": 497,
		"match": ":"
	},
	{
		"type": "constant",
		"start": 498,
		"end": 505,
		"match": ":strict"
	},
	{
		"type": "punctuation",
		"start": 506,
		"end": 507,
		"match": "}"
	},
	{
		"type": "string",
		"start": 508,
		"end": 540,
		"match": "  SELECT * FROM rows WHERE id = "
	},
	{
		"type": "punctuation",
		"start": 540,
		"end": 542,
		"match": "#{"
	},
	{
		"type": "identifier",
		"start": 542,
		"end": 544,
		"match": "id"
	},
	{
		"type": "punctuation",
		"start": 544,
		"end": 545,
		"match": "}"
	},
	{
		"type": "string",
		"start": 545,
		"end": 546,
		"match": "\n"
	},
	{
		"type": "string",
		"start": 546,
		"end": 549,
		"match": "SQL"
	},
	{
		"type": "identifier",
		"start": 551,
		"end": 556,
		"match": "shift"
	},
	{
		"type": "operator",
		"start": 557,
		"end": 558,
		"match": "="
	},
	{
		"type": "identifier",
		"start": 559,
		"end": 563,
		"match": "list"
	},
	{
		"type": "operator",
		"start": 564,
		"end": 566,
		"match": "<<"
	},
	{
		"type": "identifier",
		"start": 567,
		"end": 571,
		"match": "item"
	},
	{
		"type": "identifier",
		"start": 572,
		"end": 576,
		"match": "both"
	},
	{
		"type": "operator",
		"start": 577,
		"end": 578,
		"match": "="
	},
	{
		"type": "number",
		"start": 579,
		"end": 580,
		"match": "1"
	},
	{
		"type": "operator",
		"start": 581,
		"end": 583,
		"match": "<<"
	},
	{
		"type": "number",
		"start": 584,
		"end": 585,
		"match": "2"
	},
	{
		"type": "identifier",
		"start": 586,
		"end": 591,
		"match": "klass"
	},
	{
		"type": "operator",
		"start": 592,
		"end": 593,
		"match": "="
	},
	{
		"type": "keyword",
		"start": 594,
		"end": 599,
		"match": "class"
	},
	{
		"type": "operator",
		"start": 600,
		"end": 602,
		"match": "<<"
	},
	{
		"type": "keyword",
		"start": 603,
		"end": 607,
		"match": "self"
	},
	{
		"type": "punctuation",
		"start": 607,
		"end": 608,
		"match": ";"
	},
	{
		"type": "keyword",
		"start": 609,
		"end": 613,
		"match": "self"
	},
	{
		"type": "punctuation",
		"start": 613,
		"end": 614,
		"match": ";"
	},
	{
		"type": "keyword",
		"start": 615,
		"end": 618,
		"match": "end"
	},
	{
		"type": "identifier",
		"start": 619,
		"end": 625,
		"match": "inside"
	},
	{
		"type": "operator",
		"start": 626,
		"end": 627,
		"match": "="
	},
	{
		"type": "string",
		"start": 628,
		"end": 629,
		"match": "\""
	},
	{
		"type": "punctuation",
		"start": 629,
		"end": 631,
		"match": "#{"
	},
	{
		"type": "string",
		"start": 631,
		"end": 639,
		"match": "<<~INNER"
	},
	{
		"type": "punctuation",
		"start": 639,
		"end": 640,
		"match": "}"
	},
	{
		"type": "string",
		"start": 640,
		"end": 641,
		"match": "\""
	},
	{
		"type": "string",
		"start": 642,
		"end": 655,
		"match": "  inner body\n"
	},
	{
		"type": "string",
		"start": 655,
		"end": 660,
		"match": "INNER"
	},
	{
		"type": "identifier",
		"start": 661,
		"end": 666,
		"match": "after"
	},
	{
		"type": "operator",
		"start": 667,
		"end": 668,
		"match": "="
	},
	{
		"type": "constant",
		"start": 669,
		"end": 674,
		"match": ":done"
	}
];
