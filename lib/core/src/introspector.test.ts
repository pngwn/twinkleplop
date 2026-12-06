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

  // the watcher copied the whole state stack each character, so a watched run
  // of deeply nested text took time in the square of its length. the stack
  // entries it reads are counted, and a way of reading the stack that is not
  // counted throws with its name
  it("reads the state stack in linear time past deep nesting", () => {
    const grammar: Grammar = {
      name: "nested",
      states: {
        main: { rules: [{ match: "(", token: "open", state: "inside" }] },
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
    let reads = 0;
    const counted = (stack: Uint16Array) =>
      new Proxy(stack, {
        get(target, key) {
          if (key === "length") return target.length;
          if (typeof key === "string" && /^\d+$/.test(key)) {
            reads++;
            return target[Number(key)];
          }
          if (key === "slice" || key === "subarray")
            return (start?: number, end?: number) => {
              const part = target[key](start, end);
              reads += part.length;
              return part;
            };
          throw new Error(
            `the watcher read the stack through ${String(key)}, which is not counted`,
          );
        },
      });
    class Counting extends TokenizerIntrospector {
      before_char(event: Parameters<TokenizerIntrospector["before_char"]>[0]) {
        super.before_char({ ...event, state_stack: counted(event.state_stack as Uint16Array) });
      }
    }
    const run = (depth: number) => {
      reads = 0;
      tokenize("(".repeat(depth) + "a" + ")".repeat(depth), compiled, new Counting());
      return reads;
    };
    const one = run(1000);
    expect(run(4000) / one).toBeLessThan(4.4);
  });

  // what a watcher sees of the stack at each character, read back from its
  // history after the stack has changed
  it("keeps the stack each character saw in its history", () => {
    const grammar: Grammar = {
      name: "nested",
      states: {
        main: { rules: [{ match: "(", token: "open", state: "inside" }] },
        inside: {
          rules: [
            { match: "(", token: "open", state: "inside" },
            { match: ")", token: "close", exit: true },
            { range: ["a", "z"], token: "word" },
          ],
        },
      },
    };
    const introspector = new TokenizerIntrospector();
    tokenize("((a)b)", compile(grammar), introspector);
    const seen = introspector.history
      .filter((event) => event.type === "BEFORE_CHAR")
      .map((event) => [event.pos, event.stack_depth, event.state_stack, event.full_state_indices]);
    expect(seen).toEqual([
      [0, 0, [], [0]],
      [1, 1, ["main"], [0, 1]],
      [2, 2, ["main", "inside"], [0, 1, 1]],
      [3, 2, ["main", "inside"], [0, 1, 1]],
      [4, 1, ["main"], [0, 1]],
      [5, 1, ["main"], [0, 1]],
    ]);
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
