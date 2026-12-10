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
		"end": 9,
		"match": "template"
	},
	{
		"type": "punctuation",
		"start": 9,
		"end": 10,
		"match": ">"
	},
	{
		"type": "punctuation",
		"start": 13,
		"end": 14,
		"match": "<"
	},
	{
		"type": "tag_name",
		"start": 14,
		"end": 21,
		"match": "section"
	},
	{
		"type": "attr_name",
		"start": 22,
		"end": 27,
		"match": "class"
	},
	{
		"type": "operator",
		"start": 27,
		"end": 28,
		"match": "="
	},
	{
		"type": "string",
		"start": 28,
		"end": 37,
		"match": "\"counter\""
	},
	{
		"type": "punctuation",
		"start": 37,
		"end": 38,
		"match": ">"
	},
	{
		"type": "punctuation",
		"start": 43,
		"end": 44,
		"match": "<"
	},
	{
		"type": "tag_name",
		"start": 44,
		"end": 46,
		"match": "h1"
	},
	{
		"type": "punctuation",
		"start": 46,
		"end": 47,
		"match": ">"
	},
	{
		"type": "expression",
		"start": 47,
		"end": 49,
		"match": "{{"
	},
	{
		"type": "raw_vue_expression",
		"start": 49,
		"end": 56,
		"match": " title "
	},
	{
		"type": "expression",
		"start": 56,
		"end": 58,
		"match": "}}"
	},
	{
		"type": "punctuation",
		"start": 58,
		"end": 60,
		"match": "</"
	},
	{
		"type": "tag_name",
		"start": 60,
		"end": 62,
		"match": "h1"
	},
	{
		"type": "punctuation",
		"start": 62,
		"end": 63,
		"match": ">"
	},
	{
		"type": "punctuation",
		"start": 68,
		"end": 69,
		"match": "<"
	},
	{
		"type": "tag_name",
		"start": 69,
		"end": 75,
		"match": "button"
	},
	{
		"type": "attr_name",
		"start": 76,
		"end": 80,
		"match": "type"
	},
	{
		"type": "operator",
		"start": 80,
		"end": 81,
		"match": "="
	},
	{
		"type": "string",
		"start": 81,
		"end": 89,
		"match": "\"button\""
	},
	{
		"type": "punctuation",
		"start": 90,
		"end": 91,
		"match": "@"
	},
	{
		"type": "attr_name",
		"start": 91,
		"end": 96,
		"match": "click"
	},
	{
		"type": "operator",
		"start": 96,
		"end": 97,
		"match": "="
	},
	{
		"type": "string",
		"start": 97,
		"end": 98,
		"match": "\""
	},
	{
		"type": "raw_vue_expression",
		"start": 98,
		"end": 105,
		"match": "count++"
	},
	{
		"type": "string",
		"start": 105,
		"end": 106,
		"match": "\""
	},
	{
		"type": "punctuation",
		"start": 106,
		"end": 107,
		"match": ">"
	},
	{
		"type": "expression",
		"start": 115,
		"end": 117,
		"match": "{{"
	},
	{
		"type": "raw_vue_expression",
		"start": 117,
		"end": 124,
		"match": " count "
	},
	{
		"type": "expression",
		"start": 124,
		"end": 126,
		"match": "}}"
	},
	{
		"type": "punctuation",
		"start": 132,
		"end": 134,
		"match": "</"
	},
	{
		"type": "tag_name",
		"start": 134,
		"end": 140,
		"match": "button"
	},
	{
		"type": "punctuation",
		"start": 140,
		"end": 141,
		"match": ">"
	},
	{
		"type": "punctuation",
		"start": 144,
		"end": 146,
		"match": "</"
	},
	{
		"type": "tag_name",
		"start": 146,
		"end": 153,
		"match": "section"
	},
	{
		"type": "punctuation",
		"start": 153,
		"end": 154,
		"match": ">"
	},
	{
		"type": "punctuation",
		"start": 155,
		"end": 157,
		"match": "</"
	},
	{
		"type": "tag_name",
		"start": 157,
		"end": 165,
		"match": "template"
	},
	{
		"type": "punctuation",
		"start": 165,
		"end": 166,
		"match": ">"
	},
	{
		"type": "punctuation",
		"start": 168,
		"end": 169,
		"match": "<"
	},
	{
		"type": "tag_name",
		"start": 169,
		"end": 175,
		"match": "script"
	},
	{
		"type": "attr_name",
		"start": 176,
		"end": 181,
		"match": "setup"
	},
	{
		"type": "attr_name",
		"start": 182,
		"end": 186,
		"match": "lang"
	},
	{
		"type": "operator",
		"start": 186,
		"end": 187,
		"match": "="
	},
	{
		"type": "string",
		"start": 187,
		"end": 191,
		"match": "\"ts\""
	},
	{
		"type": "punctuation",
		"start": 191,
		"end": 192,
		"match": ">"
	},
	{
		"type": "raw_script",
		"start": 192,
		"end": 277,
		"match": "\nimport { ref } from \"vue\";\n\ndefineProps<{ title: string }>();\nconst count = ref(0);\n"
	},
	{
		"type": "punctuation",
		"start": 277,
		"end": 279,
		"match": "</"
	},
	{
		"type": "tag_name",
		"start": 279,
		"end": 285,
		"match": "script"
	},
	{
		"type": "punctuation",
		"start": 285,
		"end": 286,
		"match": ">"
	},
	{
		"type": "punctuation",
		"start": 288,
		"end": 289,
		"match": "<"
	},
	{
		"type": "tag_name",
		"start": 289,
		"end": 294,
		"match": "style"
	},
	{
		"type": "attr_name",
		"start": 295,
		"end": 301,
		"match": "scoped"
	},
	{
		"type": "punctuation",
		"start": 301,
		"end": 302,
		"match": ">"
	},
	{
		"type": "raw_style",
		"start": 302,
		"end": 348,
		"match": "\n.counter {\n  display: grid;\n  gap: 0.5rem;\n}\n"
	},
	{
		"type": "punctuation",
		"start": 348,
		"end": 350,
		"match": "</"
	},
	{
		"type": "tag_name",
		"start": 350,
		"end": 355,
		"match": "style"
	},
	{
		"type": "punctuation",
		"start": 355,
		"end": 356,
		"match": ">"
	}
];
