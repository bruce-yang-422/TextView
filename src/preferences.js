// 字讀：排版設定面板。依使用頻率由上而下排列，不分頁：
//   標題列  設定套用範圍（僅本頁／所有頁面）——會影響下面所有調整，所以放在最上面
//   文字    中文／英文切換；字級、行高、字型、字距（最常調整）
//   閱讀預設 套用、另存目前設定、到設定頁管理
//   更多設定 工具列位置（全域、很少改，預設收合）
// 主題、欄寬、行高快捷鍵與圖片已經在工具列上，這裡不重複。
import {languages, limits} from './shared/settings.js';

export function createPreferences(app) {
  const {state, settings, defaults, defaultSettings, fontOptions, fontSizes, toolbarPositions, inputs,
    button, setControlIcon, save, restore, apply, status, scopeSwitch, preferences, positionExportMenu,
    isActive, pageSettingsKey, presetStorageKey, futurePresetKey, sharedReadingKey, toolbarPositionKey,
    systemPreset} = app;
  let presetListVersion = 0;

  function element(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }
  function section(title, aside) {
    const node = element('section', 'pref-section');
    const head = element('div', 'pref-section-head');
    const heading = element('h3', 'pref-title', title);
    head.append(heading);
    if (aside) head.append(aside);
    node.append(head);
    node.setAttribute('aria-label', title);
    preferences.append(node);
    return node;
  }
  function row(label, control) {
    const node = element('div', 'pref-row');
    const caption = element('label', 'pref-label', label);
    const target = control.matches('input, select') ? control : control.querySelector('input, select');
    if (target?.id) caption.htmlFor = target.id;
    node.append(caption, control);
    return node;
  }
  // A row of toggle buttons where exactly one is pressed.
  function segmented(label, choices, onSelect) {
    const group = element('div', 'segmented');
    group.setAttribute('role', 'group');
    group.setAttribute('aria-label', label);
    const buttons = new Map(choices.map(([value, text, title]) => {
      const choice = button(group, text, () => onSelect(value));
      if (title) choice.title = title;
      return [value, choice];
    }));
    return {
      element: group,
      set(value) {
        for (const [key, choice] of buttons) choice.setAttribute('aria-pressed', String(key === value));
      }
    };
  }

  // ── 設定套用範圍（標題列） ─────────────────────────────
  function individualSettings(data) {
    return data[pageSettingsKey] || resolveFuturePreset(data)?.settings || defaultSettings();
  }
  const scope = segmented('設定套用範圍', [
    ['page', '僅本頁', '調整只儲存到這個網頁'],
    ['all', '所有頁面', '所有網頁共用同一組設定']
  ], async value => {
    const shared = value === 'all';
    if (shared === state.sharedReading) return;
    const snapshot = shared ? structuredClone(settings) : null;
    const version = state.readingScopeVersion;
    await chrome.storage.local.set({[sharedReadingKey]: snapshot});
    if (version === state.readingScopeVersion && isActive()) await updateReadingScope(snapshot);
    status.textContent = shared ? '接下來的調整會套用到所有頁面' : '已切回各頁獨立設定';
  });
  scopeSwitch.append(scope.element);
  function refreshReadingScope() {
    scope.set(state.sharedReading ? 'all' : 'page');
    applyPreset.disabled = state.sharedReading;
    sharedPresetNote.hidden = !state.sharedReading;
  }
  async function updateReadingScope(snapshot) {
    const version = ++state.readingScopeVersion;
    state.sharedReading = Boolean(snapshot);
    refreshReadingScope();
    if (snapshot) {
      restore(snapshot);
      return;
    }
    const data = await chrome.storage.local.get([pageSettingsKey, presetStorageKey, futurePresetKey]);
    if (version === state.readingScopeVersion && isActive()) restore(individualSettings(data));
  }

  // ── 文字 ───────────────────────────────────────────
  const blocks = new Map();
  const languageSwitch = segmented('調整的語言', [['zh', '中文'], ['en', '英文']], value => {
    languageSwitch.set(value);
    for (const [language, block] of blocks) block.hidden = language !== value;
  });
  const textSection = section('文字', languageSwitch.element);

  function sizeControl(language, label) {
    const control = element('div', 'size-control');
    const slider = element('input');
    Object.assign(slider, {id: 'textview-size-'+language, type: 'range', min: 0, max: fontSizes.length-1, step: 1});
    const ticks = element('datalist');
    ticks.id = 'textview-size-ticks-'+language;
    fontSizes.forEach((size, index) => ticks.append(new Option(size+' px', String(index))));
    slider.setAttribute('list', ticks.id);
    slider.setAttribute('aria-label', label+'字級');
    const value = element('output');
    value.htmlFor.add(slider.id);
    function change(size, persist) {
      settings[language].size = Math.min(limits.size.max, Math.max(limits.size.min, size));
      refresh();
      if (persist) save();
      else apply();
    }
    const minus = button(control, '−', () => change(settings[language].size-1, true));
    setControlIcon(minus, 'minus', '縮小'+label+'字級');
    control.append(slider, ticks);
    const plus = button(control, '＋', () => change(settings[language].size+1, true));
    setControlIcon(plus, 'plus', '加大'+label+'字級');
    control.append(value);
    function refresh() {
      const size = settings[language].size;
      slider.value = fontSizes.reduce((best, preset, index) =>
        Math.abs(preset-size) < Math.abs(fontSizes[best]-size) ? index : best, 0);
      slider.setAttribute('aria-valuetext', size+' px');
      value.textContent = size+' px';
      minus.disabled = size <= limits.size.min;
      plus.disabled = size >= limits.size.max;
    }
    inputs.push(refresh);
    slider.addEventListener('input', () => change(fontSizes[+slider.value], false));
    slider.addEventListener('change', () => change(fontSizes[+slider.value], true));
    return control;
  }

  function stepper(language, field, name) {
    const {min, max, step} = limits[field];
    const control = element('div', 'stepper');
    const input = element('input');
    Object.assign(input, {id: 'textview-'+field+'-'+language, type: 'number', min, max, step});
    input.setAttribute('aria-label', languages[language]+name);
    function change(value) {
      settings[language][field] = Math.min(max, Math.max(min, Math.round(value * 100) / 100));
      refresh();
      save();
    }
    const minus = button(control, '−', () => change(settings[language][field]-step));
    setControlIcon(minus, 'minus', '減少'+languages[language]+name);
    control.append(input);
    const plus = button(control, '＋', () => change(settings[language][field]+step));
    setControlIcon(plus, 'plus', '增加'+languages[language]+name);
    function refresh() {
      const value = settings[language][field];
      input.value = value.toFixed(2);
      minus.disabled = value <= min;
      plus.disabled = value >= max;
    }
    inputs.push(refresh);
    input.addEventListener('change', () =>
      change(Number.isFinite(input.valueAsNumber) ? input.valueAsNumber : defaults[language][field]));
    return control;
  }

  function fontSelect(language) {
    const select = element('select');
    select.id = 'textview-font-'+language;
    for (const [groupLabel, options] of [
      ['本機字型', fontOptions[language].local],
      ['Google Fonts', fontOptions[language].google.map(([family, fallback]) => [family, family+', '+fallback])]
    ]) {
      const group = element('optgroup');
      group.label = groupLabel;
      for (const [name, value] of options) group.append(new Option(name, value));
      select.append(group);
    }
    inputs.push(() => {
      select.querySelector('[data-custom]')?.remove();
      const font = settings[language].font;
      if (![...select.options].some(option => option.value === font)) {
        const custom = new Option('先前設定的字型', font);
        custom.dataset.custom = '';
        select.prepend(custom);
      }
      select.value = font;
    });
    select.addEventListener('change', () => {
      settings[language].font = select.value;
      status.textContent = '';
      save();
    });
    return select;
  }

  for (const [language, label] of Object.entries(languages)) {
    const block = element('div', 'pref-block');
    block.setAttribute('aria-label', label);
    block.append(
      row('字級', sizeControl(language, label)),
      row('行高', stepper(language, 'line', '行高')),
      row('字型', fontSelect(language)),
      row('字距', stepper(language, 'spacing', '字距'))
    );
    const reset = button(block, '恢復'+(language === 'zh' ? '中文' : '英文')+'預設', () => {
      settings[language] = {...defaults[language]};
      inputs.forEach(refresh => refresh());
      save();
    });
    reset.className = 'pref-link pref-reset';
    blocks.set(language, block);
    textSection.append(block);
  }
  languageSwitch.set('zh');
  blocks.get('en').hidden = true;

  // ── 閱讀預設 ────────────────────────────────────────
  async function readPresets() {
    const data = await chrome.storage.local.get(presetStorageKey);
    return data[presetStorageKey] || [];
  }
  function resolveFuturePreset(data) {
    return (data[presetStorageKey] || []).find(preset => preset.id === data[futurePresetKey]);
  }
  const presetSection = section('閱讀預設');
  const presetRow = element('div', 'preset-row');
  const presetSelect = element('select');
  presetSelect.setAttribute('aria-label', '選擇閱讀預設');
  presetSelect.add(new Option('系統預設', systemPreset));
  presetRow.append(presetSelect);
  const presetFeedback = element('output', 'pref-note');
  presetFeedback.setAttribute('aria-live', 'polite');
  const applyPreset = button(presetRow, '套用', async () => {
    if (state.sharedReading) return;
    const id = presetSelect.value;
    const preset = id === systemPreset ? {settings: defaultSettings()} :
      (await readPresets()).find(item => item.id === id);
    if (!preset) throw new Error('找不到這組預設');
    if (state.sharedReading) return;
    restore(preset.settings);
    presetFeedback.textContent = await save() ? '已套用到本頁' : '已預覽本頁設定，但無法儲存';
  });
  applyPreset.className = 'pref-primary';
  applyPreset.title = '把這組預設套用到本頁';
  const futurePresetStatus = element('p', 'pref-note', '新頁面使用：系統預設');
  const sharedPresetNote = element('p', 'pref-note', '「所有頁面」模式下無法套用預設，請先切回「僅本頁」。');
  sharedPresetNote.hidden = true;
  presetSection.append(presetRow, futurePresetStatus, sharedPresetNote);

  async function refreshPresets(preferred = presetSelect.value) {
    const version = ++presetListVersion;
    const data = await chrome.storage.local.get([presetStorageKey, futurePresetKey]);
    const presets = data[presetStorageKey] || [];
    const future = resolveFuturePreset(data);
    if (version !== presetListVersion) return;
    futurePresetStatus.textContent = '新頁面使用：'+(future?.name || '系統預設');
    presetSelect.replaceChildren(new Option('系統預設', systemPreset));
    for (const preset of presets) presetSelect.add(new Option(preset.name, preset.id));
    if (presets.some(preset => preset.id === preferred)) presetSelect.value = preferred;
  }

  // Two equal buttons: save the current settings as a preset, or open the settings page to manage presets.
  const presetActions = element('div', 'preset-actions');
  const saveToggle = button(presetActions, '另存目前設定', () => setSaveOpen(presetForm.hidden));
  saveToggle.className = 'pref-secondary';
  saveToggle.setAttribute('aria-expanded', 'false');
  saveToggle.setAttribute('aria-controls', 'textview-save-preset');
  const presetForm = element('form', 'preset-save');
  presetForm.id = 'textview-save-preset';
  presetForm.hidden = true;
  function setSaveOpen(open) {
    presetForm.hidden = !open;
    saveToggle.setAttribute('aria-expanded', String(open));
    if (open) presetName.focus();
  }
  // reader.js opens this form for the Alt+Shift+P shortcut through `savePresetDetails.open = true`.
  const savePresetDetails = {
    get open() { return !presetForm.hidden; },
    set open(value) { setSaveOpen(Boolean(value)); }
  };
  const presetName = element('input');
  Object.assign(presetName, {type: 'text', maxLength: 40, required: true, placeholder: '輸入預設名稱'});
  presetName.setAttribute('aria-label', '新預設名稱');
  const savePreset = element('button', 'pref-primary', '儲存');
  savePreset.type = 'submit';
  savePreset.title = '把目前的閱讀設定存成可重複套用的預設';
  presetForm.append(presetName, savePreset);
  presetForm.addEventListener('submit', async event => {
    event.preventDefault();
    if (savePreset.disabled) return;
    const name = presetName.value.trim();
    if (!name || name === '系統預設') {
      presetFeedback.textContent = '請輸入其他預設名稱';
      return;
    }
    const snapshot = structuredClone(settings);
    savePreset.disabled = true;
    try {
      const presets = await readPresets();
      if (presets.some(preset => preset.name === name)) throw new Error('已有同名預設，請換一個名稱');
      const id = Array.from(crypto.getRandomValues(new Uint32Array(4)), value => value.toString(16).padStart(8, '0')).join('');
      await chrome.storage.local.set({[presetStorageKey]: [...presets, {id, name, settings: snapshot, createdAt: Date.now()}]});
      presetName.value = '';
      await refreshPresets(id);
      presetFeedback.textContent = '已儲存預設「'+name+'」';
      savePresetDetails.open = false;
      saveToggle.focus();
    } catch (error) {
      presetFeedback.textContent = error.message || '預設儲存失敗';
    } finally {
      savePreset.disabled = false;
    }
  });
  // 設為新頁面預設、改名、刪除等管理功能在設定頁（options page）；↗ 表示會開啟另一個分頁。
  const managePresets = button(presetActions, '管理預設 ↗', async () => {
    const result = await chrome.runtime.sendMessage({type: 'textview-open-options', view: 'presets'});
    if (!result?.ok) throw new Error('無法開啟設定頁');
  });
  managePresets.className = 'pref-secondary';
  managePresets.title = '在設定頁改名、刪除預設或設定新頁面預設';
  presetSection.append(presetActions, presetForm, presetFeedback);
  refreshReadingScope();

  // ── 更多設定（很少用，預設收合） ─────────────────────
  const more = element('details', 'pref-more');
  more.append(element('summary', '', '更多設定'));
  const positionSelect = element('select');
  positionSelect.id = 'textview-toolbar-position';
  for (const [position, label] of Object.entries(toolbarPositions)) positionSelect.add(new Option(label, position));
  more.append(row('工具列', positionSelect), element('p', 'pref-note', '工具列位置會套用到所有頁面。'));
  preferences.append(more);

  function applyToolbarPosition(position) {
    state.toolbarPosition = Object.hasOwn(toolbarPositions, position) ? position : 'top';
    positionSelect.value = state.toolbarPosition;
    apply();
    positionExportMenu();
  }
  function toolbarStorageChanged(changes, area) {
    if (area !== 'local' || !changes[toolbarPositionKey]) return;
    state.toolbarPositionChanged = true;
    applyToolbarPosition(changes[toolbarPositionKey].newValue);
  }
  function readingStorageChanged(changes, area) {
    if (area !== 'local') return;
    // Presets may be renamed, added or deleted in the admin page while the reader is open.
    if (changes[presetStorageKey] || changes[futurePresetKey]) {
      refreshPresets().catch(() => { status.textContent = '無法讀取預設'; });
    }
    if (!changes[sharedReadingKey]) return;
    updateReadingScope(changes[sharedReadingKey].newValue).catch(() => {
      status.textContent = '無法載入閱讀設定';
    });
  }
  positionSelect.addEventListener('change', async () => {
    const position = positionSelect.value;
    const previous = state.toolbarPosition;
    state.toolbarPositionChanged = true;
    applyToolbarPosition(position);
    try {
      await chrome.storage.local.set({[toolbarPositionKey]: position});
    } catch {
      if (state.toolbarPosition === position) applyToolbarPosition(previous);
      status.textContent = '工具列位置儲存失敗';
    }
  });

  return {refreshPresets, individualSettings, updateReadingScope, applyToolbarPosition,
    toolbarStorageChanged, readingStorageChanged, savePresetDetails, presetName};
}
