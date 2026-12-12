---
"@twinkleplop/svelte": patch
"@twinkleplop/mdsvex": patch
---

A `}` followed right away by a `{`, as in `{#each xs as x}{/each}`, is now two tokens, so both are colored as the block braces they are.
