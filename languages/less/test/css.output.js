export const test = [
	{
		"type": "keyword",
		"start": 0,
		"end": 8,
		"match": "@charset"
	},
	{
		"type": "string",
		"start": 9,
		"end": 16,
		"match": "\"UTF-8\""
	},
	{
		"type": "punctuation",
		"start": 16,
		"end": 17,
		"match": ";"
	},
	{
		"type": "keyword",
		"start": 18,
		"end": 28,
		"match": "@namespace"
	},
	{
		"type": "keyword",
		"start": 29,
		"end": 32,
		"match": "svg"
	},
	{
		"type": "function",
		"start": 33,
		"end": 36,
		"match": "url"
	},
	{
		"type": "punctuation",
		"start": 36,
		"end": 37,
		"match": "("
	},
	{
		"type": "string",
		"start": 37,
		"end": 63,
		"match": "http://www.w3.org/2000/svg"
	},
	{
		"type": "punctuation",
		"start": 63,
		"end": 65,
		"match": ");"
	},
	{
		"type": "comment",
		"start": 67,
		"end": 104,
		"match": "/* plain CSS reads as it does in css "
	},
	{
		"type": "comment",
		"start": 104,
		"end": 106,
		"match": "*/"
	},
	{
		"type": "selector",
		"start": 107,
		"end": 111,
		"match": "html"
	},
	{
		"type": "punctuation",
		"start": 111,
		"end": 112,
		"match": ","
	},
	{
		"type": "selector",
		"start": 113,
		"end": 117,
		"match": "body"
	},
	{
		"type": "punctuation",
		"start": 118,
		"end": 119,
		"match": "{"
	},
	{
		"type": "property",
		"start": 122,
		"end": 128,
		"match": "margin"
	},
	{
		"type": "punctuation",
		"start": 128,
		"end": 129,
		"match": ":"
	},
	{
		"type": "number",
		"start": 130,
		"end": 131,
		"match": "0"
	},
	{
		"type": "punctuation",
		"start": 131,
		"end": 132,
		"match": ";"
	},
	{
		"type": "property",
		"start": 135,
		"end": 139,
		"match": "font"
	},
	{
		"type": "punctuation",
		"start": 139,
		"end": 140,
		"match": ":"
	},
	{
		"type": "number",
		"start": 141,
		"end": 144,
		"match": "400"
	},
	{
		"type": "number",
		"start": 145,
		"end": 146,
		"match": "1"
	},
	{
		"type": "unit",
		"start": 146,
		"end": 149,
		"match": "rem"
	},
	{
		"type": "operator",
		"start": 149,
		"end": 150,
		"match": "/"
	},
	{
		"type": "number",
		"start": 150,
		"end": 153,
		"match": "1.5"
	},
	{
		"type": "string",
		"start": 154,
		"end": 170,
		"match": "\"Helvetica Neue\""
	},
	{
		"type": "punctuation",
		"start": 170,
		"end": 171,
		"match": ","
	},
	{
		"type": "identifier",
		"start": 172,
		"end": 177,
		"match": "Arial"
	},
	{
		"type": "punctuation",
		"start": 177,
		"end": 178,
		"match": ","
	},
	{
		"type": "identifier",
		"start": 179,
		"end": 189,
		"match": "sans-serif"
	},
	{
		"type": "punctuation",
		"start": 189,
		"end": 190,
		"match": ";"
	},
	{
		"type": "punctuation",
		"start": 191,
		"end": 192,
		"match": "}"
	},
	{
		"type": "selector",
		"start": 194,
		"end": 195,
		"match": "a"
	},
	{
		"type": "selector_pseudo",
		"start": 195,
		"end": 205,
		"match": ":hover:not"
	},
	{
		"type": "punctuation",
		"start": 205,
		"end": 206,
		"match": "("
	},
	{
		"type": "selector_class",
		"start": 206,
		"end": 212,
		"match": ".plain"
	},
	{
		"type": "punctuation",
		"start": 212,
		"end": 213,
		"match": ")"
	},
	{
		"type": "operator",
		"start": 214,
		"end": 215,
		"match": ">"
	},
	{
		"type": "selector",
		"start": 216,
		"end": 220,
		"match": "span"
	},
	{
		"type": "selector_pseudo",
		"start": 220,
		"end": 228,
		"match": "::before"
	},
	{
		"type": "punctuation",
		"start": 228,
		"end": 229,
		"match": ","
	},
	{
		"type": "selector",
		"start": 230,
		"end": 235,
		"match": "input"
	},
	{
		"type": "punctuation",
		"start": 235,
		"end": 236,
		"match": "["
	},
	{
		"type": "attribute",
		"start": 236,
		"end": 240,
		"match": "type"
	},
	{
		"type": "operator",
		"start": 240,
		"end": 241,
		"match": "="
	},
	{
		"type": "string",
		"start": 241,
		"end": 247,
		"match": "\"text\""
	},
	{
		"type": "attribute",
		"start": 248,
		"end": 249,
		"match": "i"
	},
	{
		"type": "punctuation",
		"start": 249,
		"end": 251,
		"match": "],"
	},
	{
		"type": "selector",
		"start": 252,
		"end": 254,
		"match": "ul"
	},
	{
		"type": "selector",
		"start": 255,
		"end": 257,
		"match": "li"
	},
	{
		"type": "operator",
		"start": 258,
		"end": 259,
		"match": "+"
	},
	{
		"type": "selector",
		"start": 260,
		"end": 262,
		"match": "li"
	},
	{
		"type": "operator",
		"start": 263,
		"end": 264,
		"match": "~"
	},
	{
		"type": "selector",
		"start": 265,
		"end": 267,
		"match": "li"
	},
	{
		"type": "punctuation",
		"start": 268,
		"end": 269,
		"match": "{"
	},
	{
		"type": "property",
		"start": 272,
		"end": 277,
		"match": "color"
	},
	{
		"type": "punctuation",
		"start": 277,
		"end": 278,
		"match": ":"
	},
	{
		"type": "number",
		"start": 279,
		"end": 286,
		"match": "#0d6efd"
	},
	{
		"type": "punctuation",
		"start": 286,
		"end": 287,
		"match": ";"
	},
	{
		"type": "property",
		"start": 290,
		"end": 300,
		"match": "background"
	},
	{
		"type": "punctuation",
		"start": 300,
		"end": 301,
		"match": ":"
	},
	{
		"type": "function",
		"start": 302,
		"end": 305,
		"match": "url"
	},
	{
		"type": "punctuation",
		"start": 305,
		"end": 306,
		"match": "("
	},
	{
		"type": "string",
		"start": 306,
		"end": 317,
		"match": "/img/bg.png"
	},
	{
		"type": "punctuation",
		"start": 317,
		"end": 318,
		"match": ")"
	},
	{
		"type": "identifier",
		"start": 319,
		"end": 328,
		"match": "no-repeat"
	},
	{
		"type": "punctuation",
		"start": 328,
		"end": 329,
		"match": ","
	},
	{
		"type": "function",
		"start": 330,
		"end": 333,
		"match": "url"
	},
	{
		"type": "punctuation",
		"start": 333,
		"end": 334,
		"match": "("
	},
	{
		"type": "string",
		"start": 335,
		"end": 342,
		"match": "\"x.svg\""
	},
	{
		"type": "punctuation",
		"start": 343,
		"end": 345,
		"match": ");"
	},
	{
		"type": "property",
		"start": 348,
		"end": 355,
		"match": "content"
	},
	{
		"type": "punctuation",
		"start": 355,
		"end": 356,
		"match": ":"
	},
	{
		"type": "string",
		"start": 357,
		"end": 358,
		"match": "\""
	},
	{
		"type": "string_escape",
		"start": 358,
		"end": 360,
		"match": "\\2"
	},
	{
		"type": "string",
		"start": 360,
		"end": 364,
		"match": "01C\""
	},
	{
		"type": "punctuation",
		"start": 364,
		"end": 365,
		"match": ";"
	},
	{
		"type": "property",
		"start": 368,
		"end": 373,
		"match": "width"
	},
	{
		"type": "punctuation",
		"start": 373,
		"end": 374,
		"match": ":"
	},
	{
		"type": "function",
		"start": 375,
		"end": 379,
		"match": "calc"
	},
	{
		"type": "punctuation",
		"start": 379,
		"end": 380,
		"match": "("
	},
	{
		"type": "number",
		"start": 380,
		"end": 383,
		"match": "100"
	},
	{
		"type": "unit",
		"start": 383,
		"end": 384,
		"match": "%"
	},
	{
		"type": "operator",
		"start": 385,
		"end": 386,
		"match": "-"
	},
	{
		"type": "number",
		"start": 387,
		"end": 388,
		"match": "2"
	},
	{
		"type": "unit",
		"start": 388,
		"end": 390,
		"match": "px"
	},
	{
		"type": "punctuation",
		"start": 390,
		"end": 392,
		"match": ");"
	},
	{
		"type": "property",
		"start": 395,
		"end": 405,
		"match": "transition"
	},
	{
		"type": "punctuation",
		"start": 405,
		"end": 406,
		"match": ":"
	},
	{
		"type": "identifier",
		"start": 407,
		"end": 414,
		"match": "opacity"
	},
	{
		"type": "number",
		"start": 415,
		"end": 417,
		"match": ".3"
	},
	{
		"type": "unit",
		"start": 417,
		"end": 418,
		"match": "s"
	},
	{
		"type": "identifier",
		"start": 419,
		"end": 430,
		"match": "ease-in-out"
	},
	{
		"type": "keyword",
		"start": 431,
		"end": 441,
		"match": "!important"
	},
	{
		"type": "punctuation",
		"start": 441,
		"end": 442,
		"match": ";"
	},
	{
		"type": "punctuation",
		"start": 443,
		"end": 444,
		"match": "}"
	},
	{
		"type": "keyword",
		"start": 446,
		"end": 452,
		"match": "@media"
	},
	{
		"type": "keyword",
		"start": 453,
		"end": 459,
		"match": "screen"
	},
	{
		"type": "keyword",
		"start": 460,
		"end": 463,
		"match": "and"
	},
	{
		"type": "punctuation",
		"start": 464,
		"end": 465,
		"match": "("
	},
	{
		"type": "property",
		"start": 465,
		"end": 474,
		"match": "min-width"
	},
	{
		"type": "punctuation",
		"start": 474,
		"end": 475,
		"match": ":"
	},
	{
		"type": "number",
		"start": 476,
		"end": 479,
		"match": "768"
	},
	{
		"type": "unit",
		"start": 479,
		"end": 481,
		"match": "px"
	},
	{
		"type": "punctuation",
		"start": 481,
		"end": 482,
		"match": ")"
	},
	{
		"type": "keyword",
		"start": 483,
		"end": 486,
		"match": "and"
	},
	{
		"type": "punctuation",
		"start": 487,
		"end": 488,
		"match": "("
	},
	{
		"type": "property",
		"start": 488,
		"end": 497,
		"match": "max-width"
	},
	{
		"type": "punctuation",
		"start": 497,
		"end": 498,
		"match": ":"
	},
	{
		"type": "number",
		"start": 499,
		"end": 506,
		"match": "1023.98"
	},
	{
		"type": "unit",
		"start": 506,
		"end": 508,
		"match": "px"
	},
	{
		"type": "punctuation",
		"start": 508,
		"end": 509,
		"match": ")"
	},
	{
		"type": "punctuation",
		"start": 510,
		"end": 511,
		"match": "{"
	},
	{
		"type": "selector_class",
		"start": 514,
		"end": 519,
		"match": ".grid"
	},
	{
		"type": "punctuation",
		"start": 520,
		"end": 521,
		"match": "{"
	},
	{
		"type": "property",
		"start": 522,
		"end": 529,
		"match": "display"
	},
	{
		"type": "punctuation",
		"start": 529,
		"end": 530,
		"match": ":"
	},
	{
		"type": "identifier",
		"start": 531,
		"end": 535,
		"match": "grid"
	},
	{
		"type": "punctuation",
		"start": 535,
		"end": 536,
		"match": ";"
	},
	{
		"type": "property",
		"start": 537,
		"end": 558,
		"match": "grid-template-columns"
	},
	{
		"type": "punctuation",
		"start": 558,
		"end": 559,
		"match": ":"
	},
	{
		"type": "function",
		"start": 560,
		"end": 566,
		"match": "repeat"
	},
	{
		"type": "punctuation",
		"start": 566,
		"end": 567,
		"match": "("
	},
	{
		"type": "number",
		"start": 567,
		"end": 568,
		"match": "3"
	},
	{
		"type": "punctuation",
		"start": 568,
		"end": 569,
		"match": ","
	},
	{
		"type": "number",
		"start": 570,
		"end": 571,
		"match": "1"
	},
	{
		"type": "unit",
		"start": 571,
		"end": 573,
		"match": "fr"
	},
	{
		"type": "punctuation",
		"start": 573,
		"end": 575,
		"match": ");"
	},
	{
		"type": "punctuation",
		"start": 576,
		"end": 577,
		"match": "}"
	},
	{
		"type": "punctuation",
		"start": 578,
		"end": 579,
		"match": "}"
	},
	{
		"type": "keyword",
		"start": 581,
		"end": 590,
		"match": "@supports"
	},
	{
		"type": "keyword",
		"start": 591,
		"end": 594,
		"match": "not"
	},
	{
		"type": "punctuation",
		"start": 595,
		"end": 596,
		"match": "("
	},
	{
		"type": "property",
		"start": 596,
		"end": 603,
		"match": "display"
	},
	{
		"type": "punctuation",
		"start": 603,
		"end": 604,
		"match": ":"
	},
	{
		"type": "identifier",
		"start": 605,
		"end": 609,
		"match": "grid"
	},
	{
		"type": "punctuation",
		"start": 609,
		"end": 610,
		"match": ")"
	},
	{
		"type": "punctuation",
		"start": 611,
		"end": 612,
		"match": "{"
	},
	{
		"type": "selector_class",
		"start": 615,
		"end": 620,
		"match": ".grid"
	},
	{
		"type": "punctuation",
		"start": 621,
		"end": 622,
		"match": "{"
	},
	{
		"type": "property",
		"start": 623,
		"end": 628,
		"match": "float"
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
		"end": 634,
		"match": "left"
	},
	{
		"type": "punctuation",
		"start": 634,
		"end": 635,
		"match": ";"
	},
	{
		"type": "punctuation",
		"start": 636,
		"end": 637,
		"match": "}"
	},
	{
		"type": "punctuation",
		"start": 638,
		"end": 639,
		"match": "}"
	},
	{
		"type": "keyword",
		"start": 641,
		"end": 651,
		"match": "@font-face"
	},
	{
		"type": "punctuation",
		"start": 652,
		"end": 653,
		"match": "{"
	},
	{
		"type": "property",
		"start": 656,
		"end": 667,
		"match": "font-family"
	},
	{
		"type": "punctuation",
		"start": 667,
		"end": 668,
		"match": ":"
	},
	{
		"type": "string",
		"start": 669,
		"end": 675,
		"match": "\"Body\""
	},
	{
		"type": "punctuation",
		"start": 675,
		"end": 676,
		"match": ";"
	},
	{
		"type": "property",
		"start": 679,
		"end": 682,
		"match": "src"
	},
	{
		"type": "punctuation",
		"start": 682,
		"end": 683,
		"match": ":"
	},
	{
		"type": "function",
		"start": 684,
		"end": 687,
		"match": "url"
	},
	{
		"type": "punctuation",
		"start": 687,
		"end": 688,
		"match": "("
	},
	{
		"type": "string",
		"start": 688,
		"end": 698,
		"match": "body.woff2"
	},
	{
		"type": "punctuation",
		"start": 698,
		"end": 699,
		"match": ")"
	},
	{
		"type": "function",
		"start": 700,
		"end": 706,
		"match": "format"
	},
	{
		"type": "punctuation",
		"start": 706,
		"end": 707,
		"match": "("
	},
	{
		"type": "string",
		"start": 707,
		"end": 714,
		"match": "\"woff2\""
	},
	{
		"type": "punctuation",
		"start": 714,
		"end": 716,
		"match": ");"
	},
	{
		"type": "property",
		"start": 719,
		"end": 732,
		"match": "unicode-range"
	},
	{
		"type": "punctuation",
		"start": 732,
		"end": 733,
		"match": ":"
	},
	{
		"type": "number",
		"start": 734,
		"end": 745,
		"match": "U+0000-00FF"
	},
	{
		"type": "punctuation",
		"start": 745,
		"end": 746,
		"match": ","
	},
	{
		"type": "number",
		"start": 747,
		"end": 753,
		"match": "U+0131"
	},
	{
		"type": "punctuation",
		"start": 753,
		"end": 754,
		"match": ";"
	},
	{
		"type": "punctuation",
		"start": 755,
		"end": 756,
		"match": "}"
	},
	{
		"type": "keyword",
		"start": 758,
		"end": 768,
		"match": "@keyframes"
	},
	{
		"type": "keyword",
		"start": 769,
		"end": 773,
		"match": "spin"
	},
	{
		"type": "punctuation",
		"start": 774,
		"end": 775,
		"match": "{"
	},
	{
		"type": "selector",
		"start": 778,
		"end": 782,
		"match": "from"
	},
	{
		"type": "punctuation",
		"start": 783,
		"end": 784,
		"match": "{"
	},
	{
		"type": "property",
		"start": 785,
		"end": 794,
		"match": "transform"
	},
	{
		"type": "punctuation",
		"start": 794,
		"end": 795,
		"match": ":"
	},
	{
		"type": "function",
		"start": 796,
		"end": 802,
		"match": "rotate"
	},
	{
		"type": "punctuation",
		"start": 802,
		"end": 803,
		"match": "("
	},
	{
		"type": "number",
		"start": 803,
		"end": 804,
		"match": "0"
	},
	{
		"type": "unit",
		"start": 804,
		"end": 807,
		"match": "deg"
	},
	{
		"type": "punctuation",
		"start": 807,
		"end": 809,
		"match": ");"
	},
	{
		"type": "punctuation",
		"start": 810,
		"end": 811,
		"match": "}"
	},
	{
		"type": "number",
		"start": 814,
		"end": 816,
		"match": "50"
	},
	{
		"type": "unit",
		"start": 816,
		"end": 817,
		"match": "%"
	},
	{
		"type": "punctuation",
		"start": 818,
		"end": 819,
		"match": "{"
	},
	{
		"type": "property",
		"start": 820,
		"end": 827,
		"match": "opacity"
	},
	{
		"type": "punctuation",
		"start": 827,
		"end": 828,
		"match": ":"
	},
	{
		"type": "number",
		"start": 829,
		"end": 831,
		"match": ".5"
	},
	{
		"type": "punctuation",
		"start": 831,
		"end": 832,
		"match": ";"
	},
	{
		"type": "punctuation",
		"start": 833,
		"end": 834,
		"match": "}"
	},
	{
		"type": "selector",
		"start": 837,
		"end": 839,
		"match": "to"
	},
	{
		"type": "punctuation",
		"start": 840,
		"end": 841,
		"match": "{"
	},
	{
		"type": "property",
		"start": 842,
		"end": 851,
		"match": "transform"
	},
	{
		"type": "punctuation",
		"start": 851,
		"end": 852,
		"match": ":"
	},
	{
		"type": "function",
		"start": 853,
		"end": 859,
		"match": "rotate"
	},
	{
		"type": "punctuation",
		"start": 859,
		"end": 860,
		"match": "("
	},
	{
		"type": "number",
		"start": 860,
		"end": 863,
		"match": "360"
	},
	{
		"type": "unit",
		"start": 863,
		"end": 866,
		"match": "deg"
	},
	{
		"type": "punctuation",
		"start": 866,
		"end": 868,
		"match": ");"
	},
	{
		"type": "punctuation",
		"start": 869,
		"end": 870,
		"match": "}"
	},
	{
		"type": "punctuation",
		"start": 871,
		"end": 872,
		"match": "}"
	},
	{
		"type": "selector_pseudo",
		"start": 874,
		"end": 879,
		"match": ":root"
	},
	{
		"type": "punctuation",
		"start": 880,
		"end": 881,
		"match": "{"
	},
	{
		"type": "css_variable",
		"start": 884,
		"end": 891,
		"match": "--brand"
	},
	{
		"type": "punctuation",
		"start": 891,
		"end": 892,
		"match": ":"
	},
	{
		"type": "number",
		"start": 893,
		"end": 900,
		"match": "#ff6600"
	},
	{
		"type": "punctuation",
		"start": 900,
		"end": 901,
		"match": ";"
	},
	{
		"type": "css_variable",
		"start": 904,
		"end": 909,
		"match": "--gap"
	},
	{
		"type": "punctuation",
		"start": 909,
		"end": 910,
		"match": ":"
	},
	{
		"type": "punctuation",
		"start": 911,
		"end": 912,
		"match": "{"
	},
	{
		"type": "property",
		"start": 913,
		"end": 916,
		"match": "top"
	},
	{
		"type": "punctuation",
		"start": 916,
		"end": 917,
		"match": ":"
	},
	{
		"type": "number",
		"start": 918,
		"end": 919,
		"match": "1"
	},
	{
		"type": "unit",
		"start": 919,
		"end": 921,
		"match": "px"
	},
	{
		"type": "punctuation",
		"start": 921,
		"end": 922,
		"match": ";"
	},
	{
		"type": "punctuation",
		"start": 923,
		"end": 925,
		"match": "};"
	},
	{
		"type": "css_variable",
		"start": 928,
		"end": 936,
		"match": "--shadow"
	},
	{
		"type": "punctuation",
		"start": 936,
		"end": 937,
		"match": ":"
	},
	{
		"type": "number",
		"start": 938,
		"end": 939,
		"match": "0"
	},
	{
		"type": "number",
		"start": 940,
		"end": 941,
		"match": "1"
	},
	{
		"type": "unit",
		"start": 941,
		"end": 943,
		"match": "px"
	},
	{
		"type": "number",
		"start": 944,
		"end": 945,
		"match": "2"
	},
	{
		"type": "unit",
		"start": 945,
		"end": 947,
		"match": "px"
	},
	{
		"type": "function",
		"start": 948,
		"end": 952,
		"match": "rgba"
	},
	{
		"type": "punctuation",
		"start": 952,
		"end": 953,
		"match": "("
	},
	{
		"type": "number",
		"start": 953,
		"end": 954,
		"match": "0"
	},
	{
		"type": "punctuation",
		"start": 954,
		"end": 955,
		"match": ","
	},
	{
		"type": "number",
		"start": 956,
		"end": 957,
		"match": "0"
	},
	{
		"type": "punctuation",
		"start": 957,
		"end": 958,
		"match": ","
	},
	{
		"type": "number",
		"start": 959,
		"end": 960,
		"match": "0"
	},
	{
		"type": "punctuation",
		"start": 960,
		"end": 961,
		"match": ","
	},
	{
		"type": "number",
		"start": 962,
		"end": 964,
		"match": ".2"
	},
	{
		"type": "punctuation",
		"start": 964,
		"end": 966,
		"match": ");"
	},
	{
		"type": "punctuation",
		"start": 967,
		"end": 968,
		"match": "}"
	},
	{
		"type": "selector_class",
		"start": 970,
		"end": 977,
		"match": ".legacy"
	},
	{
		"type": "punctuation",
		"start": 978,
		"end": 979,
		"match": "{"
	},
	{
		"type": "property",
		"start": 982,
		"end": 987,
		"match": "*zoom"
	},
	{
		"type": "punctuation",
		"start": 987,
		"end": 988,
		"match": ":"
	},
	{
		"type": "number",
		"start": 989,
		"end": 990,
		"match": "1"
	},
	{
		"type": "punctuation",
		"start": 990,
		"end": 991,
		"match": ";"
	},
	{
		"type": "property",
		"start": 994,
		"end": 1000,
		"match": "filter"
	},
	{
		"type": "punctuation",
		"start": 1000,
		"end": 1001,
		"match": ":"
	},
	{
		"type": "function",
		"start": 1002,
		"end": 1007,
		"match": "alpha"
	},
	{
		"type": "punctuation",
		"start": 1007,
		"end": 1008,
		"match": "("
	},
	{
		"type": "identifier",
		"start": 1008,
		"end": 1015,
		"match": "opacity"
	},
	{
		"type": "operator",
		"start": 1015,
		"end": 1016,
		"match": "="
	},
	{
		"type": "number",
		"start": 1016,
		"end": 1018,
		"match": "50"
	},
	{
		"type": "punctuation",
		"start": 1018,
		"end": 1020,
		"match": ");"
	},
	{
		"type": "property",
		"start": 1023,
		"end": 1028,
		"match": "color"
	},
	{
		"type": "punctuation",
		"start": 1028,
		"end": 1029,
		"match": ":"
	},
	{
		"type": "function",
		"start": 1030,
		"end": 1033,
		"match": "var"
	},
	{
		"type": "punctuation",
		"start": 1033,
		"end": 1034,
		"match": "("
	},
	{
		"type": "css_variable",
		"start": 1034,
		"end": 1041,
		"match": "--brand"
	},
	{
		"type": "punctuation",
		"start": 1041,
		"end": 1042,
		"match": ","
	},
	{
		"type": "identifier",
		"start": 1043,
		"end": 1046,
		"match": "red"
	},
	{
		"type": "punctuation",
		"start": 1046,
		"end": 1048,
		"match": ");"
	},
	{
		"type": "punctuation",
		"start": 1049,
		"end": 1050,
		"match": "}"
	}
];
