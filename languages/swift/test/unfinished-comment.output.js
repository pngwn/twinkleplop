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
		"type": "number",
		"start": 8,
		"end": 9,
		"match": "1"
	},
	{
		"type": "comment",
		"start": 10,
		"end": 19,
		"match": "/* never "
	},
	{
		"type": "comment",
		"start": 19,
		"end": 29,
		"match": "/* closed "
	},
	{
		"type": "comment",
		"start": 29,
		"end": 42,
		"match": "*/\nlet b = 2\n"
	}
];
