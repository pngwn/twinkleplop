export const test = [
	{
		"type": "keyword",
		"start": 0,
		"end": 5,
		"match": "class"
	},
	{
		"type": "class_name",
		"start": 6,
		"end": 7,
		"match": "A"
	},
	{
		"type": "punctuation",
		"start": 8,
		"end": 9,
		"match": "{"
	},
	{
		"type": "comment",
		"start": 14,
		"end": 18,
		"match": "/** "
	},
	{
		"type": "keyword",
		"start": 18,
		"end": 24,
		"match": "@param"
	},
	{
		"type": "comment",
		"start": 24,
		"end": 25,
		"match": " "
	},
	{
		"type": "parameter",
		"start": 25,
		"end": 26,
		"match": "x"
	},
	{
		"type": "comment",
		"start": 26,
		"end": 59,
		"match": " never closed\n    int after = 1;\n"
	}
];
