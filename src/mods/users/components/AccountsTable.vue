<script setup lang="ts">
import { LBadge } from '@/components/ui';
import { formatDateTime } from '@/lib/format/dates';
import { givenNames } from '@/lib/format/names';

import { statusBadge } from '../lib/display';
import type { Account } from '../users.api';

defineProps<{ accounts: readonly Account[] }>();
</script>

<template>
  <div>
    <table class="l-table accounts-table">
      <thead>
        <tr>
          <th scope="col">Name</th>
          <th scope="col">Role</th>
          <th scope="col" class="l-hide-s">Email</th>
          <th scope="col" class="l-hide-s">Authenticator</th>
          <th scope="col" class="l-hide-s">Last sign-in</th>
          <th scope="col">Status</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="account in accounts" :key="account.id">
          <td class="l-pri c-name">
            <RouterLink :to="`/admin/accounts/${account.id}`">
              {{ account.name.family.toLocaleUpperCase('en-PH') }},
              <span>{{ givenNames(account.name) }}</span>
            </RouterLink>
          </td>
          <td class="c-kind">{{ account.roleLabel }}</td>
          <td class="l-hide-s c-email">{{ account.email }}</td>
          <td class="l-hide-s c-totp" data-label="Authenticator">
            <template v-if="account.totpEnrolled">Enrolled</template>
            <span v-else class="l-faint">Not set up</span>
          </td>
          <td class="l-hide-s c-last" data-label="Last sign-in">
            <template v-if="account.lastSignInAt">
              {{ formatDateTime(account.lastSignInAt) }}
            </template>
            <span v-else class="l-faint">Never</span>
          </td>
          <td class="c-status">
            <LBadge :tone="statusBadge(account).tone">{{ statusBadge(account).label }}</LBadge>
          </td>
        </tr>
      </tbody>
    </table>
  </div>
</template>

<style scoped src="./accountsTable.css"></style>
