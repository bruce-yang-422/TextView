<script setup>
// 閱讀預設管理：搜尋、排序、批次刪除、新增／編輯／複製、設為新頁面預設。
import {computed, h, ref} from 'vue';
import {NButton, NDataTable, NEmpty, NInput, NPopconfirm, NSpace, NTag, useDialog, useMessage} from 'naive-ui';
import {AddOutline, SearchOutline} from '@vicons/ionicons5';
import {defaultSettings, systemPreset} from '../../shared/settings.js';
import {deletePresets, duplicatePreset, setFuturePreset, store} from '../store.js';
import {byText, fontSummary, formatTime, imagesLabel, themeLabel, widthLabel} from '../format.js';
import PresetEditor from '../components/PresetEditor.vue';

const message = useMessage();
const dialog = useDialog();
const keyword = ref('');
const checked = ref([]);
const editorOpen = ref(false);
const editing = ref(null);

const systemRow = computed(() => ({id: systemPreset, name: '系統預設', settings: defaultSettings(), system: true}));
const rows = computed(() => {
  const word = keyword.value.trim().toLowerCase();
  const list = [systemRow.value, ...store.presets];
  return word ? list.filter(row => row.name.toLowerCase().includes(word)) : list;
});

async function run(action, success) {
  try {
    await action();
    if (success) message.success(success);
  } catch (error) {
    message.error(error.message);
  }
}

function openEditor(preset) {
  editing.value = preset;
  editorOpen.value = true;
}

function confirmBatchDelete() {
  const ids = checked.value.filter(id => id !== systemPreset);
  dialog.warning({
    title: '刪除 '+ids.length+' 組預設？',
    content: store.presets.filter(preset => ids.includes(preset.id)).map(preset => '「'+preset.name+'」').join('、')+
      '。已經套用這些預設的頁面會保留目前的設定。',
    positiveText: '刪除', negativeText: '取消',
    onPositiveClick: () => run(async () => {
      await deletePresets(ids);
      checked.value = [];
    }, '已刪除 '+ids.length+' 組預設')
  });
}

const actionButton = (label, onClick, extra = {}) =>
  h(NButton, {size: 'small', quaternary: true, type: 'primary', onClick, ...extra}, {default: () => label});

const columns = [
  {type: 'selection', disabled: row => row.system},
  {
    title: '名稱', key: 'name', minWidth: 180, sorter: byText(row => row.name),
    render: row => h(NSpace, {size: 6, align: 'center', wrap: false}, {default: () => [
      h('span', {class: 'name'}, row.name),
      row.system ? h(NTag, {size: 'small', bordered: false}, {default: () => '內建'}) : null,
      row.id === store.futurePreset ? h(NTag, {size: 'small', type: 'success', bordered: false}, {default: () => '新頁面預設'}) : null
    ]})
  },
  {title: '主題', key: 'theme', width: 100, render: row => themeLabel(row.settings)},
  {title: '欄寬', key: 'width', width: 80, render: row => widthLabel(row.settings)},
  {title: '中文', key: 'zh', minWidth: 140, render: row => fontSummary(row.settings, 'zh')},
  {title: '英文', key: 'en', minWidth: 120, render: row => fontSummary(row.settings, 'en')},
  {title: '圖片', key: 'images', width: 70, render: row => imagesLabel(row.settings)},
  {title: '更新時間', key: 'updatedAt', width: 160, sorter: (a, b) => (a.updatedAt ?? 0) - (b.updatedAt ?? 0),
    render: row => h('span', {style: 'white-space: nowrap'}, row.system ? '—' : formatTime(row.updatedAt ?? row.createdAt))},
  {
    title: '操作', key: 'actions', width: 280, fixed: 'right',
    render: row => h(NSpace, {size: 0, wrap: false}, {default: () => [
      row.system ? null : actionButton('編輯', () => openEditor(row)),
      actionButton('設為新頁面預設', () => run(() => setFuturePreset(row.id), '未設定過的頁面將使用「'+row.name+'」'),
        {disabled: row.id === store.futurePreset}),
      actionButton(row.system ? '以此建立' : '複製', () => row.system
        ? openEditor({name: '', settings: row.settings})
        : run(() => duplicatePreset(row.id), '已複製「'+row.name+'」')),
      row.system ? null : h(NPopconfirm, {onPositiveClick: () => run(() => deletePresets([row.id]), '已刪除「'+row.name+'」'),
        positiveText: '刪除', negativeText: '取消'}, {
        trigger: () => actionButton('刪除', undefined, {type: 'error'}),
        default: () => '確定刪除「'+row.name+'」？'
      })
    ]})
  }
];
</script>

<template>
  <div>
    <div class="toolbar">
      <n-input v-model:value="keyword" placeholder="搜尋預設名稱" clearable class="search">
        <template #prefix><search-outline class="icon" /></template>
      </n-input>
      <n-space>
        <n-button v-if="checked.length" type="error" ghost @click="confirmBatchDelete">刪除選取的 {{ checked.length }} 筆</n-button>
        <n-button type="primary" @click="openEditor(null)">
          <template #icon><add-outline /></template>新增預設
        </n-button>
      </n-space>
    </div>
    <n-data-table
      v-model:checked-row-keys="checked"
      :columns="columns" :data="rows" :row-key="row => row.id"
      :pagination="{pageSize: 10, showSizePicker: true, pageSizes: [10, 20, 50]}"
      :scroll-x="1140" :bordered="false">
      <template #empty><n-empty description="沒有符合的預設" /></template>
    </n-data-table>
    <preset-editor v-model:show="editorOpen" :preset="editing" />
  </div>
</template>

<style scoped>
.toolbar { display: flex; justify-content: space-between; gap: 12px; margin-bottom: 16px; flex-wrap: wrap; }
.search { max-width: 320px; }
.icon { width: 16px; }
:deep(.name) { font-weight: 600; }
</style>
