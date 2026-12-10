export const test = [
	{
		"type": "keyword",
		"start": 0,
		"end": 3,
		"match": "int"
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
		"type": "number",
		"start": 8,
		"end": 9,
		"match": "1"
	},
	{
		"type": "punctuation",
		"start": 9,
		"end": 10,
		"match": ";"
	},
	{
		"type": "comment",
		"start": 11,
		"end": 38,
		"match": "/* never closed\nint b = 2;\n"
	}
];
