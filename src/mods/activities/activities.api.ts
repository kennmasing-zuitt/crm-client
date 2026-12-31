// Every GraphQL call of the activities module lives here (eslint: no HTTP elsewhere).
import type { ActivityFieldsFragment, LogActivityInput, MyDayQuery } from '@/generated/gql/graphql';
import { gql } from '@/lib/http/client';

import {
  CompleteTaskDoc,
  LogActivityDoc,
  MyDayDoc,
  MyDueTaskCountDoc,
  MyTasksDoc,
} from './documents/activity.api';

export type ActivityRow = ActivityFieldsFragment;
export type MyDay = MyDayQuery['myDay'];
export type StaleDealRow = MyDay['staleDeals'][number];
export type FollowUpRow = MyDay['followUps'][number];
export type SlaTicketRow = MyDay['breachingTickets'][number];
export type { LogActivityInput };

export interface TaskPageArgs {
  open: boolean;
  cursor: string | null;
}
export interface TaskPage {
  items: ActivityRow[];
  nextCursor: string | null;
}

/** My day (Manila today): tasks due and overdue, follow-ups, stale deals, SLA-risk tickets. */
export const fetchMyDay = (): Promise<MyDay> => gql(MyDayDoc).then((d) => d.myDay);
/** Open tasks assigned to me that are overdue or due today (the My day nav count). */
export const countDueTasks = (): Promise<number> =>
  gql(MyDueTaskCountDoc).then((d) => d.myDay.overdue.length + d.myDay.tasksDue.length);

/** My tasks by due date, 50 a page: open ones, or done ones. */
export async function fetchMyTasks({ open, cursor }: TaskPageArgs): Promise<TaskPage> {
  const data = await gql(MyTasksDoc, { open, cursor, first: 50 });
  return { items: data.myTasks.items, nextCursor: data.myTasks.nextCursor ?? null };
}

/** Logs a call, email, meeting or note, or creates a task, on every linked record. */
export const logActivity = (input: LogActivityInput): Promise<ActivityRow> =>
  gql(LogActivityDoc, { input }).then((d) => d.logActivity);

/** Marks an open task done (VERSION_CONFLICT when someone changed it first). */
export const completeTask = (task: Pick<ActivityRow, 'id' | 'version'>): Promise<ActivityRow> =>
  gql(CompleteTaskDoc, { id: task.id, expectedVersion: task.version }).then((d) => d.completeTask);
