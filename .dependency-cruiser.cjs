/** dependency-cruiser: module boundaries (rules as code, project-delivery M1). */
module.exports = {
  forbidden: [
    {
      name: 'lib-and-components-never-import-mods',
      comment:
        'src/lib and src/components are app-wide and must not depend on a feature module. Move the code into the module, or have a page compose them.',
      severity: 'error',
      from: { path: '^src/(lib|components)/' },
      to: { path: '^src/mods/' },
    },
    {
      name: 'http-client-from-api-files-only',
      comment:
        "The shared HTTP client (src/lib/http) may be imported only by a module's own src/mods/<area>/<area>.api.ts. Components and pages call that module's api function instead.",
      severity: 'error',
      from: { pathNot: '^(src/lib/http/|src/mods/([^/]+)/\\2\\.api\\.ts$)' },
      to: { path: '^src/lib/http/' },
    },
    {
      name: 'mods-import-only-roles-and-session',
      comment:
        'A client module may import only src/mods/roles and src/mods/auth/session.ts from other modules. Anything else shared goes through src/components, src/lib or src/app.',
      severity: 'error',
      from: { path: '^src/mods/([^/]+)/' },
      to: {
        path: '^src/mods/',
        pathNot: ['^src/mods/$1/', '^src/mods/roles/', '^src/mods/auth/session\\.ts$'],
      },
    },
    {
      name: 'no-circular',
      comment: 'Circular imports make module order fragile. Extract the shared part.',
      severity: 'error',
      from: {},
      to: { circular: true },
    },
  ],
  options: {
    doNotFollow: { path: 'node_modules' },
    // Test files are cruised too; only build output and typings are not.
    exclude: { path: '(^|/)(node_modules|dist|coverage)/|\\.d\\.ts$' },
    tsPreCompilationDeps: true,
    tsConfig: { fileName: 'tsconfig.app.json' },
    enhancedResolveOptions: { extensions: ['.ts', '.tsx', '.js', '.vue', '.json'] },
  },
};
