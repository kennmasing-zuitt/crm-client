<script setup lang="ts">
import { useStepAdvance } from '../composables/useStepAdvance';
import { useSession } from '../session';

// The account row of the sign-in steps: who is signing in, and the way back to step 1.
const { signInEmail } = useSession();
const { startOver } = useStepAdvance();
</script>

<template>
  <p class="l-auth-account">
    <span>{{ signInEmail }}</span>
    <button type="button" class="l-link-btn" @click="startOver">
      {{ signInEmail ? 'Change' : 'Use another account' }}
    </button>
  </p>
</template>
