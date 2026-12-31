<script setup lang="ts">
import { LBadge, LDataRow } from '@/components/ui';
import { formatDateTime } from '@/lib/format/dates';

import { isLocked, statusBadge } from '../lib/display';
import type { Account } from '../users.api';

defineProps<{ account: Account }>();
</script>

<template>
  <section class="l-section">
    <h3><span class="l-n">02</span>Sign-in</h3>
    <dl class="l-datarows account-rows">
      <LDataRow label="Status">
        <LBadge :tone="statusBadge(account).tone">{{ statusBadge(account).label }}</LBadge>
      </LDataRow>
      <LDataRow
        v-if="isLocked(account)"
        label="Locked until"
        :value="formatDateTime(account.lockedUntil)"
      />
      <LDataRow label="Password">
        <LBadge v-if="account.mustChangePassword" tone="amber">Temporary</LBadge>
        <template v-else>Set</template>
      </LDataRow>
      <LDataRow label="Authenticator">
        <template v-if="account.totpEnrolled">Enrolled</template>
        <LBadge v-else tone="amber">Not set up</LBadge>
      </LDataRow>
      <LDataRow label="Last sign-in">
        <template v-if="account.lastSignInAt">
          {{ formatDateTime(account.lastSignInAt) }}
        </template>
        <span v-else class="l-faint">Never</span>
      </LDataRow>
    </dl>
  </section>
</template>
