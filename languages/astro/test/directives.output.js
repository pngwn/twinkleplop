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
		"end": 123,
		"match": "\nimport Counter from \"../components/Counter.tsx\";\nconst props = { start: 3 };\nconst color = \"teal\";\nconst name = \"box\";\n"
	},
	{
		"type": "front_matter_marker",
		"start": 123,
		"end": 126,
		"match": "---"
	},
	{
		"type": "punctuation",
		"start": 127,
		"end": 128,
		"match": "<"
	},
	{
		"type": "tag_name",
		"start": 128,
		"end": 135,
		"match": "Counter"
	},
	{
		"type": "attr_name",
		"start": 136,
		"end": 142,
		"match": "client"
	},
	{
		"type": "punctuation",
		"start": 142,
		"end": 143,
		"match": ":"
	},
	{
		"type": "attr_name",
		"start": 143,
		"end": 147,
		"match": "load"
	},
	{
		"type": "expression",
		"start": 148,
		"end": 149,
		"match": "{"
	},
	{
		"type": "raw_astro_expression",
		"start": 149,
		"end": 157,
		"match": "...props"
	},
	{
		"type": "expression",
		"start": 157,
		"end": 158,
		"match": "}"
	},
	{
		"type": "punctuation",
		"start": 159,
		"end": 161,
		"match": "/>"
	},
	{
		"type": "punctuation",
		"start": 162,
		"end": 163,
		"match": "<"
	},
	{
		"type": "tag_name",
		"start": 163,
		"end": 170,
		"match": "Counter"
	},
	{
		"type": "attr_name",
		"start": 171,
		"end": 177,
		"match": "client"
	},
	{
		"type": "punctuation",
		"start": 177,
		"end": 178,
		"match": ":"
	},
	{
		"type": "attr_name",
		"start": 178,
		"end": 185,
		"match": "visible"
	},
	{
		"type": "attr_name",
		"start": 186,
		"end": 191,
		"match": "start"
	},
	{
		"type": "operator",
		"start": 191,
		"end": 192,
		"match": "="
	},
	{
		"type": "expression",
		"start": 192,
		"end": 193,
		"match": "{"
	},
	{
		"type": "raw_astro_expression",
		"start": 193,
		"end": 194,
		"match": "1"
	},
	{
		"type": "expression",
		"start": 194,
		"end": 195,
		"match": "}"
	},
	{
		"type": "punctuation",
		"start": 196,
		"end": 198,
		"match": "/>"
	},
	{
		"type": "punctuation",
		"start": 199,
		"end": 200,
		"match": "<"
	},
	{
		"type": "tag_name",
		"start": 200,
		"end": 207,
		"match": "Counter"
	},
	{
		"type": "attr_name",
		"start": 208,
		"end": 214,
		"match": "client"
	},
	{
		"type": "punctuation",
		"start": 214,
		"end": 215,
		"match": ":"
	},
	{
		"type": "attr_name",
		"start": 215,
		"end": 220,
		"match": "media"
	},
	{
		"type": "operator",
		"start": 220,
		"end": 221,
		"match": "="
	},
	{
		"type": "string",
		"start": 221,
		"end": 240,
		"match": "\"(max-width: 40em)\""
	},
	{
		"type": "punctuation",
		"start": 241,
		"end": 243,
		"match": "/>"
	},
	{
		"type": "punctuation",
		"start": 244,
		"end": 245,
		"match": "<"
	},
	{
		"type": "tag_name",
		"start": 245,
		"end": 248,
		"match": "div"
	},
	{
		"type": "attr_name",
		"start": 249,
		"end": 254,
		"match": "class"
	},
	{
		"type": "punctuation",
		"start": 254,
		"end": 255,
		"match": ":"
	},
	{
		"type": "attr_name",
		"start": 255,
		"end": 259,
		"match": "list"
	},
	{
		"type": "operator",
		"start": 259,
		"end": 260,
		"match": "="
	},
	{
		"type": "expression",
		"start": 260,
		"end": 261,
		"match": "{"
	},
	{
		"type": "raw_astro_expression",
		"start": 261,
		"end": 287,
		"match": "[\"card\", { active: true }]"
	},
	{
		"type": "expression",
		"start": 287,
		"end": 288,
		"match": "}"
	},
	{
		"type": "expression",
		"start": 289,
		"end": 290,
		"match": "{"
	},
	{
		"type": "raw_astro_expression",
		"start": 290,
		"end": 294,
		"match": "name"
	},
	{
		"type": "expression",
		"start": 294,
		"end": 295,
		"match": "}"
	},
	{
		"type": "punctuation",
		"start": 295,
		"end": 296,
		"match": ">"
	},
	{
		"type": "punctuation",
		"start": 296,
		"end": 298,
		"match": "</"
	},
	{
		"type": "tag_name",
		"start": 298,
		"end": 301,
		"match": "div"
	},
	{
		"type": "punctuation",
		"start": 301,
		"end": 302,
		"match": ">"
	},
	{
		"type": "punctuation",
		"start": 303,
		"end": 304,
		"match": "<"
	},
	{
		"type": "tag_name",
		"start": 304,
		"end": 305,
		"match": "a"
	},
	{
		"type": "attr_name",
		"start": 306,
		"end": 310,
		"match": "href"
	},
	{
		"type": "operator",
		"start": 310,
		"end": 311,
		"match": "="
	},
	{
		"type": "string",
		"start": 311,
		"end": 326,
		"match": "`/tags/${name}`"
	},
	{
		"type": "attr_name",
		"start": 327,
		"end": 332,
		"match": "title"
	},
	{
		"type": "operator",
		"start": 332,
		"end": 333,
		"match": "="
	},
	{
		"type": "string",
		"start": 333,
		"end": 341,
		"match": "'single'"
	},
	{
		"type": "attr_name",
		"start": 342,
		"end": 348,
		"match": "data-x"
	},
	{
		"type": "operator",
		"start": 348,
		"end": 349,
		"match": "="
	},
	{
		"type": "string",
		"start": 349,
		"end": 353,
		"match": "bare"
	},
	{
		"type": "punctuation",
		"start": 353,
		"end": 354,
		"match": ">"
	},
	{
		"type": "punctuation",
		"start": 358,
		"end": 360,
		"match": "</"
	},
	{
		"type": "tag_name",
		"start": 360,
		"end": 361,
		"match": "a"
	},
	{
		"type": "punctuation",
		"start": 361,
		"end": 362,
		"match": ">"
	},
	{
		"type": "punctuation",
		"start": 363,
		"end": 364,
		"match": "<"
	},
	{
		"type": "tag_name",
		"start": 364,
		"end": 369,
		"match": "style"
	},
	{
		"type": "attr_name",
		"start": 370,
		"end": 376,
		"match": "define"
	},
	{
		"type": "punctuation",
		"start": 376,
		"end": 377,
		"match": ":"
	},
	{
		"type": "attr_name",
		"start": 377,
		"end": 381,
		"match": "vars"
	},
	{
		"type": "operator",
		"start": 381,
		"end": 382,
		"match": "="
	},
	{
		"type": "expression",
		"start": 382,
		"end": 383,
		"match": "{"
	},
	{
		"type": "raw_astro_expression",
		"start": 383,
		"end": 392,
		"match": "{ color }"
	},
	{
		"type": "expression",
		"start": 392,
		"end": 393,
		"match": "}"
	},
	{
		"type": "punctuation",
		"start": 393,
		"end": 394,
		"match": ">"
	},
	{
		"type": "raw_style",
		"start": 394,
		"end": 428,
		"match": "\n  .card { color: var(--color); }\n"
	},
	{
		"type": "punctuation",
		"start": 428,
		"end": 430,
		"match": "</"
	},
	{
		"type": "tag_name",
		"start": 430,
		"end": 435,
		"match": "style"
	},
	{
		"type": "punctuation",
		"start": 435,
		"end": 436,
		"match": ">"
	}
];
