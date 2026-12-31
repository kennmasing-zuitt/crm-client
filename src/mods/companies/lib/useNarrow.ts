import { onBeforeUnmount, ref } from 'vue';

/** True under 960 px (DESIGN.md's narrow layout): secondary header actions move into the menu. */
export function useNarrow() {
  const query = window.matchMedia('(max-width: 959px)');
  const narrow = ref(query.matches);
  const update = (event: MediaQueryListEvent) => (narrow.value = event.matches);
  query.addEventListener('change', update);
  onBeforeUnmount(() => query.removeEventListener('change', update));
  return narrow;
}
