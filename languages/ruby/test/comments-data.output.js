export const test = [
	{
		"type": "comment",
		"start": 0,
		"end": 39,
		"match": "# a comment with \"quotes\" and #{braces}"
	},
	{
		"type": "identifier",
		"start": 40,
		"end": 45,
		"match": "value"
	},
	{
		"type": "operator",
		"start": 46,
		"end": 47,
		"match": "="
	},
	{
		"type": "number",
		"start": 48,
		"end": 49,
		"match": "1"
	},
	{
		"type": "comment",
		"start": 50,
		"end": 68,
		"match": "# trailing comment"
	},
	{
		"type": "comment",
		"start": 70,
		"end": 106,
		"match": "=begin\nblock comment\n  def not_code\n"
	},
	{
		"type": "comment",
		"start": 106,
		"end": 111,
		"match": "=end\n"
	},
	{
		"type": "comment",
		"start": 112,
		"end": 152,
		"match": "=begin with words after\nstill a comment\n"
	},
	{
		"type": "comment",
		"start": 152,
		"end": 171,
		"match": "=end trailing words"
	},
	{
		"type": "identifier",
		"start": 172,
		"end": 177,
		"match": "after"
	},
	{
		"type": "operator",
		"start": 178,
		"end": 179,
		"match": "="
	},
	{
		"type": "number",
		"start": 180,
		"end": 181,
		"match": "2"
	},
	{
		"type": "identifier",
		"start": 182,
		"end": 186,
		"match": "puts"
	},
	{
		"type": "constant",
		"start": 187,
		"end": 191,
		"match": "DATA"
	},
	{
		"type": "punctuation",
		"start": 191,
		"end": 192,
		"match": "."
	},
	{
		"type": "identifier",
		"start": 192,
		"end": 196,
		"match": "read"
	},
	{
		"type": "keyword",
		"start": 198,
		"end": 205,
		"match": "__END__"
	},
	{
		"type": "comment",
		"start": 205,
		"end": 246,
		"match": "\nraw data, not code: def class \"unclosed\n"
	}
];
