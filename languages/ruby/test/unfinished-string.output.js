export const test = [
	{
		"type": "identifier",
		"start": 0,
		"end": 2,
		"match": "ok"
	},
	{
		"type": "operator",
		"start": 3,
		"end": 4,
		"match": "="
	},
	{
		"type": "number",
		"start": 5,
		"end": 6,
		"match": "1"
	},
	{
		"type": "identifier",
		"start": 7,
		"end": 13,
		"match": "broken"
	},
	{
		"type": "operator",
		"start": 14,
		"end": 15,
		"match": "="
	},
	{
		"type": "string",
		"start": 16,
		"end": 30,
		"match": "\"never closed "
	},
	{
		"type": "punctuation",
		"start": 30,
		"end": 32,
		"match": "#{"
	},
	{
		"type": "identifier",
		"start": 32,
		"end": 36,
		"match": "name"
	}
];
