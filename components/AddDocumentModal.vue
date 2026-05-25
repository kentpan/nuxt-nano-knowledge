<script setup lang="ts">
const props = defineProps<{
  isOpen: boolean;
}>();

const emit = defineEmits<{
  'update:isOpen': [value: boolean];
  'submit': [doc: { title: string; content: string; category: string; tags: string[] }];
}>();

const { tr } = useI18n();

const title = ref('');
const content = ref('');
const category = ref('AI');
const tagsStr = ref('');

const categories = ['AI', '前端', '数据库', '设计模式', '编程语言', 'UI设计', '搜索技术', '未分类'];

function handleSubmit() {
  if (!title.value.trim() || !content.value.trim()) return;
  const tags = tagsStr.value.split(/[,，\s]+/).filter(Boolean);
  emit('submit', {
    title: title.value.trim(),
    content: content.value.trim(),
    category: category.value,
    tags,
  });
  resetForm();
}

function resetForm() {
  title.value = '';
  content.value = '';
  category.value = 'AI';
  tagsStr.value = '';
}

function close() {
  emit('update:isOpen', false);
}
</script>

<template>
  <Teleport to="body">
    <Transition name="fade">
      <div v-if="isOpen" class="fixed inset-0 z-[60] flex items-center justify-center p-4">
        <div class="absolute inset-0 bg-black/40 backdrop-blur-sm" @click="close" />
        <div class="relative w-full max-w-lg bg-surface rounded-2xl shadow-xl border border-border overflow-hidden">
          <!-- Header -->
          <div class="flex items-center justify-between px-6 py-4 border-b border-border">
            <div class="flex items-center gap-2">
              <Icon name="mdi:file-plus" class="w-5 h-5 text-primary" />
              <h3 class="font-semibold">{{ tr('addDoc.title') }}</h3>
            </div>
            <button class="p-1.5 rounded-lg hover:bg-muted transition-colors" @click="close">
              <Icon name="mdi:close" class="w-5 h-5" />
            </button>
          </div>

          <!-- Body -->
          <div class="px-6 py-4 space-y-4">
            <div>
              <label class="block text-sm font-medium mb-1.5">{{ tr('addDoc.docTitle') }}</label>
              <input
                v-model="title"
                type="text"
                :placeholder="tr('addDoc.docTitlePlaceholder')"
                class="w-full px-3 py-2.5 text-sm bg-muted rounded-xl border-none outline-none focus:ring-2 focus:ring-primary/30 transition-shadow placeholder:text-muted-foreground"
              />
            </div>
            <div>
              <label class="block text-sm font-medium mb-1.5">{{ tr('addDoc.content') }}</label>
              <textarea
                v-model="content"
                :placeholder="tr('addDoc.contentPlaceholder')"
                rows="6"
                class="w-full px-3 py-2.5 text-sm bg-muted rounded-xl border-none outline-none focus:ring-2 focus:ring-primary/30 transition-shadow resize-none placeholder:text-muted-foreground"
              />
            </div>
            <div class="flex gap-4">
              <div class="flex-1">
                <label class="block text-sm font-medium mb-1.5">{{ tr('addDoc.category') }}</label>
                <select
                  v-model="category"
                  class="w-full px-3 py-2.5 text-sm bg-muted rounded-xl border-none outline-none focus:ring-2 focus:ring-primary/30 transition-shadow"
                >
                  <option v-for="cat in categories" :key="cat" :value="cat">{{ cat }}</option>
                </select>
              </div>
              <div class="flex-1">
                <label class="block text-sm font-medium mb-1.5">{{ tr('addDoc.tags') }}</label>
                <input
                  v-model="tagsStr"
                  type="text"
                  :placeholder="tr('addDoc.tagsPlaceholder')"
                  class="w-full px-3 py-2.5 text-sm bg-muted rounded-xl border-none outline-none focus:ring-2 focus:ring-primary/30 transition-shadow placeholder:text-muted-foreground"
                />
              </div>
            </div>
          </div>

          <!-- Footer -->
          <div class="flex justify-end gap-3 px-6 py-4 border-t border-border">
            <button
              class="px-4 py-2 text-sm rounded-xl hover:bg-muted transition-colors"
              @click="close"
            >
              {{ tr('addDoc.cancel') }}
            </button>
            <button
              class="px-4 py-2 text-sm rounded-xl bg-primary text-primary-foreground font-medium hover:bg-primary-dark transition-colors disabled:opacity-50"
              :disabled="!title.trim() || !content.trim()"
              @click="handleSubmit"
            >
              {{ tr('addDoc.add') }}
            </button>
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
