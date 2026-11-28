// 設定頁的資料層：讀寫 chrome.storage.local，並在閱讀介面或其他分頁改動時自動重新載入。
// 所有寫入都經過這裡，錯誤會以中文訊息拋出，由畫面顯示。
import {reactive} from 'vue';
import {normalizeSettings, newPresetId, storageKeys, systemPreset, toolbarPositions} from '../shared/settings.js';
import {createBackup, mergeBackup, parseBackup, presetNameLimit, reservedPresetName, uniqueName} from './backup.js';

const local = chrome.storage.local;

export const store = reactive({
  loaded: false,
  presets: [],          // [{id, name, settings, createdAt?, updatedAt?}]
  futurePreset: systemPreset,
  toolbarPosition: 'top',
  sharedReading: null,  // settings | null
  pages: [],            // [{key, url, settings}]
  bytesInUse: 0
});

let rawPresets = [];

export async function load() {
  const all = await local.get(null);
  rawPresets = Array.isArray(all[storageKeys.presets]) ? all[storageKeys.presets] : [];
  store.presets = rawPresets.filter(preset => preset && typeof preset.id === 'string')
    .map(preset => ({...preset, name: String(preset.name ?? ''), settings: normalizeSettings(preset.settings)}));
  const future = all[storageKeys.futurePreset];
  store.futurePreset = store.presets.some(preset => preset.id === future) ? future : systemPreset;
  store.toolbarPosition = Object.hasOwn(toolbarPositions, all[storageKeys.toolbarPosition]) ? all[storageKeys.toolbarPosition] : 'top';
  const shared = all[storageKeys.sharedReading];
  store.sharedReading = shared ? normalizeSettings(shared) : null;
  store.pages = Object.entries(all)
    .filter(([key]) => key.startsWith(storageKeys.pagePrefix))
    .map(([key, value]) => ({key, url: key.slice(storageKeys.pagePrefix.length), settings: normalizeSettings(value)}))
    .sort((a, b) => a.url.localeCompare(b.url));
  store.bytesInUse = await local.getBytesInUse(null);
  store.loaded = true;
}

chrome.storage.onChanged.addListener((changes, area) => {
  if (area === 'local' && Object.keys(changes).some(key => key.startsWith('textview:'))) load();
});

export const presetName = id => id === systemPreset ? reservedPresetName :
  store.presets.find(preset => preset.id === id)?.name ?? '（已刪除）';

function validateName(name, exceptId) {
  const trimmed = String(name ?? '').trim();
  if (!trimmed) throw new Error('請輸入預設名稱');
  if (trimmed.length > presetNameLimit) throw new Error('預設名稱最多 '+presetNameLimit+' 個字');
  if (trimmed === reservedPresetName) throw new Error('「'+reservedPresetName+'」是保留名稱，請換一個');
  if (rawPresets.some(preset => preset.name === trimmed && preset.id !== exceptId)) throw new Error('已有同名預設，請換一個名稱');
  return trimmed;
}

// Create (no id) or update a preset. Unknown fields written by other versions are kept.
export async function savePreset({id, name, settings}) {
  const now = Date.now();
  const cleanName = validateName(name, id);
  const clean = normalizeSettings(settings);
  let presets;
  if (id) {
    if (!rawPresets.some(preset => preset.id === id)) throw new Error('找不到這組預設，可能已被刪除');
    presets = rawPresets.map(preset => preset.id === id ? {...preset, name: cleanName, settings: clean, updatedAt: now} : preset);
  } else {
    id = newPresetId();
    presets = [...rawPresets, {id, name: cleanName, settings: clean, createdAt: now, updatedAt: now}];
  }
  await local.set({[storageKeys.presets]: presets});
  return id;
}

export async function duplicatePreset(id) {
  const source = rawPresets.find(preset => preset.id === id);
  if (!source) throw new Error('找不到這組預設');
  const name = uniqueName(source.name, new Set(rawPresets.map(preset => preset.name)), '副本');
  return savePreset({name, settings: source.settings});
}

export async function deletePresets(ids) {
  const remove = new Set(ids);
  const update = {[storageKeys.presets]: rawPresets.filter(preset => !remove.has(preset.id))};
  // Pages that never had their own settings fall back to the system default.
  if (remove.has(store.futurePreset)) update[storageKeys.futurePreset] = systemPreset;
  await local.set(update);
}

export async function setFuturePreset(id) {
  if (id !== systemPreset && !rawPresets.some(preset => preset.id === id)) throw new Error('找不到這組預設');
  await local.set({[storageKeys.futurePreset]: id});
}

export function presetSettings(id) {
  if (id === systemPreset) return normalizeSettings(null);
  const preset = store.presets.find(item => item.id === id);
  if (!preset) throw new Error('找不到這組預設');
  return preset.settings;
}

export async function applyPresetToPages(id, keys) {
  const settings = presetSettings(id);
  await local.set(Object.fromEntries(keys.map(key => [key, structuredClone(settings)])));
}

export async function deletePages(keys) {
  await local.remove(keys);
}

export async function savePageAsPreset(key, name) {
  const page = store.pages.find(item => item.key === key);
  if (!page) throw new Error('找不到這個頁面的設定');
  return savePreset({name, settings: page.settings});
}

export async function setToolbarPosition(position) {
  if (!Object.hasOwn(toolbarPositions, position)) throw new Error('不支援的工具列位置');
  await local.set({[storageKeys.toolbarPosition]: position});
}

// null turns shared mode off; otherwise every page uses these settings.
export async function setSharedReading(settings) {
  await local.set({[storageKeys.sharedReading]: settings ? normalizeSettings(settings) : null});
}

export async function exportBackup() {
  return createBackup(await local.get(null));
}

export async function importBackup(file, mode) {
  const {entries, summary} = parseBackup(file);
  const {set, remove} = mergeBackup(await local.get(null), entries, mode);
  if (remove.length) await local.remove(remove);
  await local.set(set);
  return summary;
}

export async function clearAll() {
  const keys = Object.keys(await local.get(null)).filter(key => key.startsWith('textview:'));
  await local.remove(keys);
}
