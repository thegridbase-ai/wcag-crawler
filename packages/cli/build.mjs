import { build } from 'esbuild';
import { chmodSync, copyFileSync, mkdirSync, readFileSync, rmSync } from 'node:fs';
import { isBuiltin } from 'node:module';

const pkg = JSON.parse(readFileSync('package.json', 'utf-8'));

rmSync('dist', { recursive: true, force: true });
mkdirSync('dist');

// Bundle the CLI and the server pipeline it shares into one file; every npm
// package stays an external runtime dependency.
const result = await build({
  entryPoints: ['src/main.ts'],
  outfile: 'dist/accesspulse.js',
  bundle: true,
  platform: 'node',
  format: 'esm',
  target: 'node20',
  packages: 'external',
  banner: { js: '#!/usr/bin/env node' },
  metafile: true,
  logLevel: 'warning',
});

chmodSync('dist/accesspulse.js', 0o755);

// database.ts reads schema.sql next to the running module.
copyFileSync('../server/src/db/schema.sql', 'dist/schema.sql');

const declared = new Set(Object.keys(pkg.dependencies ?? {}));
const packageName = specifier => specifier.split('/').slice(0, specifier.startsWith('@') ? 2 : 1).join('/');
const missing = new Set();
for (const output of Object.values(result.metafile.outputs)) {
  for (const { path, external } of output.imports) {
    if (external && !isBuiltin(path) && !declared.has(packageName(path))) missing.add(packageName(path));
  }
}
if (missing.size > 0) {
  console.error(`Bundle imports packages missing from dependencies: ${[...missing].join(', ')}`);
  process.exit(1);
}
