<script setup lang="ts">
const props = defineProps<{
  isOpen: boolean;
  isDark: boolean;
}>();

const emit = defineEmits<{
  'update:isOpen': [value: boolean];
  'toggle-theme': [];
  'init-kb': [];
  'show-stats': [];
  'add-document': [];
  'change-locale': [locale: 'zh' | 'en'];
}>();

const { locale, tr } = useI18n();

function close() {
  emit('update:isOpen', false);
}
</script>

<template>
  <Teleport to="body">
    <Transition name="fade">
      <div v-if="isOpen" class="fixed inset-0 z-50 flex items-start justify-end pt-[52px] pr-3 sm:pr-5">
        <!-- Backdrop -->
        <div class="absolute inset-0 bg-black/40 backdrop-blur-sm" @click="close" />

        <!-- Sheet panel - flush to header -->
        <div
          class="relative w-full sm:w-80 bg-surface rounded-xl sm:rounded-xl shadow-xl border border-border overflow-hidden flex flex-col max-h-[calc(100vh-60px)]"
          style="animation: slideDown 0.2s ease-out"
        >
          <!-- Header -->
          <div class="flex items-center justify-between px-5 py-4 border-b border-border">
            <div class="flex items-center gap-2">
              <Icon name="mdi:cog" class="w-5 h-5 text-primary" />
              <h3 class="font-semibold text-sm">{{ tr('config.title') }}</h3>
            </div>
            <button
              class="p-1.5 rounded-lg hover:bg-muted transition-colors"
              @click="close"
            >
              <Icon name="mdi:close" class="w-5 h-5" />
            </button>
          </div>

          <!-- Body -->
          <div class="flex-1 overflow-y-auto px-5 py-4 space-y-5">
            <!-- Language -->
            <div>
              <label class="block text-xs font-medium text-muted-foreground mb-2">{{ tr('config.language') }}</label>
              <div class="flex gap-2">
                <button
                  class="flex-1 px-3 py-2 text-sm rounded-xl border transition-colors"
                  :class="locale === 'zh'
                    ? 'border-primary bg-primary/10 text-primary font-medium'
                    : 'border-border bg-surface text-muted-foreground hover:bg-muted'"
                  @click="emit('change-locale', 'zh')"
                >
                  {{ tr('config.languageZh') }}
                </button>
                <button
                  class="flex-1 px-3 py-2 text-sm rounded-xl border transition-colors"
                  :class="locale === 'en'
                    ? 'border-primary bg-primary/10 text-primary font-medium'
                    : 'border-border bg-surface text-muted-foreground hover:bg-muted'"
                  @click="emit('change-locale', 'en')"
                >
                  {{ tr('config.languageEn') }}
                </button>
              </div>
            </div>

            <!-- Theme -->
            <div>
              <label class="block text-xs font-medium text-muted-foreground mb-2">{{ tr('config.theme') }}</label>
              <div class="flex gap-2">
                <button
                  class="flex-1 flex items-center justify-center gap-1.5 px-3 py-2 text-sm rounded-xl border transition-colors"
                  :class="!isDark
                    ? 'border-primary bg-primary/10 text-primary font-medium'
                    : 'border-border bg-surface text-muted-foreground hover:bg-muted'"
                  @click="isDark && emit('toggle-theme')"
                >
                  <Icon name="mdi:weather-sunny" class="w-4 h-4" />
                  {{ tr('config.themeLight') }}
                </button>
                <button
                  class="flex-1 flex items-center justify-center gap-1.5 px-3 py-2 text-sm rounded-xl border transition-colors"
                  :class="isDark
                    ? 'border-primary bg-primary/10 text-primary font-medium'
                    : 'border-border bg-surface text-muted-foreground hover:bg-muted'"
                  @click="!isDark && emit('toggle-theme')"
                >
                  <Icon name="mdi:weather-night" class="w-4 h-4" />
                  {{ tr('config.themeDark') }}
                </button>
              </div>
            </div>

            <!-- KB Actions -->
            <div>
              <label class="block text-xs font-medium text-muted-foreground mb-2">{{ tr('config.kb') }}</label>
              <div class="space-y-2">
                <button
                  class="w-full flex items-center gap-2.5 px-3 py-2.5 text-sm rounded-xl border border-border hover:bg-muted transition-colors text-left"
                  @click="emit('init-kb'); close()"
                >
                  <Icon name="mdi:refresh" class="w-4 h-4 text-primary" />
                  <div>
                    <div class="font-medium">{{ tr('config.rebuild') }}</div>
                    <div class="text-[10px] text-muted-foreground">{{ tr('config.rebuildDesc') }}</div>
                  </div>
                </button>
                <button
                  class="w-full flex items-center gap-2.5 px-3 py-2.5 text-sm rounded-xl border border-border hover:bg-muted transition-colors text-left"
                  @click="emit('show-stats'); close()"
                >
                  <Icon name="mdi:chart-bar" class="w-4 h-4 text-primary" />
                  <div>
                    <div class="font-medium">{{ tr('config.stats') }}</div>
                  </div>
                </button>
                <button
                  class="w-full flex items-center gap-2.5 px-3 py-2.5 text-sm rounded-xl border border-border hover:bg-muted transition-colors text-left"
                  @click="emit('add-document'); close()"
                >
                  <Icon name="mdi:file-plus" class="w-4 h-4 text-primary" />
                  <div>
                    <div class="font-medium">{{ tr('config.addDoc') }}</div>
                  </div>
                </button>
              </div>
            </div>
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
@keyframes slideDown {
  from {
    transform: translateY(-8px);
    opacity: 0;
  }
  to {
    transform: translateY(0);
    opacity: 1;
  }
}
</style>
