// Syntax-checks TypeScript files with Node's own TS parser (module.stripTypeScriptTypes).
// Angular decorators are removed first (unsupported by the stripper). Syntax only: no type-checking, templates not checked.
import { stripTypeScriptTypes } from 'node:module';
import fs from 'node:fs'; import path from 'node:path';
const root = process.argv[2]; let n = 0, bad = 0;
const walk = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]);
for (const f of walk(root).filter(f => f.endsWith('.ts'))) {
  let s = fs.readFileSync(f, 'utf8');
  s = s.replace(/@Component\(\{[\s\S]*?\}\)\s*\n?\s*export class/g, 'export class').replace(/@Injectable\(\{[^)]*\}\)/g, '');
  n++;
  try { stripTypeScriptTypes(s, { mode: 'transform' }); } catch (e) { bad++; console.log('SYNTAX ERROR', path.relative(root, f), '->', String(e.message).split('\n')[0]); }
}
console.log(`Checked ${n} TypeScript files, syntax errors: ${bad}`);
process.exit(bad ? 1 : 0);
