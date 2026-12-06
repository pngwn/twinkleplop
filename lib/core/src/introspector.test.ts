import { describe, it, expect, beforeAll } from "vitest";
import { compile } from "./compiler";
import { tokenize } from "./tokenizer";
import { TokenizerIntrospector } from "./introspector";
import { Grammar } from "./types";

describe("TokenizerIntrospector", () => {
  it("should track tokens and state transitions", async () => {
    const input = "hello world";
    const grammar: Grammar = {
      name: "simple",
      states: {
        main: {
          rules: [
            { range: ["a", "z"], token: "word" },
            { match: " ", token: "space" },
          ],
        },
      },
    };

    const compiled = compile(grammar);
    const introspector = new TokenizerIntrospector();

    const result = tokenize(input, compiled, introspector);
    // Should have 3 tokens: "hello", " ", "world"
    expect(result.tokens.length).toBe(9); // 3 tokens * 3 values each

    // Check introspector collected tokens
    expect(introspector.tokens).toHaveLength(3);
    expect(introspector.tokens[0].value).toBe("hello");
    expect(introspector.tokens[1].value).toBe(" ");
    expect(introspector.tokens[2].value).toBe("world");
  });

  it("should track rule matches", async () => {
    const input = "123 abc";
    const grammar: Grammar = {
      name: "test",
      states: {
        main: {
          rules: [
            { range: ["0", "9"], token: "number" },
            { range: ["a", "z"], token: "letters" },
            { match: [" ", "\t"], token: "space" },
          ],
        },
      },
    };

    const compiled = compile(grammar);
    const introspector = new TokenizerIntrospector();

    tokenize(input, compiled, introspector);

    // Should have matched rules for each token
    expect(introspector.rule_matches.length).toBeGreaterThan(0);

    // Check first rule match
    const first_match = introspector.rule_matches[0];
    expect(first_match).toHaveProperty("rule_index");
    expect(first_match).toHaveProperty("token_type");
  });

  it("should track state transitions", async () => {
    const input = "{content}";
    const grammar: Grammar = {
      name: "nested",
      states: {
        main: {
          rules: [{ match: "{", token: "brace.open", state: "inside" }],
        },
        inside: {
          rules: [
            { range: ["a", "z"], token: "word" },
            { match: "}", token: "brace.close", exit: true },
          ],
        },
      },
    };

    const compiled = compile(grammar);
    const introspector = new TokenizerIntrospector();

    tokenize(input, compiled, introspector);

    // Should have state transitions
    expect(introspector.state_transitions.length).toBeGreaterThan(0);

    // Should have pushed and popped states
    const has_push = introspector.state_transitions.some((t) => t.type === "PUSHED_STATE");
    const has_pop = introspector.state_transitions.some((t) => t.type === "POPPED_STATE");
    expect(has_push || has_pop).toBe(true);
  });

  it("should report stack depth on every event that carries it", () => {
    const grammar: Grammar = {
      name: "nested",
      states: {
        main: { rules: [{ match: "{", token: "brace", state: "inside" }] },
        inside: {
          rules: [
            { match: "{", token: "brace", state: "inside" },
            { match: "}", token: "brace", exit: true },
            { range: ["a", "z"], token: "word" },
          ],
        },
      },
    };

    const introspector = new TokenizerIntrospector();
    tokenize("{a{b}c", compile(grammar), introspector);

    const depths = (type: string) =>
      introspector.history.filter((e) => e.type === type).map((e) => e.stack_depth);
    expect(depths("PUSHED_STATE")).toEqual([1, 2]);
    expect(depths("POPPED_STATE")).toEqual([1]);

    const before_b = introspector.history.find((e) => e.type === "BEFORE_CHAR" && e.pos === 3);
    expect(before_b?.stack_depth).toBe(2);
    expect(before_b?.full_state_path).toEqual(["main", "inside", "inside"]);

    const complete = introspector.history.find((e) => e.type === "COMPLETE");
    expect(complete?.final_stack_depth).toBe(1);

    expect(introspector.state_sessions.map((s) => s.depth)).toEqual([0, 1, 2]);
  });

  // a watched run stopped once more than 100 states were open, so the watcher
  // saw the text after deep nesting as no tokens at all
  it("sees the same tokens as a run without it past 100 nested states", () => {
    const grammar: Grammar = {
      name: "nested",
      states: {
        main: {
          rules: [
            { match: "(", token: "open", state: "inside" },
            { range: ["a", "z"], token: "word" },
          ],
        },
        inside: {
          rules: [
            { match: "(", token: "open", state: "inside" },
            { match: ")", token: "close", exit: true },
            { range: ["a", "z"], token: "word" },
          ],
        },
      },
    };
    const compiled = compile(grammar);
    const input = "(".repeat(150) + "a" + ")".repeat(150) + "b";
    const plain = Array.from(tokenize(input, compiled).tokens);
    const watched = Array.from(tokenize(input, compiled, new TokenizerIntrospector()).tokens);
    expect(watched).toEqual(plain);
    expect(plain.length / 3).toBe(4);
  });

  it("should report rule index and stack depth when entering a probe", () => {
    const grammar: Grammar = {
      name: "probe",
      states: {
        main: { rules: [{ match: "{", token: "brace", state: "inside" }] },
        inside: { rules: [{ range: ["a", "z"], state: "identifier_probe" }] },
        identifier_probe: {
          mode: "probe",
          fallback: "identifier",
          rules: [{ match: "(", state: "function_name" }],
        },
        identifier: {
          rules: [
            { range: ["a", "z"], token: "identifier" },
            { any: true, exit: true },
          ],
        },
        function_name: {
          rules: [
            { range: ["a", "z"], token: "function" },
            { match: "(", token: "punctuation", exit: true },
          ],
        },
      },
    };

    const introspector = new TokenizerIntrospector();
    tokenize("{foo(", compile(grammar), introspector);

    const enter = introspector.probe_history.find((e) => e.type === "ENTER_PROBE");
    expect(enter?.rule_index).toBe(0);
    expect(enter?.stack_depth).toBe(1);
  });

  it("should provide token history", async () => {
    const input = "test";
    const grammar: Grammar = {
      name: "simple",
      states: {
        main: {
          rules: [{ range: ["a", "z"], token: "word" }],
        },
      },
    };

    const compiled = compile(grammar);
    const introspector = new TokenizerIntrospector();

    tokenize(input, compiled, introspector);

    // Get history for first token
    const token_history = introspector.get_token_history(0);
    expect(token_history).not.toBeNull();
    expect(token_history?.token.value).toBe("test");
    expect(token_history?.history.length).toBeGreaterThan(0);
  });

  it("should find token at position", async () => {
    const input = "hello world";
    const grammar: Grammar = {
      name: "simple",
      states: {
        main: {
          rules: [
            { range: ["a", "z"], token: "word" },
            { match: [" ", "\t"], token: "space" },
          ],
        },
      },
    };

    const compiled = compile(grammar);
    const introspector = new TokenizerIntrospector();

    tokenize(input, compiled, introspector);

    // Position 0-4 should be "hello"
    const token = introspector.get_token_at_position(2);
    expect(token).not.toBeNull();
    expect(token?.value).toBe("hello");

    // Position 6-10 should be "world"
    const token2 = introspector.get_token_at_position(7);
    expect(token2).not.toBeNull();
    expect(token2?.value).toBe("world");
  });

  it("should generate report", async () => {
    const input = "abc 123";
    const grammar: Grammar = {
      name: "test",
      states: {
        main: {
          rules: [
            { range: ["a", "z"], token: "letters" },
            { range: ["0", "9"], token: "number" },
            { match: [" ", "\t"], token: "space" },
          ],
        },
      },
    };

    const compiled = compile(grammar);
    const introspector = new TokenizerIntrospector();

    tokenize(input, compiled, introspector);

    const report = introspector.generate_report();
    expect(report).toHaveProperty("summary");
    expect(report.summary.token_count).toBe(3);
    expect(report).toHaveProperty("tokens");
    expect(report).toHaveProperty("top_rules");
  });

  // it("should compare debug and production versions", async () => {

  // 	const input = "test input";
  // 	const grammar = {
  // 		name: "simple",
  // 		states: {
  // 			main: [
  // 				{ match: /\w+/, token: "word" },
  // 				{ match: /\s+/, token: "space" },
  // 			],
  // 		},
  // 	};

  // 	const compiled = compile(grammar);

  // 	// Debug version with introspector
  // 	const introspector = new debug_module.TokenizerIntrospector();
  // 	const debug_result = debug_module.tokenize(input, compiled, introspector);

  // 	// Production version (no introspector)
  // 	const prod_result = prod_module.tokenize(input, compiled);

  // 	// Both should produce identical tokens
  // 	expect(debug_result.tokens).toEqual(prod_result.tokens);
  // 	expect(debug_result.token_types).toEqual(prod_result.token_types);

  // 	// But only debug version should have collected introspection data
  // 	expect(introspector.tokens.length).toBeGreaterThan(0);
  // });
});
