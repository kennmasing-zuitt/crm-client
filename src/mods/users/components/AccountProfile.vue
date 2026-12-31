<script setup lang="ts">
import { LChip, LDataRow } from '@/components/ui';
import { formatDateTime } from '@/lib/format/dates';
import { displayName } from '@/lib/format/names';

import { isLocked, statusBadge } from '../lib/display';
import type { Account } from '../users.api';

defineProps<{ account: Account }>();
</script>

<template>
  <section class="l-section" aria-label="Profile">
    <h2 class="t-section">Profile</h2>
    <dl class="l-datarows">
      <LDataRow label="Name" :value="displayName(account.name)" />
      <LDataRow label="Email" :value="account.email" />
      <LDataRow label="Role" :value="account.roleLabel" />
      <LDataRow v-if="account.team" label="Team" :value="account.team" />
      <LDataRow label="Created" :value="formatDateTime(account.createdAt)" />
    </dl>
  </section>
  <section class="l-section" aria-label="Sign-in">
    <h2 class="t-section">Sign-in</h2>
    <dl class="l-datarows">
      <LDataRow label="Status">
        <LChip :tone="statusBadge(account).tone">{{ statusBadge(account).label }}</LChip>
      </LDataRow>
      <LDataRow
        v-if="isLocked(account)"
        label="Locked until"
        :value="formatDateTime(account.lockedUntil)"
      />
      <LDataRow label="Password">
        <LChip v-if="account.mustChangePassword" tone="waiting">Temporary</LChip>
        <template v-else>Set</template>
      </LDataRow>
      <LDataRow label="Authenticator">
        <template v-if="account.totpEnrolled">Enrolled</template>
        <LChip v-else tone="waiting">Not set up</LChip>
      </LDataRow>
      <LDataRow
        label="Last sign-in"
        :value="account.lastSignInAt ? formatDateTime(account.lastSignInAt) : 'Never'"
      />
    </dl>
  </section>
</template>
