<p align="center">
  <img src="public/assets/icon-128.png" alt="字讀 TextView 圖示" width="96" height="96">
</p>

<h1 align="center">字讀 TextView</h1>

<p align="center">
  一鍵把雜亂的網頁變成乾淨、好讀、可調整排版的閱讀模式。<br>
  專為繁體中文與英文混排閱讀設計的 Chrome 擴充功能。
</p>

<p align="center">
  <a href="https://bruce-yang-422.github.io/TextView/"><strong>官方網站</strong></a> ·
  <a href="https://github.com/bruce-yang-422/TextView/releases/download/v0.1.0/textview-v0.1.0.zip">下載 v0.1.0</a> ·
  <a href="#安裝">安裝說明</a>
</p>

<p align="center">
  <a href="https://bruce-yang-422.github.io/TextView/"><img alt="官方網站" src="https://img.shields.io/badge/官方網站-bruce--yang--422.github.io-206653"></a>
  <img alt="Manifest V3" src="https://img.shields.io/badge/Chrome-Manifest%20V3-4285F4?logo=googlechrome&logoColor=white">
  <a href="https://github.com/bruce-yang-422/TextView/releases/tag/v0.1.0"><img alt="Version" src="https://img.shields.io/badge/version-0.1.0-blue"></a>
  <img alt="Chrome 116+" src="https://img.shields.io/badge/Chrome-116%2B-4285F4">
  <img alt="Tests: Vitest" src="https://img.shields.io/badge/tests-Vitest-6E9F18?logo=vitest&logoColor=white">
</p>

---

## 簡介

**字讀（TextView）** 是一個 Chrome 擴充功能。在文章頁按下工具列上的圖示，字讀會嘗試辨識正文與文章資訊，過濾可辨識的導覽列、廣告、分享按鈕和留言，並以獨立的閱讀介面呈現。

中文與英文可以分別設定字型、字級、字距與行高，讓中英混排的文章也能讀得舒服。

想先看看效果？[官方網站](https://bruce-yang-422.github.io/TextView/) 有可以直接操作的線上排版示範。

## 功能特色

- **智慧擷取正文**：綜合語意標籤、段落分布和連結比例辨識主要內容，盡量保留標題、清單、引文、程式碼、表格、圖片與連結。結果取決於網站結構和內容載入狀態，各匯出格式可保存的排版也有所不同。
- **中英分開排版**：繁體中文與英文各自設定字型、字級、字距、行高。
  - 本機字型：微軟正黑體、蘋方繁體、新細明體、標楷體、Arial、Segoe UI、Georgia、Verdana
  - Google Fonts：Noto Sans TC、Noto Serif TC、Roboto、Open Sans、Lora
- **三種主題**：淺色、米黃護眼、深色。
- **三種欄寬**：標準（75ch）、寬版（115ch）、滿寬。
- **快捷工具列**：顯示／隱藏圖片、全螢幕、行高快速調整；工具列可放在上方、下方、左側或右側。
- **設定記憶**：每個頁面可獨立儲存設定，也可切換成所有頁面共用同一組設定。
- **自訂預設**：把目前的排版存成具名預設，一鍵套用，並可指定為新頁面的預設值。
- **設定頁**：集中管理預設與各頁面設定，支援搜尋、批次操作、即時預覽、備份與還原。
- **多種匯出**：複製純文字、TXT、JSON、HTML、Markdown、PNG 截圖、列印／另存 PDF。
- **Markdown 原始檔**：開啟 `.md` 原始檔時，匯出 Markdown 會保留原始內容。
- **不干擾原頁面**：閱讀介面放在 closed Shadow DOM 內，樣式不會與網站互相影響；再按一次圖示即可關閉。
- **無障礙**：支援鍵盤操作、ARIA 標記與狀態朗讀。
- **輕量、不連網**：注入網頁的閱讀介面是純 JavaScript，沒有第三方函式庫；設定頁使用的 Vue 與 Naive UI 已打包在擴充功能內，不從網路載入。

## 安裝

字讀目前尚未上架 Chrome 線上應用程式商店，請以「載入未封裝項目」的方式安裝。需要 Chrome 116 以上；Microsoft Edge、Brave 等 Chromium 系瀏覽器也可用相同方式安裝。

### 下載安裝（一般使用者）

1. 下載最新版：[textview-v0.1.0.zip](https://github.com/bruce-yang-422/TextView/releases/download/v0.1.0/textview-v0.1.0.zip)（[版本說明](https://github.com/bruce-yang-422/TextView/releases/tag/v0.1.0)；歷來版本見 [Releases](https://github.com/bruce-yang-422/TextView/releases)）。
2. 解壓縮到一個**固定的資料夾**，例如 `文件/字讀`。之後不要刪除或搬移這個資料夾，否則擴充功能會失效。
3. 在 Chrome 開啟 `chrome://extensions`，打開右上角的 **開發人員模式**。
4. 點選 **載入未封裝項目**，選擇剛才解壓縮的資料夾（裡面有 `manifest.json` 的那一層）。
5. 建議把「字讀」釘選到工具列，方便使用。

**更新版本**：下載新版 zip，解壓縮後覆蓋原本資料夾裡的檔案，再到 `chrome://extensions` 對字讀按 **重新載入**（↻）。設定與預設會保留。

### 從原始碼安裝（開發者）

需要 [Node.js](https://nodejs.org/) 20 以上。

```bash
npm install
npm run build
```

打包結果在 `dist/`，它就是完整的擴充功能資料夾；用「載入未封裝項目」選擇 `dist/` 即可。

## 使用方式

1. 開啟任一篇文章頁面。
2. 點選工具列上的 **字讀** 圖示，進入閱讀模式。
3. 用工具列切換主題、欄寬、行高與圖片，或點 **排版設定** 調整字型與字級。
4. 再點一次圖示，或按工具列上的 **關閉**，回到原網頁。

若頁面找不到足夠的文章內容，字讀會跳出提示，圖示上也會顯示 `!` 徽章。操作結果（例如「已複製」）會以浮動提示顯示在畫面底部，幾秒後自動消失。

### 鍵盤快捷鍵

| 按鍵 | 動作 |
| --- | --- |
| <kbd>Alt</kbd> + <kbd>Shift</kbd> + <kbd>P</kbd> | 開啟「另存目前設定」，把本頁設定存成預設 |
| <kbd>Esc</kbd> | 依序關閉匯出選單、排版設定、閱讀模式 |
| <kbd>↑</kbd> <kbd>↓</kbd> / <kbd>空白鍵</kbd> | 捲動文章（開啟閱讀模式時焦點就在文章上） |

## 排版設定與預設

主題、欄寬、行高與圖片顯示可直接在工具列切換。點 **排版設定** 開啟的面板依使用頻率由上而下排列：

| 位置 | 內容 |
| --- | --- |
| **標題列** | 設定套用範圍：**僅本頁**／**所有頁面** |
| **文字** | 切換中文／英文後，調整字級、行高、字型、字距 |
| **閱讀預設** | 套用預設、另存目前設定、管理預設 ↗ |
| **更多設定**（收合） | 工具列位置（所有頁面共用） |

### 設定範圍

- **僅本頁**（預設）：調整只會儲存到目前網址（不含 `#` 片段）。
- **所有頁面**：在排版設定的標題列切換成「所有頁面」後，所有頁面共用同一組設定；切回「僅本頁」即恢復各頁獨立設定。

所有設定都存放在 `chrome.storage.local`，不會上傳到任何伺服器。

### 設定頁

預設的完整管理放在設定頁。從排版設定面板的 **管理預設 ↗**，或在擴充功能圖示上按右鍵選 **選項** 開啟。視窗較窄時，側邊選單會自動收合，可用頁首左側的 ☰ 展開。

| 頁面 | 功能 |
| --- | --- |
| **總覽** | 預設數、已設定頁面數、常用網域與目前狀態 |
| **閱讀預設** | 搜尋、排序、新增、編輯（含即時預覽）、複製、批次刪除、設為新頁面預設 |
| **頁面設定** | 各網址單獨儲存的設定：依網域篩選、批次套用預設、批次刪除、另存為預設 |
| **一般設定** | 新頁面預設、所有頁面共用設定、工具列位置 |
| **資料** | 匯出 JSON 備份、匯入（合併或取代）、清除所有資料 |

設定頁會即時反映閱讀介面中的改動，反之亦然。換電腦時，可在「資料」匯出備份，再到新電腦匯入。

## 匯出格式

| 選項 | 輸出內容 |
| --- | --- |
| 複製純文字 | 把文章純文字複製到剪貼簿 |
| 下載 TXT | 純文字檔 |
| 下載 JSON | `title`、`sourceUrl`、`text`，以及可取得的 `authors`、`publishedAt` |
| 下載 HTML | 含目前排版樣式的獨立 HTML 檔 |
| 下載 Markdown | 含標題、摘要、作者、正文、表格、圖片、縮寫定義與原文連結 |
| 截圖 | 目前畫面的 PNG 圖檔 |
| 列印／另存 PDF | 開啟瀏覽器列印對話框，可另存成 PDF |

## 權限說明

字讀只申請必要的權限：

| 權限 | 用途 |
| --- | --- |
| `activeTab` | 只在你點擊圖示時，存取目前分頁 |
| `scripting` | 把閱讀模式腳本注入目前分頁 |
| `storage` | 在本機儲存閱讀設定與自訂預設 |

選用 Google Fonts 字型時，會從 `fonts.googleapis.com` 下載字型檔（不帶 referrer）。除此之外，字讀不會傳送任何資料。

## 專案結構

```text
TextView/
├── public/                # 原樣複製到 dist/ 的靜態檔案
│   ├── manifest.json      # 擴充功能設定（Manifest V3）
│   └── assets/            # 擴充功能圖示（16–128 px、SVG）與工具列 SVG 圖示
├── src/
│   ├── background.js      # Service worker：注入閱讀模式、開啟設定頁、提供圖示、處理截圖（原樣複製）
│   ├── reader.js          # 進入點：開關閱讀模式、建立介面與工具列（打包成 dist/reader.js）
│   ├── extract.js         # 擷取文章標題、作者、日期與正文；只讀取傳入的 document
│   ├── styles.js          # 閱讀介面的 CSS
│   ├── export.js          # 純文字、Markdown、HTML、JSON 匯出
│   ├── preferences.js     # 排版設定面板：套用範圍、文字、閱讀預設、更多設定
│   ├── shared/
│   │   └── settings.js    # 閱讀介面與設定頁共用的設定格式、預設值與 storage key
│   └── options/           # 設定頁（Vue 3 + Naive UI）
│       ├── App.vue        # 外框：側邊選單、頁首、hash 路由、深色模式、寬螢幕置中
│       ├── store.js       # 讀寫 chrome.storage.local 的資料層
│       ├── backup.js      # 備份格式：匯出、驗證、合併（純函式）
│       ├── views/         # 總覽、閱讀預設、頁面設定、一般設定、資料
│       └── components/    # 預設編輯抽屜、設定表單、排版預覽
├── options.html           # 設定頁的 HTML 入口
├── index.html             # 官方網站（GitHub Pages）：功能說明、線上排版示範、安裝教學、下載連結
├── site/                  # 官網的樣式（css/）、腳本（js/）與社群分享圖（og-image.png）
├── sitemap.xml            # 官網的網站地圖，可提交到 Google Search Console
├── .nojekyll              # 讓 GitHub Pages 直接提供原始檔，不經 Jekyll 轉換
├── scripts/
│   ├── dev.js             # npm run dev：同時監看兩個打包設定
│   └── package.js         # npm run package：測試、打包並產生 releases/ 裡的 zip
├── tests/
│   ├── extract.test.js    # 擷取與匯出的回歸測試
│   ├── settings.test.js   # 設定正規化與備份格式
│   ├── store.test.js      # 設定頁資料層（模擬 chrome.storage）
│   └── fixtures/          # 依真實網站結構撰寫的測試頁面
├── releases/              # npm run package 產生的安裝包（不提交進 git，改上傳到 GitHub Releases）
├── dist/                  # npm run build 的輸出，即「載入未封裝項目」要選的資料夾
├── vite.config.js         # 打包設定頁、複製 public/ 與 background.js
├── vite.reader.config.js  # 把閱讀介面打包成單一 IIFE（dist/reader.js）
└── package.json
```

## 運作原理

```text
點擊圖示
   │
   ▼
background.js ──executeScript──▶ reader.js（在目前分頁執行）
                                   │
                                   ├─ extract.js：複製 <body>，移除隱藏元素、導覽、廣告、留言等雜訊，
                                   │              依文字密度評分挑出正文，以白名單標籤重建內容
                                   └─ 在 closed Shadow DOM 中建立閱讀介面（styles / preferences / export）
```

- `src/reader.js` 與它引用的模組由 Vite 打包成單一的 IIFE `dist/reader.js`，因為 `executeScript` 只能注入一般腳本。
- 再次點擊圖示時，`reader.js` 會透過全域的 `Symbol.for('textview.close')` 關閉已開啟的閱讀模式。
- 工具列圖示、截圖與開啟設定頁由 `background.js` 透過 `chrome.runtime` 訊息處理。
- 閱讀介面與設定頁透過 `chrome.storage.local` 共用資料，任一邊修改時另一邊會即時更新。
- 針對特定網站（例如商業周刊的文章頁與首頁）有額外的擷取規則。

## 開發

| 指令 | 用途 |
| --- | --- |
| `npm run build` | 打包到 `dist/` |
| `npm run dev` | 監看 `src/` 與 `public/`，存檔後自動重新打包 |
| `npm test` | 執行所有測試（擷取規則、匯出、設定格式、設定頁資料層） |
| `npm run test:watch` | 監看模式執行測試 |
| `npm run package` | 測試、打包，並產生 `releases/textview-v<版本>.zip` |

1. 執行 `npm run dev`，修改 `src/` 或 `public/` 內的檔案。
2. 在 `chrome://extensions` 對字讀按下 **重新載入**（↻）。
3. 重新整理目標網頁，再點一次圖示測試。

除錯：

- 閱讀介面的錯誤：在目標網頁開啟開發人員工具，查看 Console。
- 設定頁的錯誤：在設定頁按 <kbd>F12</kbd> 開啟開發人員工具。
- Service worker 的錯誤：在 `chrome://extensions` 點選字讀的 **Service Worker** 連結。

### 發佈新版本

1. 同時修改 `package.json` 與 `public/manifest.json` 的 `version`（兩者不一致時打包會中止）。
2. 執行 `npm run package`，會先跑測試，通過後產生 `releases/textview-v<版本>.zip`。zip 的根目錄就是 `manifest.json`，解壓縮後可直接載入。
3. 用「載入未封裝項目」實際安裝解壓縮後的檔案，在幾個常用網站上確認一次。
4. 在 GitHub 建立新的 Release（標籤例如 `v0.1.0`），把 zip 上傳為附件，並寫下這版的更新內容。`releases/` 與 `dist/` 都已列在 `.gitignore`，不會被提交進 repo。
5. 介紹網站 `index.html` 的下載按鈕連到 `releases/download/v<版本>/textview-v<版本>.zip`，發佈新版時記得一起更新版本號。

### 擷取規則的測試

擷取規則是最容易出問題的地方：每個網站的結構都不同，修好一個網站可能弄壞另一個。修改 `src/extract.js` 前後都請執行 `npm test`。

遇到擷取錯誤的網站時：

1. 依照該網站的頁面結構，在 `tests/fixtures/` 新增一個精簡的 HTML（保留結構與 class，內文用自己寫的示範文字，不要直接存入有版權的原文）。
2. 在 `tests/extract.test.js` 寫下預期結果：應該包含的正文、不該出現的雜訊、應該抓到的圖片。
3. 確認測試先失敗、修改規則後通過，且其他測試也都通過。

`extract()` 不會執行頁面上的 JavaScript。若網站要靠腳本才顯示內容（例如先隱藏、再用 `.show()` 顯示的相簿），請在測試的 `prepare` 函式中手動模擬那些腳本的結果。

## 已知限制

- 需要 Chrome 116 以上。
- 以「載入未封裝項目」安裝時，Chrome 可能提示停用開發人員模式的擴充功能，選擇保留即可。
- 無法在 `chrome://`、Chrome 線上應用程式商店等受保護的頁面使用。
- 需要登入或以 JavaScript 動態載入的內容，請等頁面完全載入後再啟動。
- 截圖只能擷取目前分頁的可見畫面，且該分頁必須是視窗中的作用中分頁。
- 為了安全，閱讀模式會移除 iframe、影片、音訊與嵌入式社群貼文。

## 貢獻

歡迎回報問題或提出改善建議。

1. 回報網站擷取問題時，請附上網址、預期的內容與實際看到的結果。
2. 修改擷取規則時，請附上對應的測試 fixture，並確認 `npm test` 全部通過。
3. 注入網頁的閱讀介面（`src/reader.js` 與它引用的模組）不引入第三方函式庫，避免拖慢或影響原網頁。

## 授權

本專案尚未指定授權條款。如需使用、修改或散布，請先與作者聯繫。
