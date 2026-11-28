// 字讀 TextView — 互動式閱讀模式體驗模組（支援預設切換、中英獨立排版、工具列停靠與實際匯出預覽）

const fontCatalog = {
  zh: [
    { label: 'Noto Sans TC（思源黑體）', value: "'Noto Sans TC', 'Microsoft JhengHei', sans-serif", short: 'Noto Sans TC' },
    { label: 'Noto Serif TC（思源宋體）', value: "'Noto Serif TC', 'PMingLiU', serif", short: 'Noto Serif TC' },
    { label: '微軟正黑體（本機）', value: "'Microsoft JhengHei', 'PingFang TC', sans-serif", short: '微軟正黑體' },
    { label: '蘋方繁體（本機）', value: "'PingFang TC', 'Microsoft JhengHei', sans-serif", short: '蘋方繁體' },
    { label: '新細明體（本機）', value: "'PMingLiU', 'Songti TC', serif", short: '新細明體' },
    { label: '標楷體（本機）', value: "'DFKai-SB', 'Kaiti TC', serif", short: '標楷體' }
  ],
  en: [
    { label: 'Lora（襯線體）', value: "'Lora', Georgia, serif", short: 'Lora' },
    { label: 'Georgia（本機）', value: 'Georgia, serif', short: 'Georgia' },
    { label: 'Arial（本機）', value: 'Arial, sans-serif', short: 'Arial' },
    { label: 'Segoe UI（本機）', value: "'Segoe UI', system-ui, sans-serif", short: 'Segoe UI' },
    { label: 'Verdana（本機）', value: 'Verdana, sans-serif', short: 'Verdana' },
    { label: 'Roboto（Google Fonts）', value: "'Roboto', sans-serif", short: 'Roboto', google: 'Roboto' },
    { label: 'Open Sans（Google Fonts）', value: "'Open Sans', sans-serif", short: 'Open Sans', google: 'Open Sans' }
  ]
};

const presets = {
  default: {
    name: '預設標準',
    theme: 'light',
    width: 'standard',
    showImages: true,
    zh: { font: fontCatalog.zh[0].value, size: 18, spacing: 0.02, line: 1.85 },
    en: { font: fontCatalog.en[0].value, size: 17, spacing: 0, line: 1.65 }
  },
  sepiaBook: {
    name: '米黃長文',
    theme: 'sepia',
    width: 'standard',
    showImages: true,
    zh: { font: fontCatalog.zh[1].value, size: 19, spacing: 0.04, line: 2.0 },
    en: { font: fontCatalog.en[0].value, size: 18, spacing: 0.01, line: 1.75 }
  },
  nightFocus: {
    name: '夜間深讀',
    theme: 'dark',
    width: 'standard',
    showImages: false,
    zh: { font: fontCatalog.zh[0].value, size: 18, spacing: 0.03, line: 1.9 },
    en: { font: fontCatalog.en[6].value, size: 17, spacing: 0.01, line: 1.7 }
  },
  techDoc: {
    name: '技術混排',
    theme: 'light',
    width: 'wide',
    showImages: true,
    zh: { font: fontCatalog.zh[0].value, size: 17, spacing: 0.01, line: 1.75 },
    en: { font: fontCatalog.en[5].value, size: 16, spacing: 0, line: 1.6 }
  }
};

const demoArticle = {
  title: '為什麼中英混排的長文，總是特別容易讀累？',
  sourceUrl: 'https://example.tw/articles/bilingual-typography-guide',
  authors: ['編輯室專欄'],
  publishedAt: '2026-11-29',
  paragraphs: [
    '在日常閱讀技術文件或深度報導時，我們經常同時面對繁體中文與 English terminology。當網頁沒有針對兩種文字分別設定視覺比例，方塊字與拉丁字母的 x-height 差異，會讓段落顯得忽大忽小、閱讀節奏不自覺地斷裂。',
    'Good typography is invisible until it breaks. 好的排版讓人專注在思想本身，而不是費力地在雜訊裡尋找下一行。',
    "With TextView, CJK ideographs and Latin scripts each get their own font family, size, letter-spacing, and line-height inside an isolated Shadow DOM—never conflicting with the host website's CSS."
  ]
};

const widthMap = { standard: '68ch', wide: '100ch', full: '100%' };
const loadedGoogleFonts = new Set();

function clonePreset(key) {
  const src = presets[key] || presets.default;
  return {
    theme: src.theme,
    width: src.width,
    showImages: src.showImages,
    zh: { ...src.zh },
    en: { ...src.en }
  };
}

function ensureGoogleFont(lang, fontValue) {
  const match = fontCatalog[lang].find(f => f.value === fontValue);
  if (!match || !match.google || loadedGoogleFonts.has(match.google)) return;
  loadedGoogleFonts.add(match.google);
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.referrerPolicy = 'no-referrer';
  link.href = 'https://fonts.googleapis.com/css2?family=' + encodeURIComponent(match.google) + ':wght@400;700&display=swap';
  document.head.appendChild(link);
}

function shortFontName(lang, fontValue) {
  const item = fontCatalog[lang].find(f => f.value === fontValue);
  return item ? item.short : fontValue;
}

function buildExportPayload(format, state) {
  const plainText = [
    demoArticle.title,
    `${demoArticle.authors.join('、')} · ${demoArticle.publishedAt}`,
    '',
    ...demoArticle.paragraphs,
    '',
    `原文連結：${demoArticle.sourceUrl}`
  ].join('\n');

  if (format === 'txt') {
    return { title: '匯出預覽 — TXT 純文字', filename: 'textview-demo.txt', mime: 'text/plain;charset=utf-8', content: plainText };
  }
  if (format === 'json') {
    const json = JSON.stringify({
      title: demoArticle.title,
      sourceUrl: demoArticle.sourceUrl,
      authors: demoArticle.authors,
      publishedAt: demoArticle.publishedAt,
      text: demoArticle.paragraphs.join('\n\n')
    }, null, 2);
    return { title: '匯出預覽 — JSON 結構化資料', filename: 'textview-demo.json', mime: 'application/json;charset=utf-8', content: json };
  }
  if (format === 'md') {
    const md = [
      `# ${demoArticle.title}`,
      '',
      `> 作者：${demoArticle.authors.join('、')}｜發布日期：${demoArticle.publishedAt}`,
      '',
      demoArticle.paragraphs[0],
      '',
      `> ${demoArticle.paragraphs[1]}`,
      '',
      demoArticle.paragraphs[2],
      '',
      `---`,
      `原文連結：[${demoArticle.sourceUrl}](${demoArticle.sourceUrl})`
    ].join('\n');
    return { title: '匯出預覽 — Markdown', filename: 'textview-demo.md', mime: 'text/markdown;charset=utf-8', content: md };
  }
  if (format === 'html') {
    const html = `<!DOCTYPE html>
<html lang="zh-Hant">
<head>
  <meta charset="UTF-8">
  <title>${demoArticle.title}</title>
  <style>
    body { margin: 2rem auto; max-width: ${widthMap[state.width]}; padding: 2rem; font-family: ${state.zh.font}; font-size: ${state.zh.size}px; line-height: ${state.zh.line}; letter-spacing: ${state.zh.spacing}em; }
    .en { font-family: ${state.en.font}; font-size: ${state.en.size}px; letter-spacing: ${state.en.spacing}em; }
  </style>
</head>
<body>
  <article>
    <h1>${demoArticle.title}</h1>
    <p>${demoArticle.paragraphs[0]}</p>
    <blockquote>${demoArticle.paragraphs[1]}</blockquote>
    <p class="en">${demoArticle.paragraphs[2]}</p>
  </article>
</body>
</html>`;
    return { title: '匯出預覽 — 獨立 HTML（含目前樣式）', filename: 'textview-demo.html', mime: 'text/html;charset=utf-8', content: html };
  }
  return { title: '', filename: '', mime: 'text/plain', content: plainText };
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

export function initDemo() {
  const tvDemo = document.getElementById('tv-demo');
  if (!tvDemo) return;

  let state = {
    ...clonePreset('default'),
    toolbar: 'top',
    activeLang: 'zh',
    activePreset: 'default'
  };

  const clutteredView = document.getElementById('cluttered-view');
  const btnModeClutter = document.getElementById('btn-mode-clutter');
  const btnModeReader = document.getElementById('btn-mode-reader');
  const btnTryReader = document.getElementById('btn-try-reader-from-clutter');

  const ctrlFont = document.getElementById('ctrl-font');
  const ctrlSize = document.getElementById('ctrl-size');
  const ctrlSpacing = document.getElementById('ctrl-spacing');
  const ctrlLine = document.getElementById('ctrl-line');
  const outSize = document.getElementById('out-size');
  const outSpacing = document.getElementById('out-spacing');
  const outLine = document.getElementById('out-line');

  const demoFigure = document.getElementById('demo-figure');
  const toggleImagesBtn = document.getElementById('demo-toggle-images');
  const specZh = document.getElementById('spec-zh-summary');
  const specEn = document.getElementById('spec-en-summary');
  const exportBtn = document.getElementById('demo-export-btn');
  const exportMenu = document.getElementById('demo-export-menu');
  const toast = document.getElementById('demo-toast');

  const exportDialog = document.getElementById('export-preview-dialog');
  const exportDialogTitle = document.getElementById('export-dialog-title');
  const exportDialogCode = document.getElementById('export-dialog-code');
  const exportDialogCopy = document.getElementById('export-dialog-copy');
  const exportDialogDownload = document.getElementById('export-dialog-download');
  const exportDialogClose = document.getElementById('export-dialog-close');

  let currentPayload = null;
  let toastTimer = null;

  function showToast(msg) {
    toast.textContent = msg;
    toast.classList.add('visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('visible'), 2500);
  }

  function populateFontOptions(lang) {
    ctrlFont.innerHTML = '';
    for (const item of fontCatalog[lang]) {
      const opt = document.createElement('option');
      opt.value = item.value;
      opt.textContent = item.label;
      ctrlFont.appendChild(opt);
    }
    ctrlFont.value = state[lang].font;
  }

  function syncControlsFromState() {
    const lang = state.activeLang;
    const cfg = state[lang];
    populateFontOptions(lang);
    ctrlSize.value = cfg.size;
    ctrlSpacing.value = cfg.spacing;
    ctrlLine.value = cfg.line;
    outSize.textContent = `${cfg.size} px`;
    outSpacing.textContent = `${cfg.spacing.toFixed(2)} em`;
    outLine.textContent = cfg.line.toFixed(2);

    document.querySelectorAll('[data-lang-tab]').forEach(tab => {
      tab.setAttribute('aria-selected', String(tab.dataset.langTab === lang));
    });
  }

  function renderDemo() {
    tvDemo.dataset.theme = state.theme;
    tvDemo.dataset.toolbar = state.toolbar;
    tvDemo.style.setProperty('--reader-width', widthMap[state.width]);

    for (const lang of ['zh', 'en']) {
      const cfg = state[lang];
      ensureGoogleFont(lang, cfg.font);
      tvDemo.style.setProperty(`--${lang}-font`, cfg.font);
      tvDemo.style.setProperty(`--${lang}-size`, `${cfg.size}px`);
      tvDemo.style.setProperty(`--${lang}-spacing`, `${cfg.spacing}em`);
      tvDemo.style.setProperty(`--${lang}-height`, String(cfg.line));
    }

    demoFigure.hidden = !state.showImages;
    toggleImagesBtn.setAttribute('aria-pressed', String(state.showImages));

    document.querySelectorAll('[data-demo-theme]').forEach(btn => {
      btn.setAttribute('aria-pressed', String(btn.dataset.demoTheme === state.theme));
    });
    document.querySelectorAll('[data-demo-width]').forEach(btn => {
      btn.setAttribute('aria-pressed', String(btn.dataset.demoWidth === state.width));
    });
    document.querySelectorAll('[data-demo-pos]').forEach(btn => {
      btn.setAttribute('aria-pressed', String(btn.dataset.demoPos === state.toolbar));
    });
    document.querySelectorAll('[data-demo-preset]').forEach(btn => {
      btn.setAttribute('aria-pressed', String(btn.dataset.demoPreset === state.activePreset));
    });

    specZh.textContent = `${shortFontName('zh', state.zh.font)} · ${state.zh.size}px / ${state.zh.line.toFixed(2)}`;
    specEn.textContent = `${shortFontName('en', state.en.font)} · ${state.en.size}px / ${state.en.line.toFixed(2)}`;
  }

  function setViewMode(mode) {
    const isReader = mode === 'reader';
    tvDemo.hidden = !isReader;
    clutteredView.hidden = isReader;
    btnModeReader.setAttribute('aria-pressed', String(isReader));
    btnModeClutter.setAttribute('aria-pressed', String(!isReader));
  }

  btnModeClutter.addEventListener('click', () => setViewMode('clutter'));
  btnModeReader.addEventListener('click', () => setViewMode('reader'));
  btnTryReader.addEventListener('click', () => {
    setViewMode('reader');
    showToast('已開啟字讀閱讀模式，干擾元素已過濾');
  });

  // Preset quick chips
  document.querySelectorAll('[data-demo-preset]').forEach(btn => {
    btn.addEventListener('click', () => {
      const key = btn.dataset.demoPreset;
      const preset = clonePreset(key);
      state = { ...state, ...preset, activePreset: key };
      syncControlsFromState();
      renderDemo();
      showToast(`已套用「${presets[key].name}」預設`);
    });
  });

  // Theme / Width / Toolbar Position / Images
  document.querySelectorAll('[data-demo-theme]').forEach(btn => {
    btn.addEventListener('click', () => {
      state.theme = btn.dataset.demoTheme;
      state.activePreset = '';
      renderDemo();
    });
  });

  document.querySelectorAll('[data-demo-width]').forEach(btn => {
    btn.addEventListener('click', () => {
      state.width = btn.dataset.demoWidth;
      state.activePreset = '';
      renderDemo();
    });
  });

  document.querySelectorAll('[data-demo-pos]').forEach(btn => {
    btn.addEventListener('click', () => {
      state.toolbar = btn.dataset.demoPos;
      renderDemo();
    });
  });

  toggleImagesBtn.addEventListener('click', () => {
    state.showImages = !state.showImages;
    state.activePreset = '';
    renderDemo();
  });

  // Bilingual typography controls
  document.querySelectorAll('[data-lang-tab]').forEach(tab => {
    tab.addEventListener('click', () => {
      state.activeLang = tab.dataset.langTab;
      syncControlsFromState();
    });
  });

  ctrlFont.addEventListener('change', () => {
    state[state.activeLang].font = ctrlFont.value;
    state.activePreset = '';
    renderDemo();
  });

  ctrlSize.addEventListener('input', () => {
    state[state.activeLang].size = Number(ctrlSize.value);
    state.activePreset = '';
    outSize.textContent = `${ctrlSize.value} px`;
    renderDemo();
  });

  ctrlSpacing.addEventListener('input', () => {
    const val = Number(ctrlSpacing.value);
    state[state.activeLang].spacing = val;
    state.activePreset = '';
    outSpacing.textContent = `${val.toFixed(2)} em`;
    renderDemo();
  });

  ctrlLine.addEventListener('input', () => {
    const val = Number(ctrlLine.value);
    state[state.activeLang].line = val;
    state.activePreset = '';
    outLine.textContent = val.toFixed(2);
    renderDemo();
  });

  document.getElementById('demo-reset-btn').addEventListener('click', () => {
    const keepLang = state.activeLang;
    state = { ...clonePreset('default'), toolbar: 'top', activeLang: keepLang, activePreset: 'default' };
    syncControlsFromState();
    renderDemo();
    showToast('已重設為預設標準排版');
  });

  // Export dropdown & real preview modal
  function closeExportMenu() {
    exportMenu.hidden = true;
    exportBtn.setAttribute('aria-expanded', 'false');
  }

  exportBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    const willOpen = exportMenu.hidden;
    exportMenu.hidden = !willOpen;
    exportBtn.setAttribute('aria-expanded', String(willOpen));
  });

  exportMenu.querySelectorAll('button').forEach(item => {
    item.addEventListener('click', async () => {
      closeExportMenu();
      const format = item.dataset.exportFormat;

      if (format === 'copy') {
        const { content } = buildExportPayload('txt', state);
        try {
          await navigator.clipboard.writeText(content);
          showToast('已複製示範文章純文字到剪貼簿 ✓');
        } catch {
          showToast('已準備純文字內容（瀏覽器限制剪貼簿存取）');
        }
        return;
      }

      if (format === 'png') {
        showToast('在 Chrome 擴充功能中會自動擷取目前畫面並下載 PNG');
        return;
      }

      if (format === 'pdf') {
        showToast('在 Chrome 擴充功能中會直接開啟列印／另存 PDF 對話框');
        return;
      }

      currentPayload = buildExportPayload(format, state);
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
        showToast('已複製匯出內容 ✓');
      } catch {
        showToast('無法寫入剪貼簿');
      }
    });
    exportDialogDownload.addEventListener('click', () => {
      if (!currentPayload) return;
      triggerDownload(currentPayload.filename, currentPayload.mime, currentPayload.content);
      exportDialog.close();
      showToast(`已下載示範檔案 ${currentPayload.filename}`);
    });
  }

  document.addEventListener('click', (e) => {
    if (!exportMenu.hidden && !exportMenu.contains(e.target) && e.target !== exportBtn) {
      closeExportMenu();
    }
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !exportMenu.hidden) {
      closeExportMenu();
      exportBtn.focus();
    }
  });

  syncControlsFromState();
  renderDemo();
}
