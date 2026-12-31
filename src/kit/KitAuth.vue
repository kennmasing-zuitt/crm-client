<script setup lang="ts">
import { ref } from 'vue';

import { AuthLayout } from '../components/layout';
import { LButton, LCodeInput, LInput } from '../components/ui';

const email = ref('rep@crm.local');
const password = ref('');
const code = ref('4190');
</script>

<template>
  <section class="kit-sec" aria-label="Sign-in">
    <h2 class="t-section">Sign-in</h2>
    <div class="kit-cols">
      <div class="kit-frame">
        <AuthLayout title="Sign in">
          <div class="l-stack">
            <p class="l-auth-error" role="alert">Email or password is incorrect.</p>
            <LInput v-model="email" label="Email" type="email" autocomplete="off" />
            <LInput v-model="password" label="Password" type="password" autocomplete="off" />
            <LButton variant="primary" size="lg" block>Sign in</LButton>
          </div>
        </AuthLayout>
      </div>
      <div class="kit-frame">
        <AuthLayout title="Enter code">
          <div class="l-stack">
            <p class="l-auth-account">
              <span>rep@crm.local</span><button type="button" class="l-link-btn">Change</button>
            </p>
            <LCodeInput v-model="code" error="Code does not match. Try the current code." />
            <LButton variant="primary" size="lg" block>Verify</LButton>
          </div>
        </AuthLayout>
      </div>
    </div>
  </section>
</template>
