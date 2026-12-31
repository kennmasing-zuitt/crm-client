import { computed, ref } from 'vue';

/** New password typed twice. The mismatch message shows only after a submit attempt. */
export function useNewPassword() {
  const password = ref('');
  const repeat = ref('');
  const attempted = ref(false);
  const filled = computed(() => password.value.length > 0 && repeat.value.length > 0);
  const mismatch = computed(() =>
    attempted.value && password.value !== repeat.value ? 'Passwords do not match.' : '',
  );

  /** Call on submit; false means stop. */
  function check(): boolean {
    attempted.value = true;
    return password.value === repeat.value;
  }
  function clear() {
    password.value = '';
    repeat.value = '';
    attempted.value = false;
  }
  return { password, repeat, filled, mismatch, check, clear };
}
