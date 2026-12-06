#!/usr/bin/env node
// vendor the sample files our competitors benchmark themselves on.
//
//   node lib/bench/perf/bin/fetch-upstream-corpus.mjs [--commit <sha>]
//
// shiki's own engine benchmark reads its inputs from
// `shikijs/textmate-grammars-themes/samples/<lang>.sample`. running their
// files alongside ours answers the obvious objection to a self-published
// benchmark: we did not pick these.
//
// vendored and pinned rather than fetched at run time, like the rest of the
// corpus - an upstream that changes under us silently invalidates every
// earlier number. re-pin deliberately with --commit, never automatically.
//
// writes corpus/upstream/<our-lang>.<ext> plus corpus/upstream/UPSTREAM.json,
// then run bin/build-corpus.mjs to fold them into the manifest.

import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const corpus_dir = resolve(here, "../corpus");
const out_dir = join(corpus_dir, "upstream");

const REPO = "shikijs/textmate-grammars-themes";
const LICENSE = "MIT";
// pinned deliberately. bump with --commit and re-run build-corpus.mjs.
const DEFAULT_COMMIT = "45e292ef67d3a55911dfd02a5039dc238a07040c";

const argv = process.argv.slice(2);
const opt = (name, fallback = null) => {
  const i = argv.indexOf(`--${name}`);
  return i >= 0 && argv[i + 1] && !argv[i + 1].startsWith("--") ? argv[i + 1] : fallback;
};

const commit = opt("commit", DEFAULT_COMMIT);

// our language name -> [their sample name, extension we store it under].
// `diff-basic` and `whitespace` have no upstream counterpart; that gap is
// recorded in UPSTREAM.json rather than left silent.
const LANGS = {
  bash: ["shellscript", "sh"],
  c: ["c", "c"],
  cpp: ["cpp", "cpp"],
  css: ["css", "css"],
  diff: ["diff", "diff"],
  dockerfile: ["docker", "dockerfile"],
  dotenv: ["dotenv", "env"],
  go: ["go", "go"],
  graphql: ["graphql", "graphql"],
  html: ["html", "html"],
  http: ["http", "http"],
  ini: ["ini", "ini"],
  javascript: ["javascript", "js"],
  json: ["json", "json"],
  jsonc: ["jsonc", "jsonc"],
  markdown: ["markdown", "md"],
  powershell: ["powershell", "ps1"],
  python: ["python", "py"],
  rust: ["rust", "rs"],
  sass: ["sass", "sass"],
  scss: ["scss", "scss"],
  shellsession: ["shellsession", "sh-session"],
  sql: ["sql", "sql"],
  svelte: ["svelte", "svelte"],
  toml: ["toml", "toml"],
  tsx: ["tsx", "tsx"],
  typescript: ["typescript", "ts"],
  yaml: ["yaml", "yaml"],
};

const sha256 = (text) => createHash("sha256").update(text).digest("hex").slice(0, 16);

async function fetch_sample(name) {
  const url = `https://raw.githubusercontent.com/${REPO}/${commit}/samples/${name}.sample`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${url} -> ${res.status} ${res.statusText}`);
  return res.text();
}

console.log(`fetching upstream samples from ${REPO}@${commit.slice(0, 12)}`);

const entries = [];
for (const [lang, [upstream_name, ext]] of Object.entries(LANGS)) {
  const text = await fetch_sample(upstream_name);
  entries.push({
    lang,
    upstream: `samples/${upstream_name}.sample`,
    file: `${lang}.${ext}`,
    bytes: Buffer.byteLength(text),
    lines: text.split("\n").length,
    hash: sha256(text),
    text,
  });
  console.log(`  ${lang.padEnd(12)} ${String(Buffer.byteLength(text)).padStart(6)} bytes`);
}

// wholesale, so a language dropped from LANGS cannot linger as an orphan
// that build-corpus would still pick up.
if (existsSync(out_dir)) {
  for (const f of readdirSync(out_dir)) rmSync(join(out_dir, f), { recursive: true });
} else {
  mkdirSync(out_dir, { recursive: true });
}

for (const e of entries) writeFileSync(join(out_dir, e.file), e.text);

writeFileSync(
  join(out_dir, "UPSTREAM.json"),
  `${JSON.stringify(
    {
      repo: `https://github.com/${REPO}`,
      commit,
      license: LICENSE,
      fetched_at: new Date().toISOString(),
      note:
        "vendored verbatim. these are the sample files shiki's own benchmark uses, " +
        "included so our numbers can be checked against inputs we did not choose.",
      uncovered: ["diff-basic", "whitespace"],
      entries: entries.map(({ text, ...rest }) => rest),
    },
    null,
    2,
  )}\n`,
);

const total = entries.reduce((n, e) => n + e.bytes, 0);
console.log(`\n${entries.length} files, ${(total / 1024).toFixed(1)}k -> ${out_dir}`);
console.log("now run: node lib/bench/perf/bin/build-corpus.mjs");
