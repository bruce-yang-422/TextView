// 設定頁表格與卡片共用的顯示格式。
import {fontLabel, themes, widthModes} from '../shared/settings.js';

export const fontSummary = (settings, language) =>
  fontLabel(language, settings[language].font)+' · '+settings[language].size+'px';
export const themeLabel = settings => themes[settings.theme];
export const widthLabel = settings => widthModes[settings.width].label;
export const imagesLabel = settings => settings.showImages ? '顯示' : '隱藏';

export function domainOf(url) {
  try {
    return new URL(url).hostname;
  } catch {
    return url;
  }
}

export function pathOf(url) {
  try {
    const parsed = new URL(url);
    return decodeURIComponent(parsed.pathname+parsed.search);
  } catch {
    return url;
  }
}

export function formatTime(time) {
  if (!Number.isFinite(time)) return '—';
  return new Date(time).toLocaleString('zh-TW', {year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23'});
}

export function formatBytes(bytes) {
  if (bytes < 1024) return bytes+' B';
  return (bytes / 1024).toFixed(1)+' KB';
}

export const byText = key => (a, b) => String(key(a)).localeCompare(String(key(b)), 'zh-Hant');
