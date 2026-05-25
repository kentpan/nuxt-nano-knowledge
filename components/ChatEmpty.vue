<script setup lang="ts">
const props = defineProps<{
  kbInitialized: boolean;
}>();

const emit = defineEmits<{
  'send': [question: string];
  'init-kb': [];
}>();

const { tr } = useI18n();
</script>

<template>
  <div class="flex flex-col items-center justify-center h-full px-6 text-center">
    <!-- Animated icon -->
    <div class="relative mb-6">
      <div class="w-20 h-20 rounded-2xl bg-primary/10 flex items-center justify-center">
        <div class="gentle-spin">
          <Icon name="fa-solid-robot" class="w-10 h-10 text-primary" />
        </div>
      </div>
      <div
        class="absolute -bottom-1 -right-1 w-5 h-5 rounded-full border-2 border-surface"
        :class="kbInitialized ? 'bg-green-500' : 'bg-gray-400'"
      ></div>
    </div>

    <!-- Title -->
    <h2 class="text-2xl font-bold mb-2">{{ tr('empty.title') }}</h2>
    <p class="text-sm text-muted-foreground max-w-sm mb-8">
      {{ kbInitialized ? tr('empty.descriptionReady') : tr('empty.description') }}
    </p>

    <!-- Init button if not ready -->
    <button
      v-if="!kbInitialized"
      class="flex items-center gap-2 px-6 py-3 bg-primary text-primary-foreground rounded-xl font-medium hover:bg-primary-dark transition-colors shadow-lg shadow-primary/20"
      @click="emit('init-kb')"
    >
      <Icon name="mdi:play-circle" class="w-5 h-5" />
      {{ tr('empty.start') }}
    </button>

    <!-- Quick questions if ready -->
    <div v-else class="w-full max-w-md">
      <p class="text-xs text-muted-foreground mb-3">{{ tr('rag.answer') }}</p>
      <QuickQuestion @send="(q) => emit('send', q)" />
    </div>

    <!-- Tech stack cards -->
    <div class="flex gap-3 mt-10">
      <div class="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-muted text-xs">
        <Icon name="mdi:brain" class="w-3.5 h-3.5 text-primary" />
        {{ tr('tech.embedding') }}
      </div>
      <div class="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-muted text-xs">
        <Icon name="mdi:search-web" class="w-3.5 h-3.5 text-primary" />
        {{ tr('tech.vector') }}
      </div>
      <div class="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-muted text-xs">
        <Icon name="mdi:message-text" class="w-3.5 h-3.5 text-primary" />
        {{ tr('tech.rag') }}
      </div>
    </div>
  </div>
</template>