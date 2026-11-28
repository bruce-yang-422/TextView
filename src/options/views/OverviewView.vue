<script setup>
// 總覽：重點數字、常用網域與快捷操作。
import {computed} from 'vue';
import {NButton, NCard, NDataTable, NEmpty, NGi, NGrid, NSpace, NStatistic, NText} from 'naive-ui';
import {toolbarPositions} from '../../shared/settings.js';
import {presetName, store} from '../store.js';
import {domainOf} from '../format.js';

defineEmits(['navigate']);

const topDomains = computed(() => {
  const counts = new Map();
  for (const page of store.pages) counts.set(domainOf(page.url), (counts.get(domainOf(page.url)) || 0) + 1);
  return [...counts].sort((a, b) => b[1] - a[1]).slice(0, 8).map(([domain, count]) => ({domain, count}));
});
const domainCount = computed(() => new Set(store.pages.map(page => domainOf(page.url))).size);
const columns = [
  {title: '網域', key: 'domain'},
  {title: '已設定頁面', key: 'count', width: 120, align: 'right'}
];
</script>

<template>
  <n-space vertical :size="20">
    <n-grid cols="1 s:2 l:4" responsive="screen" :x-gap="16" :y-gap="16">
      <n-gi><n-card><n-statistic label="自訂預設" :value="store.presets.length"><template #suffix>組</template></n-statistic></n-card></n-gi>
      <n-gi><n-card><n-statistic label="已設定頁面" :value="store.pages.length"><template #suffix>頁</template></n-statistic></n-card></n-gi>
      <n-gi><n-card><n-statistic label="涵蓋網域" :value="domainCount"><template #suffix>個</template></n-statistic></n-card></n-gi>
      <n-gi><n-card><n-statistic label="新頁面預設" :value="presetName(store.futurePreset)" /></n-card></n-gi>
    </n-grid>

    <n-grid cols="1 l:3" responsive="screen" :x-gap="16" :y-gap="16">
      <n-gi span="1 l:2">
        <n-card title="常用網域" size="medium">
          <n-data-table v-if="topDomains.length" :columns="columns" :data="topDomains" :bordered="false" size="small" />
          <n-empty v-else description="還沒有頁面設定" />
        </n-card>
      </n-gi>
      <n-gi>
        <n-card title="目前狀態" size="medium">
          <n-space vertical>
            <n-text>設定範圍：{{ store.sharedReading ? '所有頁面共用' : '各頁面獨立' }}</n-text>
            <n-text>工具列位置：{{ toolbarPositions[store.toolbarPosition] }}</n-text>
          </n-space>
          <template #action>
            <n-space>
              <n-button size="small" type="primary" @click="$emit('navigate', 'presets')">管理預設</n-button>
              <n-button size="small" @click="$emit('navigate', 'pages')">管理頁面設定</n-button>
            </n-space>
          </template>
        </n-card>
      </n-gi>
    </n-grid>
  </n-space>
</template>
