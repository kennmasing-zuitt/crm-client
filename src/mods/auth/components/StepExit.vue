<script setup lang="ts">
import { useStepAdvance } from '../composables/useStepAdvance';
import { useSession } from '../session';

// The account row of the sign-in steps: who is signing in, and the way back to step 1.
const { signInEmail } = useSession();
const { startOver } = useStepAdvance();
</script>

<template>
  <p class="l-acct">
    <span>{{ signInEmail }}</span>
    <button type="button" class="step-exit" @click="startOver">
      {{ signInEmail ? 'Change' : 'Use another account' }}
    </button>
  </p>
</template>

<style scoped>
.step-exit {
  border: 0;
  padding: 0;
  background: none;
  color: var(--blue-700);
  font: inherit;
  cursor: pointer;
  white-space: nowrap;
}
.step-exit:hover {
  text-decoration: underline;
}
</style>
