<script setup lang="ts">
import { ref } from 'vue';

import { AuthLayout } from '../components/layout';
import { LButton, LCodeInput, LInput } from '../components/ui';

const email = ref('sales-rep@crm.local');
const password = ref('');
const code = ref('4190');
</script>

<template>
  <section class="kit-sec">
    <h2>Sign-in</h2>
    <div class="kit-frame">
      <AuthLayout product-name="CRM" title="Sign in" release="1.0.0">
        <LInput v-model="email" label="Email" type="email" autocomplete="username" />
        <LInput v-model="password" label="Password" type="password" autocomplete="off" />
        <LButton variant="primary" block>Continue</LButton>
      </AuthLayout>
    </div>
    <div class="kit-frame">
      <AuthLayout product-name="CRM" title="Verify" release="1.0.0">
        <p class="l-acct"><span>sales-rep@crm.local</span><a href="#kit">Change</a></p>
        <LCodeInput v-model="code" label="6-digit code" />
        <LButton variant="primary" block>Verify</LButton>
      </AuthLayout>
    </div>
  </section>
</template>
