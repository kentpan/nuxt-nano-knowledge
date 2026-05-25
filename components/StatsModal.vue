<script setup lang="ts">
import type { KbStats } from '~/types/knowledge';

const props = defineProps<{
  isOpen: boolean;
  stats: KbStats | null;
}>();

const emit = defineEmits<{
  'update:isOpen': [value: boolean];
}>();

const { tr } = useI18n();

function close() {
  emit('update:isOpen', false);
}
</script>

<template>
  <Teleport to="body">
    <Transition name="fade">
      <div v-if="isOpen" class="fixed inset-0 z-50 flex items-center justify-center p-4">
        <div class="absolute inset-0 bg-black/40 backdrop-blur-sm" @click="close" />
        <div class="relative w-full max-w-md bg-surface rounded-2xl shadow-xl border border-border overflow-hidden">
          <!-- Header -->
          <div class="flex items-center justify-between px-6 py-4 border-b border-border">
            <div class="flex items-center gap-2">
              <Icon name="mdi:chart-bar" class="w-5 h-5 text-primary" />
              <h3 class="font-semibold">{{ tr('stats.title') }}</h3>
            </div>
            <button class="p-1.5 rounded-lg hover:bg-muted transition-colors" @click="close">
              <Icon name="mdi:close" class="w-5 h-5" />
            </button>
          </div>

          <!-- Body -->
          <div v-if="stats" class="px-6 py-4 space-y-4">
            <!-- Summary -->
            <div class="grid grid-cols-2 gap-3">
              <div class="bg-muted rounded-xl p-4 text-center">
                <div class="text-2xl font-bold text-primary">{{ stats.totalDocuments }}</div>
                <div class="text-xs text-muted-foreground mt-1">{{ tr('stats.documents') }}</div>
              </div>
              <div class="bg-muted rounded-xl p-4 text-center">
                <div class="text-2xl font-bold text-primary">{{ stats.totalVectors }}</div>
                <div class="text-xs text-muted-foreground mt-1">{{ tr('stats.categories') }}</div>
              </div>
            </div>

            <!-- Categories -->
            <div>
              <h4 class="text-sm font-medium mb-2">{{ tr('stats.categoryDist') }}</h4>
              <div class="space-y-2">
                <div v-for="cat in stats.categories" :key="cat.name" class="flex items-center gap-2">
                  <span class="text-xs w-20 text-right text-muted-foreground truncate">{{ cat.name }}</span>
                  <div class="flex-1 h-2 bg-muted rounded-full overflow-hidden">
                    <div
                      class="h-full bg-primary rounded-full score-bar-fill"
                      :style="{ width: `${(cat.count / stats.totalDocuments) * 100}%` }"
                    />
                  </div>
                  <span class="text-xs font-medium w-6">{{ cat.count }}</span>
                </div>
              </div>
            </div>

            <!-- Tags -->
            <div>
              <h4 class="text-sm font-medium mb-2">{{ tr('stats.hotTags') }}</h4>
              <div class="flex flex-wrap gap-1.5">
                <span
                  v-for="tag in stats.tags.slice(0, 12)"
                  :key="tag.name"
                  class="px-2 py-0.5 text-xs rounded-full bg-primary/10 text-primary"
                >
                  #{{ tag.name }} ({{ tag.count }})
                </span>
              </div>
            </div>
          </div>

          <div v-else class="px-6 py-8 text-center text-sm text-muted-foreground">
            <Icon name="mdi:loading" class="w-6 h-6 mx-auto mb-2 animate-spin" />
            ...
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.2s ease;
}
.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}
</style>
