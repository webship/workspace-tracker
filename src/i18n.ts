// This package's strings in other languages, for the plugin that registers through it.
import fs from 'fs';
import path from 'path';
import type { PluginApi } from '@webship.co/workspace-plugin-api';

const DIR = path.join(__dirname, '..', '..', 'i18n');

/** The catalogs of this package: { ar: { "English text": "translation" } }, English left out. */
export function catalogs(dir = DIR): Record<string, Record<string, string>> {
  const out: Record<string, Record<string, string>> = {};
  let files: string[] = [];
  try { files = fs.readdirSync(dir); } catch (_) { return out; }
  for (const f of files) {
    const m = /^([a-z]{2,3})\.json$/.exec(f);
    if (!m || m[1] === 'en') continue;
    try { out[m[1]] = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')); } catch (_) { /* a broken catalog is left out */ }
  }
  return out;
}

/** Hand them to the dashboard; one without translations (no addTranslations) draws the English text. */
export function addCatalogs(api: Pick<PluginApi, 'addTranslations'>, dir = DIR): void {
  if (typeof api.addTranslations !== 'function') return;
  for (const [lang, strings] of Object.entries(catalogs(dir))) api.addTranslations(lang, strings);
}

/**
 * The owner's name for the menu button (the plugin settings' `label:`, one string or one per language,
 * `{ en: Acme Cloud, ar: … }`), else `fallback`. A dashboard that speaks more than English hands the plugin
 * the English text and shows the others; an older one hands the map, and its English is taken here.
 */
export function ownerLabel(api: Pick<PluginApi, 'settings'>, fallback: string): string {
  let v: unknown;
  try { v = api.settings && typeof api.settings.read === 'function' ? (api.settings.read() || {}).label : undefined; } catch (_) { v = undefined; }
  if (v && typeof v === 'object' && !Array.isArray(v)) v = (v as Record<string, unknown>).en;
  const s = typeof v === 'string' ? v.trim() : '';
  return s && s !== 'CHANGE_ME' ? s : fallback;
}
