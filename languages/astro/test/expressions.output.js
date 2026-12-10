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
		"end": 89,
		"match": "\nconst items = [{ id: 1, name: \"Pear\" }, { id: 2, name: \"Plum\" }];\nconst open = true;\n"
	},
	{
		"type": "front_matter_marker",
		"start": 89,
		"end": 92,
		"match": "---"
	},
	{
		"type": "punctuation",
		"start": 93,
		"end": 94,
		"match": "<"
	},
	{
		"type": "tag_name",
		"start": 94,
		"end": 96,
		"match": "ul"
	},
	{
		"type": "punctuation",
		"start": 96,
		"end": 97,
		"match": ">"
	},
	{
		"type": "expression",
		"start": 100,
		"end": 101,
		"match": "{"
	},
	{
		"type": "raw_astro_expression",
		"start": 101,
		"end": 121,
		"match": "items.map((item) => "
	},
	{
		"type": "punctuation",
		"start": 121,
		"end": 122,
		"match": "<"
	},
	{
		"type": "tag_name",
		"start": 122,
		"end": 124,
		"match": "li"
	},
	{
		"type": "attr_name",
		"start": 125,
		"end": 132,
		"match": "data-id"
	},
	{
		"type": "operator",
		"start": 132,
		"end": 133,
		"match": "="
	},
	{
		"type": "expression",
		"start": 133,
		"end": 134,
		"match": "{"
	},
	{
		"type": "raw_astro_expression",
		"start": 134,
		"end": 141,
		"match": "item.id"
	},
	{
		"type": "expression",
		"start": 141,
		"end": 142,
		"match": "}"
	},
	{
		"type": "punctuation",
		"start": 142,
		"end": 143,
		"match": ">"
	},
	{
		"type": "expression",
		"start": 143,
		"end": 144,
		"match": "{"
	},
	{
		"type": "raw_astro_expression",
		"start": 144,
		"end": 153,
		"match": "item.name"
	},
	{
		"type": "expression",
		"start": 153,
		"end": 154,
		"match": "}"
	},
	{
		"type": "punctuation",
		"start": 154,
		"end": 156,
		"match": "</"
	},
	{
		"type": "tag_name",
		"start": 156,
		"end": 158,
		"match": "li"
	},
	{
		"type": "punctuation",
		"start": 158,
		"end": 159,
		"match": ">"
	},
	{
		"type": "raw_astro_expression",
		"start": 159,
		"end": 160,
		"match": ")"
	},
	{
		"type": "expression",
		"start": 160,
		"end": 161,
		"match": "}"
	},
	{
		"type": "punctuation",
		"start": 162,
		"end": 164,
		"match": "</"
	},
	{
		"type": "tag_name",
		"start": 164,
		"end": 166,
		"match": "ul"
	},
	{
		"type": "punctuation",
		"start": 166,
		"end": 167,
		"match": ">"
	},
	{
		"type": "expression",
		"start": 168,
		"end": 169,
		"match": "{"
	},
	{
		"type": "raw_astro_expression",
		"start": 169,
		"end": 176,
		"match": "open ? "
	},
	{
		"type": "punctuation",
		"start": 176,
		"end": 177,
		"match": "<"
	},
	{
		"type": "tag_name",
		"start": 177,
		"end": 178,
		"match": "p"
	},
	{
		"type": "punctuation",
		"start": 178,
		"end": 179,
		"match": ">"
	},
	{
		"type": "punctuation",
		"start": 183,
		"end": 185,
		"match": "</"
	},
	{
		"type": "tag_name",
		"start": 185,
		"end": 186,
		"match": "p"
	},
	{
		"type": "punctuation",
		"start": 186,
		"end": 187,
		"match": ">"
	},
	{
		"type": "raw_astro_expression",
		"start": 187,
		"end": 190,
		"match": " : "
	},
	{
		"type": "punctuation",
		"start": 190,
		"end": 191,
		"match": "<"
	},
	{
		"type": "tag_name",
		"start": 191,
		"end": 192,
		"match": "p"
	},
	{
		"type": "punctuation",
		"start": 192,
		"end": 193,
		"match": ">"
	},
	{
		"type": "punctuation",
		"start": 199,
		"end": 201,
		"match": "</"
	},
	{
		"type": "tag_name",
		"start": 201,
		"end": 202,
		"match": "p"
	},
	{
		"type": "punctuation",
		"start": 202,
		"end": 203,
		"match": ">"
	},
	{
		"type": "expression",
		"start": 203,
		"end": 204,
		"match": "}"
	},
	{
		"type": "expression",
		"start": 205,
		"end": 206,
		"match": "{"
	},
	{
		"type": "raw_astro_expression",
		"start": 206,
		"end": 218,
		"match": "open && (\n  "
	},
	{
		"type": "punctuation",
		"start": 218,
		"end": 220,
		"match": "<>"
	},
	{
		"type": "punctuation",
		"start": 225,
		"end": 226,
		"match": "<"
	},
	{
		"type": "tag_name",
		"start": 226,
		"end": 230,
		"match": "span"
	},
	{
		"type": "punctuation",
		"start": 230,
		"end": 231,
		"match": ">"
	},
	{
		"type": "expression",
		"start": 231,
		"end": 232,
		"match": "{"
	},
	{
		"type": "raw_astro_expression",
		"start": 232,
		"end": 256,
		"match": "`Total: ${items.length}`"
	},
	{
		"type": "expression",
		"start": 256,
		"end": 257,
		"match": "}"
	},
	{
		"type": "punctuation",
		"start": 257,
		"end": 259,
		"match": "</"
	},
	{
		"type": "tag_name",
		"start": 259,
		"end": 263,
		"match": "span"
	},
	{
		"type": "punctuation",
		"start": 263,
		"end": 264,
		"match": ">"
	},
	{
		"type": "punctuation",
		"start": 269,
		"end": 270,
		"match": "<"
	},
	{
		"type": "tag_name",
		"start": 270,
		"end": 278,
		"match": "Fragment"
	},
	{
		"type": "attr_name",
		"start": 279,
		"end": 282,
		"match": "set"
	},
	{
		"type": "punctuation",
		"start": 282,
		"end": 283,
		"match": ":"
	},
	{
		"type": "attr_name",
		"start": 283,
		"end": 287,
		"match": "html"
	},
	{
		"type": "operator",
		"start": 287,
		"end": 288,
		"match": "="
	},
	{
		"type": "expression",
		"start": 288,
		"end": 289,
		"match": "{"
	},
	{
		"type": "raw_astro_expression",
		"start": 289,
		"end": 302,
		"match": "\"<b>bold</b>\""
	},
	{
		"type": "expression",
		"start": 302,
		"end": 303,
		"match": "}"
	},
	{
		"type": "punctuation",
		"start": 304,
		"end": 306,
		"match": "/>"
	},
	{
		"type": "punctuation",
		"start": 309,
		"end": 312,
		"match": "</>"
	},
	{
		"type": "raw_astro_expression",
		"start": 312,
		"end": 314,
		"match": "\n)"
	},
	{
		"type": "expression",
		"start": 314,
		"end": 315,
		"match": "}"
	},
	{
		"type": "expression",
		"start": 316,
		"end": 317,
		"match": "{"
	},
	{
		"type": "raw_astro_expression",
		"start": 317,
		"end": 337,
		"match": "items.length < 3 && "
	},
	{
		"type": "punctuation",
		"start": 337,
		"end": 338,
		"match": "<"
	},
	{
		"type": "tag_name",
		"start": 338,
		"end": 340,
		"match": "em"
	},
	{
		"type": "punctuation",
		"start": 340,
		"end": 341,
		"match": ">"
	},
	{
		"type": "punctuation",
		"start": 344,
		"end": 346,
		"match": "</"
	},
	{
		"type": "tag_name",
		"start": 346,
		"end": 348,
		"match": "em"
	},
	{
		"type": "punctuation",
		"start": 348,
		"end": 349,
		"match": ">"
	},
	{
		"type": "expression",
		"start": 349,
		"end": 350,
		"match": "}"
	},
	{
		"type": "expression",
		"start": 351,
		"end": 352,
		"match": "{"
	},
	{
		"type": "raw_astro_expression",
		"start": 352,
		"end": 382,
		"match": "/* a comment in an expression "
	},
	{
		"type": "raw_astro_expression",
		"start": 382,
		"end": 384,
		"match": "*/"
	},
	{
		"type": "expression",
		"start": 384,
		"end": 385,
		"match": "}"
	}
];
