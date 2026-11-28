chrome.action.onClicked.addListener(async tab => {
  try {
    const [result] = await chrome.scripting.executeScript({
      target: {tabId: tab.id},
      // reader.js 是 npm run build 把 src/ 模組打包成的單一檔案，與本檔同在 dist/ 根目錄。
      files: ['reader.js']
    });
    await chrome.action.setBadgeText({tabId: tab.id, text: result?.result === false ? '!' : ''});
  } catch {
    await chrome.action.setBadgeText({tabId: tab.id, text: '!'});
  }
});

// 開啟設定頁（options.html）並切到指定頁面；已經開著就切換過去，不重複開分頁。
async function openOptions(view = 'overview') {
  const base = chrome.runtime.getURL('options.html');
  const url = base+'#/'+encodeURIComponent(view);
  // getContexts lists this extension's own pages without needing the "tabs" permission.
  const contexts = await chrome.runtime.getContexts({contextTypes: ['TAB']});
  const existing = contexts.find(context => context.documentUrl?.startsWith(base) && context.tabId >= 0);
  if (existing) {
    await chrome.tabs.update(existing.tabId, {url, active: true});
    await chrome.windows.update(existing.windowId, {focused: true});
  } else {
    await chrome.tabs.create({url});
  }
}

const iconFiles = [
  'settings', 'export', 'close', 'image', 'fullscreen', 'fullscreen-off',
  'line-less', 'line-more', 'reset', 'width-standard', 'width-wide', 'width-full',
  'plus', 'minus', 'chevron-down', 'camera'
];
let iconAssets;
chrome.runtime.onMessage.addListener((message, sender, reply) => {
  if (message?.type === 'textview-icons' && sender.tab) {
    iconAssets ??= Promise.all([['brand', 'assets/icon.svg'],
      ...iconFiles.map(name => [name, 'assets/ui/'+name+'.svg'])]
      .map(async ([name, path]) => {
        try {
          const response = await fetch(chrome.runtime.getURL(path));
          return [name, response.ok ? await response.text() : null];
        } catch {
          return [name, null];
        }
      })).then(Object.fromEntries);
    iconAssets.then(icons => reply({icons}));
    return true;
  }
  if (message?.type === 'textview-open-options') {
    openOptions(message.view).then(() => reply({ok: true}), () => reply({ok: false}));
    return true;
  }
  if (message.type !== 'textview-capture' || !sender.tab) return;
  chrome.tabs.query({windowId: sender.tab.windowId, active: true}).then(([active]) => {
    if (active?.id !== sender.tab.id) throw new Error('請先切回文章分頁');
    return chrome.tabs.captureVisibleTab(sender.tab.windowId, {format: 'png'});
  }).then(url => reply({url}), error => reply({error: error.message}));
  return true;
});
