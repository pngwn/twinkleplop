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
		"end": 40,
		"match": "/* a block\n   comment "
	},
	{
		"type": "comment",
		"start": 40,
		"end": 42,
		"match": "*/"
	},
	{
		"type": "comment",
		"start": 43,
		"end": 79,
		"match": "/** not a doc block in this grammar "
	},
	{
		"type": "comment",
		"start": 79,
		"end": 81,
		"match": "*/"
	},
	{
		"type": "comment",
		"start": 82,
		"end": 116,
		"match": "//// four slashes: a plain comment"
	},
	{
		"type": "comment",
		"start": 117,
		"end": 121,
		"match": "/// "
	},
	{
		"type": "punctuation",
		"start": 121,
		"end": 122,
		"match": "<"
	},
	{
		"type": "tag_name",
		"start": 122,
		"end": 129,
		"match": "summary"
	},
	{
		"type": "punctuation",
		"start": 129,
		"end": 130,
		"match": ">"
	},
	{
		"type": "comment",
		"start": 131,
		"end": 140,
		"match": "/// Adds "
	},
	{
		"type": "punctuation",
		"start": 140,
		"end": 141,
		"match": "<"
	},
	{
		"type": "tag_name",
		"start": 141,
		"end": 149,
		"match": "paramref"
	},
	{
		"type": "attr_name",
		"start": 150,
		"end": 154,
		"match": "name"
	},
	{
		"type": "punctuation",
		"start": 154,
		"end": 155,
		"match": "="
	},
	{
		"type": "string",
		"start": 155,
		"end": 158,
		"match": "\"a\""
	},
	{
		"type": "punctuation",
		"start": 158,
		"end": 160,
		"match": "/>"
	},
	{
		"type": "comment",
		"start": 160,
		"end": 164,
		"match": " to "
	},
	{
		"type": "punctuation",
		"start": 164,
		"end": 165,
		"match": "<"
	},
	{
		"type": "tag_name",
		"start": 165,
		"end": 166,
		"match": "c"
	},
	{
		"type": "punctuation",
		"start": 166,
		"end": 167,
		"match": ">"
	},
	{
		"type": "comment",
		"start": 167,
		"end": 168,
		"match": "b"
	},
	{
		"type": "punctuation",
		"start": 168,
		"end": 170,
		"match": "</"
	},
	{
		"type": "tag_name",
		"start": 170,
		"end": 171,
		"match": "c"
	},
	{
		"type": "punctuation",
		"start": 171,
		"end": 172,
		"match": ">"
	},
	{
		"type": "comment",
		"start": 172,
		"end": 195,
		"match": " &amp; returns the sum."
	},
	{
		"type": "comment",
		"start": 196,
		"end": 200,
		"match": "/// "
	},
	{
		"type": "punctuation",
		"start": 200,
		"end": 202,
		"match": "</"
	},
	{
		"type": "tag_name",
		"start": 202,
		"end": 209,
		"match": "summary"
	},
	{
		"type": "punctuation",
		"start": 209,
		"end": 210,
		"match": ">"
	},
	{
		"type": "comment",
		"start": 211,
		"end": 215,
		"match": "/// "
	},
	{
		"type": "punctuation",
		"start": 215,
		"end": 216,
		"match": "<"
	},
	{
		"type": "tag_name",
		"start": 216,
		"end": 221,
		"match": "param"
	},
	{
		"type": "attr_name",
		"start": 222,
		"end": 226,
		"match": "name"
	},
	{
		"type": "punctuation",
		"start": 226,
		"end": 227,
		"match": "="
	},
	{
		"type": "string",
		"start": 227,
		"end": 230,
		"match": "\"a\""
	},
	{
		"type": "punctuation",
		"start": 230,
		"end": 231,
		"match": ">"
	},
	{
		"type": "comment",
		"start": 231,
		"end": 247,
		"match": "The first value."
	},
	{
		"type": "punctuation",
		"start": 247,
		"end": 249,
		"match": "</"
	},
	{
		"type": "tag_name",
		"start": 249,
		"end": 254,
		"match": "param"
	},
	{
		"type": "punctuation",
		"start": 254,
		"end": 255,
		"match": ">"
	},
	{
		"type": "comment",
		"start": 256,
		"end": 260,
		"match": "/// "
	},
	{
		"type": "punctuation",
		"start": 260,
		"end": 261,
		"match": "<"
	},
	{
		"type": "tag_name",
		"start": 261,
		"end": 266,
		"match": "param"
	},
	{
		"type": "attr_name",
		"start": 267,
		"end": 271,
		"match": "name"
	},
	{
		"type": "punctuation",
		"start": 271,
		"end": 272,
		"match": "="
	},
	{
		"type": "string",
		"start": 272,
		"end": 275,
		"match": "'b'"
	},
	{
		"type": "punctuation",
		"start": 275,
		"end": 276,
		"match": ">"
	},
	{
		"type": "comment",
		"start": 276,
		"end": 293,
		"match": "The second value."
	},
	{
		"type": "punctuation",
		"start": 293,
		"end": 295,
		"match": "</"
	},
	{
		"type": "tag_name",
		"start": 295,
		"end": 300,
		"match": "param"
	},
	{
		"type": "punctuation",
		"start": 300,
		"end": 301,
		"match": ">"
	},
	{
		"type": "comment",
		"start": 302,
		"end": 306,
		"match": "/// "
	},
	{
		"type": "punctuation",
		"start": 306,
		"end": 307,
		"match": "<"
	},
	{
		"type": "tag_name",
		"start": 307,
		"end": 314,
		"match": "returns"
	},
	{
		"type": "punctuation",
		"start": 314,
		"end": 315,
		"match": ">"
	},
	{
		"type": "comment",
		"start": 315,
		"end": 328,
		"match": "a + b, as in "
	},
	{
		"type": "punctuation",
		"start": 328,
		"end": 329,
		"match": "<"
	},
	{
		"type": "tag_name",
		"start": 329,
		"end": 332,
		"match": "see"
	},
	{
		"type": "attr_name",
		"start": 333,
		"end": 337,
		"match": "cref"
	},
	{
		"type": "punctuation",
		"start": 337,
		"end": 338,
		"match": "="
	},
	{
		"type": "string",
		"start": 338,
		"end": 360,
		"match": "\"M:Math.Add(int, int)\""
	},
	{
		"type": "punctuation",
		"start": 360,
		"end": 362,
		"match": "/>"
	},
	{
		"type": "comment",
		"start": 362,
		"end": 363,
		"match": "."
	},
	{
		"type": "punctuation",
		"start": 363,
		"end": 365,
		"match": "</"
	},
	{
		"type": "tag_name",
		"start": 365,
		"end": 372,
		"match": "returns"
	},
	{
		"type": "punctuation",
		"start": 372,
		"end": 373,
		"match": ">"
	},
	{
		"type": "comment",
		"start": 374,
		"end": 378,
		"match": "/// "
	},
	{
		"type": "punctuation",
		"start": 378,
		"end": 379,
		"match": "<"
	},
	{
		"type": "tag_name",
		"start": 379,
		"end": 388,
		"match": "exception"
	},
	{
		"type": "attr_name",
		"start": 389,
		"end": 393,
		"match": "cref"
	},
	{
		"type": "punctuation",
		"start": 393,
		"end": 394,
		"match": "="
	},
	{
		"type": "string",
		"start": 394,
		"end": 413,
		"match": "\"OverflowException\""
	},
	{
		"type": "punctuation",
		"start": 413,
		"end": 414,
		"match": ">"
	},
	{
		"type": "comment",
		"start": 414,
		"end": 428,
		"match": "When a &lt; b."
	},
	{
		"type": "punctuation",
		"start": 428,
		"end": 430,
		"match": "</"
	},
	{
		"type": "tag_name",
		"start": 430,
		"end": 439,
		"match": "exception"
	},
	{
		"type": "punctuation",
		"start": 439,
		"end": 440,
		"match": ">"
	},
	{
		"type": "comment",
		"start": 441,
		"end": 445,
		"match": "/// "
	},
	{
		"type": "punctuation",
		"start": 445,
		"end": 446,
		"match": "<"
	},
	{
		"type": "tag_name",
		"start": 446,
		"end": 453,
		"match": "remarks"
	},
	{
		"type": "punctuation",
		"start": 453,
		"end": 454,
		"match": ">"
	},
	{
		"type": "comment",
		"start": 454,
		"end": 476,
		"match": "Compare a < b by hand."
	},
	{
		"type": "punctuation",
		"start": 476,
		"end": 478,
		"match": "</"
	},
	{
		"type": "tag_name",
		"start": 478,
		"end": 485,
		"match": "remarks"
	},
	{
		"type": "punctuation",
		"start": 485,
		"end": 486,
		"match": ">"
	},
	{
		"type": "keyword",
		"start": 487,
		"end": 493,
		"match": "public"
	},
	{
		"type": "keyword",
		"start": 494,
		"end": 497,
		"match": "int"
	},
	{
		"type": "function",
		"start": 498,
		"end": 501,
		"match": "Add"
	},
	{
		"type": "punctuation",
		"start": 501,
		"end": 502,
		"match": "("
	},
	{
		"type": "keyword",
		"start": 502,
		"end": 505,
		"match": "int"
	},
	{
		"type": "identifier",
		"start": 506,
		"end": 507,
		"match": "a"
	},
	{
		"type": "punctuation",
		"start": 507,
		"end": 508,
		"match": ","
	},
	{
		"type": "keyword",
		"start": 509,
		"end": 512,
		"match": "int"
	},
	{
		"type": "identifier",
		"start": 513,
		"end": 514,
		"match": "b"
	},
	{
		"type": "punctuation",
		"start": 514,
		"end": 515,
		"match": ")"
	},
	{
		"type": "operator",
		"start": 516,
		"end": 518,
		"match": "=>"
	},
	{
		"type": "identifier",
		"start": 519,
		"end": 520,
		"match": "a"
	},
	{
		"type": "operator",
		"start": 521,
		"end": 522,
		"match": "+"
	},
	{
		"type": "identifier",
		"start": 523,
		"end": 524,
		"match": "b"
	},
	{
		"type": "punctuation",
		"start": 524,
		"end": 525,
		"match": ";"
	},
	{
		"type": "comment",
		"start": 526,
		"end": 537,
		"match": "// trailing"
	},
	{
		"type": "keyword",
		"start": 538,
		"end": 541,
		"match": "int"
	},
	{
		"type": "identifier",
		"start": 542,
		"end": 543,
		"match": "x"
	},
	{
		"type": "operator",
		"start": 544,
		"end": 545,
		"match": "="
	},
	{
		"type": "number",
		"start": 546,
		"end": 547,
		"match": "1"
	},
	{
		"type": "comment",
		"start": 548,
		"end": 558,
		"match": "/* inline "
	},
	{
		"type": "comment",
		"start": 558,
		"end": 560,
		"match": "*/"
	},
	{
		"type": "operator",
		"start": 561,
		"end": 562,
		"match": "+"
	},
	{
		"type": "number",
		"start": 563,
		"end": 564,
		"match": "2"
	},
	{
		"type": "punctuation",
		"start": 564,
		"end": 565,
		"match": ";"
	}
];
