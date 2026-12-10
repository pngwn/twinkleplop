export const test = [
	{
		"type": "keyword",
		"start": 0,
		"end": 3,
		"match": "let"
	},
	{
		"type": "identifier",
		"start": 4,
		"end": 5,
		"match": "a"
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
		"end": 27,
		"match": "\"\"\"\n  never closed "
	},
	{
		"type": "punctuation",
		"start": 27,
		"end": 29,
		"match": "\\("
	},
	{
		"type": "identifier",
		"start": 29,
		"end": 30,
		"match": "x"
	},
	{
		"type": "punctuation",
		"start": 30,
		"end": 31,
		"match": ")"
	},
	{
		"type": "string",
		"start": 31,
		"end": 42,
		"match": "\nlet b = 2\n"
	}
];
