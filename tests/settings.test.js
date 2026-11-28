import {describe, expect, it} from 'vitest';
import {defaultSettings, fontLabel, normalizeSettings} from '../src/shared/settings.js';
import {createBackup, mergeBackup, parseBackup, uniqueName} from '../src/options/backup.js';

describe('normalizeSettings', () => {
  it('空值或格式錯誤時回傳系統預設', () => {
    expect(normalizeSettings(null)).toEqual(defaultSettings());
    expect(normalizeSettings('oops')).toEqual(defaultSettings());
  });

  it('忽略不支援的主題與欄寬，數值限制在合理範圍', () => {
    const settings = normalizeSettings({theme: 'neon', width: 'huge', showImages: 'yes',
      zh: {size: 99, spacing: -1, line: 2}, en: {size: '20', font: 'Georgia, serif'}});
    expect(settings.theme).toBe('light');
    expect(settings.width).toBe('standard');
    expect(settings.showImages).toBe(false);
    expect(settings.zh).toMatchObject({size: 48, spacing: -0.05, line: 2});
    expect(settings.en).toMatchObject({size: 20, font: 'Georgia, serif'});
  });

  it('清空的數字欄位（null）保留預設值，而不是變成最小值', () => {
    expect(normalizeSettings({zh: {size: null, line: ''}}).zh).toMatchObject({size: 18, line: 1.8});
  });

  it('字型顯示名稱', () => {
    expect(fontLabel('zh', 'Microsoft JhengHei, PingFang TC, sans-serif')).toBe('微軟正黑體');
    expect(fontLabel('zh', 'Noto Serif TC, serif')).toBe('Noto Serif TC');
    expect(fontLabel('en', 'Fira Sans, sans-serif')).toBe('Fira Sans');
  });
});

describe('備份', () => {
  const preset = (id, name) => ({id, name, settings: {theme: 'dark'}});

  it('只匯出字讀自己的資料', () => {
    const backup = createBackup({'textview:presets': [], 'other-extension': 1}, new Date('2026-11-29T00:00:00Z'));
    expect(backup).toEqual({format: 'textview-backup', version: 1, exportedAt: '2026-11-29T00:00:00.000Z',
      data: {'textview:presets': []}});
  });

  it('拒絕不是字讀格式或來自較新版本的檔案', () => {
    expect(() => parseBackup({hello: 1})).toThrow('這不是字讀的備份檔');
    expect(() => parseBackup({format: 'textview-backup', version: 99, data: {}})).toThrow('較新版本');
  });

  it('驗證並清理匯入內容', () => {
    const {entries, summary} = parseBackup({format: 'textview-backup', version: 1, data: {
      'textview:presets': [preset('a', ' 夜間 '), preset('a', '重複 id'), preset('b', ''), preset('c', '系統預設'), 'junk'],
      'textview:future-preset': 'missing',
      'textview:toolbar-position': 'middle',
      'textview:shared-reading': null,
      'textview:page:https://example.com/a': {theme: 'sepia'},
      'textview:page:javascript:alert(1)': {theme: 'dark'},
      'textview:unknown': 1
    }});
    const presets = entries['textview:presets'];
    expect(presets.map(item => item.name)).toEqual(['夜間', '重複 id']);
    expect(presets[0].id).toBe('a');
    expect(presets[1].id).not.toBe('a');
    expect(presets[0].settings.theme).toBe('dark');
    expect(entries).not.toHaveProperty('textview:future-preset');
    expect(entries).not.toHaveProperty('textview:toolbar-position');
    expect(entries['textview:shared-reading']).toBeNull();
    expect(entries['textview:page:https://example.com/a'].theme).toBe('sepia');
    expect(entries).not.toHaveProperty('textview:page:javascript:alert(1)');
    expect(entries).not.toHaveProperty('textview:unknown');
    expect(summary).toEqual({presets: 2, pages: 1});
  });

  it('合併：同 id 以備份為準，不同 id 撞名時加上「（匯入）」', () => {
    const current = {'textview:presets': [preset('a', '夜間'), preset('b', '新聞')], 'textview:page:https://x.com/': {}};
    const {set, remove} = mergeBackup(current, {'textview:presets': [preset('a', '夜間改'), preset('c', '新聞')]}, 'merge');
    expect(set['textview:presets'].map(item => item.id+':'+item.name)).toEqual(['a:夜間改', 'b:新聞', 'c:新聞（匯入）']);
    expect(remove).toEqual([]);
  });

  it('取代：移除備份裡沒有的資料', () => {
    const current = {'textview:presets': [], 'textview:page:https://x.com/': {}, 'other': 1};
    const {remove} = mergeBackup(current, {'textview:presets': []}, 'replace');
    expect(remove).toEqual(['textview:page:https://x.com/']);
  });

  it('產生不重複的名稱，且不超過 40 字', () => {
    expect(uniqueName('夜間', new Set(['夜間', '夜間（副本）']), '副本')).toBe('夜間（副本 2）');
    const long = '長'.repeat(40);
    const name = uniqueName(long, new Set([long]), '副本');
    expect(name.length).toBeLessThanOrEqual(40);
    expect(name.endsWith('（副本）')).toBe(true);
  });
});
