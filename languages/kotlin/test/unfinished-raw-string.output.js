export const test = [
	{
		"type": "keyword",
		"start": 0,
		"end": 3,
		"match": "val"
	},
	{
		"type": "identifier",
		"start": 4,
		"end": 7,
		"match": "raw"
	},
	{
		"type": "operator",
		"start": 8,
		"end": 9,
		"match": "="
	},
	{
		"type": "string",
		"start": 10,
		"end": 21,
		"match": "\"\"\"\n  line "
	},
	{
		"type": "variable",
		"start": 21,
		"end": 26,
		"match": "$name"
	},
	{
		"type": "string",
		"start": 26,
		"end": 29,
		"match": "\n  "
	},
	{
		"type": "punctuation",
		"start": 29,
		"end": 31,
		"match": "${"
	},
	{
		"type": "identifier",
		"start": 31,
		"end": 35,
		"match": "size"
	}
];
