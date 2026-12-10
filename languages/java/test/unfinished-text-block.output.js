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
		"type": "class_name",
		"start": 14,
		"end": 20,
		"match": "String"
	},
	{
		"type": "identifier",
		"start": 21,
		"end": 22,
		"match": "s"
	},
	{
		"type": "operator",
		"start": 23,
		"end": 24,
		"match": "="
	},
	{
		"type": "string",
		"start": 25,
		"end": 68,
		"match": "\"\"\"\n        never closed\n    void m() {}\n}\n"
	}
];
