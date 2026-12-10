<!-- a comment before the blocks -->
text between blocks is ignored
<template lang="pug">
div.wrap
  p(v-if="ok") {{ message }}
</template>

<script lang="tsx">
export const view = () => <div class="x">{count}</div>;
</script>

<script setup lang="jsx">
const label = "ready";
</script>

<style lang="scss" module>
$gap: 4px;
.a { .b { margin: $gap; } }
</style>

<style lang="stylus">
.a
  color red
</style>

<i18n lang="json">
{ "en": { "hello": "<b>Hello</b>" } }
</i18n>

<docs>
# Usage

Write `<docs-demo></docs-demo>` in a page.
</docs>
