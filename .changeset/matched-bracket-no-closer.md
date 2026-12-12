---
"@twinkleplop/core": patch
---

Stop looking for a closing brace once one Svelte block opener has none after it, so half-typed blocks like `{#if '` on many lines highlight in linear time.
