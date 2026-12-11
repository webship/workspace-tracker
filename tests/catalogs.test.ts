// A plugin that registers through this package gets the package's catalogs; an older dashboard gets none.
import { test } from 'node:test';
import assert from 'node:assert';
import { addCatalogs, catalogs } from '../src/i18n';

test('the package hands its catalogs to the dashboard, and an older dashboard is left alone', () => {
  const got: Record<string, Record<string, string>> = {};
  addCatalogs({ addTranslations: (lang: string, strings: Record<string, string>) => { got[lang] = strings; } });
  assert.ok(got.ar && Object.keys(got.ar).length, 'Arabic is added');
  assert.strictEqual(got.en, undefined, 'English is the source, never added');
  assert.deepStrictEqual(got, catalogs());
  assert.doesNotThrow(() => addCatalogs({}));
});

test('the owner may name the menu button, in each language; else the provider\'s name', async () => {
  const { ownerLabel } = await import('../src/i18n');
  const api = (s: unknown) => ({ settings: { file: '', read: () => s, set: () => {}, setList: () => {} } }) as never;
  assert.strictEqual(ownerLabel(api({}), 'ACME'), 'ACME');
  assert.strictEqual(ownerLabel(api({ label: 'Acme Cloud' }), 'ACME'), 'Acme Cloud');
  assert.strictEqual(ownerLabel(api({ label: { en: 'Acme Cloud', ar: 'سحابة أكمي' } }), 'ACME'), 'Acme Cloud', 'an older dashboard: the English');
  assert.strictEqual(ownerLabel(api({ label: 'CHANGE_ME' }), 'ACME'), 'ACME');
  assert.strictEqual(ownerLabel({} as never, 'ACME'), 'ACME');
});
