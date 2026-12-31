/** dependency-cruiser: module boundaries (rules as code, project-delivery M1). */
module.exports = {
  forbidden: [
    {
      name: 'lib-and-components-never-import-mods-or-app',
      comment:
        'src/lib and src/components are app-wide and must not depend on a feature module or on the app shell. Move the code into the module, or have a page compose them.',
      severity: 'error',
      from: { path: '^src/(lib|components)/' },
      to: { path: '^src/(mods|app)/' },
    },
    {
      name: 'http-client-from-api-files-only',
      comment:
        "The shared HTTP client (src/lib/http) may be imported only by a module's own src/mods/<area>/<area>.api.ts (and by the dev-only mock mode switch). Components and pages call that module's api function instead.",
      severity: 'error',
      from: {
        pathNot: '^(src/lib/http/|src/mods/([^/]+)/\\2\\.api\\.ts$|src/app/mockMode\\.ts$)',
      },
      to: { path: '^src/lib/http/' },
    },
    {
      name: 'mods-import-other-mods-through-public-only',
      comment:
        "A module may import another module only through that module's public.ts. Anything else shared goes through src/components or src/lib.",
      severity: 'error',
      from: { path: '^src/mods/([^/]+)/' },
      to: { path: '^src/mods/', pathNot: ['^src/mods/$1/', '^src/mods/[^/]+/public\\.ts$'] },
    },
    {
      name: 'mods-never-import-app',
      comment:
        'src/app is the composition root (registries, shell, router). Modules never import it; shared pieces live in src/components or src/lib.',
      severity: 'error',
      from: { path: '^src/mods/' },
      to: { path: '^src/app/' },
    },
    {
      name: 'app-imports-mods-through-public-or-registry-files',
      comment:
        'The shell and registries read a module only through its public.ts or its registry files (<m>.nav.ts, <m>.routes.ts, <m>.panels.ts, <m>.mocks.ts).',
      severity: 'error',
      from: { path: '^src/(app/|App\\.vue$|main\\.ts$|kit/)' },
      to: {
        path: '^src/mods/',
        pathNot: '^src/mods/([^/]+)/(public|\\1\\.(nav|routes|panels|mocks))\\.ts$',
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
