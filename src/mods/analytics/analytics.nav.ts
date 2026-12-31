import { ChartLine, TrendingUp } from 'lucide-vue-next';

import type { NavEntry } from '@/lib/registry/types';

export const analyticsNav: NavEntry[] = [
  { to: '/forecast', label: 'Forecast', icon: TrendingUp, perm: 'forecast:read', section: 'sales' },
  { to: '/trends', label: 'Trends', icon: ChartLine, perm: 'analytics:read', section: 'reports' },
];
