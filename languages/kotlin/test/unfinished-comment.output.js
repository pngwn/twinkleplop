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
		"type": "comment",
		"start": 10,
		"end": 19,
		"match": "/* outer "
	},
	{
		"type": "comment",
		"start": 19,
		"end": 28,
		"match": "/* inner "
	},
	{
		"type": "comment",
		"start": 28,
		"end": 41,
		"match": "*/\nval b = 2\n"
	}
];
