import type { ModuleMocks } from '@/lib/registry/mocks';

import { breachingTickets, followUps, staleDeals } from './mocks/fixtures';
import { completeOne, logOne, myTasksToday, taskPage, type LogIn } from './mocks/store';

// Mock-mode answers for this module's root fields (VITE_API=mock). Typed by codegen.
export const activitiesMocks: ModuleMocks = {
  Query: {
    myDay: () => {
      const { tasksDue, overdue } = myTasksToday();
      return {
        tasksDue,
        overdue,
        staleDeals: staleDeals(),
        followUps: followUps(),
        breachingTickets: breachingTickets(),
      };
    },
    myTasks: ({ open, cursor, first }) =>
      taskPage(open !== false, (cursor as string | null) ?? null, Number(first ?? 20)),
  },
  Mutation: {
    logActivity: ({ input }) => logOne(input as LogIn),
    completeTask: ({ id, expectedVersion, followUpOn }) =>
      completeOne(String(id), Number(expectedVersion), followUpOn as string | null),
  },
};
