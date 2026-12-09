// Parses every first-party script (files and inline <script> blocks) so a syntax
// error anywhere fails `npm test` before it can reach the published site.
import {readdirSync, readFileSync, statSync, writeFileSync, mkdtempSync} from 'node:fs';
import {join, extname} from 'node:path';
import {tmpdir} from 'node:os';
import {execFileSync} from 'node:child_process';
const root = new URL('..', import.meta.url).pathname, skip = new Set(['.git', 'node_modules', 'vendor']);
const files = [];
(function walk(dir) { for (const n of readdirSync(dir)) { if (skip.has(n)) continue; const p = join(dir, n); statSync(p).isDirectory() ? walk(p) : files.push(p); } })(root);
const tmp = mkdtempSync(join(tmpdir(), 'mh-syntax-'));
let failed = 0, checked = 0;
function check(path, label) { try { execFileSync(process.execPath, ['--check', path], {stdio: 'pipe'}); checked++; } catch (e) { failed++; console.error('✗ ' + label + '\n' + String(e.stderr).split('\n').slice(0, 6).join('\n')); } }
for (const f of files) {
  const ext = extname(f);
  if (ext === '.mjs') check(f, f.slice(root.length));
  else if (ext === '.js') { const t = join(tmp, 'm' + checked + '.mjs'); writeFileSync(t, readFileSync(f)); check(t, f.slice(root.length)); }
  else if (ext === '.html') {
    const html = readFileSync(f, 'utf8'), re = /<script(\s[^>]*)?>([\s\S]*?)<\/script>/gi; let m, i = 0;
    while ((m = re.exec(html))) {
      const attrs = m[1] || '';
      if (/\bsrc=/.test(attrs) || /type=["']?(application\/(ld\+)?json|importmap|text\/template)/i.test(attrs) || !m[2].trim()) continue;
      const t = join(tmp, 'h' + checked + '_' + (i++) + (/type=["']?module/.test(attrs) ? '.mjs' : '.cjs'));
      writeFileSync(t, m[2]); check(t, f.slice(root.length) + ' inline script #' + i);
    }
  }
}
console.log(`syntax: ${checked} scripts parsed, ${failed} failed`);
process.exit(failed ? 1 : 0);
