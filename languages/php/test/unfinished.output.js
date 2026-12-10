export const test = [
	{
		"type": "punctuation",
		"start": 0,
		"end": 1,
		"match": "<"
	},
	{
		"type": "tag_name",
		"start": 1,
		"end": 2,
		"match": "p"
	},
	{
		"type": "punctuation",
		"start": 2,
		"end": 3,
		"match": ">"
	},
	{
		"type": "punctuation",
		"start": 9,
		"end": 11,
		"match": "</"
	},
	{
		"type": "tag_name",
		"start": 11,
		"end": 12,
		"match": "p"
	},
	{
		"type": "punctuation",
		"start": 12,
		"end": 13,
		"match": ">"
	},
	{
		"type": "keyword",
		"start": 14,
		"end": 19,
		"match": "<?php"
	},
	{
		"type": "variable",
		"start": 20,
		"end": 22,
		"match": "$a"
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
		"end": 43,
		"match": "\"open string with "
	},
	{
		"type": "punctuation",
		"start": 43,
		"end": 44,
		"match": "{"
	},
	{
		"type": "variable",
		"start": 44,
		"end": 46,
		"match": "$b"
	},
	{
		"type": "comment",
		"start": 47,
		"end": 100,
		"match": "/* open comment\n$c = <<<EOT\n  heredoc without an end\n"
	}
];
