---
"@twinkleplop/javascript": patch
---

Lines that start with `const` and have no `;` no longer take time that grows with the square of the number of lines. The pass that colors `const` bindings now stops at the next top-level `const`, where the next declaration starts. The colors are the same as before. TypeScript, TSX and Svelte scripts get this through the JavaScript reclassifiers.
