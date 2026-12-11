// The plugin's strings in other languages: English is what the sources say, and every catalog covers it.
import { test } from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const root = path.join(__dirname, '..', '..');
const readJson = (f: string) => JSON.parse(fs.readFileSync(path.join(root, f), 'utf8'));
const pkg = readJson('package.json');
const manifest = pkg.workspacePlugin || null;

const unquote = (v: string): string => {
  v = v.trim();
  if (/^'.*'$/.test(v)) return v.slice(1, -1).replace(/''/g, "'");
  if (/^".*"$/.test(v)) { try { return JSON.parse(v); } catch (_) { return v.slice(1, -1); } }
  return v.replace(/\s+#.*$/, '');
};

/** The texts of a settings labels file a person reads: each key's label and info, and the words of its options. */
function labelTexts(src: string): string[] {
  const out: string[] = [];
  let optIndent = -1;
  for (const line of src.split('\n')) {
    if (/^\s*(#|$)/.test(line)) continue;
    const indent = line.length - line.trimStart().length;
    if (optIndent >= 0 && indent > optIndent) {
      const m = /^\s+(?:"[^"]*"|'[^']*'|[^:]+):\s*(.+)$/.exec(line);
      if (m) out.push(unquote(m[1]));
      continue;
    }
    optIndent = -1;
    if (/^\s+options:\s*$/.test(line)) { optIndent = indent; continue; }
    const m = /^\s+(label|info):\s*(.+)$/.exec(line);
    if (m && !/^[>|]/.test(m[2].trim())) out.push(unquote(m[2]));
  }
  return out.map((s) => s.replace(/\s+/g, ' ').trim()).filter((s) => /[A-Za-z]{2,}/.test(s));
}

/** What a person reads that is not in the sources: the plugin's name and line in Settings, and its settings labels. */
function settingsTexts(): string[] {
  const w = manifest || {};
  const out: string[] = [];
  if (typeof w.label === 'string') out.push(w.label);
  if (w.label && typeof w.label === 'object' && w.label.en) out.push(w.label.en);
  if (typeof w.summary === 'string') out.push(w.summary);
  if (w.labels && fs.existsSync(path.join(root, w.labels))) out.push(...labelTexts(fs.readFileSync(path.join(root, w.labels), 'utf8')));
  return [...new Set(out)];
}

const languages = (): string[] => fs.readdirSync(path.join(root, 'i18n')).filter((f) => /^[a-z]{2,3}\.json$/.test(f) && f !== 'en.json').map((f) => f.slice(0, -5));

test('every catalog covers the English strings and the settings texts, each translation keeping its {names}', () => {
  const en: string[] = readJson('i18n/en.json');
  const names = (s: string) => (s.match(/\{[a-zA-Z0-9_]+\}/g) || []).sort().join();
  assert.ok(languages().includes('ar'), 'an Arabic catalog');
  for (const lang of languages()) {
    const cat: Record<string, string> = readJson(`i18n/${lang}.json`);
    for (const [k, v] of Object.entries(cat)) assert.strictEqual(typeof v, 'string', `${lang}: "${k}" is a string`);
    for (const k of [...en, ...settingsTexts()]) {
      assert.ok(typeof cat[k] === 'string' && cat[k].trim(), `${lang}: "${k}"`);
      assert.strictEqual(names(cat[k]), names(k), `${lang} keeps the {names} of "${k}"`);
    }
  }
});

test('the package ships its catalogs', () => {
  assert.ok(pkg.files.includes('i18n'));
  if (manifest) assert.deepStrictEqual(manifest.translations, Object.fromEntries(languages().map((l) => [l, `i18n/${l}.json`])));
});

// The core's extractor reads the sources as the page shows them. A string a person reads that is not in
// i18n/en.json fails here: run `npm run i18n` and translate it. WORKSPACE_APP names the core's
// core/workspace-app (CI checks it out); without it the check is skipped.
test('no hard-coded string a person reads: i18n/en.json is what the sources say', (t) => {
  const app = process.env.WORKSPACE_APP ? path.resolve(root, process.env.WORKSPACE_APP) : path.join(root, 'node_modules', '@webship.co', 'workspace', 'core', 'workspace-app');
  const extractor = path.join(app, 'i18n-extract.mts');
  if (!fs.existsSync(extractor)) { t.skip('the core\'s i18n-extract.mts is not here (set WORKSPACE_APP)'); return; }
  execFileSync(process.execPath, [extractor, '--dir', root, '--check'], { cwd: root, stdio: 'pipe' });
});
