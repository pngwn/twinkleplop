// Main exports for @twinkleplop/core

export { tokenize } from "./tokenizer";
export { compile } from "./compiler";
export { verify, type VerifyIssue } from "./verify";
export { to_html, to_lines, to_parts, escape_html } from "./generator";
export {
  create_language,
  disassemble_rules,
  embed_grammars,
  embed_interleaved,
  embed_labelled,
  precedence_for,
  reclassify,
  rewrite_types,
  tag,
  always,
  as_claim_producer,
  type,
  seq,
  any_of,
  optional,
  capture,
  balanced_parens,
  repeat,
  not,
  params,
  type_span,
  is_value_only_operator,
  GRAMMAR_EXTENSION_DOWNGRADES,
  GRAMMAR_EXTENSION_CATEGORIES,
} from "./reclassifier";
export { debug_enabled, set_debug_warnings, warn_once } from "./debug";
export type { DebugIssue } from "./debug";
export { make_token_view, make_scope_stack, bracket_closes, bracket_at } from "./scan";
export type { TokenView, Scope, ScopeStack, Bracket, BracketCloses } from "./scan";
export { frame_track } from "./frame_track";
export { merge_adjacent } from "./merge_adjacent";
export { matched_bracket } from "./matched_bracket";
export { compound_compose } from "./compound_compose";
export {
  permute_claim_producers,
  tokens_to_named,
  collect_claims_per_pass,
  find_claim_conflicts,
} from "./test_util";
export type { ClaimConflict } from "./test_util";
export {
  promote_by_text_set,
  promote_pascal_case,
  promote_by_upper_snake_case,
  promote_function_calls,
} from "./fidelity";
export type { FunctionCallVariants } from "./fidelity";
export { compile_word_table, word_table_get } from "./word_table";
export type { WordTable } from "./word_table";
export * from "./types";
export * from "./dsl";
export { build_annotation_extractor } from "./annotation";
export { overlays } from "./overlays";
export { visible_text, visible_text_map } from "./visible_text";
