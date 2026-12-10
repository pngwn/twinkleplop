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
		"end": 11,
		"match": "numbers"
	},
	{
		"type": "operator",
		"start": 12,
		"end": 13,
		"match": "="
	},
	{
		"type": "punctuation",
		"start": 14,
		"end": 15,
		"match": "["
	},
	{
		"type": "number",
		"start": 15,
		"end": 16,
		"match": "0"
	},
	{
		"type": "punctuation",
		"start": 16,
		"end": 17,
		"match": ","
	},
	{
		"type": "number",
		"start": 18,
		"end": 20,
		"match": "42"
	},
	{
		"type": "punctuation",
		"start": 20,
		"end": 21,
		"match": ","
	},
	{
		"type": "number",
		"start": 22,
		"end": 31,
		"match": "1_000_000"
	},
	{
		"type": "punctuation",
		"start": 31,
		"end": 32,
		"match": ","
	},
	{
		"type": "operator",
		"start": 33,
		"end": 34,
		"match": "-"
	},
	{
		"type": "number",
		"start": 34,
		"end": 35,
		"match": "7"
	},
	{
		"type": "punctuation",
		"start": 35,
		"end": 36,
		"match": ","
	},
	{
		"type": "number",
		"start": 37,
		"end": 41,
		"match": "3.14"
	},
	{
		"type": "punctuation",
		"start": 41,
		"end": 42,
		"match": ","
	},
	{
		"type": "number",
		"start": 43,
		"end": 47,
		"match": "1e10"
	},
	{
		"type": "punctuation",
		"start": 47,
		"end": 48,
		"match": ","
	},
	{
		"type": "number",
		"start": 49,
		"end": 55,
		"match": "2.5E-3"
	},
	{
		"type": "punctuation",
		"start": 55,
		"end": 56,
		"match": ","
	},
	{
		"type": "number",
		"start": 57,
		"end": 64,
		"match": "1_0.0_1"
	},
	{
		"type": "punctuation",
		"start": 64,
		"end": 65,
		"match": "]"
	},
	{
		"type": "keyword",
		"start": 66,
		"end": 69,
		"match": "let"
	},
	{
		"type": "identifier",
		"start": 70,
		"end": 73,
		"match": "hex"
	},
	{
		"type": "operator",
		"start": 74,
		"end": 75,
		"match": "="
	},
	{
		"type": "punctuation",
		"start": 76,
		"end": 77,
		"match": "["
	},
	{
		"type": "number",
		"start": 77,
		"end": 81,
		"match": "0xFF"
	},
	{
		"type": "punctuation",
		"start": 81,
		"end": 82,
		"match": ","
	},
	{
		"type": "number",
		"start": 83,
		"end": 88,
		"match": "0x1p3"
	},
	{
		"type": "punctuation",
		"start": 88,
		"end": 89,
		"match": ","
	},
	{
		"type": "number",
		"start": 90,
		"end": 98,
		"match": "0x1.8p-2"
	},
	{
		"type": "punctuation",
		"start": 98,
		"end": 99,
		"match": ","
	},
	{
		"type": "number",
		"start": 100,
		"end": 111,
		"match": "0xdead_BEEF"
	},
	{
		"type": "punctuation",
		"start": 111,
		"end": 112,
		"match": ","
	},
	{
		"type": "number",
		"start": 113,
		"end": 117,
		"match": "0xFF"
	},
	{
		"type": "punctuation",
		"start": 117,
		"end": 118,
		"match": "."
	},
	{
		"type": "identifier",
		"start": 118,
		"end": 129,
		"match": "description"
	},
	{
		"type": "punctuation",
		"start": 129,
		"end": 130,
		"match": "]"
	},
	{
		"type": "keyword",
		"start": 131,
		"end": 134,
		"match": "let"
	},
	{
		"type": "identifier",
		"start": 135,
		"end": 140,
		"match": "other"
	},
	{
		"type": "operator",
		"start": 141,
		"end": 142,
		"match": "="
	},
	{
		"type": "punctuation",
		"start": 143,
		"end": 144,
		"match": "["
	},
	{
		"type": "number",
		"start": 144,
		"end": 148,
		"match": "0o17"
	},
	{
		"type": "punctuation",
		"start": 148,
		"end": 149,
		"match": ","
	},
	{
		"type": "number",
		"start": 150,
		"end": 161,
		"match": "0b1010_0101"
	},
	{
		"type": "punctuation",
		"start": 161,
		"end": 162,
		"match": ","
	},
	{
		"type": "number",
		"start": 163,
		"end": 164,
		"match": "1"
	},
	{
		"type": "punctuation",
		"start": 164,
		"end": 165,
		"match": "."
	},
	{
		"type": "identifier",
		"start": 165,
		"end": 176,
		"match": "description"
	},
	{
		"type": "punctuation",
		"start": 176,
		"end": 177,
		"match": ","
	},
	{
		"type": "number",
		"start": 178,
		"end": 179,
		"match": "1"
	},
	{
		"type": "operator",
		"start": 179,
		"end": 182,
		"match": "..<"
	},
	{
		"type": "number",
		"start": 182,
		"end": 183,
		"match": "2"
	},
	{
		"type": "punctuation",
		"start": 183,
		"end": 184,
		"match": ","
	},
	{
		"type": "number",
		"start": 185,
		"end": 186,
		"match": "0"
	},
	{
		"type": "operator",
		"start": 186,
		"end": 189,
		"match": "..."
	},
	{
		"type": "number",
		"start": 189,
		"end": 190,
		"match": "9"
	},
	{
		"type": "punctuation",
		"start": 190,
		"end": 191,
		"match": "]"
	},
	{
		"type": "keyword",
		"start": 192,
		"end": 195,
		"match": "let"
	},
	{
		"type": "identifier",
		"start": 196,
		"end": 201,
		"match": "tuple"
	},
	{
		"type": "operator",
		"start": 202,
		"end": 203,
		"match": "="
	},
	{
		"type": "identifier",
		"start": 204,
		"end": 208,
		"match": "pair"
	},
	{
		"type": "punctuation",
		"start": 208,
		"end": 209,
		"match": "."
	},
	{
		"type": "number",
		"start": 209,
		"end": 210,
		"match": "0"
	},
	{
		"type": "operator",
		"start": 211,
		"end": 212,
		"match": "+"
	},
	{
		"type": "identifier",
		"start": 213,
		"end": 217,
		"match": "pair"
	},
	{
		"type": "punctuation",
		"start": 217,
		"end": 218,
		"match": "."
	},
	{
		"type": "number",
		"start": 218,
		"end": 219,
		"match": "1"
	},
	{
		"type": "punctuation",
		"start": 219,
		"end": 220,
		"match": "."
	},
	{
		"type": "number",
		"start": 220,
		"end": 221,
		"match": "0"
	}
];
