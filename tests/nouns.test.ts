// The owner's words for the items (labels: item, items), in each language, else the provider's.
import { test } from 'node:test';
import assert from 'node:assert';
import { readTrackerSettings, SETTINGS_KEYS } from '../src/lib/settings';

test('labels name the items: one string, one per language (its English on an older dashboard), or the provider\'s noun', () => {
  assert.deepStrictEqual(readTrackerSettings({}).noun, { one: '', many: '' });
  assert.deepStrictEqual(readTrackerSettings({ labels: { item: 'ticket', items: 'tickets' } }).noun, { one: 'ticket', many: 'tickets' });
  assert.deepStrictEqual(readTrackerSettings({ labels: { item: { en: 'task', ar: 'مهمة' }, items: { en: 'tasks', ar: 'مهام' } } }).noun, { one: 'task', many: 'tasks' });
  assert.deepStrictEqual(readTrackerSettings({ tracker: { labels: { item: 'card' } } }, 'tracker').noun, { one: 'card', many: '' });
  assert.ok(SETTINGS_KEYS.includes('labels'));
});
