<script setup lang="ts">
import type { KnowledgeDocument, KbStats } from '~/types/knowledge';

// ============================================
// Composables
// ============================================
const { isDark, toggleTheme } = useTheme();
const { isMobile } = useMediaQuery();
const { messages, addMessage, updateMessage, appendToMessage, finishMessage, clearHistory, exportAsMarkdown } = useChatHistory();
const { locale, tr, switchLocale } = useI18n();
const { isListening, interimText, startListening, stopListening } = useVoiceInput(locale.value);
const api = useKbApi();
const { render } = useMarkdown();

// ============================================
// State
// ============================================
const kbStatus = ref({
  initialized: false,
  docCount: 0,
  vectorCount: 0,
  modelLoaded: false,
});
const documents = ref<Omit<KnowledgeDocument, 'embedding'>[]>([]);
const sidebarOpen = ref(!isMobile.value);
const mobileSidebarOpen = ref(false);
const selectedCategory = ref('全部');
const searchQuery = ref('');
const isLoading = ref(false);
const addDocModalOpen = ref(false);
const statsModalOpen = ref(false);
const configOpen = ref(false);
const kbStats = ref<KbStats | null>(null);
const outputMode = ref<'stream' | 'json'>('stream');
const expandedThinking = ref<Set<string>>(new Set());
const expandedSources = ref<Set<string>>(new Set());
const isInitializing = ref(false);

// Categories extracted from documents
const categories = computed(() => {
  const cats = new Set(documents.value.map((d) => d.category));
  return Array.from(cats).sort();
});

// ============================================
// Lifecycle
// ============================================
onMounted(async () => {
  // Responsive: default sidebar state
  const mql = window.matchMedia('(min-width: 768px)');
  sidebarOpen.value = mql.matches;
  const handler = (e: MediaQueryListEvent) => {
    sidebarOpen.value = e.matches;
    if (!e.matches) mobileSidebarOpen.value = false;
  };
  mql.addEventListener('change', handler);

  try {
    const status = await api.getKbStatus();
    kbStatus.value = status;
    if (status.initialized) {
      documents.value = await api.getDocuments();
    }
  } catch (error) {
    console.error('Failed to load KB status:', error);
  }
});

// Sync voice input locale when locale changes
watch(locale, (newLocale) => {
  // Voice input composable already watches locale internally
});

// Set input from voice result when listening stops
watch([isListening, interimText], ([listening, interim]) => {
  if (!listening && interim) {
    // Will be handled in handleVoiceClick
  }
});

// Close mobile sidebar when clicking overlay
watch(mobileSidebarOpen, (open) => {
  if (open) {
    document.body.style.overflow = 'hidden';
  } else {
    document.body.style.overflow = '';
  }
});

onUnmounted(() => {
  document.body.style.overflow = '';
});

// ============================================
// KB Actions
// ============================================
async function handleInitKb() {
  isInitializing.value = true;
  try {
    const result = await api.initKb();
    kbStatus.value = {
      initialized: true,
      docCount: result.documentCount,
      vectorCount: result.vectorCount,
      modelLoaded: true,
    };
    documents.value = await api.getDocuments();

    // Add welcome message
    const welcomeText = tr('init.success', { docs: result.documentCount, vectors: result.vectorCount });
    addMessage('assistant', welcomeText);
  } catch (error) {
    console.error('Failed to initialize KB:', error);
  } finally {
    isInitializing.value = false;
  }
}

async function handleAddDocument(doc: { title: string; content: string; category: string; tags: string[] }) {
  try {
    await api.addDocument(doc);
    documents.value = await api.getDocuments();
    const status = await api.getKbStatus();
    kbStatus.value = status;
    addDocModalOpen.value = false;
  } catch (error) {
    console.error('Failed to add document:', error);
  }
}

async function handleDeleteDocument(id: string) {
  try {
    await api.deleteDocument(id);
    documents.value = await api.getDocuments();
    const status = await api.getKbStatus();
    kbStatus.value = status;
  } catch (error) {
    console.error('Failed to delete document:', error);
  }
}

// ============================================
// Unified Ask (Stream mode) - with status events
// ============================================
async function handleAskStream(query: string) {
  const userMsg = addMessage('user', query);
  isLoading.value = true;
  mobileSidebarOpen.value = false;

  const history = messages.value
    .filter((m) => m.role !== 'system' && m.content.trim())
    .slice(-10)
    .map((m) => ({ role: m.role, content: m.content }));

  const assistantMsg = addMessage('assistant', '', []);
  updateMessage(assistantMsg.id, {
    isStreaming: true,
    thinking: '',
    searchResults: [],
    sources: [],
    searchStatus: '',
  });

  try {
    await api.askUnifiedStream(
      query,
      history,
      {
        onStatus: (status) => {
          updateMessage(assistantMsg.id, { searchStatus: status });
        },
        onSearchResults: (results) => {
          updateMessage(assistantMsg.id, { searchResults: results });
        },
        onSources: (results) => {
          updateMessage(assistantMsg.id, { sources: results });
        },
        onThinking: (thinking) => {
          updateMessage(assistantMsg.id, { thinking });
        },
        onToken: (token) => {
          appendToMessage(assistantMsg.id, token);
        },
        onDone: () => {
          finishMessage(assistantMsg.id);
          isLoading.value = false;
        },
        onError: (error) => {
          appendToMessage(assistantMsg.id, `\n\n⚠️ ${error}`);
          finishMessage(assistantMsg.id);
          isLoading.value = false;
        },
      }
    );
    // Ensure loading state is cleared even if stream completes without explicit done/error
    if (isLoading.value) {
      finishMessage(assistantMsg.id);
      isLoading.value = false;
    }
  } catch (error) {
    const errMsg = error instanceof Error ? error.message : String(error);
    appendToMessage(assistantMsg.id, `\n\n⚠️ ${errMsg}`);
    finishMessage(assistantMsg.id);
    isLoading.value = false;
  }
}

// ============================================
// Unified Ask (JSON mode) - no thinking
// ============================================
async function handleAskJson(query: string) {
  const userMsg = addMessage('user', query);
  isLoading.value = true;
  mobileSidebarOpen.value = false;

  const assistantMsg = addMessage('assistant', '', []);
  updateMessage(assistantMsg.id, {
    isStreaming: true,
    thinking: '',
    searchResults: [],
    sources: [],
    searchStatus: 'search.thinking',
  });

  const history = messages.value
    .filter((m) => m.role !== 'system' && m.content.trim())
    .slice(-10)
    .map((m) => ({ role: m.role, content: m.content }));

  try {
    const result = await api.askUnified(query, history);
    updateMessage(assistantMsg.id, {
      content: result.answer,
      searchResults: result.searchResults,
      sources: result.sources,
      isStreaming: false,
      searchStatus: '',
    });
  } catch (error) {
    updateMessage(assistantMsg.id, {
      content: `❌ ${(error as Error).message}`,
      isStreaming: false,
      searchStatus: '',
    });
  } finally {
    isLoading.value = false;
  }
}

// ============================================
// Send Handler
// ============================================
function handleSend(message: string) {
  if (!message.trim() || isLoading.value || !kbStatus.value.initialized) return;
  if (outputMode.value === 'stream') {
    handleAskStream(message.trim());
  } else {
    handleAskJson(message.trim());
  }
}

// ============================================
// Other Handlers
// ============================================
function handleClearChat() {
  clearHistory();
}

function handleExportChat() {
  const md = exportAsMarkdown(locale.value);
  const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${tr('export.filename')}-${Date.now()}.md`;
  a.click();
  URL.revokeObjectURL(url);
}

async function handleShowStats() {
  statsModalOpen.value = true;
  try {
    kbStats.value = await api.getStats();
  } catch (error) {
    console.error('Failed to load stats:', error);
  }
}

function handleToggleSidebar() {
  if (isMobile.value) {
    mobileSidebarOpen.value = !mobileSidebarOpen.value;
  } else {
    sidebarOpen.value = !sidebarOpen.value;
  }
}

function handleVoiceClick() {
  if (isListening.value) {
    stopListening();
  } else {
    const supported = startListening();
    if (!supported) {
      alert(tr('input.voice.notSupported'));
    }
  }
}

function toggleThinking(msgId: string) {
  if (expandedThinking.value.has(msgId)) {
    expandedThinking.value.delete(msgId);
  } else {
    expandedThinking.value.add(msgId);
  }
}

function toggleSource(msgId: string) {
  if (expandedSources.value.has(msgId)) {
    expandedSources.value.delete(msgId);
  } else {
    expandedSources.value.add(msgId);
  }
}
</script>

<template>
  <div class="h-dvh flex bg-surface text-foreground overflow-hidden">
    <!-- Mobile Sidebar Overlay -->
    <Transition name="fade">
      <div
        v-if="mobileSidebarOpen && isMobile"
        class="fixed inset-0 z-30 bg-black/40"
        @click="mobileSidebarOpen = false"
      />
    </Transition>

    <!-- Sidebar -->
    <Sidebar
      :is-open="isMobile ? mobileSidebarOpen : sidebarOpen"
      :documents="documents"
      :kb-initialized="kbStatus.initialized"
      :doc-count="kbStatus.docCount"
      :vector-count="kbStatus.vectorCount"
      :categories="categories"
      :selected-category="selectedCategory"
      :search-query="searchQuery"
      @update:is-open="isMobile ? mobileSidebarOpen = $event : sidebarOpen = $event"
      @update:selected-category="selectedCategory = $event"
      @update:search-query="searchQuery = $event"
      @init-kb="handleInitKb"
      @add-document="() => { mobileSidebarOpen = false; addDocModalOpen = true; }"
      @delete-document="handleDeleteDocument"
    />

    <!-- Main content -->
    <main class="flex-1 flex flex-col min-w-0">
      <!-- Header - only settings button -->
      <AppHeader
        :is-dark="isDark"
        :kb-initialized="kbStatus.initialized"
        :sidebar-open="isMobile ? false : sidebarOpen"
        @toggle-sidebar="handleToggleSidebar"
        @open-config="configOpen = true"
      />

      <!-- Chat area -->
      <ChatArea
        :messages="messages"
        :is-loading="isLoading"
        :kb-initialized="kbStatus.initialized"
        :output-mode="outputMode"
        :expanded-thinking="expandedThinking"
        :expanded-sources="expandedSources"
        :is-listening="isListening"
        :interim-text="interimText"
        @send="handleSend"
        @update:output-mode="outputMode = $event"
        @clear-chat="handleClearChat"
        @export-chat="handleExportChat"
        @show-stats="handleShowStats"
        @toggle-thinking="toggleThinking"
        @toggle-source="toggleSource"
        @voice-click="handleVoiceClick"
      />
    </main>

    <!-- Modals -->
    <AddDocumentModal
      :is-open="addDocModalOpen"
      @update:is-open="addDocModalOpen = $event"
      @submit="handleAddDocument"
    />
    <StatsModal
      :is-open="statsModalOpen"
      :stats="kbStats"
      @update:is-open="statsModalOpen = $event"
    />
    <ConfigSheet
      :is-open="configOpen"
      :is-dark="isDark"
      @update:is-open="configOpen = $event"
      @toggle-theme="toggleTheme"
      @init-kb="handleInitKb"
      @show-stats="handleShowStats"
      @add-document="() => { mobileSidebarOpen = false; addDocModalOpen = true; }"
      @change-locale="switchLocale($event)"
    />
  </div>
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
