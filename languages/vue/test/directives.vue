<template>
  <form v-on:submit.prevent="save" @keydown.enter.exact="next($event)">
    <input v-model.trim="draft.name" :disabled="busy" :aria-label="label">
    <label :for="id" .title="tip" v-bind:class="{ active: on, 'is-big': size > 2 }">x</label>
    <slot-box v-slot:header="{ heading }" #footer>{{ heading }}</slot-box>
    <panel :[attrName]="value" @[eventName].once="handle" #[slotName]="props"></panel>
    <li v-for="(item, index) in items" :key="item.id">{{ index }}: {{ item.text }}</li>
    <li v-for="n of 10">{{ n }}</li>
    <li v-for='{ id, label } in rows' :key='id'>{{ label }}</li>
    <p v-if="ready" v-else-if=done v-else v-show="!hidden" v-cloak v-once>plain</p>
    <a :href=link @click.stop.prevent=go>bare values</a>
    <div v-html="raw" v-text="text" v-memo="[a, b]"></div>
  </form>
</template>
