export const test = [
	{
		"type": "front_matter_marker",
		"start": 0,
		"end": 3,
		"match": "---"
	},
	{
		"type": "raw_front_matter",
		"start": 3,
		"end": 30,
		"match": "\nconst a = `half ${done}`;\n"
	},
	{
		"type": "front_matter_marker",
		"start": 30,
		"end": 33,
		"match": "---"
	},
	{
		"type": "punctuation",
		"start": 34,
		"end": 35,
		"match": "<"
	},
	{
		"type": "tag_name",
		"start": 35,
		"end": 36,
		"match": "p"
	},
	{
		"type": "attr_name",
		"start": 37,
		"end": 42,
		"match": "title"
	},
	{
		"type": "operator",
		"start": 42,
		"end": 43,
		"match": "="
	},
	{
		"type": "string",
		"start": 43,
		"end": 48,
		"match": "\"open"
	}
];
