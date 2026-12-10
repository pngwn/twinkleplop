import { expect, it } from "vitest";
import type { LanguageFn } from "@twinkleplop/core";
import { GRAMMAR_LOADERS, LANGUAGES } from "./grammars";

it("loads GraphQL and highlights both GraphQL Markdown fence names", async () => {
  expect(LANGUAGES).toContain("graphql");
  const graphql = (await GRAMMAR_LOADERS.graphql()) as { tokenize: () => LanguageFn };
  expect(graphql.tokenize()("query Q { name }").token_types).toContain("keyword");

  const markdown = (await GRAMMAR_LOADERS.markdown()) as { tokenize: () => LanguageFn };
  for (const fence of ["graphql", "gql"]) {
    const source = `\`\`\`${fence}\nquery Q { name }\n\`\`\``;
    const result = markdown.tokenize()(source);
    const properties = [];
    for (let i = 0; i < result.tokens.length; i += 3) {
      if (result.token_types[result.tokens[i]] === "property") {
        properties.push(source.slice(result.tokens[i + 1], result.tokens[i + 2]));
      }
    }
    expect(properties).toContain("name");
  }
});

it("loads Kotlin and highlights the Kotlin Markdown fences", async () => {
  expect(LANGUAGES).toContain("kotlin");
  const kotlin = (await GRAMMAR_LOADERS.kotlin()) as { tokenize: () => LanguageFn };
  expect(kotlin.tokenize()('val s = """a $b"""').token_types).toContain("variable");

  const markdown = (await GRAMMAR_LOADERS.markdown()) as { tokenize: () => LanguageFn };
  for (const fence of ["kotlin", "kt", "kts"]) {
    const source = `\`\`\`${fence}\nfun greet(name: String) {}\n\`\`\``;
    const result = markdown.tokenize()(source);
    const functions = [];
    for (let i = 0; i < result.tokens.length; i += 3) {
      if (result.token_types[result.tokens[i]] === "function") {
        functions.push(source.slice(result.tokens[i + 1], result.tokens[i + 2]));
      }
    }
    expect(functions).toContain("greet");
  }
});
