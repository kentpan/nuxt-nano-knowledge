<script setup lang="ts">
import type { KnowledgeDocument } from '~/types/knowledge';

const props = defineProps<{
  documents: Omit<KnowledgeDocument, 'embedding'>[];
  kbInitialized: boolean;
  docCount: number;
  vectorCount: number;
  categories: string[];
  selectedCategory: string;
  searchQuery: string;
  isOpen: boolean;
}>();

const emit = defineEmits<{
  'update:isOpen': [value: boolean];
  'update:selectedCategory': [value: string];
  'update:searchQuery': [value: string];
  'init-kb': [];
  'add-document': [];
  'delete-document': [id: string];
}>();

const { isMobile } = useMediaQuery();
const { tr } = useI18n();

const filteredDocs = computed(() => {
  let docs = props.documents;
  if (props.selectedCategory && props.selectedCategory !== '全部') {
    docs = docs.filter((d) => d.category === props.selectedCategory);
  }
  if (props.searchQuery) {
    const q = props.searchQuery.toLowerCase();
    docs = docs.filter(
      (d) =>
        d.title.toLowerCase().includes(q) ||
        d.content.toLowerCase().includes(q) ||
        d.tags.some((t) => t.toLowerCase().includes(q))
    );
  }
  return docs;
});

const allCategories = computed(() => ['全部', ...props.categories]);
</script>

<template>
  <!-- Sidebar -->
  <aside
    class="flex-shrink-0 border-r border-border bg-surface flex flex-col transition-all duration-300 ease-in-out overflow-hidden h-full"
    :class="[
      isOpen ? 'w-80' : 'w-0',
      isMobile ? 'fixed inset-y-0 left-0 z-50' : 'relative z-auto',
      isMobile ? (isOpen ? 'translate-x-0' : '-translate-x-full') : '',
    ]"
  >
    <div class="w-80 flex flex-col h-full">
      <!-- Header -->
      <div class="flex items-center justify-between px-4 py-3 border-b border-border">
        <div class="flex items-center gap-2.5">
          <div class="h-7 w-7 rounded-lg bg-primary/10 flex items-center justify-center">
            <Icon name="mdi:book-open-variant" class="w-4 h-4 text-primary" />
          </div>
          <h2 class="font-semibold text-sm">{{ tr('sidebar.title') }}</h2>
        </div>
        <div class="flex items-center gap-1">
          <!-- Mobile close button -->
          <button
            v-if="isMobile"
            class="p-1.5 rounded-lg hover:bg-muted transition-colors h-7 w-7 flex items-center justify-center"
            @click="emit('update:isOpen', false)"
          >
            <Icon name="mdi:close" class="w-4 h-4" />
          </button>
          <!-- Desktop close button -->
          <button
            v-else
            class="p-1.5 rounded-lg hover:bg-muted transition-colors h-7 w-7 hidden md:flex items-center justify-center"
            @click="emit('update:isOpen', false)"
          >
            <Icon name="mdi:dock-left" class="w-4 h-4" />
          </button>
        </div>
      </div>

      <!-- KB Status -->
      <div class="px-4 pt-4 pb-2 space-y-3">
        <div v-if="kbInitialized" class="rounded-xl bg-muted/50 p-3 space-y-2.5">
          <div class="flex items-center justify-between">
            <div class="flex items-center gap-2">
              <div
                class="h-2 w-2 rounded-full"
                :class="kbInitialized ? 'bg-emerald-500' : 'bg-amber-400'"
              />
              <span class="text-xs font-medium">
                {{ kbInitialized ? tr('sidebar.ready') : tr('sidebar.notReady') }}
              </span>
            </div>
            <span class="px-1.5 py-0 text-[10px] font-normal rounded border border-border">
              {{ tr('app.version') }}
            </span>
          </div>
          <div class="grid grid-cols-2 gap-3">
            <div class="text-center">
              <p class="text-lg font-bold text-foreground">{{ docCount }}</p>
              <p class="text-[10px] text-muted-foreground">{{ tr('sidebar.documents') }}</p>
            </div>
            <div class="text-center">
              <p class="text-lg font-bold text-foreground">{{ vectorCount }}</p>
              <p class="text-[10px] text-muted-foreground">{{ tr('sidebar.vectors') }}</p>
            </div>
          </div>
        </div>

        <!-- Init button -->
        <button
          v-if="!kbInitialized"
          class="w-full flex items-center justify-center gap-1.5 px-3 py-2 bg-primary text-primary-foreground rounded-xl text-sm font-medium hover:bg-primary-dark transition-colors"
          @click="emit('init-kb')"
        >
          <Icon name="mdi:sparkles" class="w-4 h-4" />
          {{ tr('sidebar.init') }}
        </button>

        <!-- Rebuild + Add Doc buttons -->
        <div v-if="kbInitialized" class="flex gap-2">
          <button
            class="flex-1 flex items-center justify-center gap-1.5 px-3 py-2 border border-border rounded-lg text-sm hover:bg-muted transition-colors"
            @click="emit('init-kb')"
          >
            <Icon name="mdi:refresh" class="w-3.5 h-3.5" />
            {{ tr('sidebar.rebuild') }}
          </button>
          <button
            class="flex-1 flex items-center justify-center gap-1.5 px-3 py-2 border border-border rounded-lg text-sm hover:bg-muted transition-colors"
            @click="emit('add-document')"
          >
            <Icon name="mdi:plus" class="w-3.5 h-3.5" />
            {{ tr('sidebar.addDoc') }}
          </button>
        </div>
      </div>

      <!-- Separator -->
      <div class="mx-4 border-t border-border" />

      <!-- Search + Categories + Document list -->
      <div class="flex-1 overflow-hidden flex flex-col">
        <!-- Search -->
        <div class="px-3 pt-3 pb-1 space-y-2">
          <div class="relative">
            <Icon name="mdi:magnify" class="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
            <input
              type="text"
              :placeholder="tr('sidebar.search')"
              class="w-full pl-8 pr-3 py-2 text-xs bg-muted rounded-lg border-none outline-none focus:ring-2 focus:ring-primary/30 transition-shadow placeholder:text-muted-foreground h-8"
              :value="searchQuery"
              @input="emit('update:searchQuery', ($event.target as HTMLInputElement).value)"
            />
          </div>

          <!-- Category filters -->
          <div v-if="categories.length > 1" class="flex gap-1 flex-wrap">
            <button
              v-for="cat in allCategories"
              :key="cat"
              class="text-[10px] px-2 py-0.5 rounded-full transition-colors"
              :class="
                selectedCategory === cat
                  ? 'bg-primary text-primary-foreground'
                  : 'bg-muted text-muted-foreground hover:text-foreground'
              "
              @click="emit('update:selectedCategory', cat)"
            >
              {{ cat === '全部' ? tr('sidebar.all') : cat }}
            </button>
          </div>

          <!-- Doc list header -->
          <div class="flex items-center justify-between px-1">
            <p class="text-[10px] font-medium text-muted-foreground uppercase tracking-wider">
              {{ tr('sidebar.docList') }}
            </p>
            <p class="text-[10px] text-muted-foreground">
              {{ filteredDocs.length }} / {{ documents.length }}
            </p>
          </div>
        </div>

        <!-- Document list -->
        <div class="flex-1 overflow-y-auto px-2 pb-4">
          <div v-if="filteredDocs.length === 0" class="flex flex-col items-center justify-center py-12 text-muted-foreground">
            <Icon name="mdi:file-document-outline" class="w-8 h-8 mb-2 opacity-30" />
            <p class="text-xs">
              {{ searchQuery || selectedCategory !== '全部' ? tr('sidebar.noMatch') : tr('sidebar.noDocs') }}
            </p>
          </div>
          <div v-else class="space-y-0.5">
            <div
              v-for="doc in filteredDocs"
              :key="doc.id"
              class="group flex items-start gap-2.5 rounded-lg px-2.5 py-2 hover:bg-accent/50 transition-colors cursor-default"
            >
              <div class="h-7 w-7 rounded-md bg-muted flex items-center justify-center flex-shrink-0 mt-0.5">
                <Icon name="mdi:file-document-outline" class="w-3.5 h-3.5 text-muted-foreground" />
              </div>
              <div class="flex-1 min-w-0">
                <p class="text-xs font-medium leading-tight truncate">{{ doc.title }}</p>
                <div class="flex items-center gap-1 mt-1">
                  <span class="px-1.5 py-0 h-4 text-[9px] rounded bg-muted text-muted-foreground font-normal">
                    {{ doc.category }}
                  </span>
                  <span
                    v-for="tag in doc.tags.slice(0, 2)"
                    :key="tag"
                    class="text-[9px] text-muted-foreground"
                  >
                    #{{ tag }}
                  </span>
                </div>
              </div>
              <button
                class="h-6 w-6 opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0 p-0.5 rounded-md hover:bg-red-500/10 text-red-500"
                @click="emit('delete-document', doc.id)"
                :title="tr('sidebar.deleteDoc')"
              >
                <Icon name="mdi:delete" class="w-3 h-3" />
              </button>
            </div>
          </div>
        </div>
      </div>

      <!-- Footer -->
      <div class="px-4 py-2.5 border-t border-border">
        <p class="text-[10px] text-muted-foreground text-center">
          {{ tr('sidebar.footer') }}
        </p>
      </div>
    </div>
  </aside>
</template>
