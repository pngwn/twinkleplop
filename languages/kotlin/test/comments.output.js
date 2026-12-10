export const test = [
	{
		"type": "comment",
		"start": 0,
		"end": 17,
		"match": "// a line comment"
	},
	{
		"type": "comment",
		"start": 18,
		"end": 37,
		"match": "/* a block comment "
	},
	{
		"type": "comment",
		"start": 37,
		"end": 39,
		"match": "*/"
	},
	{
		"type": "comment",
		"start": 40,
		"end": 44,
		"match": "/**/"
	},
	{
		"type": "comment",
		"start": 45,
		"end": 54,
		"match": "/* outer "
	},
	{
		"type": "comment",
		"start": 54,
		"end": 63,
		"match": "/* inner "
	},
	{
		"type": "comment",
		"start": 63,
		"end": 78,
		"match": "*/ still outer "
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
		"end": 100,
		"match": "/*\n * spans lines\n "
	},
	{
		"type": "comment",
		"start": 100,
		"end": 102,
		"match": "*/"
	},
	{
		"type": "comment",
		"start": 103,
		"end": 175,
		"match": "/**\n * Waters a bed.\n *\n * Uses [Bed.water] with a `default` amount.\n * "
	},
	{
		"type": "keyword",
		"start": 175,
		"end": 181,
		"match": "@param"
	},
	{
		"type": "comment",
		"start": 181,
		"end": 182,
		"match": " "
	},
	{
		"type": "parameter",
		"start": 182,
		"end": 185,
		"match": "bed"
	},
	{
		"type": "comment",
		"start": 185,
		"end": 206,
		"match": " the bed to water\n * "
	},
	{
		"type": "keyword",
		"start": 206,
		"end": 212,
		"match": "@param"
	},
	{
		"type": "comment",
		"start": 212,
		"end": 213,
		"match": "["
	},
	{
		"type": "parameter",
		"start": 213,
		"end": 219,
		"match": "amount"
	},
	{
		"type": "comment",
		"start": 219,
		"end": 231,
		"match": "] litres\n * "
	},
	{
		"type": "keyword",
		"start": 231,
		"end": 240,
		"match": "@property"
	},
	{
		"type": "comment",
		"start": 240,
		"end": 241,
		"match": " "
	},
	{
		"type": "parameter",
		"start": 241,
		"end": 249,
		"match": "capacity"
	},
	{
		"type": "comment",
		"start": 249,
		"end": 271,
		"match": " how much it holds\n * "
	},
	{
		"type": "keyword",
		"start": 271,
		"end": 278,
		"match": "@return"
	},
	{
		"type": "comment",
		"start": 278,
		"end": 300,
		"match": " true when watered\n * "
	},
	{
		"type": "keyword",
		"start": 300,
		"end": 307,
		"match": "@throws"
	},
	{
		"type": "comment",
		"start": 307,
		"end": 308,
		"match": " "
	},
	{
		"type": "class_name",
		"start": 308,
		"end": 329,
		"match": "IllegalStateException"
	},
	{
		"type": "comment",
		"start": 329,
		"end": 356,
		"match": " when the bed is closed\n * "
	},
	{
		"type": "keyword",
		"start": 356,
		"end": 360,
		"match": "@see"
	},
	{
		"type": "comment",
		"start": 360,
		"end": 375,
		"match": " Greenhouse\n * "
	},
	{
		"type": "comment",
		"start": 375,
		"end": 393,
		"match": "/* nested in KDoc "
	},
	{
		"type": "comment",
		"start": 393,
		"end": 408,
		"match": "*/ still KDoc\n "
	},
	{
		"type": "comment",
		"start": 408,
		"end": 410,
		"match": "*/"
	},
	{
		"type": "keyword",
		"start": 411,
		"end": 414,
		"match": "fun"
	},
	{
		"type": "function",
		"start": 415,
		"end": 420,
		"match": "water"
	},
	{
		"type": "punctuation",
		"start": 420,
		"end": 421,
		"match": "("
	},
	{
		"type": "identifier",
		"start": 421,
		"end": 424,
		"match": "bed"
	},
	{
		"type": "punctuation",
		"start": 424,
		"end": 425,
		"match": ":"
	},
	{
		"type": "class_name",
		"start": 426,
		"end": 429,
		"match": "Bed"
	},
	{
		"type": "punctuation",
		"start": 429,
		"end": 430,
		"match": ","
	},
	{
		"type": "identifier",
		"start": 431,
		"end": 437,
		"match": "amount"
	},
	{
		"type": "punctuation",
		"start": 437,
		"end": 438,
		"match": ":"
	},
	{
		"type": "class_name",
		"start": 439,
		"end": 445,
		"match": "Double"
	},
	{
		"type": "operator",
		"start": 446,
		"end": 447,
		"match": "="
	},
	{
		"type": "number",
		"start": 448,
		"end": 451,
		"match": "1.0"
	},
	{
		"type": "punctuation",
		"start": 451,
		"end": 453,
		"match": "):"
	},
	{
		"type": "class_name",
		"start": 454,
		"end": 461,
		"match": "Boolean"
	},
	{
		"type": "operator",
		"start": 462,
		"end": 463,
		"match": "="
	},
	{
		"type": "boolean",
		"start": 464,
		"end": 468,
		"match": "true"
	},
	{
		"type": "comment",
		"start": 469,
		"end": 480,
		"match": "// trailing"
	},
	{
		"type": "keyword",
		"start": 481,
		"end": 484,
		"match": "val"
	},
	{
		"type": "identifier",
		"start": 485,
		"end": 486,
		"match": "x"
	},
	{
		"type": "operator",
		"start": 487,
		"end": 488,
		"match": "="
	},
	{
		"type": "number",
		"start": 489,
		"end": 490,
		"match": "1"
	},
	{
		"type": "comment",
		"start": 491,
		"end": 501,
		"match": "/* inline "
	},
	{
		"type": "comment",
		"start": 501,
		"end": 503,
		"match": "*/"
	},
	{
		"type": "operator",
		"start": 504,
		"end": 505,
		"match": "+"
	},
	{
		"type": "number",
		"start": 506,
		"end": 507,
		"match": "2"
	}
];
