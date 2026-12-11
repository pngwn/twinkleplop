export const test = [
	{
		"type": "keyword",
		"start": 0,
		"end": 10,
		"match": "log_format"
	},
	{
		"type": "string",
		"start": 16,
		"end": 17,
		"match": "'"
	},
	{
		"type": "variable",
		"start": 17,
		"end": 29,
		"match": "$remote_addr"
	},
	{
		"type": "string",
		"start": 29,
		"end": 32,
		"match": " - "
	},
	{
		"type": "variable",
		"start": 32,
		"end": 44,
		"match": "$remote_user"
	},
	{
		"type": "string",
		"start": 44,
		"end": 46,
		"match": " ["
	},
	{
		"type": "variable",
		"start": 46,
		"end": 57,
		"match": "$time_local"
	},
	{
		"type": "string",
		"start": 57,
		"end": 60,
		"match": "] \""
	},
	{
		"type": "variable",
		"start": 60,
		"end": 68,
		"match": "$request"
	},
	{
		"type": "string",
		"start": 68,
		"end": 71,
		"match": "\" '"
	},
	{
		"type": "string",
		"start": 88,
		"end": 89,
		"match": "'"
	},
	{
		"type": "variable",
		"start": 89,
		"end": 96,
		"match": "$status"
	},
	{
		"type": "string",
		"start": 96,
		"end": 97,
		"match": " "
	},
	{
		"type": "variable",
		"start": 97,
		"end": 113,
		"match": "$body_bytes_sent"
	},
	{
		"type": "string",
		"start": 113,
		"end": 115,
		"match": " \""
	},
	{
		"type": "variable",
		"start": 115,
		"end": 128,
		"match": "$http_referer"
	},
	{
		"type": "string",
		"start": 128,
		"end": 130,
		"match": "\"'"
	},
	{
		"type": "punctuation",
		"start": 130,
		"end": 131,
		"match": ";"
	},
	{
		"type": "keyword",
		"start": 132,
		"end": 142,
		"match": "add_header"
	},
	{
		"type": "string",
		"start": 167,
		"end": 234,
		"match": "\"default-src 'self';\n    script-src 'self' https://cdn.example.com\""
	},
	{
		"type": "punctuation",
		"start": 234,
		"end": 235,
		"match": ";"
	},
	{
		"type": "keyword",
		"start": 236,
		"end": 246,
		"match": "add_header"
	},
	{
		"type": "string",
		"start": 254,
		"end": 258,
		"match": "\"tab"
	},
	{
		"type": "string_escape",
		"start": 258,
		"end": 260,
		"match": "\\t"
	},
	{
		"type": "string",
		"start": 260,
		"end": 265,
		"match": "here "
	},
	{
		"type": "string_escape",
		"start": 265,
		"end": 267,
		"match": "\\\""
	},
	{
		"type": "string",
		"start": 267,
		"end": 273,
		"match": "quoted"
	},
	{
		"type": "string_escape",
		"start": 273,
		"end": 275,
		"match": "\\\""
	},
	{
		"type": "string",
		"start": 275,
		"end": 276,
		"match": " "
	},
	{
		"type": "string_escape",
		"start": 276,
		"end": 278,
		"match": "\\\\"
	},
	{
		"type": "string",
		"start": 278,
		"end": 284,
		"match": " back\""
	},
	{
		"type": "punctuation",
		"start": 291,
		"end": 292,
		"match": ";"
	},
	{
		"type": "keyword",
		"start": 293,
		"end": 299,
		"match": "return"
	},
	{
		"type": "number",
		"start": 300,
		"end": 303,
		"match": "200"
	},
	{
		"type": "string",
		"start": 304,
		"end": 307,
		"match": "'it"
	},
	{
		"type": "string_escape",
		"start": 307,
		"end": 309,
		"match": "\\'"
	},
	{
		"type": "string",
		"start": 309,
		"end": 311,
		"match": "s "
	},
	{
		"type": "variable",
		"start": 311,
		"end": 318,
		"match": "${host}"
	},
	{
		"type": "string",
		"start": 318,
		"end": 319,
		"match": ":"
	},
	{
		"type": "variable",
		"start": 319,
		"end": 331,
		"match": "$server_port"
	},
	{
		"type": "string",
		"start": 331,
		"end": 332,
		"match": "/"
	},
	{
		"type": "variable",
		"start": 332,
		"end": 334,
		"match": "$1"
	},
	{
		"type": "string",
		"start": 334,
		"end": 335,
		"match": "'"
	},
	{
		"type": "punctuation",
		"start": 335,
		"end": 336,
		"match": ";"
	},
	{
		"type": "keyword",
		"start": 337,
		"end": 340,
		"match": "set"
	},
	{
		"type": "variable",
		"start": 341,
		"end": 343,
		"match": "$x"
	},
	{
		"type": "punctuation",
		"start": 354,
		"end": 355,
		"match": ";"
	},
	{
		"type": "keyword",
		"start": 356,
		"end": 359,
		"match": "set"
	},
	{
		"type": "variable",
		"start": 360,
		"end": 364,
		"match": "${y}"
	},
	{
		"type": "string",
		"start": 365,
		"end": 366,
		"match": "\""
	},
	{
		"type": "variable",
		"start": 366,
		"end": 370,
		"match": "${y}"
	},
	{
		"type": "string",
		"start": 370,
		"end": 372,
		"match": "z\""
	},
	{
		"type": "punctuation",
		"start": 372,
		"end": 373,
		"match": ";"
	},
	{
		"type": "keyword",
		"start": 374,
		"end": 390,
		"match": "proxy_set_header"
	},
	{
		"type": "variable",
		"start": 396,
		"end": 406,
		"match": "$http_host"
	},
	{
		"type": "punctuation",
		"start": 406,
		"end": 407,
		"match": ";"
	},
	{
		"type": "string",
		"start": 408,
		"end": 421,
		"match": "\"quoted_name\""
	},
	{
		"type": "punctuation",
		"start": 427,
		"end": 428,
		"match": ";"
	},
	{
		"type": "keyword",
		"start": 429,
		"end": 435,
		"match": "return"
	},
	{
		"type": "number",
		"start": 436,
		"end": 439,
		"match": "200"
	},
	{
		"type": "string",
		"start": 440,
		"end": 443,
		"match": "\"$\""
	},
	{
		"type": "punctuation",
		"start": 443,
		"end": 444,
		"match": ";"
	}
];
