// 字讀進入點：每次點擊擴充功能圖示都會重新執行一次。
// 閱讀模式已開啟時關閉它並回傳 true；開啟成功回傳 true；無法擷取內容時回傳 false（圖示顯示「!」）。
import {extract} from './extract.js';
import styles from './styles.js';
import {createExporters} from './export.js';
import {createPreferences} from './preferences.js';
import {storageKeys, pageSettingsKey as pageKeyOf, systemPreset, defaults, fontOptions, googleFamilies, widthModes,
  themes, toolbarPositions, fontSizes, defaultSettings, normalizeSettings} from './shared/settings.js';

function toggleReader() {
  const key = Symbol.for('textview.close');
  if (globalThis[key]) {
    globalThis[key]();
    return true;
  }

  const article = extract(document);
  if (!article) return false;
  if (!article.rawMarkdown && article.content.textContent.trim().length < 40) {
    window.alert('字讀無法從此頁擷取足夠的文章內容。');
    return false;
  }
  const {sourceUrl, pageUrl, title, authors, publishedAt, byline, rawMarkdown, content, homeList, leadText} = article;
  const pageSettingsKey = pageKeyOf(pageUrl.href);
  const presetStorageKey = storageKeys.presets;
  const futurePresetKey = storageKeys.futurePreset;
  const toolbarPositionKey = storageKeys.toolbarPosition;
  const sharedReadingKey = storageKeys.sharedReading;
  const settings = defaultSettings();
  // 會被多個模組讀寫的狀態集中在這裡。
  const state = {toolbarPosition: 'top', toolbarPositionChanged: false, pageEdited: false,
    sharedReading: false, readingScopeVersion: 0};
  const host = document.createElement('div');
  host.style.cssText = 'all:initial!important;display:block!important';
  const shadow = host.attachShadow({mode: 'closed'});
  const style = document.createElement('style');
  style.textContent = styles;
  const dialog = document.createElement('dialog');
  dialog.setAttribute('aria-label', '字讀網頁閱讀模式');
  const bar = document.createElement('header');
  const toolbar = document.createElement('div');
  toolbar.className = 'toolbar';
  const brand = document.createElement('div');
  brand.className = 'brand';
  const brandMark = document.createElement('span');
  brandMark.className = 'brand-mark';
  brandMark.setAttribute('aria-hidden', 'true');
  brandMark.textContent = 'T';
  let iconLibrary;
  loadControlSvg('brand').then(icon => { if (icon) brandMark.replaceChildren(icon); });
  const brandMeta = document.createElement('span');
  brandMeta.className = 'brand-meta';
  brandMeta.textContent = 'TextView';
  const brandName = document.createElement('span');
  brandName.className = 'brand-name';
  brandName.textContent = '字讀';
  brand.append(brandMark, brandName, brandMeta);
  const controls = document.createElement('div');
  controls.className = 'controls';
  function toolbarSection(label) {
    const section = document.createElement('div');
    section.className = 'toolbar-section';
    section.dataset.label = label;
    controls.append(section);
    return section;
  }
  const viewControls = toolbarSection('閱讀');
  const spacingControls = toolbarSection('行高');
  const widthControls = toolbarSection('欄寬');
  const themeControls = toolbarSection('主題');
  const settingsControls = toolbarSection('設定');
  const actions = document.createElement('div');
  actions.className = 'actions';
  const exports = document.createElement('details');
  exports.className = 'export';
  const exportToggle = document.createElement('summary');
  exportToggle.textContent = '匯出';
  setControlIcon(exportToggle, 'export');
  appendChevron(exportToggle);
  const exportMenu = document.createElement('div');
  exportMenu.className = 'export-menu';
  exports.append(exportToggle, exportMenu);
  actions.append(exports);
  toolbar.append(brand, controls, actions);
  bar.append(toolbar);
  const main = document.createElement('main');
  const heading = document.createElement('h1');
  heading.textContent = title;
  const lead = document.createElement('p');
  lead.className = 'lead';
  lead.textContent = leadText;
  const origin = document.createElement('small');
  origin.textContent = [byline, location.hostname].filter(Boolean).join(' · ');
  const body = document.createElement('article');
  if (homeList) body.classList.add('home-list');
  body.append(content);
  main.append(heading);
  if (leadText) main.append(lead);
  main.append(origin, body);
  main.addEventListener('selectstart', event => event.stopPropagation());
  const status = document.createElement('output');
  status.className = 'status';
  status.setAttribute('aria-live', 'polite');
  // Messages are transient: clear each one a few seconds after it appears.
  let statusTimer;
  new MutationObserver(() => {
    clearTimeout(statusTimer);
    if (status.textContent) statusTimer = setTimeout(() => { status.textContent = ''; }, 4000);
  }).observe(status, {childList:true, characterData:true, subtree:true});
  const preferences = document.createElement('section');
  preferences.className = 'preferences';
  const preferencesPanel = document.createElement('div');
  preferencesPanel.className = 'preferences-panel';
  preferencesPanel.id = 'textview-preferences';
  preferencesPanel.setAttribute('role', 'region');
  preferencesPanel.setAttribute('aria-label', '排版設定');
  preferencesPanel.inert = true;
  const preferencesClip = document.createElement('div');
  preferencesClip.className = 'preferences-clip';
  const panelHeading = document.createElement('div');
  panelHeading.className = 'preferences-panel-heading';
  panelHeading.textContent = '排版設定';
  // 設定套用範圍（僅本頁／所有頁面）放在標題列，由 preferences.js 填入切換按鈕。
  const scopeSwitch = document.createElement('div');
  scopeSwitch.className = 'scope-switch';
  panelHeading.append(scopeSwitch);
  const dismissPreferences = button(panelHeading, '關閉', () => {
    setPreferencesOpen(false);
    settingsToggle.focus({preventScroll:true});
  });
  dismissPreferences.setAttribute('aria-label', '關閉排版設定');
  const panelTop = document.createElement('div');
  panelTop.className = 'preferences-panel-top';
  panelTop.append(panelHeading);
  // Focus lands on the panel itself when it opens, so keyboard users start at the top.
  preferencesClip.tabIndex = -1;
  preferencesClip.append(panelTop, preferences);
  preferencesPanel.append(preferencesClip);
  const surface = document.createElement('div');
  surface.className = 'reader-surface';
  const contentScroller = document.createElement('div');
  contentScroller.className = 'reader-content';
  // showModal() focuses the first focusable control (the image toggle) and Chrome draws its focus ring;
  // start on the article instead so arrow keys and Space scroll the text right away.
  contentScroller.tabIndex = -1;
  contentScroller.autofocus = true;
  contentScroller.append(main);
  surface.append(bar, contentScroller, preferencesPanel);
  dialog.append(surface);
  shadow.append(style, dialog);

  const fontStylesheets = new Set();
  function loadGoogleFont(font) {
    const family = googleFamilies.get(font);
    if (!family || fontStylesheets.has(family)) return;
    fontStylesheets.add(family);
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.referrerPolicy = 'no-referrer';
    link.href = 'https://fonts.googleapis.com/css2?family='+encodeURIComponent(family)+':wght@400;700&display=swap';
    link.addEventListener('error', () => {
      if (settings.zh.font === font || settings.en.font === font) {
        status.textContent = 'Google 字型未能載入，已使用備用字型。';
      }
    });
    shadow.prepend(link);
  }

  function apply() {
    dialog.dataset.theme = settings.theme;
    dialog.dataset.toolbar = state.toolbarPosition;
    positionPreferencesPanel();
    updateImages();
    dialog.style.setProperty('--reader-width', widthModes[settings.width].maxWidth);
    for (const language of ['zh', 'en']) {
      const value = settings[language];
      loadGoogleFont(value.font);
      dialog.style.setProperty('--'+language+'-font', value.font);
      dialog.style.setProperty('--'+language+'-size', value.size+'px');
      dialog.style.setProperty('--'+language+'-spacing', value.spacing+'em');
      dialog.style.setProperty('--'+language+'-height', value.size * value.line+'px');
    }
  }
  const inputs = [];
  function save() {
    state.pageEdited = true;
    apply();
    const storageKey = state.sharedReading ? sharedReadingKey : pageSettingsKey;
    return chrome.storage.local.set({[storageKey]: structuredClone(settings)})
      .then(() => true, () => {
        status.textContent = '閱讀設定儲存失敗';
        return false;
      });
  }
  function restore(saved) {
    Object.assign(settings, normalizeSettings(saved));
    apply();
    inputs.forEach(refresh => refresh());
  }
  function button(parent, label, handler) {
    const item = document.createElement('button');
    item.type = 'button';
    item.textContent = label;
    item.addEventListener('click', async () => {
      try { await handler(item); }
      catch (error) { status.textContent = error.message || '操作失敗'; }
    });
    parent.append(item);
    return item;
  }
  function setControlIcon(control, name, label = control.textContent) {
    control.title = label;
    control.setAttribute('aria-label', label);
    if (control.dataset.railIcon === name && control.querySelector('svg')) return;
    delete control.dataset.railIcon;
    control.dataset.requestedIcon = name;
    loadControlSvg(name).then(icon => {
      if (!icon || name !== control.dataset.requestedIcon) return;
      const caption = document.createElement('span');
      caption.className = 'icon-label';
      caption.textContent = control.querySelector('.icon-label')?.textContent || control.textContent;
      icon.classList.add('rail-action-icon');
      const chevron = control.querySelector('.control-chevron');
      control.replaceChildren(caption, icon, ...(chevron ? [chevron] : []));
      control.dataset.railIcon = name;
    });
  }
  async function loadControlSvg(name) {
    iconLibrary ??= chrome.runtime.sendMessage({type:'textview-icons'})
      .then(response => response?.icons || {}).catch(() => ({}));
    const source = (await iconLibrary)[name];
    if (!source) return null;
    const root = new DOMParser().parseFromString(source, 'image/svg+xml').documentElement;
    if (root.localName !== 'svg') return null;
    const icon = document.importNode(root, true);
    icon.setAttribute('aria-hidden', 'true');
    return icon;
  }
  function appendChevron(control) {
    loadControlSvg('chevron-down').then(icon => {
      if (!icon) return;
      icon.classList.add('control-chevron');
      control.append(icon);
    });
  }
  function isActive() {
    return globalThis[key] === close;
  }
  const {refreshPresets, individualSettings, updateReadingScope, applyToolbarPosition,
    toolbarStorageChanged, readingStorageChanged, savePresetDetails, presetName} = createPreferences({
    state, settings, defaults, defaultSettings, fontOptions, fontSizes, toolbarPositions, inputs,
    button, setControlIcon, save, restore, apply, status, scopeSwitch, preferences, positionExportMenu,
    isActive, pageSettingsKey, presetStorageKey, futurePresetKey, sharedReadingKey, toolbarPositionKey,
    systemPreset
  });

  const {text, html, markdownDocument, jsonDocument, download, exportFile} = createExporters({
    title, byline, leadText, sourceUrl, authors, publishedAt, rawMarkdown, body,
    showImages: () => settings.showImages
  });
  const focus = document.activeElement;
  const {scrollX, scrollY} = window;
  const pageStyles = [document.documentElement, document.body].map(element => ({
    style: element.style,
    properties: ['overflow-x', 'overflow-y', 'scrollbar-gutter'].map(name => ({
      name,
      value: element.style.getPropertyValue(name),
      priority: element.style.getPropertyPriority(name)
    }))
  }));
  const close = () => {
    if (shadow.fullscreenElement === surface) document.exitFullscreen().catch(() => {});
    dialog.close();
    host.remove();
    window.removeEventListener('resize', positionExportMenu);
    toolbarResizeObserver.disconnect();
    chrome.storage.onChanged.removeListener(toolbarStorageChanged);
    chrome.storage.onChanged.removeListener(readingStorageChanged);
    delete globalThis[key];
    for (const {style, properties} of pageStyles) {
      for (const {name, value, priority} of properties) {
        if (value) style.setProperty(name, value, priority);
        else style.removeProperty(name);
      }
    }
    focus?.focus({preventScroll:true});
    window.scrollTo({left:scrollX, top:scrollY, behavior:'instant'});
  };
  const closeReader = button(actions, '關閉', close);
  closeReader.className = 'close';
  setControlIcon(closeReader, 'close', '關閉閱讀模式');
  function updateImages() {
    const show = settings.showImages;
    body.querySelectorAll('img').forEach(img => {
      img.hidden = !show;
      if (show && !img.hasAttribute('src')) img.src = img.dataset.src;
    });
    const label = show ? '隱藏圖片' : '顯示圖片';
    if (imageToggle.textContent !== label) imageToggle.textContent = label;
    setControlIcon(imageToggle, 'image', label);
    imageToggle.setAttribute('aria-pressed', String(show));
  }
  const imageToggle = button(viewControls, '顯示圖片', () => {
    settings.showImages = !settings.showImages;
    save();
  });
  imageToggle.setAttribute('aria-pressed', 'false');
  const fullscreenToggle = button(viewControls, '全螢幕', async () => {
    status.textContent = '';
    try {
      if (shadow.fullscreenElement === surface) await document.exitFullscreen();
      else await surface.requestFullscreen();
    } catch {
      status.textContent = '目前無法切換全螢幕，請再試一次。';
    }
  });
  fullscreenToggle.setAttribute('aria-pressed', 'false');
  setControlIcon(fullscreenToggle, 'fullscreen');
  surface.addEventListener('fullscreenchange', () => {
    const fullscreen = shadow.fullscreenElement === surface;
    fullscreenToggle.textContent = fullscreen ? '離開全螢幕' : '全螢幕';
    setControlIcon(fullscreenToggle, fullscreen ? 'fullscreen-off' : 'fullscreen');
    fullscreenToggle.setAttribute('aria-pressed', String(fullscreen));
  });
  const lineHeightControls = document.createElement('div');
  lineHeightControls.className = 'line-height-controls';
  lineHeightControls.setAttribute('role', 'group');
  lineHeightControls.setAttribute('aria-label', '行高快捷調整');
  for (const [label, step, iconName, fallback] of [
    ['縮小行高', -0.1, 'line-less', '−'],
    ['加大行高', 0.1, 'line-more', '＋'],
    ['恢復預設行高', null, 'reset', '↶']
  ]) {
    const control = button(lineHeightControls, fallback, () => {
      for (const language of ['zh', 'en']) {
        if (step === null) {
          settings[language].line = defaults[language].line;
        } else {
          const next = Math.round((settings[language].line + step) * 100) / 100;
          settings[language].line = Math.min(3, Math.max(1.2, next));
        }
      }
      save();
      inputs.forEach(refresh => refresh());
    });
    setControlIcon(control, iconName, label);
  }
  spacingControls.append(lineHeightControls);
  const layoutPicker = document.createElement('div');
  layoutPicker.className = 'layout-picker';
  layoutPicker.setAttribute('role', 'group');
  layoutPicker.setAttribute('aria-label', '閱讀欄寬');
  const layoutButtons = [];
  for (const [mode, {label}] of Object.entries(widthModes)) {
    const choice = button(layoutPicker, label, () => {
      settings.width = mode;
      save();
      layoutButtons.forEach(refresh => refresh());
    });
    setControlIcon(choice, 'width-'+mode, label+'欄寬');
    const refresh = () => choice.setAttribute('aria-pressed', String(settings.width === mode));
    layoutButtons.push(refresh);
    inputs.push(refresh);
  }
  widthControls.append(layoutPicker);
  const themeButtons = [];
  const themePicker = document.createElement('div');
  themePicker.className = 'theme-picker';
  themePicker.setAttribute('role', 'group');
  themePicker.setAttribute('aria-label', '閱讀主題');
  for (const [theme, label] of Object.entries(themes)) {
    const swatch = button(themePicker, '', () => {
      settings.theme = theme;
      save();
      themeButtons.forEach(refresh => refresh());
    });
    swatch.className = 'theme-swatch';
    swatch.dataset.theme = theme;
    swatch.title = label;
    swatch.setAttribute('aria-label', label);
    const refresh = () => swatch.setAttribute('aria-pressed', String(settings.theme === theme));
    themeButtons.push(refresh);
    inputs.push(refresh);
  }
  themeControls.append(themePicker);
  function setPreferencesOpen(open) {
    if (open) exports.open = false;
    if (!open && preferencesPanel.contains(shadow.activeElement)) settingsToggle.focus({preventScroll:true});
    if (!open) status.textContent = '';
    preferencesPanel.toggleAttribute('data-open', open);
    preferencesPanel.inert = !open;
    settingsToggle.setAttribute('aria-expanded', String(open));
    if (open) {
      positionPreferencesPanel();
      preferencesClip.scrollTop = 0;
      preferencesClip.focus({preventScroll:true});
      refreshPresets().catch(() => { status.textContent = '無法讀取預設'; });
    }
  }
  function positionPreferencesPanel() {
    if (preferencesPanel.inert || !['top','bottom'].includes(state.toolbarPosition)) return;
    const gap = 8;
    const bounds = surface.getBoundingClientRect();
    const header = bar.getBoundingClientRect();
    const trigger = settingsToggle.getBoundingClientRect();
    const menuWidth = preferencesPanel.offsetWidth;
    const bottom = state.toolbarPosition === 'bottom';
    const edge = bottom ? bounds.bottom - header.top : header.bottom - bounds.top;
    const left = Math.max(gap, Math.min(trigger.right - bounds.left - menuWidth, bounds.width - menuWidth - gap));
    preferencesPanel.style.setProperty('--preferences-left', left+'px');
    preferencesPanel.style.setProperty('--preferences-edge', (edge+gap)+'px');
    preferencesPanel.style.setProperty('--preferences-available', Math.max(0, bounds.height-edge-2*gap)+'px');
  }
  const toolbarResizeObserver = new ResizeObserver(positionPreferencesPanel);
  toolbarResizeObserver.observe(bar);
  toolbarResizeObserver.observe(surface);
  function positionExportMenu() {
    if (!exports.open || !['left','right'].includes(state.toolbarPosition)) return;
    const gap = 8;
    const buttonTop = exportToggle.getBoundingClientRect().top;
    const maxTop = window.innerHeight - exportMenu.offsetHeight - gap;
    exportMenu.style.setProperty('--export-menu-top', Math.max(gap, Math.min(buttonTop, maxTop))+'px');
  }
  exports.addEventListener('toggle', () => {
    if (exports.open && !preferencesPanel.inert && ['left','right'].includes(state.toolbarPosition)) {
      setPreferencesOpen(false);
    }
    positionExportMenu();
  });
  bar.addEventListener('scroll', positionExportMenu, {passive:true});
  window.addEventListener('resize', positionExportMenu, {passive:true});
  const settingsToggle = button(settingsControls, '排版設定', () => setPreferencesOpen(preferencesPanel.inert));
  settingsToggle.className = 'preferences-toggle';
  setControlIcon(settingsToggle, 'settings');
  appendChevron(settingsToggle);
  settingsToggle.setAttribute('aria-controls', preferencesPanel.id);
  settingsToggle.setAttribute('aria-expanded', 'false');
  function openPresetSave() {
    setPreferencesOpen(true);
    savePresetDetails.open = true;
    presetName.focus();
  }
  presetName.setAttribute('aria-keyshortcuts', 'Alt+Shift+P');
  dialog.addEventListener('keydown', event => {
    if (!event.altKey || !event.shiftKey || event.ctrlKey || event.metaKey || event.code !== 'KeyP') return;
    event.preventDefault();
    openPresetSave();
  });
  function exportButton(label, handler) {
    return button(exportMenu, label, () => {
      exports.open = false;
      exportToggle.focus({preventScroll:true});
      return handler();
    });
  }
  exportButton('複製純文字', async () => { await navigator.clipboard.writeText(text); status.textContent = '已複製'; });
  exportButton('下載 TXT', () => exportFile('txt','text/plain;charset=utf-8',text));
  exportButton('下載 JSON', () => exportFile('json','application/json;charset=utf-8',jsonDocument()));
  exportButton('下載 HTML', () => exportFile('html','text/html;charset=utf-8',html()));
  exportButton('下載 Markdown', () => exportFile('md','text/markdown;charset=utf-8',markdownDocument()));
  const captureButton = button(actions, '截圖', async control => {
    exports.open = false;
    control.disabled = true;
    status.textContent = '';
    try {
      const result = await chrome.runtime.sendMessage({type:'textview-capture'});
      if (!result?.url) throw new Error(result?.error || '目前無法截圖，請再試一次');
      download(result.url, 'png');
      status.textContent = '已下載截圖';
    } finally {
      control.disabled = false;
    }
  });
  captureButton.className = 'capture-trigger';
  setControlIcon(captureButton, 'camera', '截取目前畫面');
  actions.insertBefore(captureButton, exports);
  exportButton('列印／另存 PDF', () => {
    const frame = document.createElement('iframe');
    frame.title = '字讀列印';
    frame.style.cssText = 'position:fixed;width:1px;height:1px;opacity:0;pointer-events:none';
    frame.addEventListener('load', () => {
      frame.contentWindow.addEventListener('afterprint', () => frame.remove(), {once:true});
      frame.contentWindow.print();
    }, {once:true});
    frame.srcdoc = html();
    surface.append(frame);
  });
  toolbar.append(status);
  dialog.addEventListener('click', event => {
    if (exports.open && !exports.contains(event.target)) exports.open = false;
  });
  dialog.addEventListener('cancel', event => {
    event.preventDefault();
    if (exports.open) {
      exports.open = false;
      exportToggle.focus();
    } else if (!preferencesPanel.inert) {
      setPreferencesOpen(false);
    } else {
      close();
    }
  });
  body.querySelectorAll('img').forEach(img => { img.hidden = true; });
  const walker = document.createTreeWalker(main, NodeFilter.SHOW_TEXT);
  const nodes = [];
  while (walker.nextNode()) nodes.push(walker.currentNode);
  for (const node of nodes) {
    if (!node.data.trim()) continue;
    const block = node.parentElement.closest('p,h1,h2,h3,h4,h5,h6,li,pre,blockquote,figcaption,small') || body;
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
  apply();
  inputs.forEach(refresh => refresh());
  document.documentElement.append(host);
  dialog.showModal();
  for (const {style} of pageStyles) {
    style.setProperty('overflow-x', 'hidden', 'important');
    style.setProperty('overflow-y', 'hidden', 'important');
    style.setProperty('scrollbar-gutter', 'auto', 'important');
  }
  globalThis[key] = close;
  chrome.storage.onChanged.addListener(toolbarStorageChanged);
  chrome.storage.onChanged.addListener(readingStorageChanged);
  chrome.storage.local.get([pageSettingsKey, presetStorageKey, futurePresetKey, toolbarPositionKey, sharedReadingKey]).then(data => {
    if (globalThis[key] !== close) return;
    if (!state.toolbarPositionChanged) applyToolbarPosition(data[toolbarPositionKey]);
    if (state.readingScopeVersion) return;
    if (data[sharedReadingKey]) return updateReadingScope(data[sharedReadingKey]);
    if (!state.pageEdited) restore(individualSettings(data));
  }).catch(() => {});
  return true;
}

export default toggleReader();
