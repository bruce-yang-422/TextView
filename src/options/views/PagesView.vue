<script setup>
// 各頁面獨立的閱讀設定：依網域篩選、批次套用預設、批次刪除、把某頁的設定另存為預設。
import {computed, h, ref} from 'vue';
import {NButton, NDataTable, NDropdown, NEmpty, NInput, NModal, NPopconfirm, NSelect, NSpace, NText, useDialog, useMessage} from 'naive-ui';
import {SearchOutline} from '@vicons/ionicons5';
import {systemPreset} from '../../shared/settings.js';
import {applyPresetToPages, deletePages, presetName, savePageAsPreset, store} from '../store.js';
import {byText, domainOf, fontSummary, imagesLabel, pathOf, themeLabel, widthLabel} from '../format.js';
import {presetNameLimit} from '../backup.js';

const message = useMessage();
const dialog = useDialog();
const keyword = ref('');
const domain = ref(null);
const checked = ref([]);
const naming = ref(null);       // page row being saved as a preset
const newName = ref('');

const domains = computed(() => {
  const counts = new Map();
  for (const page of store.pages) counts.set(domainOf(page.url), (counts.get(domainOf(page.url)) || 0) + 1);
  return [...counts].sort((a, b) => b[1] - a[1]).map(([value, count]) => ({label: value+'（'+count+'）', value}));
});
const rows = computed(() => {
  const word = keyword.value.trim().toLowerCase();
  return store.pages.filter(page => (!domain.value || domainOf(page.url) === domain.value) &&
    (!word || decodeURIComponent(page.url).toLowerCase().includes(word)));
});
const presetOptions = computed(() => [{label: '系統預設', key: systemPreset},
  ...store.presets.map(preset => ({label: preset.name, key: preset.id}))]);

async function run(action, success) {
  try {
    await action();
    if (success) message.success(success);
    return true;
  } catch (error) {
    message.error(error.message);
    return false;
  }
}

function applyToChecked(id) {
  const keys = [...checked.value];
  dialog.info({
    title: '套用「'+presetName(id)+'」？',
    content: '選取的 '+keys.length+' 個頁面會改用這組預設，原本的設定會被覆蓋。',
    positiveText: '套用', negativeText: '取消',
    onPositiveClick: () => run(() => applyPresetToPages(id, keys), '已套用到 '+keys.length+' 個頁面')
  });
}

function deleteChecked() {
  const keys = [...checked.value];
  dialog.warning({
    title: '刪除 '+keys.length+' 個頁面的設定？',
    content: '這些頁面下次開啟閱讀模式時，會改用新頁面預設（或共用設定）。',
    positiveText: '刪除', negativeText: '取消',
    onPositiveClick: () => run(async () => {
      await deletePages(keys);
      checked.value = [];
    }, '已刪除 '+keys.length+' 個頁面的設定')
  });
}

function openNaming(row) {
  naming.value = row;
  newName.value = domainOf(row.url);
}

async function confirmNaming() {
  const name = newName.value;
  if (await run(() => savePageAsPreset(naming.value.key, name), '已另存為預設「'+name.trim()+'」')) naming.value = null;
}

const small = (label, props = {}) => h(NButton, {size: 'small', quaternary: true, type: 'primary', ...props}, {default: () => label});

const columns = [
  {type: 'selection'},
  {
    title: '頁面', key: 'url', minWidth: 280, sorter: byText(row => row.url),
    render: row => h('div', {class: 'page'}, [
      h(NText, {strong: true}, {default: () => domainOf(row.url)}),
      h(NText, {depth: 3, class: 'path'}, {default: () => pathOf(row.url)})
    ])
  },
  {title: '主題', key: 'theme', width: 100, render: row => themeLabel(row.settings)},
  {title: '欄寬', key: 'width', width: 80, render: row => widthLabel(row.settings)},
  {title: '中文', key: 'zh', minWidth: 140, render: row => fontSummary(row.settings, 'zh')},
  {title: '英文', key: 'en', minWidth: 120, render: row => fontSummary(row.settings, 'en')},
  {title: '圖片', key: 'images', width: 70, render: row => imagesLabel(row.settings)},
  {
    title: '操作', key: 'actions', width: 280, fixed: 'right',
    render: row => h(NSpace, {size: 0, wrap: false}, {default: () => [
      small('開啟', {tag: 'a', href: row.url, target: '_blank', rel: 'noopener noreferrer'}),
      small('另存為預設', {onClick: () => openNaming(row)}),
      h(NDropdown, {options: presetOptions.value, trigger: 'click',
        onSelect: id => run(() => applyPresetToPages(id, [row.key]), '已套用「'+presetName(id)+'」')},
      {default: () => small('套用預設')}),
      h(NPopconfirm, {onPositiveClick: () => run(() => deletePages([row.key]), '已刪除這個頁面的設定'),
        positiveText: '刪除', negativeText: '取消'}, {
        trigger: () => small('刪除', {type: 'error'}),
        default: () => '刪除這個頁面的設定？'
      })
    ]})
  }
];
</script>

<template>
  <div>
    <div class="toolbar">
      <n-space>
        <n-select v-model:value="domain" :options="domains" placeholder="全部網域" clearable filterable class="domain" />
        <n-input v-model:value="keyword" placeholder="搜尋網址" clearable class="search">
          <template #prefix><search-outline class="icon" /></template>
        </n-input>
      </n-space>
      <n-space v-if="checked.length">
        <n-dropdown :options="presetOptions" trigger="click" @select="applyToChecked">
          <n-button>套用預設到選取的 {{ checked.length }} 頁</n-button>
        </n-dropdown>
        <n-button type="error" ghost @click="deleteChecked">刪除選取的 {{ checked.length }} 頁</n-button>
      </n-space>
    </div>
    <n-data-table
      v-model:checked-row-keys="checked"
      :columns="columns" :data="rows" :row-key="row => row.key"
      :pagination="{pageSize: 20, showSizePicker: true, pageSizes: [20, 50, 100]}"
      :scroll-x="1120" :bordered="false">
      <template #empty>
        <n-empty description="還沒有頁面設定。在閱讀模式中調整排版後，該頁的設定會出現在這裡。" />
      </template>
    </n-data-table>

    <n-modal :show="Boolean(naming)" preset="dialog" title="另存為閱讀預設" positive-text="儲存" negative-text="取消"
      @positive-click="confirmNaming" @negative-click="naming = null" @close="naming = null"
      @mask-click="naming = null">
      <n-text depth="3" class="source">{{ naming && naming.url }}</n-text>
      <n-input v-model:value="newName" :maxlength="presetNameLimit" show-count placeholder="預設名稱" @keyup.enter="confirmNaming" />
    </n-modal>
  </div>
</template>

<style scoped>
.toolbar { display: flex; justify-content: space-between; gap: 12px; margin-bottom: 16px; flex-wrap: wrap; }
.domain { width: 240px; }
.search { width: 280px; }
.icon { width: 16px; }
:deep(.page) { display: flex; flex-direction: column; min-width: 0; }
:deep(.path) { font-size: 12px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; max-width: 420px; }
.source { display: block; font-size: 12px; margin-bottom: 8px; word-break: break-all; }
</style>
