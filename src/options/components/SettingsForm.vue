<script setup>
// 閱讀設定表單：主題、欄寬、圖片，以及中英文的字型、字級、字距、行高。直接修改 v-model 傳入的物件。
import {NButton, NDivider, NFormItem, NInputNumber, NRadioButton, NRadioGroup, NSelect, NSlider, NSwitch} from 'naive-ui';
import {defaults, fontOptions, languages, limits, themes, widthModes} from '../../shared/settings.js';

const settings = defineModel({type: Object, required: true});

function fontChoices(language) {
  const groups = [
    {type: 'group', label: '本機字型', key: 'local',
      children: fontOptions[language].local.map(([label, value]) => ({label, value}))},
    {type: 'group', label: 'Google Fonts', key: 'google',
      children: fontOptions[language].google.map(([family, fallback]) => ({label: family, value: family+', '+fallback}))}
  ];
  const current = settings.value[language].font;
  const known = groups.some(group => group.children.some(option => option.value === current));
  return known ? groups : [{label: '先前設定的字型（'+current.split(',')[0]+'）', value: current}, ...groups];
}

function resetLanguage(language) {
  settings.value[language] = {...defaults[language]};
}
</script>

<template>
  <div>
    <n-form-item label="主題" :show-feedback="false">
      <n-radio-group v-model:value="settings.theme">
        <n-radio-button v-for="(label, value) in themes" :key="value" :value="value" :label="label" />
      </n-radio-group>
    </n-form-item>
    <n-form-item label="欄寬" :show-feedback="false" style="margin-top: 16px">
      <n-radio-group v-model:value="settings.width">
        <n-radio-button v-for="(mode, value) in widthModes" :key="value" :value="value" :label="mode.label" />
      </n-radio-group>
    </n-form-item>
    <n-form-item label="顯示圖片" :show-feedback="false" style="margin-top: 16px">
      <n-switch v-model:value="settings.showImages" />
    </n-form-item>

    <template v-for="(label, language) in languages" :key="language">
      <n-divider title-placement="left">{{ label }}</n-divider>
      <n-form-item label="字型">
        <n-select v-model:value="settings[language].font" :options="fontChoices(language)" />
      </n-form-item>
      <n-form-item label="字級">
        <div class="size-row">
          <n-slider v-model:value="settings[language].size" :min="limits.size.min" :max="limits.size.max" :step="limits.size.step" />
          <n-input-number v-model:value="settings[language].size" :min="limits.size.min" :max="limits.size.max" size="small" class="number">
            <template #suffix>px</template>
          </n-input-number>
        </div>
      </n-form-item>
      <div class="pair">
        <n-form-item label="字距（em）">
          <n-input-number v-model:value="settings[language].spacing" :min="limits.spacing.min" :max="limits.spacing.max"
            :step="limits.spacing.step" :precision="2" />
        </n-form-item>
        <n-form-item label="行高（倍）">
          <n-input-number v-model:value="settings[language].line" :min="limits.line.min" :max="limits.line.max"
            :step="limits.line.step" :precision="2" />
        </n-form-item>
      </div>
      <n-button size="small" quaternary @click="resetLanguage(language)">恢復{{ label }}的預設值</n-button>
    </template>
  </div>
</template>

<style scoped>
.size-row { display: flex; align-items: center; gap: 16px; width: 100%; }
.size-row .number { width: 120px; flex: none; }
.pair { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
</style>
