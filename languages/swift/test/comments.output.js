export const test = [
	{
		"type": "comment",
		"start": 0,
		"end": 20,
		"match": "#!/usr/bin/env swift"
	},
	{
		"type": "comment",
		"start": 21,
		"end": 38,
		"match": "// a line comment"
	},
	{
		"type": "comment",
		"start": 39,
		"end": 50,
		"match": "/* a block "
	},
	{
		"type": "comment",
		"start": 50,
		"end": 67,
		"match": "/* with a nested "
	},
	{
		"type": "comment",
		"start": 67,
		"end": 78,
		"match": "*/ comment "
	},
	{
		"type": "comment",
		"start": 78,
		"end": 80,
		"match": "*/"
	},
	{
		"type": "comment",
		"start": 81,
		"end": 85,
		"match": "/**/"
	},
	{
		"type": "comment",
		"start": 86,
		"end": 123,
		"match": "/// Returns the plot that grows best."
	},
	{
		"type": "comment",
		"start": 124,
		"end": 127,
		"match": "///"
	},
	{
		"type": "comment",
		"start": 128,
		"end": 132,
		"match": "/// "
	},
	{
		"type": "comment",
		"start": 132,
		"end": 134,
		"match": "- "
	},
	{
		"type": "keyword",
		"start": 134,
		"end": 144,
		"match": "Parameters"
	},
	{
		"type": "comment",
		"start": 144,
		"end": 145,
		"match": ":"
	},
	{
		"type": "comment",
		"start": 146,
		"end": 152,
		"match": "///   "
	},
	{
		"type": "comment",
		"start": 152,
		"end": 154,
		"match": "- "
	},
	{
		"type": "parameter",
		"start": 154,
		"end": 159,
		"match": "plots"
	},
	{
		"type": "comment",
		"start": 159,
		"end": 182,
		"match": ": The plots to compare."
	},
	{
		"type": "comment",
		"start": 183,
		"end": 189,
		"match": "///   "
	},
	{
		"type": "comment",
		"start": 189,
		"end": 191,
		"match": "- "
	},
	{
		"type": "parameter",
		"start": 191,
		"end": 197,
		"match": "season"
	},
	{
		"type": "comment",
		"start": 197,
		"end": 220,
		"match": ": When to compare them."
	},
	{
		"type": "comment",
		"start": 221,
		"end": 225,
		"match": "/// "
	},
	{
		"type": "comment",
		"start": 225,
		"end": 227,
		"match": "- "
	},
	{
		"type": "keyword",
		"start": 227,
		"end": 236,
		"match": "Parameter"
	},
	{
		"type": "comment",
		"start": 236,
		"end": 237,
		"match": " "
	},
	{
		"type": "parameter",
		"start": 237,
		"end": 242,
		"match": "limit"
	},
	{
		"type": "comment",
		"start": 242,
		"end": 264,
		"match": ": The most to look at."
	},
	{
		"type": "comment",
		"start": 265,
		"end": 269,
		"match": "/// "
	},
	{
		"type": "comment",
		"start": 269,
		"end": 271,
		"match": "- "
	},
	{
		"type": "keyword",
		"start": 271,
		"end": 278,
		"match": "Returns"
	},
	{
		"type": "comment",
		"start": 278,
		"end": 304,
		"match": ": The best plot, or `nil`."
	},
	{
		"type": "comment",
		"start": 305,
		"end": 309,
		"match": "/// "
	},
	{
		"type": "comment",
		"start": 309,
		"end": 311,
		"match": "- "
	},
	{
		"type": "keyword",
		"start": 311,
		"end": 317,
		"match": "Throws"
	},
	{
		"type": "comment",
		"start": 317,
		"end": 356,
		"match": ": `PlotError.full` when no row is free."
	},
	{
		"type": "comment",
		"start": 357,
		"end": 361,
		"match": "/// "
	},
	{
		"type": "comment",
		"start": 361,
		"end": 363,
		"match": "- "
	},
	{
		"type": "keyword",
		"start": 363,
		"end": 367,
		"match": "Note"
	},
	{
		"type": "comment",
		"start": 367,
		"end": 389,
		"match": ": Runs in linear time."
	},
	{
		"type": "keyword",
		"start": 390,
		"end": 394,
		"match": "func"
	},
	{
		"type": "function",
		"start": 395,
		"end": 399,
		"match": "best"
	},
	{
		"type": "punctuation",
		"start": 399,
		"end": 400,
		"match": "("
	},
	{
		"type": "identifier",
		"start": 400,
		"end": 401,
		"match": "_"
	},
	{
		"type": "identifier",
		"start": 402,
		"end": 407,
		"match": "plots"
	},
	{
		"type": "punctuation",
		"start": 407,
		"end": 408,
		"match": ":"
	},
	{
		"type": "punctuation",
		"start": 409,
		"end": 410,
		"match": "["
	},
	{
		"type": "class_name",
		"start": 410,
		"end": 414,
		"match": "Plot"
	},
	{
		"type": "punctuation",
		"start": 414,
		"end": 416,
		"match": "],"
	},
	{
		"type": "identifier",
		"start": 417,
		"end": 423,
		"match": "season"
	},
	{
		"type": "punctuation",
		"start": 423,
		"end": 424,
		"match": ":"
	},
	{
		"type": "class_name",
		"start": 425,
		"end": 431,
		"match": "Season"
	},
	{
		"type": "punctuation",
		"start": 431,
		"end": 432,
		"match": ","
	},
	{
		"type": "identifier",
		"start": 433,
		"end": 438,
		"match": "limit"
	},
	{
		"type": "punctuation",
		"start": 438,
		"end": 439,
		"match": ":"
	},
	{
		"type": "class_name",
		"start": 440,
		"end": 443,
		"match": "Int"
	},
	{
		"type": "punctuation",
		"start": 443,
		"end": 444,
		"match": ")"
	},
	{
		"type": "keyword",
		"start": 445,
		"end": 451,
		"match": "throws"
	},
	{
		"type": "operator",
		"start": 452,
		"end": 454,
		"match": "->"
	},
	{
		"type": "class_name",
		"start": 455,
		"end": 459,
		"match": "Plot"
	},
	{
		"type": "operator",
		"start": 459,
		"end": 460,
		"match": "?"
	},
	{
		"type": "punctuation",
		"start": 461,
		"end": 462,
		"match": "{"
	},
	{
		"type": "null",
		"start": 463,
		"end": 466,
		"match": "nil"
	},
	{
		"type": "punctuation",
		"start": 467,
		"end": 468,
		"match": "}"
	},
	{
		"type": "comment",
		"start": 470,
		"end": 501,
		"match": "/**\n * A block doc comment.\n * "
	},
	{
		"type": "comment",
		"start": 501,
		"end": 503,
		"match": "- "
	},
	{
		"type": "keyword",
		"start": 503,
		"end": 512,
		"match": "Parameter"
	},
	{
		"type": "comment",
		"start": 512,
		"end": 513,
		"match": " "
	},
	{
		"type": "parameter",
		"start": 513,
		"end": 514,
		"match": "x"
	},
	{
		"type": "comment",
		"start": 514,
		"end": 524,
		"match": ": a value "
	},
	{
		"type": "comment",
		"start": 524,
		"end": 534,
		"match": "/* nested "
	},
	{
		"type": "comment",
		"start": 534,
		"end": 545,
		"match": "*/ here\n * "
	},
	{
		"type": "comment",
		"start": 545,
		"end": 547,
		"match": "- "
	},
	{
		"type": "keyword",
		"start": 547,
		"end": 554,
		"match": "Returns"
	},
	{
		"type": "comment",
		"start": 554,
		"end": 567,
		"match": ": twice `x`\n "
	},
	{
		"type": "comment",
		"start": 567,
		"end": 569,
		"match": "*/"
	},
	{
		"type": "keyword",
		"start": 570,
		"end": 574,
		"match": "func"
	},
	{
		"type": "function",
		"start": 575,
		"end": 580,
		"match": "twice"
	},
	{
		"type": "punctuation",
		"start": 580,
		"end": 581,
		"match": "("
	},
	{
		"type": "identifier",
		"start": 581,
		"end": 582,
		"match": "_"
	},
	{
		"type": "identifier",
		"start": 583,
		"end": 584,
		"match": "x"
	},
	{
		"type": "punctuation",
		"start": 584,
		"end": 585,
		"match": ":"
	},
	{
		"type": "class_name",
		"start": 586,
		"end": 589,
		"match": "Int"
	},
	{
		"type": "punctuation",
		"start": 589,
		"end": 590,
		"match": ")"
	},
	{
		"type": "operator",
		"start": 591,
		"end": 593,
		"match": "->"
	},
	{
		"type": "class_name",
		"start": 594,
		"end": 597,
		"match": "Int"
	},
	{
		"type": "punctuation",
		"start": 598,
		"end": 599,
		"match": "{"
	},
	{
		"type": "identifier",
		"start": 600,
		"end": 601,
		"match": "x"
	},
	{
		"type": "operator",
		"start": 602,
		"end": 603,
		"match": "*"
	},
	{
		"type": "number",
		"start": 604,
		"end": 605,
		"match": "2"
	},
	{
		"type": "punctuation",
		"start": 606,
		"end": 607,
		"match": "}"
	},
	{
		"type": "comment",
		"start": 609,
		"end": 627,
		"match": "// MARK: - Section"
	}
];
