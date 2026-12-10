<template>
  <p>{{ user.name.toUpperCase() }} and {{ "}" }} and {{ { a: 1 }.a }}</p>
  <p>{{ ok ? "yes" : "no" }}{{ list.map((x) => x * 2).join(", ") }}</p>
  <p>{{{ braces }}} {{
    multi
      .line
  }}</p>
  <p>a < b and c > d, {{ a < b }}</p>
  <p>{{ msg | upper }}</p>
</template>

<script>
export default {
  data() {
    return { msg: "hi", ok: true, list: [1, 2] };
  },
};
</script>
