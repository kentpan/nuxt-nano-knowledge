<script setup lang="ts">
const props = defineProps<{
  isDark: boolean;
  kbInitialized: boolean;
  sidebarOpen?: boolean;
}>();

const emit = defineEmits<{
  'toggle-sidebar': [];
  'open-config': [];
}>();

const { tr } = useI18n();
const { isMobile } = useMediaQuery();
</script>

<template>
  <header class="glass sticky top-0 z-20 flex items-center justify-between px-3 sm:px-5 py-2.5 border-b border-border bg-surface/80">
    <!-- Left: hamburger + bot info -->
    <div class="flex items-center gap-3">
      <!-- Mobile menu button -->
      <button
        class="p-2 rounded-lg hover:bg-muted transition-colors md:hidden"
        @click="emit('toggle-sidebar')"
        :aria-label="tr('header.config')"
      >
        <Icon name="mdi:menu" class="w-5 h-5" />
      </button>
      <!-- Desktop: show sidebar toggle only when sidebar is closed -->
      <button
        v-if="!sidebarOpen"
        class="p-2 rounded-lg hover:bg-muted transition-colors hidden md:flex"
        @click="emit('toggle-sidebar')"
      >
        <Icon name="mdi:dock-left" class="w-4 h-4" />
      </button>
      <div class="flex items-center gap-2.5">
        <div class="relative">
          <div class="w-9 h-9 rounded-full bg-primary flex items-center justify-center">
            <Icon name="fa-solid-robot" class="w-5 h-5 text-primary-foreground" />
          </div>
          <div
            class="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full border-2 border-surface"
            :class="kbInitialized ? 'bg-green-500' : 'bg-gray-400'"
          />
        </div>
        <div class="hidden sm:block">
          <h1 class="text-sm font-semibold leading-tight">{{ tr('app.title') }}</h1>
          <p class="text-[11px] text-muted-foreground">{{ tr('app.subtitle') }}</p>
        </div>
      </div>
    </div>

    <!-- Right: only settings button -->
    <div class="flex items-center gap-1">
      <button
        class="p-2 rounded-lg hover:bg-muted transition-colors"
        :title="tr('header.config')"
        @click="emit('open-config')"
      >
        <Icon name="mdi:cog" class="w-4 h-4" />
      </button>
    </div>
  </header>
</template>
