<script setup>
// 資料管理：匯出備份、匯入備份（合併或取代）、清除所有資料。
import {ref} from 'vue';
import {NButton, NCard, NRadio, NRadioGroup, NSpace, NText, useDialog, useMessage} from 'naive-ui';
import {clearAll, exportBackup, importBackup, store} from '../store.js';
import {formatBytes} from '../format.js';

const message = useMessage();
const dialog = useDialog();
const mode = ref('merge');
const fileInput = ref(null);

async function download() {
  try {
    const backup = await exportBackup();
    const url = URL.createObjectURL(new Blob([JSON.stringify(backup, null, 2)], {type: 'application/json'}));
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = 'textview-backup-' + backup.exportedAt.slice(0, 10) + '.json';
    anchor.click();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
    message.success('已匯出備份');
  } catch (error) {
    message.error(error.message || '匯出失敗');
  }
}

async function readFile(event) {
  const file = event.target.files[0];
  event.target.value = '';
  if (!file) return;
  let parsed;
  try {
    parsed = JSON.parse(await file.text());
  } catch {
    message.error('無法讀取檔案，請確認是字讀匯出的 JSON 備份');
    return;
  }
  const replace = mode.value === 'replace';
  dialog[replace ? 'warning' : 'info']({
    title: replace ? '以備份取代目前的所有資料？' : '把備份合併到目前的資料？',
    content: replace
      ? '目前的預設、頁面設定與一般設定都會被備份內容取代，無法復原。建議先匯出一份目前的備份。'
      : '備份中的預設與頁面設定會加入目前資料；同一組預設或同一個頁面以備份為準。',
    positiveText: replace ? '取代' : '合併', negativeText: '取消',
    onPositiveClick: async () => {
      try {
        const summary = await importBackup(parsed, mode.value);
        message.success('已匯入 ' + summary.presets + ' 組預設、' + summary.pages + ' 個頁面設定');
      } catch (error) {
        message.error(error.message);
      }
    }
  });
}

function confirmClear() {
  dialog.error({
    title: '清除字讀的所有資料？',
    content: '所有自訂預設、頁面設定、共用設定與工具列位置都會刪除，無法復原。',
    positiveText: '全部清除', negativeText: '取消',
    onPositiveClick: async () => {
      try {
        await clearAll();
        message.success('已清除所有資料');
      } catch (error) {
        message.error(error.message);
      }
    }
  });
}
</script>

<template>
  <n-space vertical :size="20" class="data">
    <n-card title="匯出備份" size="medium">
      <n-text depth="3">把所有預設、頁面設定與一般設定存成 JSON 檔，可在其他電腦匯入。目前使用 {{ formatBytes(store.bytesInUse) }}。</n-text>
      <div class="field"><n-button type="primary" @click="download">下載備份檔</n-button></div>
    </n-card>

    <n-card title="匯入備份" size="medium">
      <n-radio-group v-model:value="mode">
        <n-space vertical>
          <n-radio value="merge">合併：保留目前資料，加入備份內容</n-radio>
          <n-radio value="replace">取代：清空目前資料，只留下備份內容</n-radio>
        </n-space>
      </n-radio-group>
      <div class="field">
        <input ref="fileInput" type="file" accept="application/json,.json" hidden @change="readFile">
        <n-button @click="fileInput.click()">選擇備份檔…</n-button>
      </div>
    </n-card>

    <n-card title="清除資料" size="medium">
      <n-text depth="3">刪除字讀儲存在這台電腦的所有設定，回到剛安裝時的狀態。</n-text>
      <div class="field"><n-button type="error" ghost @click="confirmClear">清除所有資料</n-button></div>
    </n-card>
  </n-space>
</template>

<style scoped>
.data { max-width: 760px; }
.field { margin-top: 12px; }
</style>
