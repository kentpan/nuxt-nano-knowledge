<template>
  <button
    class="p-2 rounded-lg hover:bg-muted transition-colors"
    :title="isDark ? '浅色模式' : '深色模式'"
    @click="toggleTheme"
  >
    <Icon
      :name="isDark ? 'mdi:weather-sunny' : 'mdi:weather-night'"
      class="w-5 h-5"
    />
  </button>
</template>

<script setup lang="ts">
const { isDark, toggleTheme } = useTheme();
</script>
