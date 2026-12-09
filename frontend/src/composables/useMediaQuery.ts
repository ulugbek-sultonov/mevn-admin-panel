import { onScopeDispose, ref } from "vue";

/** Live `matchMedia(query).matches`. */
export function useMediaQuery(query: string) {
  const list = window.matchMedia(query);
  const matches = ref(list.matches);
  const onChange = () => (matches.value = list.matches);
  list.addEventListener("change", onChange);
  onScopeDispose(() => list.removeEventListener("change", onChange));
  return matches;
}
