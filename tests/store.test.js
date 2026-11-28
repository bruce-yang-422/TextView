// 後台資料層的測試：用記憶體版的 chrome.storage.local 取代真正的擴充功能 API。
import {beforeAll, beforeEach, describe, expect, it} from 'vitest';

const data = {};
const listeners = [];
const clone = value => value === undefined ? undefined : JSON.parse(JSON.stringify(value));
function notify(changes) {
  for (const listener of listeners) listener(changes, 'local');
}
globalThis.chrome = {
  storage: {
    local: {
      async get(keys) {
        if (keys === null) return clone(data);
        return Object.fromEntries([keys].flat().filter(key => key in data).map(key => [key, clone(data[key])]));
      },
      async set(items) {
        const changes = {};
        for (const [key, value] of Object.entries(items)) {
          changes[key] = {oldValue: data[key], newValue: clone(value)};
          data[key] = clone(value);
        }
        notify(changes);
      },
      async remove(keys) {
        const changes = {};
        for (const key of [keys].flat()) {
          changes[key] = {oldValue: data[key]};
          delete data[key];
        }
        notify(changes);
      },
      async getBytesInUse() {
        return JSON.stringify(data).length;
      }
    },
    onChanged: {addListener: listener => listeners.push(listener)}
  }
};

let store;
beforeAll(async () => {
  store = await import('../src/options/store.js');
});
beforeEach(async () => {
  for (const key of Object.keys(data)) delete data[key];
  await store.load();
});

describe('閱讀預設', () => {
  it('新增時驗證名稱並記錄時間', async () => {
    await expect(store.savePreset({name: '  ', settings: {}})).rejects.toThrow('請輸入預設名稱');
    await expect(store.savePreset({name: '系統預設', settings: {}})).rejects.toThrow('保留名稱');
    const id = await store.savePreset({name: ' 夜間 ', settings: {theme: 'dark'}});
    await store.load();
    expect(store.store.presets).toEqual([expect.objectContaining({id, name: '夜間', createdAt: expect.any(Number)})]);
    await expect(store.savePreset({name: '夜間', settings: {}})).rejects.toThrow('已有同名預設');
  });

  it('編輯時保留閱讀介面寫入的其他欄位', async () => {
    data['textview:presets'] = [{id: 'p1', name: '舊名', settings: {theme: 'sepia'}, note: 'keep'}];
    await store.load();
    await store.savePreset({id: 'p1', name: '新名', settings: {theme: 'dark'}});
    expect(data['textview:presets'][0]).toMatchObject({id: 'p1', name: '新名', note: 'keep', settings: {theme: 'dark'}});
  });

  it('複製會產生不重複的名稱', async () => {
    const id = await store.savePreset({name: '新聞', settings: {}});
    await store.load();
    await store.duplicatePreset(id);
    await store.load();
    expect(store.store.presets.map(preset => preset.name)).toEqual(['新聞', '新聞（副本）']);
  });

  it('刪除新頁面預設時，改回系統預設', async () => {
    const id = await store.savePreset({name: '夜間', settings: {}});
    await store.load();
    await store.setFuturePreset(id);
    await store.load();
    expect(store.store.futurePreset).toBe(id);
    await store.deletePresets([id]);
    await store.load();
    expect(data['textview:future-preset']).toBe('system');
    expect(store.store.presets).toEqual([]);
  });
});

describe('頁面設定與一般設定', () => {
  beforeEach(async () => {
    data['textview:page:https://a.com/1'] = {theme: 'dark'};
    data['textview:page:https://b.com/2'] = {theme: 'sepia'};
    await store.load();
  });

  it('列出各頁面設定並可批次套用預設', async () => {
    expect(store.store.pages.map(page => page.url)).toEqual(['https://a.com/1', 'https://b.com/2']);
    await store.applyPresetToPages('system', store.store.pages.map(page => page.key));
    expect(data['textview:page:https://a.com/1'].theme).toBe('light');
    expect(data['textview:page:https://b.com/2'].theme).toBe('light');
  });

  it('把頁面設定另存為預設，以及刪除頁面設定', async () => {
    await store.savePageAsPreset('textview:page:https://a.com/1', 'A 站');
    expect(data['textview:presets'][0]).toMatchObject({name: 'A 站', settings: {theme: 'dark'}});
    await store.deletePages(['textview:page:https://a.com/1']);
    expect(data).not.toHaveProperty('textview:page:https://a.com/1');
  });

  it('共用模式與工具列位置', async () => {
    await store.setSharedReading({theme: 'dark'});
    expect(data['textview:shared-reading'].theme).toBe('dark');
    await store.setSharedReading(null);
    expect(data['textview:shared-reading']).toBeNull();
    await store.setToolbarPosition('left');
    expect(data['textview:toolbar-position']).toBe('left');
    await expect(store.setToolbarPosition('middle')).rejects.toThrow('不支援');
  });

  it('匯出後清除，再以取代模式匯入可還原', async () => {
    const backup = await store.exportBackup();
    await store.clearAll();
    expect(Object.keys(data)).toEqual([]);
    const summary = await store.importBackup(backup, 'replace');
    expect(summary).toEqual({presets: 0, pages: 2});
    expect(data['textview:page:https://b.com/2'].theme).toBe('sepia');
  });

  it('其他地方（例如閱讀介面）改動資料時自動重新載入', async () => {
    await chrome.storage.local.set({'textview:page:https://c.com/3': {theme: 'dark'}});
    await new Promise(resolve => setTimeout(resolve, 0));
    expect(store.store.pages).toHaveLength(3);
  });
});
