// 字讀的設定資料模型：閱讀介面（reader）與設定頁（options）共用，兩邊必須讀寫同一種格式。
//
// chrome.storage.local 的內容：
//   textview:presets              [{id, name, settings}]   自訂閱讀預設
//   textview:future-preset        id | 'system'            未設定過的頁面要使用的預設
//   textview:page:<網址>           settings                 各頁面獨立的閱讀設定（網址不含 #）
//   textview:shared-reading       settings | null          共用模式：所有頁面共用這組設定
//   textview:toolbar-position     'top'|'bottom'|'left'|'right'
//
// settings = {theme, width, showImages, zh: {font, size, spacing, line}, en: {...}}

export const storageKeys = {
  presets: 'textview:presets',
  futurePreset: 'textview:future-preset',
  toolbarPosition: 'textview:toolbar-position',
  sharedReading: 'textview:shared-reading',
  pagePrefix: 'textview:page:'
};
export const pageSettingsKey = url => storageKeys.pagePrefix+url;
export const systemPreset = 'system';

export const defaults = {
  zh: {font: 'Microsoft JhengHei, PingFang TC, sans-serif', size: 18, spacing: 0.02, line: 1.8},
  en: {font: 'Arial, sans-serif', size: 17, spacing: 0, line: 1.65}
};
export const languages = {zh: '繁體中文', en: '英文'};
export const fontOptions = {
  zh: {
    local: [
      ['微軟正黑體', 'Microsoft JhengHei, PingFang TC, sans-serif'],
      ['蘋方繁體', 'PingFang TC, Microsoft JhengHei, sans-serif'],
      ['新細明體', 'PMingLiU, Songti TC, serif'],
      ['標楷體', 'DFKai-SB, Kaiti TC, serif']
    ],
    google: [['Noto Sans TC', 'sans-serif'], ['Noto Serif TC', 'serif']]
  },
  en: {
    local: [
      ['Arial', 'Arial, sans-serif'], ['Segoe UI', 'Segoe UI, sans-serif'],
      ['Georgia', 'Georgia, serif'], ['Verdana', 'Verdana, sans-serif']
    ],
    google: [['Roboto', 'sans-serif'], ['Open Sans', 'sans-serif'], ['Lora', 'serif']]
  }
};
export const googleFamilies = new Map(Object.values(fontOptions).flatMap(({google}) =>
  google.map(([family, fallback]) => [family+', '+fallback, family])));
export const widthModes = {
  standard: {label: '標準', maxWidth: '75ch'},
  wide: {label: '寬版', maxWidth: '115ch'},
  full: {label: '滿寬', maxWidth: 'none'}
};
export const themes = {light: '淺色', sepia: '米黃護眼', dark: '深色'};
export const toolbarPositions = {top: '上方', bottom: '下方', left: '左側', right: '右側'};
export const fontSizes = [12, 14, 16, 18, 20, 22, 24, 28, 32, 36, 42, 48];
export const limits = {
  size: {min: 12, max: 48, step: 1},
  spacing: {min: -0.05, max: 0.3, step: 0.01},
  line: {min: 1.2, max: 3, step: 0.05}
};

export const defaultSettings = () => ({
  theme: 'light', width: 'standard', showImages: false,
  zh: {...defaults.zh}, en: {...defaults.en}
});

// Turn anything read from storage or an imported file into a complete, valid settings object.
export function normalizeSettings(saved) {
  const next = defaultSettings();
  if (!saved || typeof saved !== 'object') return next;
  if (Object.hasOwn(themes, saved.theme)) next.theme = saved.theme;
  if (Object.hasOwn(widthModes, saved.width)) next.width = saved.width;
  next.showImages = saved.showImages === true;
  for (const language of Object.keys(languages)) {
    const value = saved[language];
    if (!value || typeof value !== 'object') continue;
    if (typeof value.font === 'string' && value.font.trim()) next[language].font = value.font;
    for (const field of ['size', 'spacing', 'line']) {
      // An emptied number input gives null; keep the default instead of clamping 0 to the minimum.
      if (value[field] === null || value[field] === '') continue;
      const number = Number(value[field]);
      if (Number.isFinite(number)) {
        next[language][field] = Math.min(limits[field].max, Math.max(limits[field].min, number));
      }
    }
  }
  return next;
}

// Human-readable font name, e.g. "微軟正黑體" or "Noto Serif TC".
export function fontLabel(language, font) {
  const local = fontOptions[language].local.find(([, value]) => value === font);
  return local?.[0] || googleFamilies.get(font) || font.split(',')[0].trim();
}

export function newPresetId() {
  return Array.from(crypto.getRandomValues(new Uint32Array(4)), value => value.toString(16).padStart(8, '0')).join('');
}
