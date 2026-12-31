import { graphql } from '@/generated/gql';
import type { AuditEventFieldsFragment, AuditFilter } from '@/generated/gql/graphql';
import { gql } from '@/lib/http/client';

export type AuditEventRow = AuditEventFieldsFragment;
export interface AuditQuery {
  filter: AuditFilter;
  page: number;
  pageSize: number;
}
export interface PageQuery {
  page: number;
  pageSize: number;
}

export const AuditEventFields = graphql(`
  fragment AuditEventFields on AuditEvent {
    id
    at
    category
    action
    outcome
    actorId
    actorName
    actorRoleLabel
    targetType
    targetId
    targetLabel
    ip
  }
`);

const AuditEventsDoc = graphql(`
  query AuditEvents($filter: AuditFilter, $page: Int, $pageSize: Int) {
    auditEvents(filter: $filter, page: $page, pageSize: $pageSize) {
      items {
        ...AuditEventFields
      }
      total
      page
      pageSize
    }
  }
`);
const SecurityAuditEventsDoc = graphql(`
  query SecurityAuditEvents($filter: AuditFilter, $page: Int, $pageSize: Int) {
    securityAuditEvents(filter: $filter, page: $page, pageSize: $pageSize) {
      items {
        ...AuditEventFields
      }
      total
      page
      pageSize
    }
  }
`);
const MyAccountActivityDoc = graphql(`
  query MyAccountActivity($page: Int, $pageSize: Int) {
    myAccountActivity(page: $page, pageSize: $pageSize) {
      items {
        ...AuditEventFields
      }
      total
      page
      pageSize
    }
  }
`);
const AuditActorsDoc = graphql(`
  query AuditActors {
    accounts(page: 1, pageSize: 100) {
      items {
        id
        name {
          display
        }
        roleLabel
      }
    }
  }
`);

export const fetchAuditEvents = (query: AuditQuery) =>
  gql(AuditEventsDoc, query).then((d) => d.auditEvents);
export const fetchSecurityAuditEvents = (query: AuditQuery) =>
  gql(SecurityAuditEventsDoc, query).then((d) => d.securityAuditEvents);
export const fetchMyAccountActivity = (query: PageQuery) =>
  gql(MyAccountActivityDoc, query).then((d) => d.myAccountActivity);
export const fetchAuditActors = () => gql(AuditActorsDoc).then((d) => d.accounts.items);
