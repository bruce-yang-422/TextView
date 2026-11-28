<script setup>
// 新增／編輯閱讀預設的抽屜：左邊表單、右邊即時預覽。
import {ref, watch} from 'vue';
import {NButton, NDrawer, NDrawerContent, NForm, NFormItem, NInput, NSpace, useMessage} from 'naive-ui';
import {normalizeSettings} from '../../shared/settings.js';
import {presetNameLimit} from '../backup.js';
import {savePreset} from '../store.js';
import ReadingPreview from './ReadingPreview.vue';
import SettingsForm from './SettingsForm.vue';

// preset: {id?, name, settings} to edit, or {settings} to create from a template.
const props = defineProps({preset: {type: Object, default: null}});
const show = defineModel('show', {type: Boolean, default: false});
const emit = defineEmits(['saved']);
const message = useMessage();

const name = ref('');
const settings = ref(normalizeSettings(null));
const saving = ref(false);

watch(show, open => {
  if (!open) return;
  name.value = props.preset?.name ?? '';
  settings.value = structuredClone(normalizeSettings(props.preset?.settings));
});

async function submit() {
  saving.value = true;
  try {
    const id = await savePreset({id: props.preset?.id, name: name.value, settings: settings.value});
    message.success(props.preset?.id ? '已更新「'+name.value.trim()+'」' : '已新增「'+name.value.trim()+'」');
    emit('saved', id);
    show.value = false;
  } catch (error) {
    message.error(error.message);
  } finally {
    saving.value = false;
  }
}
</script>

<template>
  <n-drawer v-model:show="show" width="min(980px, 100vw)" placement="right">
    <n-drawer-content :title="preset?.id ? '編輯閱讀預設' : '新增閱讀預設'" closable>
      <div class="editor">
        <n-form label-placement="top" @submit.prevent="submit">
          <n-form-item label="預設名稱" required>
            <n-input v-model:value="name" :maxlength="presetNameLimit" show-count placeholder="例如：夜間長文、新聞速讀" @keyup.enter="submit" />
          </n-form-item>
          <settings-form v-model="settings" />
        </n-form>
        <div class="preview-column">
          <div class="preview-label">預覽</div>
          <reading-preview :settings="settings" />
        </div>
      </div>
      <template #footer>
        <n-space>
          <n-button @click="show = false">取消</n-button>
          <n-button type="primary" :loading="saving" @click="submit">儲存</n-button>
        </n-space>
      </template>
    </n-drawer-content>
  </n-drawer>
</template>

<style scoped>
.editor { display: grid; grid-template-columns: minmax(320px, 420px) 1fr; gap: 32px; align-items: start; }
.preview-column { position: sticky; top: 0; }
.preview-label { font-size: 13px; opacity: .7; margin-bottom: 8px; }
@media (max-width: 900px) { .editor { grid-template-columns: 1fr; } .preview-column { position: static; } }
</style>
