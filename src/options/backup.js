// 設定頁的備份格式：匯出、驗證匯入檔、合併資料。純函式，不碰 chrome API，方便測試。
import {newPresetId, normalizeSettings, storageKeys, systemPreset, toolbarPositions} from '../shared/settings.js';

export const backupFormat = 'textview-backup';
export const backupVersion = 1;
export const presetNameLimit = 40;
export const reservedPresetName = '系統預設';

const isTextviewKey = key => key.startsWith('textview:');

// "名稱" → "名稱（副本）", "名稱（副本 2）"… staying within the name length limit.
export function uniqueName(base, taken, label) {
  let name = base;
  for (let count = 1; taken.has(name) || name === reservedPresetName; count++) {
    const suffix = count === 1 ? '（'+label+'）' : '（'+label+' '+count+'）';
    name = base.slice(0, presetNameLimit - suffix.length)+suffix;
  }
  return name;
}

export function createBackup(all, now = new Date()) {
  const data = Object.fromEntries(Object.entries(all).filter(([key]) => isTextviewKey(key)));
  return {format: backupFormat, version: backupVersion, exportedAt: now.toISOString(), data};
}

function cleanPresets(list) {
  if (!Array.isArray(list)) return [];
  const seen = new Set();
  const presets = [];
  for (const item of list) {
    if (!item || typeof item !== 'object') continue;
    const name = typeof item.name === 'string' ? item.name.trim().slice(0, presetNameLimit) : '';
    if (!name || name === reservedPresetName) continue;
    let id = typeof item.id === 'string' && /^[\w-]{1,64}$/.test(item.id) ? item.id : newPresetId();
    if (seen.has(id) || id === systemPreset) id = newPresetId();
    seen.add(id);
    const preset = {id, name, settings: normalizeSettings(item.settings)};
    for (const field of ['createdAt', 'updatedAt']) {
      if (Number.isFinite(item[field])) preset[field] = item[field];
    }
    presets.push(preset);
  }
  return presets;
}

function isPageUrl(value) {
  try {
    return /^https?:$/.test(new URL(value).protocol);
  } catch {
    return false;
  }
}

// Validate a parsed backup file and return only well-formed TextView entries.
// Throws an Error whose message can be shown to the user.
export function parseBackup(file) {
  if (!file || typeof file !== 'object' || file.format !== backupFormat || !file.data || typeof file.data !== 'object') {
    throw new Error('這不是字讀的備份檔');
  }
  if (file.version > backupVersion) throw new Error('備份檔來自較新版本的字讀，請先更新擴充功能');
  const data = file.data;
  const entries = {};
  const presets = cleanPresets(data[storageKeys.presets]);
  if (presets.length) entries[storageKeys.presets] = presets;
  const future = data[storageKeys.futurePreset];
  if (future === systemPreset || presets.some(preset => preset.id === future)) entries[storageKeys.futurePreset] = future;
  if (Object.hasOwn(toolbarPositions, data[storageKeys.toolbarPosition])) {
    entries[storageKeys.toolbarPosition] = data[storageKeys.toolbarPosition];
  }
  if (Object.hasOwn(data, storageKeys.sharedReading)) {
    const shared = data[storageKeys.sharedReading];
    entries[storageKeys.sharedReading] = shared && typeof shared === 'object' ? normalizeSettings(shared) : null;
  }
  let pages = 0;
  for (const [key, value] of Object.entries(data)) {
    if (!key.startsWith(storageKeys.pagePrefix) || !isPageUrl(key.slice(storageKeys.pagePrefix.length))) continue;
    entries[key] = normalizeSettings(value);
    pages++;
  }
  return {entries, summary: {presets: presets.length, pages}};
}

// Combine the current storage with validated backup entries.
// mode 'replace': the backup becomes the whole TextView data set.
// mode 'merge':   keep current data; backup presets with the same id win, and a backup preset whose
//                 name is already used by a different preset is renamed "名稱（匯入）".
// Returns {set, remove} ready for chrome.storage.local.set / remove.
export function mergeBackup(current, entries, mode) {
  const currentKeys = Object.keys(current).filter(isTextviewKey);
  if (mode === 'replace') {
    return {set: entries, remove: currentKeys.filter(key => !Object.hasOwn(entries, key))};
  }
  const set = {...entries};
  const incoming = entries[storageKeys.presets];
  if (incoming) {
    const existing = Array.isArray(current[storageKeys.presets]) ? current[storageKeys.presets] : [];
    const byId = new Map(existing.map(preset => [preset.id, preset]));
    for (const preset of incoming) {
      const names = new Set([...byId.values()].filter(item => item.id !== preset.id).map(item => item.name));
      const name = uniqueName(preset.name, names, '匯入');
      byId.set(preset.id, {...preset, name});
    }
    set[storageKeys.presets] = [...byId.values()];
  }
  return {set, remove: []};
}
