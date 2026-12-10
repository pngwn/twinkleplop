export const test = [
	{
		"type": "keyword",
		"start": 0,
		"end": 4,
		"match": "ifeq"
	},
	{
		"type": "punctuation",
		"start": 5,
		"end": 6,
		"match": "("
	},
	{
		"type": "variable",
		"start": 6,
		"end": 10,
		"match": "$(A)"
	},
	{
		"type": "punctuation",
		"start": 10,
		"end": 11,
		"match": ","
	},
	{
		"type": "variable",
		"start": 12,
		"end": 13,
		"match": "B"
	},
	{
		"type": "operator",
		"start": 14,
		"end": 15,
		"match": "="
	},
	{
		"type": "keyword",
		"start": 18,
		"end": 23,
		"match": "ifneq"
	},
	{
		"type": "string",
		"start": 24,
		"end": 26,
		"match": "\"x"
	},
	{
		"type": "variable",
		"start": 27,
		"end": 28,
		"match": "C"
	},
	{
		"type": "operator",
		"start": 29,
		"end": 30,
		"match": "="
	},
	{
		"type": "keyword",
		"start": 33,
		"end": 38,
		"match": "ifdef"
	},
	{
		"type": "variable",
		"start": 39,
		"end": 40,
		"match": "D"
	},
	{
		"type": "operator",
		"start": 41,
		"end": 42,
		"match": "="
	}
];
