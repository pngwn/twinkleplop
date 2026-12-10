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
		"end": 15,
		"match": "$\"open "
	},
	{
		"type": "punctuation",
		"start": 15,
		"end": 16,
		"match": "{"
	},
	{
		"type": "identifier",
		"start": 16,
		"end": 20,
		"match": "name"
	},
	{
		"type": "punctuation",
		"start": 20,
		"end": 21,
		"match": "."
	},
	{
		"type": "identifier",
		"start": 21,
		"end": 24,
		"match": "Len"
	},
	{
		"type": "keyword",
		"start": 25,
		"end": 28,
		"match": "int"
	},
	{
		"type": "identifier",
		"start": 29,
		"end": 33,
		"match": "next"
	},
	{
		"type": "operator",
		"start": 34,
		"end": 35,
		"match": "="
	},
	{
		"type": "number",
		"start": 36,
		"end": 37,
		"match": "1"
	},
	{
		"type": "punctuation",
		"start": 37,
		"end": 38,
		"match": ";"
	}
];
