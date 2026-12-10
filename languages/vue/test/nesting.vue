<template>
  <template v-if="list.length">
    <template v-for="row in list" :key="row.id">
      <tr><td>{{ row.name }}</td></tr>
      <template v-if="row.open"><details-view :row="row" /></template>
    </template>
  </template>
  <template v-else />
  <textarea v-model="note">{{ note }} </div></textarea>
  <title>Page {{ page }}</title>
  <script>window.a = 1 < 2;</script>
  <style>.inner { color: red }</style>
  <!-- <template> in a comment does not count -->
  <!DOCTYPE html>
  <![CDATA[ x < y ]]>
</template>
<script>
export default {};
</script>
