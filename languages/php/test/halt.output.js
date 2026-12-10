export const test = [
	{
		"type": "keyword",
		"start": 0,
		"end": 5,
		"match": "<?php"
	},
	{
		"type": "keyword",
		"start": 6,
		"end": 10,
		"match": "echo"
	},
	{
		"type": "string",
		"start": 11,
		"end": 22,
		"match": "\"installer\""
	},
	{
		"type": "punctuation",
		"start": 22,
		"end": 23,
		"match": ";"
	},
	{
		"type": "keyword",
		"start": 24,
		"end": 39,
		"match": "__halt_compiler"
	},
	{
		"type": "punctuation",
		"start": 39,
		"end": 42,
		"match": "();"
	}
];
