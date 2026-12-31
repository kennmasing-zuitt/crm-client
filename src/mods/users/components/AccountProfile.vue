<script setup lang="ts">
import { LBadge, LDataRow } from '@/components/ui';
import { formatDateTime } from '@/lib/format/dates';
import { displayName } from '@/lib/format/names';

import type { Account } from '../users.api';

defineProps<{ account: Account }>();
</script>

<template>
  <section class="l-section">
    <h3><span class="l-n">01</span>Profile</h3>
    <dl class="l-datarows account-rows">
      <LDataRow label="Name" :value="displayName(account.name)" />
      <LDataRow label="Email" :value="account.email" />
      <LDataRow label="Role">
        <LBadge tone="blue" :marker="false">{{ account.roleLabel }}</LBadge>
      </LDataRow>
      <LDataRow label="Created" :value="formatDateTime(account.createdAt)" />
    </dl>
  </section>
</template>
