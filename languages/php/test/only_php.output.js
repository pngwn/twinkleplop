export const test = [
	{
		"type": "keyword",
		"start": 0,
		"end": 5,
		"match": "<?php"
	},
	{
		"type": "keyword",
		"start": 6,
		"end": 14,
		"match": "function"
	},
	{
		"type": "function",
		"start": 15,
		"end": 23,
		"match": "only_php"
	},
	{
		"type": "punctuation",
		"start": 23,
		"end": 25,
		"match": "()"
	},
	{
		"type": "operator",
		"start": 25,
		"end": 26,
		"match": ":"
	},
	{
		"type": "type",
		"start": 27,
		"end": 31,
		"match": "void"
	},
	{
		"type": "punctuation",
		"start": 32,
		"end": 33,
		"match": "{"
	},
	{
		"type": "keyword",
		"start": 38,
		"end": 42,
		"match": "echo"
	},
	{
		"type": "string",
		"start": 43,
		"end": 59,
		"match": "\"no closing tag\""
	},
	{
		"type": "punctuation",
		"start": 59,
		"end": 60,
		"match": ";"
	},
	{
		"type": "punctuation",
		"start": 61,
		"end": 62,
		"match": "}"
	}
];
