// Runs order-calc.spec.ts with Node's native TypeScript type-stripping and a minimal vitest-style shim.
// NOT Vitest / Angular: only valid for specs that import pure TypeScript (no Angular APIs).
import { register } from 'node:module';
import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
register('data:text/javascript,' + encodeURIComponent(
  `export async function resolve(s,c,n){ try { return await n(s,c); } catch(e){ if(e.code==='ERR_MODULE_NOT_FOUND' && s.startsWith('.')) return n(s+'.ts',c); throw e; } }`), import.meta.url);
let pass = 0, fail = 0, suite = '';
globalThis.describe = (name, fn) => { suite = name; fn(); };
globalThis.it = (name, fn) => { try { fn(); pass++; console.log(`PASS  ${suite} > ${name}`); } catch (e) { fail++; console.log(`FAIL  ${suite} > ${name} -> ${e.message}`); } };
globalThis.expect = (v) => ({
  toBe: (x) => assert.ok(Object.is(v, x), `expected ${x} but got ${v}`),
  toEqual: (x) => assert.deepStrictEqual(v, x),
  toContain: (x) => assert.ok(String(v).includes(x), `expected "${v}" to contain "${x}"`),
  toBeNull: () => assert.strictEqual(v, null),
});
await import(pathToFileURL(process.argv[2]).href);
console.log(`Tests run: ${pass + fail}, Failures: ${fail}`);
process.exit(fail ? 1 : 0);
