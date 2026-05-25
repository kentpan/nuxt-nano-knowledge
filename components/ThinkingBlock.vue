<script setup lang="ts">
const props = defineProps<{
  thinking: string;
  isExpanded: boolean;
  locale: 'zh' | 'en';
}>();

const emit = defineEmits<{
  'toggle': [];
}>();

const { tr } = useI18n();

const { render } = useMarkdown();
const renderedThinking = computed(() => render(props.thinking));
</script>

<template>
  <div v-if="thinking" class="mb-3">
    <button
      class="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground transition-colors px-2 py-1 rounded-lg hover:bg-muted/50"
      @click="emit('toggle')"
    >
      <Icon
        name="mdi:brain"
        class="w-3.5 h-3.5 text-primary"
      />
      <span class="font-medium">{{ tr('rag.thinking') }}</span>
      <Icon
        name="mdi:chevron-down"
        class="w-3.5 h-3.5 transition-transform"
        :class="{ 'rotate-180': isExpanded }"
      />
    </button>
    <Transition name="expand">
      <div v-if="isExpanded" class="mt-2 ml-1 pl-3 border-l-2 border-primary/20">
        <div class="text-xs text-muted-foreground leading-relaxed whitespace-pre-wrap break-words thinking-body" v-html="renderedThinking" />
      </div>
    </Transition>
  </div>
</template>

<style scoped>
.expand-enter-active,
.expand-leave-active {
  transition: all 0.2s ease;
  overflow: hidden;
}
.expand-enter-from,
.expand-leave-to {
  max-height: 0;
  opacity: 0;
}
.expand-enter-to,
.expand-leave-from {
  max-height: 500px;
  opacity: 1;
}
.thinking-body :deep(p) {
  margin: 0.25em 0;
  line-height: 1.4;
}
.thinking-body :deep(li) {
  line-height: 1.4;
}
.thinking-body :deep(strong) {
  font-weight: 600;
}
</style>
