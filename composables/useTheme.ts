export function useTheme() {
  const isDark = useState<boolean>('theme-dark', () => {
    if (import.meta.client) {
      const stored = localStorage.getItem('nano-search-theme');
      if (stored) return stored === 'dark';
      return window.matchMedia('(prefers-color-scheme: dark)').matches;
    }
    return false;
  });

  function toggleTheme() {
    isDark.value = !isDark.value;
  }

  watch(isDark, (val) => {
    if (import.meta.client) {
      localStorage.setItem('nano-search-theme', val ? 'dark' : 'light');
      if (val) {
        document.documentElement.classList.add('dark');
      } else {
        document.documentElement.classList.remove('dark');
      }
    }
  }, { immediate: true });

  return {
    isDark,
    toggleTheme,
  };
}
