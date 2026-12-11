export const test = [
	{
		"type": "keyword",
		"start": 0,
		"end": 20,
		"match": "content_by_lua_block"
	},
	{
		"type": "punctuation",
		"start": 21,
		"end": 22,
		"match": "{"
	},
	{
		"type": "raw_lua",
		"start": 22,
		"end": 72,
		"match": "\n    local t = { 1, 2\n    ngx.say(\"x\")\nlisten 80;\n"
	}
];
