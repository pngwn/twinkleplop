import { describe, it, expect, vi, afterEach } from "vitest";
import { compile } from "./compiler";
import { tokenize } from "./tokenizer";
import { TokenizerIntrospector } from "./introspector";
import type { Grammar } from "./types";

const nested: Grammar = {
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

// a probe that can succeed with a push, succeed sideways, or fail at the end,
// inside nesting, so the stack is cut back and rewritten between characters
const probing: Grammar = {
  name: "probing",
  states: {
    main: {
      rules: [
        { match: "(", token: "open", state: "inside" },
        { match: "<", state: "probe" },
        { range: ["a", "z"], token: "word" },
      ],
    },
    inside: {
      rules: [
        { match: "(", token: "open", state: "inside" },
        { match: ")", token: "close", exit: true },
        { match: "<", state: "probe" },
        { range: ["a", "z"], token: "word" },
      ],
    },
    probe: {
      mode: "probe",
      fallback: "plain",
      rules: [
        { range: ["a", "z"] },
        { match: ">", state: "tag" },
        { match: "!", state: "bang", exit: true },
      ],
    },
    tag: {
      rules: [
        { match: "(", token: "open", state: "inside" },
        { range: ["a", "z"], token: "tag" },
        { match: "/", token: "end", exit: true },
      ],
    },
    bang: {
      rules: [
        { range: ["a", "z"], token: "bang" },
        { match: ";", token: "end", exit: true },
      ],
    },
    plain: {
      rules: [
        { range: ["a", "z"], token: "plain" },
        { match: ")", token: "close", exit: true },
      ],
    },
  },
};

type BeforeChar = Parameters<TokenizerIntrospector["before_char"]>[0];

afterEach(() => {
  vi.restoreAllMocks();
});

describe("a watched run on a deep stack", () => {
  it("gives the same tokens as an unwatched run past 100 nested states", () => {
    const compiled = compile(nested);
    const input = "(".repeat(150) + "a" + ")".repeat(150) + "b";
    const plain = Array.from(tokenize(input, compiled).tokens);
    const watched = Array.from(tokenize(input, compiled, new TokenizerIntrospector()).tokens);
    expect(plain.length / 3).toBe(4);
    expect(watched).toEqual(plain);
  });

  it("reaches the end of the input in its history past 100 nested states", () => {
    const input = "(".repeat(200) + "a" + ")".repeat(200) + "b";
    const introspector = new TokenizerIntrospector({ max_history_size: 0 });
    tokenize(input, compile(nested), introspector);
    const chars = introspector.history.filter((event) => event.type === "BEFORE_CHAR");
    expect(chars.at(-1)?.pos).toBe(input.length - 1);
    expect(Math.max(...chars.map((event) => event.stack_depth ?? 0))).toBe(200);
  });

  it("reads and copies a bounded number of stack entries per character", () => {
    const compiled = compile(nested);
    let entries = 0;
    const slice = Uint16Array.prototype.slice;
    vi.spyOn(Uint16Array.prototype, "slice").mockImplementation(function (
      this: Uint16Array,
      start?: number,
      end?: number,
    ) {
      const part = slice.call(this, start, end);
      entries += part.length;
      return part;
    });
    const counted = (stack: Uint16Array | number[]) =>
      new Proxy(stack, {
        get(target, key, receiver) {
          if (typeof key === "string" && /^\d+$/.test(key)) entries++;
          const value = Reflect.get(target, key, target);
          if (typeof value !== "function") return value;
          return (...args: unknown[]) => {
            const out = value.apply(target, args);
            if (key !== "subarray" && out && typeof out.length === "number") entries += out.length;
            return out === target ? receiver : out;
          };
        },
      });
    class Counting extends TokenizerIntrospector {
      before_char(event: BeforeChar) {
        super.before_char({ ...event, state_stack: counted(event.state_stack) });
      }
    }
    const depth = 240;
    const input = "(".repeat(depth) + "a" + ")".repeat(depth);
    tokenize(input, compiled, new Counting({ max_history_size: 0 }));
    expect(entries / input.length).toBeLessThan(4);
  });

  it("keeps in its history the stack each character saw", () => {
    const introspector = new TokenizerIntrospector();
    tokenize("((a)b)", compile(nested), introspector);
    const seen = introspector.history
      .filter((event) => event.type === "BEFORE_CHAR")
      .map((event) => [
        event.pos,
        event.stack_depth,
        event.state_stack,
        event.state_stack_indices,
        event.full_state_path,
        event.full_state_indices,
      ]);
    expect(seen).toEqual([
      [0, 0, [], [], ["main"], [0]],
      [1, 1, ["main"], [0], ["main", "inside"], [0, 1]],
      [2, 2, ["main", "inside"], [0, 1], ["main", "inside", "inside"], [0, 1, 1]],
      [3, 2, ["main", "inside"], [0, 1], ["main", "inside", "inside"], [0, 1, 1]],
      [4, 1, ["main"], [0], ["main", "inside"], [0, 1]],
      [5, 1, ["main"], [0], ["main", "inside"], [0, 1]],
    ]);
  });

  it("keeps the stack each character saw when probes cut it back and rewrite it", () => {
    const compiled = compile(probing);
    const truth: number[][] = [];
    class Recording extends TokenizerIntrospector {
      before_char(event: BeforeChar) {
        const live = event.state_stack;
        const seen: number[] = [];
        for (let i = 0; i < Math.min(event.stack_ptr, live.length); i++) seen.push(live[i]);
        truth.push([...seen, event.current_state]);
        super.before_char(event);
      }
    }
    const inputs = [
      "((<ab>xy(c)z/)d)",
      "(<ab!q;)(<cd)",
      "((<a>(b(<c!d;)e)/)f)",
      "((((<abc",
      "(<a>(<b>(<c>x/y/z/)",
    ];
    for (const input of inputs) {
      truth.length = 0;
      const introspector = new Recording({ max_history_size: 0 });
      tokenize(input, compiled, introspector);
      const seen = introspector.history
        .filter((event) => event.type === "BEFORE_CHAR")
        .map((event) => event.full_state_indices);
      expect(seen, input).toEqual(truth);
    }
  });
});

describe("a watched run's state names", () => {
  it("builds the table of state names once per grammar", () => {
    const states: Grammar["states"] = {
      main: {
        rules: [
          { match: "(", token: "open", state: "s39" },
          { range: ["a", "z"], token: "word" },
        ],
      },
    };
    for (let i = 0; i < 40; i++) {
      states[`s${i}`] = {
        rules: [
          { match: ")", token: "close", exit: true },
          { range: ["a", "z"], token: "word" },
        ],
      };
    }
    const compiled = compile({ name: "many", states });
    let visited = 0;
    class CountingMap<K, V> extends Map<K, V> {
      *entries(): MapIterator<[K, V]> {
        for (const entry of super.entries()) {
          visited++;
          yield entry;
        }
      }
      [Symbol.iterator]() {
        return this.entries();
      }
      *keys(): MapIterator<K> {
        for (const [key] of this.entries()) yield key;
      }
      *values(): MapIterator<V> {
        for (const [, value] of this.entries()) yield value;
      }
      forEach(fn: (value: V, key: K, map: Map<K, V>) => void): void {
        for (const [key, value] of this.entries()) fn(value, key, this);
      }
    }
    compiled.states = new CountingMap(compiled.states);
    visited = 0;
    const input = "(abcdefghij)".repeat(20);
    for (let run = 0; run < 2; run++) {
      const introspector = new TokenizerIntrospector({ max_history_size: 0 });
      tokenize(input, compiled, introspector);
      expect(introspector.history.some((event) => event.current_state === "s39")).toBe(true);
    }
    expect(visited).toBeLessThanOrEqual(compiled.states.size);
  });
});

describe("a kept event from a watched run", () => {
  const renamed: Grammar = {
    name: "renamed",
    states: {
      root: {
        rules: [
          { match: "(", token: "open", state: "deep" },
          { range: ["a", "z"], token: "word" },
        ],
      },
      deep: {
        rules: [
          { match: "(", token: "open", state: "deep" },
          { match: ")", token: "close", exit: true },
          { range: ["a", "z"], token: "word" },
        ],
      },
    },
  };

  const kept_names = (introspector: TokenizerIntrospector) =>
    introspector.history
      .filter((event) => event.type === "BEFORE_CHAR" && event.pos === 2)
      .map((event) => [event.state_stack, event.full_state_path]);

  it("keeps the first grammar's state names after the watcher runs a second grammar", () => {
    const introspector = new TokenizerIntrospector();
    tokenize("((a))", compile(nested), introspector);
    tokenize("((a))", compile(renamed), introspector);
    expect(kept_names(introspector)).toEqual([
      [
        ["main", "inside"],
        ["main", "inside", "inside"],
      ],
      [
        ["root", "deep"],
        ["root", "deep", "deep"],
      ],
    ]);
  });

  it("keeps the state names given when it was seen after the names option changes", () => {
    const introspector = new TokenizerIntrospector({ state_names: ["outer", "nest"] });
    tokenize("((a))", compile(nested), introspector);
    introspector.options.state_names = ["other", "later"];
    tokenize("((a))", compile(nested), introspector);
    expect(kept_names(introspector)).toEqual([
      [
        ["outer", "nest"],
        ["outer", "nest", "nest"],
      ],
      [
        ["other", "later"],
        ["other", "later", "later"],
      ],
    ]);
  });
});
