export function useMediaQuery() {
  const isMobile = useState<boolean>('is-mobile', () => false);
  const isTablet = useState<boolean>('is-tablet', () => false);

  function update() {
    if (import.meta.client) {
      isMobile.value = window.innerWidth < 768;
      isTablet.value = window.innerWidth >= 768 && window.innerWidth < 1024;
    }
  }

  onMounted(() => {
    update();
    window.addEventListener('resize', update);
  });

  onUnmounted(() => {
    if (import.meta.client) {
      window.removeEventListener('resize', update);
    }
  });

  return {
    isMobile,
    isTablet,
  };
}
