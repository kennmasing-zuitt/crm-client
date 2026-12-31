import type { CodegenConfig } from '@graphql-codegen/cli';

// Typed documents for the shared gql() client. Schema is the vendored server SDL (contract/).
const config: CodegenConfig = {
  schema: 'contract/*.graphql',
  documents: ['src/mods/**/*.api.ts'],
  ignoreNoDocuments: true,
  generates: {
    'src/generated/gql/': {
      preset: 'client',
      presetConfig: { fragmentMasking: false },
      config: {
        documentMode: 'string',
        enumsAsTypes: true,
        useTypeImports: true,
        scalars: { DateTime: 'string', Date: 'string', Centavos: 'number' },
      },
    },
    // Every schema type (Query, Mutation, RecordType, ...): mock resolvers and registries use them.
    'src/generated/schema.ts': {
      plugins: ['typescript'],
      config: {
        enumsAsTypes: true,
        useTypeImports: true,
        scalars: { DateTime: 'string', Date: 'string', Centavos: 'number' },
      },
    },
  },
};

export default config;
