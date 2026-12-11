export const test = [
	{
		"type": "comment",
		"start": 0,
		"end": 40,
		"match": "// variables, interpolation and escaping"
	},
	{
		"type": "variable",
		"start": 41,
		"end": 49,
		"match": "@primary"
	},
	{
		"type": "punctuation",
		"start": 49,
		"end": 50,
		"match": ":"
	},
	{
		"type": "number",
		"start": 51,
		"end": 58,
		"match": "#428bca"
	},
	{
		"type": "punctuation",
		"start": 58,
		"end": 59,
		"match": ";"
	},
	{
		"type": "variable",
		"start": 60,
		"end": 73,
		"match": "@primary-dark"
	},
	{
		"type": "punctuation",
		"start": 73,
		"end": 74,
		"match": ":"
	},
	{
		"type": "function",
		"start": 75,
		"end": 81,
		"match": "darken"
	},
	{
		"type": "punctuation",
		"start": 81,
		"end": 82,
		"match": "("
	},
	{
		"type": "variable",
		"start": 82,
		"end": 90,
		"match": "@primary"
	},
	{
		"type": "punctuation",
		"start": 90,
		"end": 91,
		"match": ","
	},
	{
		"type": "number",
		"start": 92,
		"end": 94,
		"match": "10"
	},
	{
		"type": "unit",
		"start": 94,
		"end": 95,
		"match": "%"
	},
	{
		"type": "punctuation",
		"start": 95,
		"end": 97,
		"match": ");"
	},
	{
		"type": "variable",
		"start": 98,
		"end": 107,
		"match": "@base-url"
	},
	{
		"type": "punctuation",
		"start": 107,
		"end": 108,
		"match": ":"
	},
	{
		"type": "string",
		"start": 109,
		"end": 134,
		"match": "\"https://cdn.example.com\""
	},
	{
		"type": "punctuation",
		"start": 134,
		"end": 135,
		"match": ";"
	},
	{
		"type": "variable",
		"start": 136,
		"end": 143,
		"match": "@prefix"
	},
	{
		"type": "punctuation",
		"start": 143,
		"end": 144,
		"match": ":"
	},
	{
		"type": "identifier",
		"start": 145,
		"end": 147,
		"match": "my"
	},
	{
		"type": "punctuation",
		"start": 147,
		"end": 148,
		"match": ";"
	},
	{
		"type": "variable",
		"start": 149,
		"end": 158,
		"match": "@property"
	},
	{
		"type": "punctuation",
		"start": 158,
		"end": 159,
		"match": ":"
	},
	{
		"type": "identifier",
		"start": 160,
		"end": 165,
		"match": "color"
	},
	{
		"type": "punctuation",
		"start": 165,
		"end": 166,
		"match": ";"
	},
	{
		"type": "variable",
		"start": 167,
		"end": 172,
		"match": "@name"
	},
	{
		"type": "punctuation",
		"start": 172,
		"end": 173,
		"match": ":"
	},
	{
		"type": "identifier",
		"start": 174,
		"end": 181,
		"match": "primary"
	},
	{
		"type": "punctuation",
		"start": 181,
		"end": 182,
		"match": ";"
	},
	{
		"type": "variable",
		"start": 183,
		"end": 190,
		"match": "@min768"
	},
	{
		"type": "punctuation",
		"start": 190,
		"end": 191,
		"match": ":"
	},
	{
		"type": "operator",
		"start": 192,
		"end": 193,
		"match": "~"
	},
	{
		"type": "string",
		"start": 193,
		"end": 213,
		"match": "\"(min-width: 768px)\""
	},
	{
		"type": "punctuation",
		"start": 213,
		"end": 214,
		"match": ";"
	},
	{
		"type": "selector_class",
		"start": 216,
		"end": 217,
		"match": "."
	},
	{
		"type": "punctuation",
		"start": 217,
		"end": 219,
		"match": "@{"
	},
	{
		"type": "variable",
		"start": 219,
		"end": 225,
		"match": "prefix"
	},
	{
		"type": "punctuation",
		"start": 225,
		"end": 226,
		"match": "}"
	},
	{
		"type": "selector_class",
		"start": 226,
		"end": 233,
		"match": "-button"
	},
	{
		"type": "punctuation",
		"start": 234,
		"end": 235,
		"match": "{"
	},
	{
		"type": "punctuation",
		"start": 238,
		"end": 240,
		"match": "@{"
	},
	{
		"type": "variable",
		"start": 240,
		"end": 248,
		"match": "property"
	},
	{
		"type": "punctuation",
		"start": 248,
		"end": 250,
		"match": "}:"
	},
	{
		"type": "variable",
		"start": 251,
		"end": 259,
		"match": "@primary"
	},
	{
		"type": "punctuation",
		"start": 259,
		"end": 260,
		"match": ";"
	},
	{
		"type": "property",
		"start": 263,
		"end": 274,
		"match": "background-"
	},
	{
		"type": "punctuation",
		"start": 274,
		"end": 276,
		"match": "@{"
	},
	{
		"type": "variable",
		"start": 276,
		"end": 284,
		"match": "property"
	},
	{
		"type": "punctuation",
		"start": 284,
		"end": 286,
		"match": "}:"
	},
	{
		"type": "variable",
		"start": 287,
		"end": 293,
		"match": "@@name"
	},
	{
		"type": "punctuation",
		"start": 293,
		"end": 294,
		"match": ";"
	},
	{
		"type": "property",
		"start": 297,
		"end": 313,
		"match": "background-image"
	},
	{
		"type": "punctuation",
		"start": 313,
		"end": 314,
		"match": ":"
	},
	{
		"type": "function",
		"start": 315,
		"end": 318,
		"match": "url"
	},
	{
		"type": "punctuation",
		"start": 318,
		"end": 319,
		"match": "("
	},
	{
		"type": "string",
		"start": 319,
		"end": 320,
		"match": "\""
	},
	{
		"type": "punctuation",
		"start": 320,
		"end": 322,
		"match": "@{"
	},
	{
		"type": "variable",
		"start": 322,
		"end": 330,
		"match": "base-url"
	},
	{
		"type": "punctuation",
		"start": 330,
		"end": 331,
		"match": "}"
	},
	{
		"type": "string",
		"start": 331,
		"end": 346,
		"match": "/images/bg.png\""
	},
	{
		"type": "punctuation",
		"start": 346,
		"end": 348,
		"match": ");"
	},
	{
		"type": "property",
		"start": 351,
		"end": 356,
		"match": "width"
	},
	{
		"type": "punctuation",
		"start": 356,
		"end": 357,
		"match": ":"
	},
	{
		"type": "operator",
		"start": 358,
		"end": 359,
		"match": "~"
	},
	{
		"type": "string",
		"start": 359,
		"end": 372,
		"match": "\"calc(100% - "
	},
	{
		"type": "punctuation",
		"start": 372,
		"end": 374,
		"match": "@{"
	},
	{
		"type": "variable",
		"start": 374,
		"end": 380,
		"match": "gutter"
	},
	{
		"type": "punctuation",
		"start": 380,
		"end": 381,
		"match": "}"
	},
	{
		"type": "string",
		"start": 381,
		"end": 383,
		"match": ")\""
	},
	{
		"type": "punctuation",
		"start": 383,
		"end": 384,
		"match": ";"
	},
	{
		"type": "property",
		"start": 387,
		"end": 393,
		"match": "filter"
	},
	{
		"type": "punctuation",
		"start": 393,
		"end": 394,
		"match": ":"
	},
	{
		"type": "function",
		"start": 395,
		"end": 396,
		"match": "e"
	},
	{
		"type": "punctuation",
		"start": 396,
		"end": 397,
		"match": "("
	},
	{
		"type": "function",
		"start": 397,
		"end": 398,
		"match": "%"
	},
	{
		"type": "punctuation",
		"start": 398,
		"end": 399,
		"match": "("
	},
	{
		"type": "string",
		"start": 399,
		"end": 463,
		"match": "\"progid:DXImageTransform.Microsoft.gradient(startColorstr='%d')\""
	},
	{
		"type": "punctuation",
		"start": 463,
		"end": 464,
		"match": ","
	},
	{
		"type": "function",
		"start": 465,
		"end": 469,
		"match": "argb"
	},
	{
		"type": "punctuation",
		"start": 469,
		"end": 470,
		"match": "("
	},
	{
		"type": "variable",
		"start": 470,
		"end": 478,
		"match": "@primary"
	},
	{
		"type": "punctuation",
		"start": 478,
		"end": 482,
		"match": ")));"
	},
	{
		"type": "property",
		"start": 485,
		"end": 491,
		"match": "height"
	},
	{
		"type": "punctuation",
		"start": 491,
		"end": 492,
		"match": ":"
	},
	{
		"type": "string",
		"start": 493,
		"end": 522,
		"match": "`\"hello\".toUpperCase() + '!'`"
	},
	{
		"type": "punctuation",
		"start": 522,
		"end": 523,
		"match": ";"
	},
	{
		"type": "keyword",
		"start": 526,
		"end": 532,
		"match": "@media"
	},
	{
		"type": "variable",
		"start": 533,
		"end": 540,
		"match": "@min768"
	},
	{
		"type": "punctuation",
		"start": 541,
		"end": 542,
		"match": "{"
	},
	{
		"type": "property",
		"start": 547,
		"end": 556,
		"match": "font-size"
	},
	{
		"type": "punctuation",
		"start": 556,
		"end": 557,
		"match": ":"
	},
	{
		"type": "number",
		"start": 558,
		"end": 561,
		"match": "1.2"
	},
	{
		"type": "unit",
		"start": 561,
		"end": 564,
		"match": "rem"
	},
	{
		"type": "punctuation",
		"start": 564,
		"end": 565,
		"match": ";"
	},
	{
		"type": "punctuation",
		"start": 568,
		"end": 569,
		"match": "}"
	},
	{
		"type": "punctuation",
		"start": 570,
		"end": 571,
		"match": "}"
	},
	{
		"type": "selector_id",
		"start": 573,
		"end": 574,
		"match": "#"
	},
	{
		"type": "punctuation",
		"start": 574,
		"end": 576,
		"match": "@{"
	},
	{
		"type": "variable",
		"start": 576,
		"end": 582,
		"match": "prefix"
	},
	{
		"type": "punctuation",
		"start": 582,
		"end": 583,
		"match": "}"
	},
	{
		"type": "selector_id",
		"start": 583,
		"end": 586,
		"match": "-id"
	},
	{
		"type": "punctuation",
		"start": 586,
		"end": 587,
		"match": ","
	},
	{
		"type": "punctuation",
		"start": 588,
		"end": 589,
		"match": "["
	},
	{
		"type": "punctuation",
		"start": 589,
		"end": 591,
		"match": "@{"
	},
	{
		"type": "variable",
		"start": 591,
		"end": 595,
		"match": "attr"
	},
	{
		"type": "punctuation",
		"start": 595,
		"end": 596,
		"match": "}"
	},
	{
		"type": "operator",
		"start": 596,
		"end": 597,
		"match": "="
	},
	{
		"type": "string",
		"start": 597,
		"end": 601,
		"match": "\"on\""
	},
	{
		"type": "punctuation",
		"start": 601,
		"end": 602,
		"match": "]"
	},
	{
		"type": "punctuation",
		"start": 603,
		"end": 604,
		"match": "{"
	},
	{
		"type": "property",
		"start": 607,
		"end": 613,
		"match": "border"
	},
	{
		"type": "operator",
		"start": 613,
		"end": 614,
		"match": "+"
	},
	{
		"type": "punctuation",
		"start": 614,
		"end": 615,
		"match": ":"
	},
	{
		"type": "number",
		"start": 616,
		"end": 617,
		"match": "1"
	},
	{
		"type": "unit",
		"start": 617,
		"end": 619,
		"match": "px"
	},
	{
		"type": "identifier",
		"start": 620,
		"end": 625,
		"match": "solid"
	},
	{
		"type": "punctuation",
		"start": 625,
		"end": 626,
		"match": ";"
	},
	{
		"type": "property",
		"start": 629,
		"end": 635,
		"match": "border"
	},
	{
		"type": "operator",
		"start": 635,
		"end": 637,
		"match": "+_"
	},
	{
		"type": "punctuation",
		"start": 637,
		"end": 638,
		"match": ":"
	},
	{
		"type": "identifier",
		"start": 639,
		"end": 645,
		"match": "dashed"
	},
	{
		"type": "punctuation",
		"start": 645,
		"end": 646,
		"match": ";"
	},
	{
		"type": "property",
		"start": 649,
		"end": 655,
		"match": "margin"
	},
	{
		"type": "punctuation",
		"start": 655,
		"end": 656,
		"match": ":"
	},
	{
		"type": "operator",
		"start": 657,
		"end": 658,
		"match": "-"
	},
	{
		"type": "variable",
		"start": 658,
		"end": 665,
		"match": "@gutter"
	},
	{
		"type": "punctuation",
		"start": 666,
		"end": 667,
		"match": "("
	},
	{
		"type": "variable",
		"start": 667,
		"end": 674,
		"match": "@gutter"
	},
	{
		"type": "operator",
		"start": 675,
		"end": 676,
		"match": "/"
	},
	{
		"type": "number",
		"start": 677,
		"end": 678,
		"match": "2"
	},
	{
		"type": "punctuation",
		"start": 678,
		"end": 679,
		"match": ")"
	},
	{
		"type": "number",
		"start": 680,
		"end": 682,
		"match": "-1"
	},
	{
		"type": "unit",
		"start": 682,
		"end": 684,
		"match": "px"
	},
	{
		"type": "number",
		"start": 685,
		"end": 686,
		"match": "1"
	},
	{
		"type": "unit",
		"start": 686,
		"end": 688,
		"match": "px"
	},
	{
		"type": "operator",
		"start": 688,
		"end": 689,
		"match": "-"
	},
	{
		"type": "number",
		"start": 689,
		"end": 690,
		"match": "2"
	},
	{
		"type": "unit",
		"start": 690,
		"end": 692,
		"match": "px"
	},
	{
		"type": "punctuation",
		"start": 692,
		"end": 693,
		"match": ";"
	},
	{
		"type": "property",
		"start": 696,
		"end": 707,
		"match": "line-height"
	},
	{
		"type": "punctuation",
		"start": 707,
		"end": 708,
		"match": ":"
	},
	{
		"type": "variable",
		"start": 709,
		"end": 714,
		"match": "@line"
	},
	{
		"type": "operator",
		"start": 715,
		"end": 716,
		"match": "*"
	},
	{
		"type": "number",
		"start": 717,
		"end": 720,
		"match": "1.5"
	},
	{
		"type": "punctuation",
		"start": 720,
		"end": 721,
		"match": ";"
	},
	{
		"type": "property",
		"start": 724,
		"end": 731,
		"match": "z-index"
	},
	{
		"type": "punctuation",
		"start": 731,
		"end": 732,
		"match": ":"
	},
	{
		"type": "variable",
		"start": 733,
		"end": 740,
		"match": "@z-base"
	},
	{
		"type": "operator",
		"start": 741,
		"end": 742,
		"match": "+"
	},
	{
		"type": "number",
		"start": 743,
		"end": 745,
		"match": "10"
	},
	{
		"type": "punctuation",
		"start": 745,
		"end": 746,
		"match": ";"
	},
	{
		"type": "punctuation",
		"start": 747,
		"end": 748,
		"match": "}"
	},
	{
		"type": "variable",
		"start": 750,
		"end": 760,
		"match": "@lazy-eval"
	},
	{
		"type": "punctuation",
		"start": 760,
		"end": 761,
		"match": ":"
	},
	{
		"type": "variable",
		"start": 762,
		"end": 766,
		"match": "@var"
	},
	{
		"type": "punctuation",
		"start": 766,
		"end": 767,
		"match": ";"
	},
	{
		"type": "variable",
		"start": 768,
		"end": 772,
		"match": "@var"
	},
	{
		"type": "punctuation",
		"start": 772,
		"end": 773,
		"match": ":"
	},
	{
		"type": "variable",
		"start": 774,
		"end": 776,
		"match": "@a"
	},
	{
		"type": "punctuation",
		"start": 776,
		"end": 777,
		"match": ";"
	},
	{
		"type": "variable",
		"start": 778,
		"end": 780,
		"match": "@a"
	},
	{
		"type": "punctuation",
		"start": 780,
		"end": 781,
		"match": ":"
	},
	{
		"type": "number",
		"start": 782,
		"end": 783,
		"match": "9"
	},
	{
		"type": "unit",
		"start": 783,
		"end": 784,
		"match": "%"
	},
	{
		"type": "punctuation",
		"start": 784,
		"end": 785,
		"match": ";"
	},
	{
		"type": "selector_class",
		"start": 786,
		"end": 791,
		"match": ".lazy"
	},
	{
		"type": "punctuation",
		"start": 792,
		"end": 793,
		"match": "{"
	},
	{
		"type": "property",
		"start": 794,
		"end": 799,
		"match": "width"
	},
	{
		"type": "punctuation",
		"start": 799,
		"end": 800,
		"match": ":"
	},
	{
		"type": "variable",
		"start": 801,
		"end": 811,
		"match": "@lazy-eval"
	},
	{
		"type": "punctuation",
		"start": 811,
		"end": 812,
		"match": ";"
	},
	{
		"type": "punctuation",
		"start": 813,
		"end": 814,
		"match": "}"
	},
	{
		"type": "variable",
		"start": 816,
		"end": 825,
		"match": "@selector"
	},
	{
		"type": "punctuation",
		"start": 825,
		"end": 826,
		"match": ":"
	},
	{
		"type": "operator",
		"start": 827,
		"end": 828,
		"match": "~"
	},
	{
		"type": "string",
		"start": 828,
		"end": 837,
		"match": "\".banner\""
	},
	{
		"type": "punctuation",
		"start": 837,
		"end": 838,
		"match": ";"
	},
	{
		"type": "punctuation",
		"start": 839,
		"end": 841,
		"match": "@{"
	},
	{
		"type": "variable",
		"start": 841,
		"end": 849,
		"match": "selector"
	},
	{
		"type": "punctuation",
		"start": 849,
		"end": 850,
		"match": "}"
	},
	{
		"type": "punctuation",
		"start": 851,
		"end": 852,
		"match": "{"
	},
	{
		"type": "property",
		"start": 853,
		"end": 864,
		"match": "font-weight"
	},
	{
		"type": "punctuation",
		"start": 864,
		"end": 865,
		"match": ":"
	},
	{
		"type": "identifier",
		"start": 866,
		"end": 870,
		"match": "bold"
	},
	{
		"type": "punctuation",
		"start": 870,
		"end": 871,
		"match": ";"
	},
	{
		"type": "punctuation",
		"start": 872,
		"end": 873,
		"match": "}"
	}
];
