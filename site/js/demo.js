// 字讀 TextView — 擬真互動體驗模組（直接引用 src/export.js 與 src/shared/settings.js，與擴充功能邏輯完全一致）
import { createExporters } from '../../src/export.js';
import {
  systemPreset,
  defaults,
  fontOptions,
  googleFamilies,
  widthModes,
  fontSizes,
  limits,
  fontLabel
} from '../../src/shared/settings.js';

const defaultSettings = () => ({
  theme: 'light',
  width: 'standard',
  showImages: true,
  zh: { ...defaults.zh },
  en: { ...defaults.en }
});

const initialPresets = [
  {
    id: 'demo-sepia-book',
    name: '米黃長文',
    settings: {
      theme: 'sepia',
      width: 'standard',
      showImages: true,
      zh: { font: 'Noto Serif TC, serif', size: 19, spacing: 0.04, line: 2.0 },
      en: { font: 'Lora, serif', size: 18, spacing: 0.01, line: 1.75 }
    }
  },
  {
    id: 'demo-night-focus',
    name: '夜間深讀',
    settings: {
      theme: 'dark',
      width: 'standard',
      showImages: false,
      zh: { font: 'Noto Sans TC, sans-serif', size: 18, spacing: 0.03, line: 1.9 },
      en: { font: 'Open Sans, sans-serif', size: 17, spacing: 0.01, line: 1.7 }
    }
  },
  {
    id: 'demo-tech-doc',
    name: '技術混排',
    settings: {
      theme: 'light',
      width: 'wide',
      showImages: true,
      zh: { font: 'Noto Sans TC, sans-serif', size: 17, spacing: 0.01, line: 1.75 },
      en: { font: 'Roboto, sans-serif', size: 16, spacing: 0, line: 1.6 }
    }
  }
];

const demoArticleMeta = {
  title: '為什麼中英混排的長文，總是特別容易讀累？',
  leadText: '當中文方塊字遇上拉丁字母，分開微調字型、字級與行高，就能讓閱讀節奏瞬間安定下來。',
  byline: '編輯室專欄 · 2026-11-29',
  authors: ['編輯室專欄'],
  publishedAt: '2026-11-29',
  sourceUrl: 'https://example.tw/articles/bilingual-typography-guide'
};

const loadedGoogleFonts = new Set();

function loadGoogleFont(font) {
  const family = googleFamilies.get(font);
  if (!family || loadedGoogleFonts.has(family)) return;
  loadedGoogleFonts.add(family);
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.referrerPolicy = 'no-referrer';
  link.href = 'https://fonts.googleapis.com/css2?family=' + encodeURIComponent(family) + ':wght@400;700&display=swap';
  document.head.appendChild(link);
}

// 從乾淨的文章 DOM 建立副本交給真正的 src/export.js（需在加上 .zh / .en span 前呼叫）
function buildCleanExportBody(articleCard) {
  const body = document.createElement('article');
  for (const child of articleCard.children) {
    if (child.tagName === 'H1' || child.classList.contains('tv-lead') || child.tagName === 'SMALL') continue;
    const clone = child.cloneNode(true);
    if (clone.classList.contains('tv-figure')) {
      clone.querySelector('.tv-figure-box')?.remove();
      if (!clone.textContent.trim()) continue;
    }
    body.append(clone);
  }
  return body;
}

function triggerDownload(filename, mime, content) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// 與 src/reader.js 相同的文字拆段邏輯：把正文節點依中文字元與拉丁字元套上 .zh / .en
function segmentBilingualArticle(root) {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const nodes = [];
  while (walker.nextNode()) nodes.push(walker.currentNode);
  for (const node of nodes) {
    if (!node.data.trim()) continue;
    if (node.parentElement.closest('.tv-figure-box, small, .zh, .en')) continue;
    const block = node.parentElement.closest('p,h1,h2,h3,h4,h5,h6,li,pre,blockquote,figcaption') || root;
    if (!block.dataset.lang) {
      const chinese = /\p{Script=Han}/u.test(block.textContent);
      const latin = /\p{Script=Latin}/u.test(block.textContent);
      block.dataset.lang = chinese && latin ? 'mixed' : chinese ? 'zh' : 'en';
    }
    const runs = node.data.match(/[\p{Script=Han}\u3000-\u303f\uff00-\uffef]+|[^\p{Script=Han}\u3000-\u303f\uff00-\uffef]+/gu) || [];
    node.replaceWith(...runs.map(run => {
      const span = document.createElement('span');
      span.className = /^[\p{Script=Han}\u3000-\u303f\uff00-\uffef]/u.test(run) ? 'zh' : 'en';
      span.textContent = run;
      return span;
    }));
  }
}

export function initDemo() {
  const tvDemo = document.getElementById('tv-demo');
  if (!tvDemo) return;

  const settings = defaultSettings();
  const state = {
    toolbarPosition: 'top',
    sharedReading: false,
    activeLang: 'zh',
    preferencesOpen: false,
    presets: initialPresets.map(p => ({ ...p, settings: structuredClone(p.settings) }))
  };

  // DOM refs
  const clutteredView = document.getElementById('cluttered-view');
  const btnModeClutter = document.getElementById('btn-mode-clutter');
  const btnModeReader = document.getElementById('btn-mode-reader');
  const btnTryReader = document.getElementById('btn-try-reader-from-clutter');

  const articleCard = document.getElementById('tv-article-card');
  const demoFigure = document.getElementById('demo-figure');
  const specZh = document.getElementById('spec-zh-summary');
  const specEn = document.getElementById('spec-en-summary');

  const toggleImagesBtn = document.getElementById('demo-toggle-images');
  const toggleImagesLabel = toggleImagesBtn.querySelector('.tv-icon-label');
  const fullscreenBtn = document.getElementById('demo-fullscreen-btn');
  const fullscreenLabel = fullscreenBtn.querySelector('.tv-icon-label');
  const lineLessBtn = document.getElementById('demo-line-less');
  const lineMoreBtn = document.getElementById('demo-line-more');
  const lineResetBtn = document.getElementById('demo-line-reset');

  const tvHeader = tvDemo.querySelector('.tv-header');
  const settingsToggle = document.getElementById('demo-settings-toggle');
  const preferencesPanel = document.getElementById('demo-preferences-panel');
  const preferencesClose = document.getElementById('demo-preferences-close');
  const captureBtn = document.getElementById('demo-capture-btn');
  const exportDetails = document.getElementById('demo-export-details');
  const closeReaderBtn = document.getElementById('demo-close-reader');
  const toast = document.getElementById('demo-toast');

  // Preferences panel controls
  const scopeButtons = document.querySelectorAll('[data-demo-scope]');
  const langButtons = document.querySelectorAll('[data-lang-tab]');
  const sizeMinus = document.getElementById('ctrl-size-minus');
  const sizeSlider = document.getElementById('ctrl-size-slider');
  const sizePlus = document.getElementById('ctrl-size-plus');
  const sizeOutput = document.getElementById('out-size');

  const lineMinus = document.getElementById('ctrl-line-minus');
  const lineInput = document.getElementById('ctrl-line-input');
  const linePlus = document.getElementById('ctrl-line-plus');

  const fontSelect = document.getElementById('ctrl-font');

  const spacingMinus = document.getElementById('ctrl-spacing-minus');
  const spacingInput = document.getElementById('ctrl-spacing-input');
  const spacingPlus = document.getElementById('ctrl-spacing-plus');

  const resetLangBtn = document.getElementById('ctrl-reset-lang');

  const presetSelect = document.getElementById('ctrl-preset-select');
  const applyPresetBtn = document.getElementById('ctrl-preset-apply');
  const sharedPresetNote = document.getElementById('ctrl-shared-preset-note');
  const presetFeedback = document.getElementById('ctrl-preset-feedback');
  const savePresetToggle = document.getElementById('ctrl-save-preset-toggle');
  const managePresetsBtn = document.getElementById('ctrl-manage-presets');
  const presetSaveForm = document.getElementById('ctrl-preset-save-form');
  const presetNameInput = document.getElementById('ctrl-preset-name');
  const toolbarPosSelect = document.getElementById('ctrl-toolbar-pos');

  // Export Preview Dialog
  const exportDialog = document.getElementById('export-preview-dialog');
  const exportDialogTitle = document.getElementById('export-dialog-title');
  const exportDialogCode = document.getElementById('export-dialog-code');
  const exportDialogCopy = document.getElementById('export-dialog-copy');
  const exportDialogDownload = document.getElementById('export-dialog-download');
  const exportDialogClose = document.getElementById('export-dialog-close');

  let currentPayload = null;
  let toastTimer = null;

  // 在加上 .zh / .en span 之前先以乾淨 DOM 初始化真正的匯出器
  const exporters = createExporters({
    ...demoArticleMeta,
    body: buildCleanExportBody(articleCard),
    showImages: () => settings.showImages
  });

  function getExportPayload(format) {
    const base = demoArticleMeta.title.replace(/[<>:"/\\|?*\u0000-\u001f]/g, '_').trim();
    if (format === 'txt') {
      return { title: '匯出預覽 — 下載 TXT', filename: `${base}.txt`, mime: 'text/plain;charset=utf-8', content: exporters.text };
    }
    if (format === 'json') {
      return { title: '匯出預覽 — 下載 JSON', filename: `${base}.json`, mime: 'application/json;charset=utf-8', content: exporters.jsonDocument() };
    }
    if (format === 'md') {
      return { title: '匯出預覽 — 下載 Markdown', filename: `${base}.md`, mime: 'text/markdown;charset=utf-8', content: exporters.markdownDocument() };
    }
    if (format === 'html') {
      return { title: '匯出預覽 — 下載 HTML', filename: `${base}.html`, mime: 'text/html;charset=utf-8', content: exporters.html() };
    }
    return { title: '', filename: '', mime: 'text/plain;charset=utf-8', content: exporters.text };
  }

  segmentBilingualArticle(articleCard);

  function showToast(msg) {
    toast.textContent = msg;
    toast.classList.add('visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('visible'), 3000);
  }

  function populateFontOptions(lang) {
    fontSelect.innerHTML = '';
    const groups = [
      ['本機字型', fontOptions[lang].local],
      ['Google Fonts', fontOptions[lang].google.map(([family, fallback]) => [family, `${family}, ${fallback}`])]
    ];
    for (const [label, items] of groups) {
      const group = document.createElement('optgroup');
      group.label = label;
      for (const [name, value] of items) group.append(new Option(name, value));
      fontSelect.append(group);
    }
  }

  function populatePresets(preferred = presetSelect.value) {
    presetSelect.replaceChildren(new Option('系統預設', systemPreset));
    for (const preset of state.presets) {
      presetSelect.add(new Option(preset.name, preset.id));
    }
    if (state.presets.some(p => p.id === preferred)) {
      presetSelect.value = preferred;
    }
  }

  function positionPreferencesPanel() {
    if (!state.preferencesOpen || !['top', 'bottom'].includes(state.toolbarPosition)) return;
    const gap = 8;
    const bounds = tvDemo.getBoundingClientRect();
    const headerRect = tvHeader.getBoundingClientRect();
    const triggerRect = settingsToggle.getBoundingClientRect();
    if (!bounds.width || !headerRect.height) return;
    const menuWidth = preferencesPanel.offsetWidth || Math.min(432, bounds.width - 24);
    const isBottom = state.toolbarPosition === 'bottom';
    const edge = isBottom ? bounds.bottom - headerRect.top : headerRect.bottom - bounds.top;
    const left = Math.max(gap, Math.min(triggerRect.right - bounds.left - menuWidth, bounds.width - menuWidth - gap));
    preferencesPanel.style.setProperty('--preferences-left', `${left}px`);
    preferencesPanel.style.setProperty('--preferences-edge', `${edge + gap}px`);
    preferencesPanel.style.setProperty('--preferences-available', `${Math.max(160, bounds.height - edge - 2 * gap)}px`);
  }

  function setPreferencesOpen(open) {
    state.preferencesOpen = open;
    if (open) exportDetails.open = false;
    preferencesPanel.toggleAttribute('data-open', open);
    preferencesPanel.inert = !open;
    settingsToggle.setAttribute('aria-expanded', String(open));
    if (open) positionPreferencesPanel();
  }

  function setSaveFormOpen(open) {
    presetSaveForm.hidden = !open;
    savePresetToggle.setAttribute('aria-expanded', String(open));
    if (open) presetNameInput.focus();
  }

  function syncPanelInputs() {
    const lang = state.activeLang;
    const cfg = settings[lang];

    // Scope
    scopeButtons.forEach(btn => {
      const pressed = (btn.dataset.demoScope === 'all') === state.sharedReading;
      btn.setAttribute('aria-pressed', String(pressed));
    });
    applyPresetBtn.disabled = state.sharedReading;
    sharedPresetNote.hidden = !state.sharedReading;

    // Language switch
    langButtons.forEach(btn => {
      btn.setAttribute('aria-pressed', String(btn.dataset.langTab === lang));
    });

    // Size slider & steppers
    const closestIndex = fontSizes.reduce(
      (best, preset, idx) => (Math.abs(preset - cfg.size) < Math.abs(fontSizes[best] - cfg.size) ? idx : best),
      0
    );
    sizeSlider.value = String(closestIndex);
    sizeSlider.setAttribute('aria-valuetext', `${cfg.size} px`);
    sizeOutput.textContent = `${cfg.size} px`;
    sizeMinus.disabled = cfg.size <= limits.size.min;
    sizePlus.disabled = cfg.size >= limits.size.max;

    // Line height stepper
    lineInput.value = cfg.line.toFixed(2);
    lineMinus.disabled = cfg.line <= limits.line.min;
    linePlus.disabled = cfg.line >= limits.line.max;

    // Font select
    populateFontOptions(lang);
    fontSelect.value = cfg.font;

    // Spacing stepper
    spacingInput.value = cfg.spacing.toFixed(2);
    spacingMinus.disabled = cfg.spacing <= limits.spacing.min;
    spacingPlus.disabled = cfg.spacing >= limits.spacing.max;

    // Reset link
    resetLangBtn.textContent = lang === 'zh' ? '恢復中文預設' : '恢復英文預設';

    // Toolbar position
    toolbarPosSelect.value = state.toolbarPosition;
  }

  function applySettings() {
    tvDemo.dataset.theme = settings.theme;
    tvDemo.dataset.toolbar = state.toolbarPosition;
    tvDemo.style.setProperty('--reader-width', widthModes[settings.width].maxWidth);
    positionPreferencesPanel();

    for (const lang of ['zh', 'en']) {
      const cfg = settings[lang];
      loadGoogleFont(cfg.font);
      tvDemo.style.setProperty(`--${lang}-font`, cfg.font);
      tvDemo.style.setProperty(`--${lang}-size`, `${cfg.size}px`);
      tvDemo.style.setProperty(`--${lang}-spacing`, `${cfg.spacing}em`);
      tvDemo.style.setProperty(`--${lang}-height`, `${cfg.size * cfg.line}px`);
    }

    // Images toggle (exact label swap matching Screenshot 1 & src/reader.js)
    demoFigure.hidden = !settings.showImages;
    const imgLabel = settings.showImages ? '隱藏圖片' : '顯示圖片';
    toggleImagesLabel.textContent = imgLabel;
    toggleImagesBtn.title = imgLabel;
    toggleImagesBtn.setAttribute('aria-label', imgLabel);
    toggleImagesBtn.setAttribute('aria-pressed', String(settings.showImages));

    document.querySelectorAll('[data-demo-theme]').forEach(btn => {
      btn.setAttribute('aria-pressed', String(btn.dataset.demoTheme === settings.theme));
    });
    document.querySelectorAll('[data-demo-width]').forEach(btn => {
      btn.setAttribute('aria-pressed', String(btn.dataset.demoWidth === settings.width));
    });

    specZh.textContent = `${fontLabel('zh', settings.zh.font)} · ${settings.zh.size}px / ${settings.zh.line.toFixed(2)}`;
    specEn.textContent = `${fontLabel('en', settings.en.font)} · ${settings.en.size}px / ${settings.en.line.toFixed(2)}`;
  }

  function setViewMode(mode) {
    const isReader = mode === 'reader';
    tvDemo.hidden = !isReader;
    clutteredView.hidden = isReader;
    btnModeReader.setAttribute('aria-pressed', String(isReader));
    btnModeClutter.setAttribute('aria-pressed', String(!isReader));
    if (!isReader) {
      setPreferencesOpen(false);
      exportDetails.open = false;
    }
  }

  // ── Mode Switch & Close ──
  btnModeClutter.addEventListener('click', () => setViewMode('clutter'));
  btnModeReader.addEventListener('click', () => setViewMode('reader'));
  btnTryReader.addEventListener('click', () => {
    setViewMode('reader');
    showToast('已進入字讀閱讀模式，廣告與干擾元素已過濾');
  });
  closeReaderBtn.addEventListener('click', () => setViewMode('clutter'));

  // ── Toolbar Quick Controls ──
  toggleImagesBtn.addEventListener('click', () => {
    settings.showImages = !settings.showImages;
    applySettings();
  });

  fullscreenBtn.addEventListener('click', async () => {
    try {
      if (document.fullscreenElement === tvDemo) {
        await document.exitFullscreen();
      } else if (tvDemo.requestFullscreen) {
        await tvDemo.requestFullscreen();
      } else {
        showToast('此瀏覽器不支援區塊全螢幕');
      }
    } catch {
      showToast('目前無法切換全螢幕');
    }
  });

  document.addEventListener('fullscreenchange', () => {
    const isFs = document.fullscreenElement === tvDemo;
    const label = isFs ? '離開全螢幕' : '全螢幕';
    fullscreenLabel.textContent = label;
    fullscreenBtn.title = label;
    fullscreenBtn.setAttribute('aria-label', label);
    fullscreenBtn.setAttribute('aria-pressed', String(isFs));
  });

  function stepBothLineHeights(delta) {
    for (const lang of ['zh', 'en']) {
      if (delta === null) {
        settings[lang].line = defaults[lang].line;
      } else {
        const next = Math.round((settings[lang].line + delta) * 100) / 100;
        settings[lang].line = Math.min(limits.line.max, Math.max(limits.line.min, next));
      }
    }
    applySettings();
    syncPanelInputs();
  }

  lineLessBtn.addEventListener('click', () => stepBothLineHeights(-0.1));
  lineMoreBtn.addEventListener('click', () => stepBothLineHeights(0.1));
  lineResetBtn.addEventListener('click', () => {
    stepBothLineHeights(null);
    showToast('已恢復預設行高');
  });

  document.querySelectorAll('[data-demo-width]').forEach(btn => {
    btn.addEventListener('click', () => {
      settings.width = btn.dataset.demoWidth;
      applySettings();
    });
  });

  document.querySelectorAll('[data-demo-theme]').forEach(btn => {
    btn.addEventListener('click', () => {
      settings.theme = btn.dataset.demoTheme;
      applySettings();
    });
  });

  settingsToggle.addEventListener('click', () => {
    setPreferencesOpen(!state.preferencesOpen);
  });

  preferencesClose.addEventListener('click', () => {
    setPreferencesOpen(false);
    settingsToggle.focus();
  });

  captureBtn.addEventListener('click', () => {
    exportDetails.open = false;
    showToast('在 Chrome 擴充功能中會截取目前閱讀畫面並下載 PNG');
  });

  // ── Preferences Panel Controls ──
  scopeButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      const nextShared = btn.dataset.demoScope === 'all';
      if (nextShared === state.sharedReading) return;
      state.sharedReading = nextShared;
      syncPanelInputs();
      showToast(nextShared ? '接下來的調整會套用到所有頁面' : '已切回各頁獨立設定');
    });
  });

  langButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      state.activeLang = btn.dataset.langTab;
      syncPanelInputs();
    });
  });

  function updateSize(nextSize) {
    const lang = state.activeLang;
    settings[lang].size = Math.min(limits.size.max, Math.max(limits.size.min, Math.round(nextSize)));
    applySettings();
    syncPanelInputs();
  }

  sizeMinus.addEventListener('click', () => updateSize(settings[state.activeLang].size - 1));
  sizePlus.addEventListener('click', () => updateSize(settings[state.activeLang].size + 1));
  sizeSlider.addEventListener('input', () => updateSize(fontSizes[Number(sizeSlider.value)]));

  function updateNumericField(field, nextValue) {
    const lang = state.activeLang;
    const { min, max } = limits[field];
    const clamped = Math.min(max, Math.max(min, Math.round(nextValue * 100) / 100));
    settings[lang][field] = clamped;
    applySettings();
    syncPanelInputs();
  }

  lineMinus.addEventListener('click', () => updateNumericField('line', settings[state.activeLang].line - limits.line.step));
  linePlus.addEventListener('click', () => updateNumericField('line', settings[state.activeLang].line + limits.line.step));
  lineInput.addEventListener('change', () => {
    const num = lineInput.valueAsNumber;
    updateNumericField('line', Number.isFinite(num) ? num : defaults[state.activeLang].line);
  });

  spacingMinus.addEventListener('click', () => updateNumericField('spacing', settings[state.activeLang].spacing - limits.spacing.step));
  spacingPlus.addEventListener('click', () => updateNumericField('spacing', settings[state.activeLang].spacing + limits.spacing.step));
  spacingInput.addEventListener('change', () => {
    const num = spacingInput.valueAsNumber;
    updateNumericField('spacing', Number.isFinite(num) ? num : defaults[state.activeLang].spacing);
  });

  fontSelect.addEventListener('change', () => {
    settings[state.activeLang].font = fontSelect.value;
    applySettings();
  });

  resetLangBtn.addEventListener('click', () => {
    const lang = state.activeLang;
    settings[lang] = { ...defaults[lang] };
    applySettings();
    syncPanelInputs();
    showToast(lang === 'zh' ? '已恢復中文預設' : '已恢復英文預設');
  });

  // Presets section
  applyPresetBtn.addEventListener('click', () => {
    if (state.sharedReading) return;
    const id = presetSelect.value;
    const target = id === systemPreset
      ? defaultSettings()
      : state.presets.find(p => p.id === id)?.settings;
    if (!target) return;
    Object.assign(settings, structuredClone(target));
    applySettings();
    syncPanelInputs();
    presetFeedback.textContent = '已套用到本頁';
  });

  savePresetToggle.addEventListener('click', () => {
    setSaveFormOpen(presetSaveForm.hidden);
  });

  presetSaveForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = presetNameInput.value.trim();
    if (!name || name === '系統預設') {
      presetFeedback.textContent = '請輸入其他預設名稱';
      return;
    }
    if (state.presets.some(p => p.name === name)) {
      presetFeedback.textContent = '已有同名預設，請換一個名稱';
      return;
    }
    const id = `custom-${Date.now()}`;
    state.presets.push({ id, name, settings: structuredClone(settings) });
    populatePresets(id);
    presetNameInput.value = '';
    setSaveFormOpen(false);
    presetFeedback.textContent = `已儲存預設「${name}」`;
    savePresetToggle.focus();
  });

  managePresetsBtn.addEventListener('click', () => {
    showToast('在 Chrome 擴充功能中會另開分頁進入完整「設定頁」管理預設與備份');
  });

  toolbarPosSelect.addEventListener('change', () => {
    state.toolbarPosition = toolbarPosSelect.value;
    applySettings();
    showToast(`工具列已移動至${toolbarPosSelect.selectedOptions[0].textContent}`);
  });

  // ── Export Menu & Real Preview Dialog ──
  exportDetails.addEventListener('toggle', () => {
    if (exportDetails.open && state.preferencesOpen && ['left', 'right'].includes(state.toolbarPosition)) {
      setPreferencesOpen(false);
    }
  });

  exportDetails.querySelectorAll('[data-export-format]').forEach(btn => {
    btn.addEventListener('click', async () => {
      exportDetails.open = false;
      const format = btn.dataset.exportFormat;

      if (format === 'copy') {
        try {
          await navigator.clipboard.writeText(exporters.text);
          showToast('已複製');
        } catch {
          showToast('瀏覽器限制剪貼簿存取，請使用「下載 TXT」預覽');
        }
        return;
      }

      if (format === 'pdf') {
        const frame = document.createElement('iframe');
        frame.title = '字讀列印預覽';
        frame.style.cssText = 'position:fixed;width:1px;height:1px;opacity:0;pointer-events:none';
        frame.addEventListener('load', () => {
          frame.contentWindow.addEventListener('afterprint', () => frame.remove(), { once: true });
          frame.contentWindow.print();
        }, { once: true });
        frame.srcdoc = exporters.html();
        document.body.append(frame);
        return;
      }

      currentPayload = getExportPayload(format);
      if (exportDialog && typeof exportDialog.showModal === 'function') {
        exportDialogTitle.textContent = currentPayload.title;
        exportDialogCode.textContent = currentPayload.content;
        exportDialog.showModal();
      } else {
        triggerDownload(currentPayload.filename, currentPayload.mime, currentPayload.content);
        showToast(`已下載 ${currentPayload.filename}`);
      }
    });
  });

  if (exportDialog) {
    exportDialogClose.addEventListener('click', () => exportDialog.close());
    exportDialog.addEventListener('click', (e) => {
      if (e.target === exportDialog) exportDialog.close();
    });
    exportDialogCopy.addEventListener('click', async () => {
      if (!currentPayload) return;
      try {
        await navigator.clipboard.writeText(currentPayload.content);
        showToast('已複製匯出內容');
      } catch {
        showToast('無法寫入剪貼簿');
      }
    });
    exportDialogDownload.addEventListener('click', () => {
      if (!currentPayload) return;
      triggerDownload(currentPayload.filename, currentPayload.mime, currentPayload.content);
      exportDialog.close();
      showToast(`已下載 ${currentPayload.filename}`);
    });
  }

  // Click outside export menu closes it
  tvDemo.addEventListener('click', (e) => {
    if (exportDetails.open && !exportDetails.contains(e.target)) {
      exportDetails.open = false;
    }
  });

  // Keyboard shortcuts inside demo: Alt+Shift+P opens save preset; Esc cascades close
  tvDemo.addEventListener('keydown', (e) => {
    if (e.altKey && e.shiftKey && !e.ctrlKey && !e.metaKey && e.code === 'KeyP') {
      e.preventDefault();
      setPreferencesOpen(true);
      setSaveFormOpen(true);
      return;
    }
    if (e.key === 'Escape') {
      if (exportDetails.open) {
        exportDetails.open = false;
      } else if (state.preferencesOpen) {
        setPreferencesOpen(false);
        settingsToggle.focus();
      }
    }
  });

  if ('ResizeObserver' in window) {
    const ro = new ResizeObserver(positionPreferencesPanel);
    ro.observe(tvHeader);
    ro.observe(tvDemo);
  }

  // Initialize
  populatePresets();
  syncPanelInputs();
  applySettings();
  // Desktop starts with 「排版設定」 panel open so visitors immediately see & try the authentic panel
  setPreferencesOpen(window.innerWidth > 860);
  requestAnimationFrame(positionPreferencesPanel);
}
