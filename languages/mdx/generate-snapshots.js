import fs from "node:fs";
import path from "node:path";
import { tokenize } from "./dist/index.js";

const test_dir = path.join(import.meta.dirname, "test");
const read = tokenize();
const targets = process.argv.slice(2);

for (const file of fs.readdirSync(test_dir).filter((f) => f.endsWith(".mdx"))) {
  const name = file.replace(".mdx", "");
  if (targets.length > 0 && !targets.includes(name)) continue;
  const input = fs.readFileSync(path.join(test_dir, file), "utf-8");
  const result = read(input);
  const tokens = [];
  for (let i = 0; i < result.tokens.length; i += 3) {
    const start = result.tokens[i + 1];
    const end = result.tokens[i + 2];
    tokens.push({
      type: result.token_types[result.tokens[i]],
      start,
      end,
      match: input.slice(start, end),
    });
  }
  const output = `export const test = ${JSON.stringify(tokens, null, "\t")};\n`;
  fs.writeFileSync(path.join(test_dir, `${name}.output.js`), output);
  console.log(`Generated ${name}.output.js (${tokens.length} tokens)`);
}
