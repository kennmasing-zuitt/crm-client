import { graphql } from '@/generated/gql';
import { gql } from '@/lib/http/client';

const RoleCatalogDoc = graphql(`
  query RoleCatalog {
    roleCatalog {
      key
      label
      kind
      permissions
    }
  }
`);

export const fetchRoleCatalog = () => gql(RoleCatalogDoc).then((d) => d.roleCatalog);
