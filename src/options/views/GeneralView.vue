<script setup>
// 一般設定：新頁面預設、設定範圍（各頁獨立／所有頁面共用）、工具列位置。
import {computed, ref} from 'vue';
import {NAlert, NButton, NCard, NRadioButton, NRadioGroup, NSelect, NSpace, NSwitch, NText, useMessage} from 'naive-ui';
import {systemPreset, toolbarPositions} from '../../shared/settings.js';
import {presetName, presetSettings, setFuturePreset, setSharedReading, setToolbarPosition, store} from '../store.js';
import {fontSummary, themeLabel, widthLabel} from '../format.js';

const message = useMessage();
const sharedSource = ref(null);

const presetOptions = computed(() => [{label: '系統預設', value: systemPreset},
  ...store.presets.map(preset => ({label: preset.name, value: preset.id}))]);
const sharedSummary = computed(() => store.sharedReading && [
  themeLabel(store.sharedReading), widthLabel(store.sharedReading) + '欄寬',
  '中文 ' + fontSummary(store.sharedReading, 'zh'), '英文 ' + fontSummary(store.sharedReading, 'en')
].join('、'));

async function run(action, success) {
  try {
    await action();
    message.success(success);
  } catch (error) {
    message.error(error.message);
  }
}

function toggleShared(on) {
  // Turning shared mode on starts from the new-page preset, the same settings an unseen page would get.
  run(() => setSharedReading(on ? presetSettings(store.futurePreset) : null),
    on ? '已開啟共用模式，所有頁面將使用同一組設定' : '已關閉共用模式，各頁面恢復使用自己的設定');
}

function useForShared() {
  if (!sharedSource.value) return;
  const id = sharedSource.value;
  run(() => setSharedReading(presetSettings(id)), '共用設定已改為「' + presetName(id) + '」');
  sharedSource.value = null;
}
</script>

<template>
  <n-space vertical :size="20" class="general">
    <n-card title="新頁面預設" size="medium">
      <n-text depth="3">還沒調整過排版的頁面，第一次開啟閱讀模式時使用這組預設。</n-text>
      <n-select :value="store.futurePreset" :options="presetOptions" class="field"
        @update:value="id => run(() => setFuturePreset(id), '未設定過的頁面將使用「' + presetName(id) + '」')" />
    </n-card>

    <n-card title="設定範圍" size="medium">
      <n-space align="center" justify="space-between" :wrap="false">
        <div>
          <div class="label">所有頁面共用同一組設定</div>
          <n-text depth="3">開啟後，在任何頁面的調整都會同步到所有頁面；關閉後各頁面恢復使用自己儲存的設定。</n-text>
        </div>
        <n-switch :value="Boolean(store.sharedReading)" @update:value="toggleShared" />
      </n-space>
      <template v-if="store.sharedReading">
        <n-alert type="info" :show-icon="false" class="field">目前的共用設定：{{ sharedSummary }}</n-alert>
        <n-space class="field">
          <n-select v-model:value="sharedSource" :options="presetOptions" placeholder="改用某組預設作為共用設定" class="source" />
          <n-button :disabled="!sharedSource" @click="useForShared">套用</n-button>
        </n-space>
      </template>
    </n-card>

    <n-card title="工具列位置" size="medium">
      <n-text depth="3">閱讀介面的工具列位置，所有頁面共用。</n-text>
      <div class="field">
        <n-radio-group :value="store.toolbarPosition"
          @update:value="position => run(() => setToolbarPosition(position), '工具列已移到' + toolbarPositions[position])">
          <n-radio-button v-for="(label, value) in toolbarPositions" :key="value" :value="value" :label="label" />
        </n-radio-group>
      </div>
    </n-card>
  </n-space>
</template>

<style scoped>
.general { max-width: 760px; }
.field { margin-top: 12px; }
.label { font-weight: 600; margin-bottom: 4px; }
.source { width: 280px; }
</style>
