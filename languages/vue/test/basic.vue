<template>
  <section class="counter">
    <h1>{{ title }}</h1>
    <button type="button" @click="count++">Clicked {{ count }} times</button>
  </section>
</template>

<script setup lang="ts">
import { ref } from "vue";

defineProps<{ title: string }>();
const count = ref(0);
</script>

<style scoped>
.counter {
  display: grid;
  gap: 0.5rem;
}
</style>
