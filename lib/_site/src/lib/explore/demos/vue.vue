<!-- A shopping list card, with a filter and a count. -->
<template>
  <section class="card" :class="{ empty: items.length === 0 }">
    <header>
      <h2>{{ title }} ({{ remaining }} left)</h2>
      <input v-model.trim="query" placeholder="Filter" @keydown.enter.prevent="add" />
    </header>

    <ul v-if="visible.length">
      <li v-for="(item, index) in visible" :key="item.id" :[mark]="index % 2 === 0">
        <label>
          <input type="checkbox" v-model="item.done" />
          <span :style="{ textDecoration: item.done ? 'line-through' : 'none' }">
            {{ item.name.toUpperCase() }}
          </span>
        </label>
        <button @click="remove(item.id)" aria-label="Remove">&times;</button>
      </li>
    </ul>
    <p v-else>Nothing here yet.</p>

    <slot-list>
      <template #footer="{ count }">
        <small>{{ count }} in all</small>
      </template>
    </slot-list>
  </section>
</template>

<script setup lang="ts">
import { computed, ref } from "vue";

interface Item {
  id: number;
  name: string;
  done: boolean;
}

const props = defineProps<{ title: string }>();
const items = ref<Item[]>([]);
const query = ref("");
const mark = "data-even";

const visible = computed(() => items.value.filter((item) => item.name.includes(query.value)));
const remaining = computed(() => items.value.filter((item) => !item.done).length);

function add() {
  if (!query.value) return;
  items.value.push({ id: Date.now(), name: query.value, done: false });
  query.value = "";
}

function remove(id: number) {
  items.value = items.value.filter((item) => item.id !== id);
}
</script>

<style scoped>
.card {
  border: 1px solid #ccd;
  border-radius: 8px;
  padding: 1rem;
}

.card.empty h2::after {
  content: " (empty)";
  color: rgb(120 120 140);
}
</style>

<i18n lang="json">
{ "en": { "remove": "Remove" } }
</i18n>
