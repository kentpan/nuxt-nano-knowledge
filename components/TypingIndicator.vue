<template>
  <div class="flex items-center gap-2 px-4 py-3">
    <div class="flex gap-1">
      <div class="w-2 h-2 rounded-full bg-primary typing-dot" />
      <div class="w-2 h-2 rounded-full bg-primary typing-dot" />
      <div class="w-2 h-2 rounded-full bg-primary typing-dot" />
    </div>
    <span class="text-sm text-muted-foreground">{{ tr('rag.retrieving') }}</span>
  </div>
</template>

<script setup lang="ts">
const { tr } = useI18n();
</script>
