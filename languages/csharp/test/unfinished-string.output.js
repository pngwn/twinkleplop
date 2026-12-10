export const test = [
	{
		"type": "keyword",
		"start": 0,
		"end": 3,
		"match": "var"
	},
	{
		"type": "identifier",
		"start": 4,
		"end": 5,
		"match": "s"
	},
	{
		"type": "operator",
		"start": 6,
		"end": 7,
		"match": "="
	},
	{
		"type": "string",
		"start": 8,
		"end": 21,
		"match": "\"never closed"
	},
	{
		"type": "keyword",
		"start": 22,
		"end": 25,
		"match": "int"
	},
	{
		"type": "identifier",
		"start": 26,
		"end": 30,
		"match": "next"
	},
	{
		"type": "operator",
		"start": 31,
		"end": 32,
		"match": "="
	},
	{
		"type": "number",
		"start": 33,
		"end": 34,
		"match": "1"
	},
	{
		"type": "punctuation",
		"start": 34,
		"end": 35,
		"match": ";"
	}
];
