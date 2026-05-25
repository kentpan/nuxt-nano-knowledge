<script setup lang="ts">
import type { SearchResult } from '~/types/knowledge';

const props = defineProps<{
  sources: SearchResult[];
}>();

const expandedIds = ref<Set<string>>(new Set());
const { tr } = useI18n();

// Category colors
const CATEGORY_COLORS: Record<string, string> = {
  AI: '#8b5cf6',
  '前端': '#06b6d4',
  '数据库': '#f59e0b',
  '设计模式': '#10b981',
  'UI设计': '#ec4899',
  '搜索技术': '#f97316',
  '编程语言': '#3b82f6',
};
function getCategoryColor(cat: string): string {
  return CATEGORY_COLORS[cat] || '#64748b';
}

function toggleExpand(id: string) {
  if (expandedIds.value.has(id)) {
    expandedIds.value.delete(id);
  } else {
    expandedIds.value.add(id);
  }
}
</script>

<template>
  <div v-if="sources.length > 0" class="mt-3 space-y-2">
    <div class="text-xs text-muted-foreground flex items-center gap-1">
      <Icon name="mdi:source-branch" class="w-3.5 h-3.5" />
      {{ tr('rag.sources') }} ({{ sources.length }})
    </div>
    <div
      v-for="(source, index) in sources"
      :key="source.id"
      class="rounded-xl border border-border/30 overflow-hidden transition-all hover:border-primary/30 bg-surface/60"
    >
      <div class="p-3 space-y-2">
        <!-- Header -->
        <div class="flex items-center gap-2">
          <div
            class="h-6 w-6 rounded-md flex items-center justify-center flex-shrink-0 text-[10px] font-bold text-white"
            :style="{ backgroundColor: getCategoryColor(source.category) }"
          >
            {{ index + 1 }}
          </div>
          <span class="text-xs font-semibold truncate text-foreground flex-1">
            {{ source.title }}
          </span>
          <span
            class="px-1.5 py-0 h-4 text-[9px] rounded border font-normal flex-shrink-0"
            :style="{
              backgroundColor: `${getCategoryColor(source.category)}15`,
              color: getCategoryColor(source.category),
              borderColor: `${getCategoryColor(source.category)}30`,
            }"
          >
            {{ source.category }}
          </span>
          <button
            class="flex-shrink-0"
            @click="toggleExpand(source.id)"
          >
            <Icon
              name="mdi:chevron-down"
              class="w-4 h-4 text-muted-foreground transition-transform"
              :class="{ 'rotate-180': expandedIds.has(source.id) }"
            />
          </button>
        </div>

        <!-- Content Preview (always visible) -->
        <p class="text-[11px] text-muted-foreground leading-relaxed line-clamp-2 pl-8">
          {{ source.content.length > 100 ? source.content.slice(0, 100) + '...' : source.content }}
        </p>

        <!-- Confidence Bar - green gradient -->
        <div class="flex items-center gap-2 pl-8">
          <span class="text-[10px] text-muted-foreground flex-shrink-0">{{ tr('search.confidence') }}</span>
          <div class="flex-1 h-1.5 rounded-full bg-muted overflow-hidden">
            <div
              class="h-full rounded-full bg-gradient-to-r from-emerald-300 to-emerald-600 transition-all duration-500"
              :style="{
                width: `${Math.max(20, Math.min(100, Math.max(0, Math.min(1, source.score)) * 100))}%`,
                opacity: Math.max(0.3, Math.min(1.0, source.score)),
              }"
            />
          </div>
          <span class="text-[10px] font-semibold flex-shrink-0 w-10 text-right text-emerald-600 dark:text-emerald-400">
            {{ (Math.max(0, Math.min(1, source.score)) * 100).toFixed(1) }}%
          </span>
        </div>
      </div>

      <!-- Expandable full content -->
      <div
        class="source-card-content"
        :class="expandedIds.has(source.id) ? 'expanded' : 'collapsed'"
      >
        <div class="px-3 pb-3 pt-0 text-xs text-muted-foreground leading-relaxed border-t border-border/50">
          <p class="pt-2">{{ source.content }}</p>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.source-card-content.collapsed {
  max-height: 0;
  overflow: hidden;
  opacity: 0;
}
.source-card-content.expanded {
  max-height: 1000px;
  opacity: 1;
  transition: all 0.3s ease;
}
</style>
