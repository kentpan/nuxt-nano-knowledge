<script setup lang="ts">
const emit = defineEmits<{
  'send': [question: string];
}>();

const { tr } = useI18n();

const questions = computed(() => [
  tr('quick.q1'),
  tr('quick.q2'),
  tr('quick.q3'),
  tr('quick.q4'),
]);
</script>

<template>
  <div class="flex flex-wrap gap-2">
    <button
      v-for="q in questions"
      :key="q"
      class="px-3.5 py-2 text-sm rounded-xl border border-border bg-surface hover:bg-muted hover:border-primary/30 transition-all duration-200 hover:shadow-sm"
      @click="emit('send', q)"
    >
      {{ q }}
    </button>
  </div>
</template>
