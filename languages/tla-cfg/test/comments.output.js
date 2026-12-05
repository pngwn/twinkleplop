export const test = [
	{
		"type": "comment",
		"start": 0,
		"end": 19,
		"match": "(* A block comment "
	},
	{
		"type": "comment",
		"start": 19,
		"end": 29,
		"match": "(* nested "
	},
	{
		"type": "comment",
		"start": 29,
		"end": 48,
		"match": "*) still a comment "
	},
	{
		"type": "comment",
		"start": 48,
		"end": 50,
		"match": "*)"
	},
	{
		"type": "keyword",
		"start": 51,
		"end": 55,
		"match": "INIT"
	},
	{
		"type": "identifier",
		"start": 56,
		"end": 60,
		"match": "Init"
	},
	{
		"type": "comment",
		"start": 61,
		"end": 79,
		"match": "\\* where it starts"
	},
	{
		"type": "keyword",
		"start": 80,
		"end": 84,
		"match": "NEXT"
	},
	{
		"type": "identifier",
		"start": 85,
		"end": 89,
		"match": "Next"
	},
	{
		"type": "comment",
		"start": 90,
		"end": 165,
		"match": "(**************************************************************************"
	},
	{
		"type": "comment",
		"start": 165,
		"end": 167,
		"match": "*)"
	},
	{
		"type": "comment",
		"start": 168,
		"end": 243,
		"match": "(* Values: TRUE, 12, \"str\" stay part of the comment.                       "
	},
	{
		"type": "comment",
		"start": 243,
		"end": 245,
		"match": "*)"
	},
	{
		"type": "comment",
		"start": 246,
		"end": 321,
		"match": "(**************************************************************************"
	},
	{
		"type": "comment",
		"start": 321,
		"end": 323,
		"match": "*)"
	},
	{
		"type": "keyword",
		"start": 324,
		"end": 333,
		"match": "CONSTANTS"
	},
	{
		"type": "constant",
		"start": 334,
		"end": 336,
		"match": "a1"
	},
	{
		"type": "operator",
		"start": 336,
		"end": 337,
		"match": "="
	},
	{
		"type": "identifier",
		"start": 337,
		"end": 339,
		"match": "a1"
	},
	{
		"type": "constant",
		"start": 341,
		"end": 343,
		"match": "a2"
	},
	{
		"type": "operator",
		"start": 343,
		"end": 344,
		"match": "="
	},
	{
		"type": "identifier",
		"start": 344,
		"end": 346,
		"match": "a2"
	},
	{
		"type": "constant",
		"start": 348,
		"end": 349,
		"match": "N"
	},
	{
		"type": "operator",
		"start": 349,
		"end": 351,
		"match": "=-"
	},
	{
		"type": "number",
		"start": 351,
		"end": 352,
		"match": "1"
	},
	{
		"type": "constant",
		"start": 354,
		"end": 358,
		"match": "Pair"
	},
	{
		"type": "operator",
		"start": 359,
		"end": 360,
		"match": "="
	},
	{
		"type": "punctuation",
		"start": 361,
		"end": 363,
		"match": "<<"
	},
	{
		"type": "number",
		"start": 363,
		"end": 364,
		"match": "1"
	},
	{
		"type": "punctuation",
		"start": 364,
		"end": 365,
		"match": ","
	},
	{
		"type": "number",
		"start": 366,
		"end": 367,
		"match": "2"
	},
	{
		"type": "punctuation",
		"start": 367,
		"end": 369,
		"match": ">>"
	},
	{
		"type": "constant",
		"start": 371,
		"end": 379,
		"match": "Unclosed"
	},
	{
		"type": "operator",
		"start": 380,
		"end": 381,
		"match": "="
	},
	{
		"type": "string",
		"start": 382,
		"end": 398,
		"match": "\"to the line end"
	},
	{
		"type": "keyword",
		"start": 399,
		"end": 413,
		"match": "CHECK_DEADLOCK"
	},
	{
		"type": "boolean",
		"start": 414,
		"end": 418,
		"match": "TRUE"
	}
];
