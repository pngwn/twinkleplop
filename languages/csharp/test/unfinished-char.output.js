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
		"match": "c"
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
		"end": 10,
		"match": "'x"
	},
	{
		"type": "keyword",
		"start": 11,
		"end": 14,
		"match": "int"
	},
	{
		"type": "identifier",
		"start": 15,
		"end": 19,
		"match": "next"
	},
	{
		"type": "operator",
		"start": 20,
		"end": 21,
		"match": "="
	},
	{
		"type": "number",
		"start": 22,
		"end": 23,
		"match": "1"
	},
	{
		"type": "punctuation",
		"start": 23,
		"end": 24,
		"match": ";"
	}
];
