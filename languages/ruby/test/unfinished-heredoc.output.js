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
		"end": 11,
		"match": "body"
	},
	{
		"type": "operator",
		"start": 12,
		"end": 13,
		"match": "="
	},
	{
		"type": "string",
		"start": 14,
		"end": 21,
		"match": "<<~TEXT"
	},
	{
		"type": "string",
		"start": 22,
		"end": 35,
		"match": "  never ends\n"
	}
];
