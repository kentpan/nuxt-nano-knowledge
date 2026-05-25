<script setup lang="ts">
import type { ChatMessage } from '~/types/knowledge';

const props = defineProps<{
  messages: ChatMessage[];
  isLoading: boolean;
  kbInitialized: boolean;
  outputMode: 'stream' | 'json';
  expandedThinking: Set<string>;
  expandedSources: Set<string>;
  isListening: boolean;
  interimText: string;
}>();

const emit = defineEmits<{
  'send': [message: string];
  'update:outputMode': [mode: 'stream' | 'json'];
  'clear-chat': [];
  'export-chat': [];
  'show-stats': [];
  'toggle-thinking': [msgId: string];
  'toggle-source': [msgId: string];
  'voice-click': [];
}>();

const { tr, locale } = useI18n();

const inputText = ref('');
const chatArea = ref<HTMLElement | null>(null);
const textareaRef = ref<HTMLTextAreaElement | null>(null);

const canSend = computed(() => inputText.value.trim().length > 0 && !props.isLoading);

function handleSend() {
  if (!canSend.value) return;
  emit('send', inputText.value.trim());
  inputText.value = '';
  if (textareaRef.value) {
    textareaRef.value.style.height = 'auto';
  }
}

function handleKeydown(e: KeyboardEvent) {
  if (e.key === 'Enter' && !e.shiftKey) {
    e.preventDefault();
    handleSend();
  }
}

function handleInput() {
  if (textareaRef.value) {
    textareaRef.value.style.height = 'auto';
    textareaRef.value.style.height = Math.min(textareaRef.value.scrollHeight, 120) + 'px';
  }
}

function formatTimeSeparator(ts: string): string {
  const d = new Date(ts);
  const now = new Date();
  const isToday = d.toDateString() === now.toDateString();
  if (isToday) {
    return d.toLocaleTimeString(locale.value === 'en' ? 'en-US' : 'zh-CN', { hour: '2-digit', minute: '2-digit' });
  }
  return d.toLocaleDateString(locale.value === 'en' ? 'en-US' : 'zh-CN', { month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' });
}

function shouldShowSeparator(index: number): boolean {
  if (index === 0) return true;
  const prev = props.messages[index - 1];
  const curr = props.messages[index];
  if (!prev || !curr) return true;
  const gap = new Date(curr.timestamp).getTime() - new Date(prev.timestamp).getTime();
  return gap > 5 * 60 * 1000; // 5 minutes
}

function scrollToBottom() {
  nextTick(() => {
    if (chatArea.value) {
      chatArea.value.scrollTop = chatArea.value.scrollHeight;
    }
  });
}

// Watch for new messages and scroll
watch(
  () => props.messages.length,
  () => scrollToBottom()
);

watch(
  () => props.messages[props.messages.length - 1]?.content?.length,
  () => scrollToBottom()
);

watch(
  () => props.messages[props.messages.length - 1]?.thinking?.length,
  () => scrollToBottom()
);

watch(
  () => props.messages[props.messages.length - 1]?.searchStatus,
  () => scrollToBottom()
);

onMounted(() => {
  scrollToBottom();
});
</script>

<template>
  <div class="flex-1 flex flex-col min-h-0">
    <!-- Messages area -->
    <div ref="chatArea" class="flex-1 overflow-y-auto">
      <ClientOnly>
        <!-- Empty state -->
        <ChatEmpty
          v-if="messages.length === 0 && !isLoading"
          :kb-initialized="kbInitialized"
          @send="(q) => emit('send', q)"
          @init-kb="() => {}"
        />

        <!-- Message list -->
        <div v-else class="py-4 space-y-1">
          <!-- Time separators + messages -->
          <template v-for="(msg, index) in messages" :key="msg.id">
            <div
              v-if="shouldShowSeparator(index)"
              class="flex items-center justify-center py-3"
            >
              <span class="px-3 py-1 text-[10px] text-muted-foreground bg-muted rounded-full">
                {{ formatTimeSeparator(msg.timestamp) }}
              </span>
            </div>
            <ChatMessage
              :message="msg"
              :show-avatar="true"
              :thinking-expanded="expandedThinking.has(msg.id)"
              :sources-expanded="expandedSources.has(msg.id)"
              :locale="locale"
              @toggle-thinking="emit('toggle-thinking', msg.id)"
              @toggle-source="emit('toggle-source', msg.id)"
            />
          </template>
        </div>
      </ClientOnly>
    </div>

    <!-- Input area - with safe area padding for H5 mobile -->
    <div class="glass border-t border-border bg-surface/80 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
      <div class="max-w-3xl mx-auto px-3 sm:px-6 py-3">
        <!-- Control Bar -->
        <div class="flex items-center gap-2 mb-2 flex-wrap">
          <!-- Stream / JSON Toggle -->
          <div class="flex items-center gap-2 rounded-lg bg-muted px-2.5 py-1.5 border border-border/40">
            <Icon
              :name="outputMode === 'stream' ? 'mdi:flash' : 'mdi:code-json'"
              class="w-3.5 h-3.5 shrink-0 text-primary"
            />
            <span class="text-[11px] font-medium text-muted-foreground whitespace-nowrap">
              {{ outputMode === 'stream' ? tr('controls.stream') : tr('controls.json') }}
            </span>
            <button
              type="button"
              role="switch"
              :aria-checked="outputMode === 'stream'"
              class="relative inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
              :class="outputMode === 'stream' ? 'bg-primary' : 'bg-border'"
              @click="emit('update:outputMode', outputMode === 'stream' ? 'json' : 'stream')"
            >
              <span
                class="pointer-events-none inline-block h-4 w-4 rounded-full bg-white shadow-sm ring-0 transition-transform duration-200 ease-in-out"
                :class="outputMode === 'stream' ? 'translate-x-4' : 'translate-x-0.5'"
              />
            </button>
          </div>

          <div class="flex-1" />

          <!-- Stats button -->
          <button
            class="h-7 px-2 text-[11px] gap-1 flex items-center rounded-lg hover:bg-muted transition-colors text-muted-foreground"
            @click="emit('show-stats')"
          >
            <Icon name="mdi:chart-bar" class="w-3.5 h-3.5" />
            <span class="hidden sm:inline">{{ tr('controls.stats') }}</span>
          </button>

          <!-- Clear session -->
          <button
            v-if="messages.length > 0"
            class="h-7 px-2 text-[11px] gap-1 flex items-center rounded-lg hover:bg-muted transition-colors text-muted-foreground"
            @click="emit('clear-chat')"
          >
            <Icon name="mdi:delete-outline" class="w-3.5 h-3.5" />
            <span class="hidden sm:inline">{{ tr('controls.clearChat') }}</span>
          </button>

          <!-- Export -->
          <button
            v-if="messages.length > 0"
            class="h-7 px-2 text-[11px] gap-1 flex items-center rounded-lg hover:bg-muted transition-colors text-muted-foreground"
            @click="emit('export-chat')"
          >
            <Icon name="mdi:download" class="w-3.5 h-3.5" />
            <span class="hidden sm:inline">{{ tr('controls.exportChat') }}</span>
          </button>
        </div>

        <!-- Text input row -->
        <div class="flex items-center gap-2 rounded-2xl border border-border bg-muted/40 px-2 py-1.5 focus-within:ring-2 focus-within:ring-primary/20 focus-within:border-primary/40 transition-all shadow-sm">
          <!-- Voice button -->
          <button
            type="button"
            class="shrink-0 size-9 rounded-full inline-flex items-center justify-center self-center transition-colors"
            :class="isListening
              ? 'bg-red-500 text-white animate-pulse'
              : 'text-muted-foreground hover:bg-accent'"
            @click="emit('voice-click')"
            :title="tr('input.voice')"
          >
            <Icon
              :name="isListening ? 'mdi:microphone-off' : 'mdi:microphone'"
              class="size-4"
            />
          </button>

          <div class="flex-1 relative min-w-0 flex items-center">
            <textarea
              ref="textareaRef"
              v-model="inputText"
              :placeholder="kbInitialized
                ? isListening ? tr('input.voice.listening') : tr('input.placeholder')
                : tr('input.placeholderNotReady')"
              rows="1"
              class="w-full text-sm bg-transparent border-none outline-none focus-visible:ring-0 focus-visible:ring-offset-0 px-1 py-2 leading-5 placeholder:text-muted-foreground min-h-9 max-h-[120px] resize-none"
              :disabled="isLoading || !kbInitialized"
              @keydown="handleKeydown"
              @input="handleInput"
            />
            <!-- Voice interim text overlay -->
            <div
              v-if="isListening && interimText"
              class="absolute inset-0 flex items-center px-1 py-2 text-sm text-primary pointer-events-none"
            >
              {{ interimText }}
            </div>
          </div>

          <button
            type="button"
            class="shrink-0 size-9 rounded-xl inline-flex items-center justify-center self-center transition-colors"
            :class="canSend ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'"
            :disabled="!canSend"
            @click="handleSend"
          >
            <Icon
              :name="isLoading ? 'mdi:loading' : 'mdi:send'"
              class="size-4"
              :class="{ 'animate-spin': isLoading }"
            />
          </button>
        </div>

        <p class="text-[10px] text-muted-foreground/70 text-center mt-1.5">
          {{ tr('app.powered') }}
        </p>
      </div>
    </div>
  </div>
</template>
