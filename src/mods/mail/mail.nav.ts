import { Inbox } from 'lucide-vue-next';

import type { NavEntry } from '@/lib/registry/types';

export const mailNav: NavEntry[] = [
  { to: '/outbox', label: 'Outbox', icon: Inbox, perm: 'outbox:read', section: 'marketing' },
];
