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
		"end": 25,
		"match": "@import"
	},
	{
		"type": "string",
		"start": 26,
		"end": 33,
		"match": "\"reset\""
	},
	{
		"type": "punctuation",
		"start": 33,
		"end": 34,
		"match": ","
	},
	{
		"type": "string",
		"start": 35,
		"end": 41,
		"match": "\"grid\""
	},
	{
		"type": "punctuation",
		"start": 41,
		"end": 42,
		"match": ";"
	},
	{
		"type": "keyword",
		"start": 43,
		"end": 50,
		"match": "@import"
	},
	{
		"type": "function",
		"start": 51,
		"end": 54,
		"match": "url"
	},
	{
		"type": "punctuation",
		"start": 54,
		"end": 55,
		"match": "("
	},
	{
		"type": "string",
		"start": 55,
		"end": 99,
		"match": "\"https://fonts.example.com/css?family=Inter\""
	},
	{
		"type": "punctuation",
		"start": 99,
		"end": 101,
		"match": ");"
	},
	{
		"type": "selector_pseudo",
		"start": 103,
		"end": 108,
		"match": ":root"
	},
	{
		"type": "punctuation",
		"start": 109,
		"end": 110,
		"match": "{"
	},
	{
		"type": "css_variable",
		"start": 113,
		"end": 120,
		"match": "--brand"
	},
	{
		"type": "punctuation",
		"start": 120,
		"end": 121,
		"match": ":"
	},
	{
		"type": "number",
		"start": 122,
		"end": 129,
		"match": "#ff3e00"
	},
	{
		"type": "punctuation",
		"start": 129,
		"end": 130,
		"match": ";"
	},
	{
		"type": "css_variable",
		"start": 133,
		"end": 141,
		"match": "--shadow"
	},
	{
		"type": "punctuation",
		"start": 141,
		"end": 142,
		"match": ":"
	},
	{
		"type": "number",
		"start": 143,
		"end": 144,
		"match": "0"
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
		"end": 148,
		"match": "px"
	},
	{
		"type": "number",
		"start": 149,
		"end": 150,
		"match": "2"
	},
	{
		"type": "unit",
		"start": 150,
		"end": 152,
		"match": "px"
	},
	{
		"type": "function",
		"start": 153,
		"end": 157,
		"match": "rgba"
	},
	{
		"type": "punctuation",
		"start": 157,
		"end": 158,
		"match": "("
	},
	{
		"type": "number",
		"start": 158,
		"end": 159,
		"match": "0"
	},
	{
		"type": "punctuation",
		"start": 159,
		"end": 160,
		"match": ","
	},
	{
		"type": "number",
		"start": 161,
		"end": 162,
		"match": "0"
	},
	{
		"type": "punctuation",
		"start": 162,
		"end": 163,
		"match": ","
	},
	{
		"type": "number",
		"start": 164,
		"end": 165,
		"match": "0"
	},
	{
		"type": "punctuation",
		"start": 165,
		"end": 166,
		"match": ","
	},
	{
		"type": "number",
		"start": 167,
		"end": 170,
		"match": "0.2"
	},
	{
		"type": "punctuation",
		"start": 170,
		"end": 172,
		"match": ");"
	},
	{
		"type": "punctuation",
		"start": 173,
		"end": 174,
		"match": "}"
	},
	{
		"type": "keyword",
		"start": 176,
		"end": 186,
		"match": "@font-face"
	},
	{
		"type": "punctuation",
		"start": 187,
		"end": 188,
		"match": "{"
	},
	{
		"type": "property",
		"start": 191,
		"end": 202,
		"match": "font-family"
	},
	{
		"type": "punctuation",
		"start": 202,
		"end": 203,
		"match": ":"
	},
	{
		"type": "string",
		"start": 204,
		"end": 211,
		"match": "\"Inter\""
	},
	{
		"type": "punctuation",
		"start": 211,
		"end": 212,
		"match": ";"
	},
	{
		"type": "property",
		"start": 215,
		"end": 218,
		"match": "src"
	},
	{
		"type": "punctuation",
		"start": 218,
		"end": 219,
		"match": ":"
	},
	{
		"type": "function",
		"start": 220,
		"end": 223,
		"match": "url"
	},
	{
		"type": "punctuation",
		"start": 223,
		"end": 224,
		"match": "("
	},
	{
		"type": "string",
		"start": 224,
		"end": 241,
		"match": "fonts/inter.woff2"
	},
	{
		"type": "punctuation",
		"start": 241,
		"end": 242,
		"match": ")"
	},
	{
		"type": "function",
		"start": 243,
		"end": 249,
		"match": "format"
	},
	{
		"type": "punctuation",
		"start": 249,
		"end": 250,
		"match": "("
	},
	{
		"type": "string",
		"start": 250,
		"end": 257,
		"match": "\"woff2\""
	},
	{
		"type": "punctuation",
		"start": 257,
		"end": 259,
		"match": "),"
	},
	{
		"type": "function",
		"start": 260,
		"end": 263,
		"match": "url"
	},
	{
		"type": "punctuation",
		"start": 263,
		"end": 264,
		"match": "("
	},
	{
		"type": "string",
		"start": 264,
		"end": 282,
		"match": "'fonts/inter.woff'"
	},
	{
		"type": "punctuation",
		"start": 282,
		"end": 283,
		"match": ")"
	},
	{
		"type": "function",
		"start": 284,
		"end": 290,
		"match": "format"
	},
	{
		"type": "punctuation",
		"start": 290,
		"end": 291,
		"match": "("
	},
	{
		"type": "string",
		"start": 291,
		"end": 297,
		"match": "'woff'"
	},
	{
		"type": "punctuation",
		"start": 297,
		"end": 299,
		"match": ");"
	},
	{
		"type": "property",
		"start": 302,
		"end": 314,
		"match": "font-display"
	},
	{
		"type": "punctuation",
		"start": 314,
		"end": 315,
		"match": ":"
	},
	{
		"type": "identifier",
		"start": 316,
		"end": 320,
		"match": "swap"
	},
	{
		"type": "punctuation",
		"start": 320,
		"end": 321,
		"match": ";"
	},
	{
		"type": "punctuation",
		"start": 322,
		"end": 323,
		"match": "}"
	},
	{
		"type": "keyword",
		"start": 325,
		"end": 335,
		"match": "@keyframes"
	},
	{
		"type": "keyword",
		"start": 336,
		"end": 340,
		"match": "spin"
	},
	{
		"type": "punctuation",
		"start": 341,
		"end": 342,
		"match": "{"
	},
	{
		"type": "selector",
		"start": 345,
		"end": 349,
		"match": "from"
	},
	{
		"type": "punctuation",
		"start": 350,
		"end": 351,
		"match": "{"
	},
	{
		"type": "property",
		"start": 352,
		"end": 361,
		"match": "transform"
	},
	{
		"type": "punctuation",
		"start": 361,
		"end": 362,
		"match": ":"
	},
	{
		"type": "function",
		"start": 363,
		"end": 369,
		"match": "rotate"
	},
	{
		"type": "punctuation",
		"start": 369,
		"end": 370,
		"match": "("
	},
	{
		"type": "number",
		"start": 370,
		"end": 371,
		"match": "0"
	},
	{
		"type": "unit",
		"start": 371,
		"end": 374,
		"match": "deg"
	},
	{
		"type": "punctuation",
		"start": 374,
		"end": 376,
		"match": ");"
	},
	{
		"type": "punctuation",
		"start": 377,
		"end": 378,
		"match": "}"
	},
	{
		"type": "number",
		"start": 381,
		"end": 383,
		"match": "50"
	},
	{
		"type": "unit",
		"start": 383,
		"end": 384,
		"match": "%"
	},
	{
		"type": "punctuation",
		"start": 385,
		"end": 386,
		"match": "{"
	},
	{
		"type": "property",
		"start": 387,
		"end": 394,
		"match": "opacity"
	},
	{
		"type": "punctuation",
		"start": 394,
		"end": 395,
		"match": ":"
	},
	{
		"type": "number",
		"start": 396,
		"end": 398,
		"match": ".5"
	},
	{
		"type": "punctuation",
		"start": 398,
		"end": 399,
		"match": ";"
	},
	{
		"type": "punctuation",
		"start": 400,
		"end": 401,
		"match": "}"
	},
	{
		"type": "selector",
		"start": 404,
		"end": 406,
		"match": "to"
	},
	{
		"type": "punctuation",
		"start": 407,
		"end": 408,
		"match": "{"
	},
	{
		"type": "property",
		"start": 409,
		"end": 418,
		"match": "transform"
	},
	{
		"type": "punctuation",
		"start": 418,
		"end": 419,
		"match": ":"
	},
	{
		"type": "function",
		"start": 420,
		"end": 426,
		"match": "rotate"
	},
	{
		"type": "punctuation",
		"start": 426,
		"end": 427,
		"match": "("
	},
	{
		"type": "number",
		"start": 427,
		"end": 430,
		"match": "360"
	},
	{
		"type": "unit",
		"start": 430,
		"end": 433,
		"match": "deg"
	},
	{
		"type": "punctuation",
		"start": 433,
		"end": 435,
		"match": ");"
	},
	{
		"type": "punctuation",
		"start": 436,
		"end": 437,
		"match": "}"
	},
	{
		"type": "punctuation",
		"start": 438,
		"end": 439,
		"match": "}"
	},
	{
		"type": "keyword",
		"start": 441,
		"end": 450,
		"match": "@supports"
	},
	{
		"type": "punctuation",
		"start": 451,
		"end": 452,
		"match": "("
	},
	{
		"type": "property",
		"start": 452,
		"end": 459,
		"match": "display"
	},
	{
		"type": "punctuation",
		"start": 459,
		"end": 460,
		"match": ":"
	},
	{
		"type": "identifier",
		"start": 461,
		"end": 465,
		"match": "grid"
	},
	{
		"type": "punctuation",
		"start": 465,
		"end": 466,
		"match": ")"
	},
	{
		"type": "keyword",
		"start": 467,
		"end": 470,
		"match": "and"
	},
	{
		"type": "punctuation",
		"start": 471,
		"end": 472,
		"match": "("
	},
	{
		"type": "keyword",
		"start": 472,
		"end": 475,
		"match": "not"
	},
	{
		"type": "punctuation",
		"start": 476,
		"end": 477,
		"match": "("
	},
	{
		"type": "property",
		"start": 477,
		"end": 484,
		"match": "display"
	},
	{
		"type": "punctuation",
		"start": 484,
		"end": 485,
		"match": ":"
	},
	{
		"type": "identifier",
		"start": 486,
		"end": 497,
		"match": "inline-grid"
	},
	{
		"type": "punctuation",
		"start": 497,
		"end": 499,
		"match": "))"
	},
	{
		"type": "punctuation",
		"start": 500,
		"end": 501,
		"match": "{"
	},
	{
		"type": "selector_class",
		"start": 504,
		"end": 509,
		"match": ".grid"
	},
	{
		"type": "punctuation",
		"start": 510,
		"end": 511,
		"match": "{"
	},
	{
		"type": "property",
		"start": 512,
		"end": 519,
		"match": "display"
	},
	{
		"type": "punctuation",
		"start": 519,
		"end": 520,
		"match": ":"
	},
	{
		"type": "identifier",
		"start": 521,
		"end": 525,
		"match": "grid"
	},
	{
		"type": "punctuation",
		"start": 525,
		"end": 526,
		"match": ";"
	},
	{
		"type": "property",
		"start": 527,
		"end": 548,
		"match": "grid-template-columns"
	},
	{
		"type": "punctuation",
		"start": 548,
		"end": 549,
		"match": ":"
	},
	{
		"type": "function",
		"start": 550,
		"end": 556,
		"match": "repeat"
	},
	{
		"type": "punctuation",
		"start": 556,
		"end": 557,
		"match": "("
	},
	{
		"type": "identifier",
		"start": 557,
		"end": 566,
		"match": "auto-fill"
	},
	{
		"type": "punctuation",
		"start": 566,
		"end": 567,
		"match": ","
	},
	{
		"type": "function",
		"start": 568,
		"end": 574,
		"match": "minmax"
	},
	{
		"type": "punctuation",
		"start": 574,
		"end": 575,
		"match": "("
	},
	{
		"type": "number",
		"start": 575,
		"end": 577,
		"match": "10"
	},
	{
		"type": "unit",
		"start": 577,
		"end": 580,
		"match": "rem"
	},
	{
		"type": "punctuation",
		"start": 580,
		"end": 581,
		"match": ","
	},
	{
		"type": "number",
		"start": 582,
		"end": 583,
		"match": "1"
	},
	{
		"type": "unit",
		"start": 583,
		"end": 585,
		"match": "fr"
	},
	{
		"type": "punctuation",
		"start": 585,
		"end": 588,
		"match": "));"
	},
	{
		"type": "punctuation",
		"start": 589,
		"end": 590,
		"match": "}"
	},
	{
		"type": "punctuation",
		"start": 591,
		"end": 592,
		"match": "}"
	},
	{
		"type": "keyword",
		"start": 594,
		"end": 600,
		"match": "@media"
	},
	{
		"type": "keyword",
		"start": 601,
		"end": 607,
		"match": "screen"
	},
	{
		"type": "keyword",
		"start": 608,
		"end": 611,
		"match": "and"
	},
	{
		"type": "punctuation",
		"start": 612,
		"end": 613,
		"match": "("
	},
	{
		"type": "property",
		"start": 613,
		"end": 622,
		"match": "min-width"
	},
	{
		"type": "punctuation",
		"start": 622,
		"end": 623,
		"match": ":"
	},
	{
		"type": "number",
		"start": 624,
		"end": 627,
		"match": "768"
	},
	{
		"type": "unit",
		"start": 627,
		"end": 629,
		"match": "px"
	},
	{
		"type": "punctuation",
		"start": 629,
		"end": 631,
		"match": "),"
	},
	{
		"type": "keyword",
		"start": 632,
		"end": 637,
		"match": "print"
	},
	{
		"type": "punctuation",
		"start": 638,
		"end": 639,
		"match": "{"
	},
	{
		"type": "selector",
		"start": 642,
		"end": 646,
		"match": "body"
	},
	{
		"type": "punctuation",
		"start": 647,
		"end": 648,
		"match": "{"
	},
	{
		"type": "property",
		"start": 649,
		"end": 658,
		"match": "font-size"
	},
	{
		"type": "punctuation",
		"start": 658,
		"end": 659,
		"match": ":"
	},
	{
		"type": "number",
		"start": 660,
		"end": 665,
		"match": "1.125"
	},
	{
		"type": "unit",
		"start": 665,
		"end": 667,
		"match": "em"
	},
	{
		"type": "keyword",
		"start": 668,
		"end": 678,
		"match": "!important"
	},
	{
		"type": "punctuation",
		"start": 678,
		"end": 679,
		"match": ";"
	},
	{
		"type": "punctuation",
		"start": 680,
		"end": 681,
		"match": "}"
	},
	{
		"type": "punctuation",
		"start": 682,
		"end": 683,
		"match": "}"
	},
	{
		"type": "keyword",
		"start": 685,
		"end": 691,
		"match": "@layer"
	},
	{
		"type": "keyword",
		"start": 692,
		"end": 696,
		"match": "base"
	},
	{
		"type": "punctuation",
		"start": 696,
		"end": 697,
		"match": ","
	},
	{
		"type": "keyword",
		"start": 698,
		"end": 708,
		"match": "components"
	},
	{
		"type": "punctuation",
		"start": 708,
		"end": 709,
		"match": ";"
	},
	{
		"type": "selector",
		"start": 711,
		"end": 712,
		"match": "*"
	},
	{
		"type": "punctuation",
		"start": 712,
		"end": 713,
		"match": ","
	},
	{
		"type": "selector",
		"start": 714,
		"end": 715,
		"match": "*"
	},
	{
		"type": "selector_pseudo",
		"start": 715,
		"end": 723,
		"match": "::before"
	},
	{
		"type": "punctuation",
		"start": 724,
		"end": 725,
		"match": "{"
	},
	{
		"type": "property",
		"start": 728,
		"end": 738,
		"match": "box-sizing"
	},
	{
		"type": "punctuation",
		"start": 738,
		"end": 739,
		"match": ":"
	},
	{
		"type": "identifier",
		"start": 740,
		"end": 750,
		"match": "border-box"
	},
	{
		"type": "punctuation",
		"start": 750,
		"end": 751,
		"match": ";"
	},
	{
		"type": "punctuation",
		"start": 752,
		"end": 753,
		"match": "}"
	},
	{
		"type": "selector_id",
		"start": 755,
		"end": 760,
		"match": "#main"
	},
	{
		"type": "operator",
		"start": 761,
		"end": 762,
		"match": ">"
	},
	{
		"type": "selector_class",
		"start": 763,
		"end": 771,
		"match": ".content"
	},
	{
		"type": "selector",
		"start": 772,
		"end": 773,
		"match": "a"
	},
	{
		"type": "punctuation",
		"start": 773,
		"end": 774,
		"match": "["
	},
	{
		"type": "attribute",
		"start": 774,
		"end": 778,
		"match": "href"
	},
	{
		"type": "operator",
		"start": 778,
		"end": 780,
		"match": "^="
	},
	{
		"type": "string",
		"start": 780,
		"end": 786,
		"match": "'http'"
	},
	{
		"type": "punctuation",
		"start": 786,
		"end": 787,
		"match": "]"
	},
	{
		"type": "punctuation",
		"start": 788,
		"end": 789,
		"match": "{"
	},
	{
		"type": "property",
		"start": 792,
		"end": 797,
		"match": "color"
	},
	{
		"type": "punctuation",
		"start": 797,
		"end": 798,
		"match": ":"
	},
	{
		"type": "function",
		"start": 799,
		"end": 802,
		"match": "var"
	},
	{
		"type": "punctuation",
		"start": 802,
		"end": 803,
		"match": "("
	},
	{
		"type": "css_variable",
		"start": 803,
		"end": 810,
		"match": "--brand"
	},
	{
		"type": "punctuation",
		"start": 810,
		"end": 811,
		"match": ","
	},
	{
		"type": "number",
		"start": 812,
		"end": 816,
		"match": "#333"
	},
	{
		"type": "punctuation",
		"start": 816,
		"end": 818,
		"match": ");"
	},
	{
		"type": "property",
		"start": 821,
		"end": 827,
		"match": "margin"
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
		"match": "-1"
	},
	{
		"type": "unit",
		"start": 831,
		"end": 833,
		"match": "px"
	},
	{
		"type": "identifier",
		"start": 834,
		"end": 838,
		"match": "auto"
	},
	{
		"type": "number",
		"start": 839,
		"end": 840,
		"match": "0"
	},
	{
		"type": "number",
		"start": 841,
		"end": 845,
		"match": "-0.5"
	},
	{
		"type": "unit",
		"start": 845,
		"end": 847,
		"match": "em"
	},
	{
		"type": "punctuation",
		"start": 847,
		"end": 848,
		"match": ";"
	},
	{
		"type": "property",
		"start": 851,
		"end": 861,
		"match": "transition"
	},
	{
		"type": "punctuation",
		"start": 861,
		"end": 862,
		"match": ":"
	},
	{
		"type": "identifier",
		"start": 863,
		"end": 868,
		"match": "color"
	},
	{
		"type": "number",
		"start": 869,
		"end": 871,
		"match": ".2"
	},
	{
		"type": "unit",
		"start": 871,
		"end": 872,
		"match": "s"
	},
	{
		"type": "identifier",
		"start": 873,
		"end": 884,
		"match": "ease-in-out"
	},
	{
		"type": "punctuation",
		"start": 884,
		"end": 885,
		"match": ";"
	},
	{
		"type": "property",
		"start": 888,
		"end": 898,
		"match": "background"
	},
	{
		"type": "punctuation",
		"start": 898,
		"end": 899,
		"match": ":"
	},
	{
		"type": "function",
		"start": 900,
		"end": 903,
		"match": "url"
	},
	{
		"type": "punctuation",
		"start": 903,
		"end": 904,
		"match": "("
	},
	{
		"type": "string",
		"start": 904,
		"end": 946,
		"match": "data:image/svg+xml;base64,PHN2Zz48L3N2Zz4="
	},
	{
		"type": "punctuation",
		"start": 946,
		"end": 947,
		"match": ")"
	},
	{
		"type": "identifier",
		"start": 948,
		"end": 954,
		"match": "center"
	},
	{
		"type": "operator",
		"start": 955,
		"end": 956,
		"match": "/"
	},
	{
		"type": "identifier",
		"start": 957,
		"end": 962,
		"match": "cover"
	},
	{
		"type": "punctuation",
		"start": 962,
		"end": 963,
		"match": ";"
	},
	{
		"type": "punctuation",
		"start": 964,
		"end": 965,
		"match": "}"
	},
	{
		"type": "selector_class",
		"start": 967,
		"end": 976,
		"match": ".md\\:flex"
	},
	{
		"type": "punctuation",
		"start": 977,
		"end": 978,
		"match": "{"
	},
	{
		"type": "property",
		"start": 979,
		"end": 986,
		"match": "display"
	},
	{
		"type": "punctuation",
		"start": 986,
		"end": 987,
		"match": ":"
	},
	{
		"type": "identifier",
		"start": 988,
		"end": 992,
		"match": "flex"
	},
	{
		"type": "punctuation",
		"start": 992,
		"end": 993,
		"match": ";"
	},
	{
		"type": "punctuation",
		"start": 994,
		"end": 995,
		"match": "}"
	},
	{
		"type": "comment",
		"start": 996,
		"end": 1018,
		"match": "/* a block\n   comment "
	},
	{
		"type": "comment",
		"start": 1018,
		"end": 1020,
		"match": "*/"
	}
];
