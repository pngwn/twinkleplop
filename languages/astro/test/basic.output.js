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
		"end": 186,
		"match": "\nimport Layout from \"../layouts/Layout.astro\";\nimport { Card } from \"../components\";\nconst { title = \"Garden notes\" } = Astro.props;\nconst plants: string[] = [\"fern\", \"moss\", \"ivy\"];\n"
	},
	{
		"type": "front_matter_marker",
		"start": 186,
		"end": 189,
		"match": "---"
	},
	{
		"type": "doctype",
		"start": 191,
		"end": 206,
		"match": "<!doctype html>"
	},
	{
		"type": "punctuation",
		"start": 207,
		"end": 208,
		"match": "<"
	},
	{
		"type": "tag_name",
		"start": 208,
		"end": 214,
		"match": "Layout"
	},
	{
		"type": "attr_name",
		"start": 215,
		"end": 220,
		"match": "title"
	},
	{
		"type": "operator",
		"start": 220,
		"end": 221,
		"match": "="
	},
	{
		"type": "expression",
		"start": 221,
		"end": 222,
		"match": "{"
	},
	{
		"type": "raw_astro_expression",
		"start": 222,
		"end": 227,
		"match": "title"
	},
	{
		"type": "expression",
		"start": 227,
		"end": 228,
		"match": "}"
	},
	{
		"type": "punctuation",
		"start": 228,
		"end": 229,
		"match": ">"
	},
	{
		"type": "comment",
		"start": 232,
		"end": 260,
		"match": "<!-- a short list of plants "
	},
	{
		"type": "comment",
		"start": 260,
		"end": 263,
		"match": "-->"
	},
	{
		"type": "punctuation",
		"start": 266,
		"end": 267,
		"match": "<"
	},
	{
		"type": "tag_name",
		"start": 267,
		"end": 269,
		"match": "h1"
	},
	{
		"type": "attr_name",
		"start": 270,
		"end": 275,
		"match": "class"
	},
	{
		"type": "operator",
		"start": 275,
		"end": 276,
		"match": "="
	},
	{
		"type": "string",
		"start": 276,
		"end": 283,
		"match": "\"title\""
	},
	{
		"type": "punctuation",
		"start": 283,
		"end": 284,
		"match": ">"
	},
	{
		"type": "expression",
		"start": 284,
		"end": 285,
		"match": "{"
	},
	{
		"type": "raw_astro_expression",
		"start": 285,
		"end": 290,
		"match": "title"
	},
	{
		"type": "expression",
		"start": 290,
		"end": 291,
		"match": "}"
	},
	{
		"type": "punctuation",
		"start": 291,
		"end": 293,
		"match": "</"
	},
	{
		"type": "tag_name",
		"start": 293,
		"end": 295,
		"match": "h1"
	},
	{
		"type": "punctuation",
		"start": 295,
		"end": 296,
		"match": ">"
	},
	{
		"type": "punctuation",
		"start": 299,
		"end": 300,
		"match": "<"
	},
	{
		"type": "tag_name",
		"start": 300,
		"end": 304,
		"match": "Card"
	},
	{
		"type": "punctuation",
		"start": 304,
		"end": 305,
		"match": "."
	},
	{
		"type": "tag_name",
		"start": 305,
		"end": 311,
		"match": "Header"
	},
	{
		"type": "attr_name",
		"start": 312,
		"end": 316,
		"match": "size"
	},
	{
		"type": "operator",
		"start": 316,
		"end": 317,
		"match": "="
	},
	{
		"type": "string",
		"start": 317,
		"end": 324,
		"match": "\"large\""
	},
	{
		"type": "punctuation",
		"start": 325,
		"end": 327,
		"match": "/>"
	},
	{
		"type": "punctuation",
		"start": 330,
		"end": 331,
		"match": "<"
	},
	{
		"type": "tag_name",
		"start": 331,
		"end": 332,
		"match": "p"
	},
	{
		"type": "punctuation",
		"start": 332,
		"end": 333,
		"match": ">"
	},
	{
		"type": "expression",
		"start": 341,
		"end": 342,
		"match": "{"
	},
	{
		"type": "raw_astro_expression",
		"start": 342,
		"end": 355,
		"match": "plants.length"
	},
	{
		"type": "expression",
		"start": 355,
		"end": 356,
		"match": "}"
	},
	{
		"type": "punctuation",
		"start": 376,
		"end": 378,
		"match": "</"
	},
	{
		"type": "tag_name",
		"start": 378,
		"end": 379,
		"match": "p"
	},
	{
		"type": "punctuation",
		"start": 379,
		"end": 380,
		"match": ">"
	},
	{
		"type": "punctuation",
		"start": 381,
		"end": 383,
		"match": "</"
	},
	{
		"type": "tag_name",
		"start": 383,
		"end": 389,
		"match": "Layout"
	},
	{
		"type": "punctuation",
		"start": 389,
		"end": 390,
		"match": ">"
	}
];
