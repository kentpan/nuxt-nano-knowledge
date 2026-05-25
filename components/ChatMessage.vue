<script setup lang="ts">
import type { ChatMessage, SearchResult } from '~/types/knowledge';

const props = defineProps<{
  message: ChatMessage;
  showAvatar?: boolean;
  thinkingExpanded?: boolean;
  sourcesExpanded?: boolean;
  locale?: 'zh' | 'en';
}>();

const emit = defineEmits<{
  'toggle-thinking': [];
  'toggle-sources': [];
}>();

const { render } = useMarkdown();
const { tr, locale } = useI18n();

const renderedContent = computed(() => {
  if (props.message.role === 'assistant') {
    if (props.message.isStreaming) {
      return props.message.content;
    }
    return render(props.message.content);
  }
  return props.message.content;
});

// ---- formatSearchStatus helper ----
function formatSearchStatus(statusKey: string): string {
  if (statusKey.startsWith('search.received:')) {
    const query = statusKey.replace('search.received:', '');
    return tr('search.received', { query });
  }
  if (statusKey.startsWith('search.found:')) {
    const count = statusKey.replace('search.found:', '');
    return tr('search.found', { count: parseInt(count) });
  }
  const map: Record<string, string> = {
    'search.preparing': 'search.preparing',
    'search.thinking': 'search.thinkingStatus',
    'search.generating': 'search.generating',
    'search.noResults': 'search.noResults',
  };
  return tr(map[statusKey] || statusKey);
}

// Citation list — only show when sources are available (emitted after streaming completes)
const allCitations = computed(() => {
  const seen = new Set<string>();
  const merged: SearchResult[] = [];
  const sources = props.message.sources;
  if (sources) {
    for (const s of sources) {
      if (!seen.has(s.id)) {
        seen.add(s.id);
        merged.push(s);
      }
    }
  }
  return merged;
});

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

const formatTime = (ts: string) => {
  const d = new Date(ts);
  return d.toLocaleTimeString(props.locale === 'en' ? 'en-US' : 'zh-CN', { hour: '2-digit', minute: '2-digit' });
};
</script>

<template>
  <div
    class="message-enter flex gap-3 px-4 py-2"
    :class="message.role === 'user' ? 'flex-row-reverse' : 'flex-row'"
  >
    <!-- Avatar -->
    <div v-if="showAvatar" class="flex-shrink-0 mt-1">
      <div
        class="w-8 h-8 rounded-full flex items-center justify-center"
        :class="message.role === 'user' ? 'bg-user-bubble text-user-bubble-text' : 'bg-muted'"
      >
        <Icon
          :name="message.role === 'user' ? 'mdi:account' : 'fa-solid-robot'"
          class="w-4 h-4"
        />
      </div>
    </div>

    <!-- Bubble -->
    <div
      class="max-w-[85%] sm:max-w-[80%] min-w-0"
      :class="message.role === 'user' ? 'items-end' : 'items-start'"
    >
      <!-- Assistant bubble -->
      <template v-if="message.role === 'assistant'">
        <div class="px-4 py-3 text-sm leading-relaxed rounded-2xl whitespace-pre-wrap break-words bg-assistant-bubble text-assistant-bubble-text rounded-tl-md border border-border/30">

          <!-- Search Status Indicator (stream mode, while streaming) -->
          <div
            v-if="message.searchStatus && message.isStreaming"
            class="flex items-center gap-2 mb-2 text-xs text-muted-foreground"
          >
            <span class="h-1.5 w-1.5 rounded-full bg-primary/60 animate-pulse" />
            <span class="text-[11px]">{{ formatSearchStatus(message.searchStatus) }}</span>
          </div>

          <!-- Thinking block (only show when done streaming and thinking exists) -->
          <ThinkingBlock
            v-if="message.thinking && !message.isStreaming"
            :thinking="message.thinking"
            :is-expanded="thinkingExpanded || false"
            :locale="locale || 'zh'"
            @toggle="emit('toggle-thinking')"
          />

          <!-- Rendered markdown -->
          <div v-if="message.content" class="markdown-body" v-html="renderedContent" />
          <span v-if="message.isStreaming && message.content" class="streaming-cursor text-primary inline-block w-0.5 h-4 bg-primary animate-pulse ml-0.5 align-text-bottom"></span>
        </div>

        <!-- Citation List - Always visible with green gradient confidence bars -->
        <div v-if="allCitations.length > 0" class="mt-2 space-y-2 ml-0">
          <div class="flex items-center gap-2">
            <Icon name="mdi:layers-outline" class="w-3.5 h-3.5 text-muted-foreground" />
            <span class="text-[11px] font-medium text-muted-foreground">
              {{ tr('rag.sources') }} ({{ allCitations.length }})
            </span>
          </div>
          <div class="space-y-2">
            <div
              v-for="(result, idx) in allCitations"
              :key="result.id || idx"
              class="rounded-xl border border-border/30 bg-surface/60 hover:bg-surface transition-all overflow-hidden"
            >
              <div class="p-3 space-y-2">
                <!-- Header -->
                <div class="flex items-center gap-2">
                  <div
                    class="h-6 w-6 rounded-md flex items-center justify-center flex-shrink-0 text-[10px] font-bold text-white"
                    :style="{ backgroundColor: getCategoryColor(result.category) }"
                  >
                    {{ idx + 1 }}
                  </div>
                  <span class="text-xs font-semibold truncate text-foreground flex-1">
                    {{ result.title }}
                  </span>
                  <span
                    class="px-1.5 py-0 h-4 text-[9px] rounded border font-normal flex-shrink-0"
                    :style="{
                      backgroundColor: `${getCategoryColor(result.category)}15`,
                      color: getCategoryColor(result.category),
                      borderColor: `${getCategoryColor(result.category)}30`,
                    }"
                  >
                    {{ result.category }}
                  </span>
                </div>

                <!-- Content Preview -->
                <p class="text-[11px] text-muted-foreground leading-relaxed line-clamp-2 pl-8">
                  {{ result.content.length > 100 ? result.content.slice(0, 100) + '...' : result.content }}
                </p>

                <!-- Confidence Bar - green gradient -->
                <div class="flex items-center gap-2 pl-8">
                  <span class="text-[10px] text-muted-foreground flex-shrink-0">{{ tr('search.confidence') }}</span>
                  <div class="flex-1 h-1.5 rounded-full bg-muted overflow-hidden">
                    <div
                      class="h-full rounded-full bg-gradient-to-r from-emerald-300 to-emerald-600 transition-all duration-500"
                      :style="{
                        width: `${Math.max(20, Math.min(100, Math.max(0, Math.min(1, result.score)) * 100))}%`,
                        opacity: Math.max(0.3, Math.min(1.0, result.score)),
                      }"
                    />
                  </div>
                  <span class="text-[10px] font-semibold flex-shrink-0 w-10 text-right text-emerald-600 dark:text-emerald-400">
                    {{ (Math.max(0, Math.min(1, result.score)) * 100).toFixed(1) }}%
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </template>

      <!-- User bubble -->
      <template v-else>
        <div class="px-4 py-2.5 text-sm leading-relaxed rounded-2xl whitespace-pre-wrap break-words bg-user-bubble text-user-bubble-text rounded-br-md">
          {{ message.content }}
        </div>
      </template>

      <!-- Time -->
      <div
        class="text-[10px] text-muted-foreground mt-1 px-1"
        :class="message.role === 'user' ? 'text-right' : 'text-left'"
      >
        {{ formatTime(message.timestamp) }}
      </div>
    </div>
  </div>
</template>
