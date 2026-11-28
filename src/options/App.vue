<script setup>
// 設定頁外框：側邊選單＋頁首，依網址 hash（#/presets 等）切換頁面，跟隨系統深色模式。
import {computed, h, onBeforeUnmount, onMounted, ref} from 'vue';
import {
  NButton, NConfigProvider, NDialogProvider, NGlobalStyle, NIcon, NLayout, NLayoutContent, NLayoutHeader, NLayoutSider,
  NMenu, NMessageProvider, NSpin, NText, NTooltip, darkTheme, dateZhTW, useOsTheme, zhTW
} from 'naive-ui';
import {AppsOutline, BookOutline, DocumentsOutline, MenuOutline, ServerOutline, SettingsOutline} from '@vicons/ionicons5';
import {load, store} from './store.js';
import OverviewView from './views/OverviewView.vue';
import PresetsView from './views/PresetsView.vue';
import PagesView from './views/PagesView.vue';
import GeneralView from './views/GeneralView.vue';
import DataView from './views/DataView.vue';

const views = {
  overview: {label: '總覽', description: '字讀的使用概況', icon: AppsOutline, component: OverviewView},
  presets: {label: '閱讀預設', description: '建立、編輯與管理可重複套用的排版組合', icon: BookOutline, component: PresetsView},
  pages: {label: '頁面設定', description: '各網頁單獨儲存的閱讀設定', icon: DocumentsOutline, component: PagesView},
  general: {label: '一般設定', description: '新頁面預設、設定範圍與工具列位置', icon: SettingsOutline, component: GeneralView},
  data: {label: '資料', description: '備份、匯入與清除', icon: ServerOutline, component: DataView}
};
const logo = chrome.runtime.getURL('assets/icon-128.png');
const menuOptions = Object.entries(views).map(([key, view]) => ({
  key, label: view.label, icon: () => h(NIcon, null, {default: () => h(view.icon)})
}));

const viewFromHash = () => {
  const key = decodeURIComponent(location.hash.replace(/^#\/?/, ''));
  return Object.hasOwn(views, key) ? key : 'overview';
};
const current = ref(viewFromHash());
const onHash = () => { current.value = viewFromHash(); };
function navigate(key) {
  location.hash = '#/' + key;
}

const osTheme = useOsTheme();
const dark = computed(() => osTheme.value === 'dark');
const themeOverrides = computed(() => {
  const primary = dark.value
    ? {primaryColor: '#76e2c1', primaryColorHover: '#94ead0', primaryColorPressed: '#5cc9a8', primaryColorSuppl: '#76e2c1'}
    : {primaryColor: '#206653', primaryColorHover: '#2a7d67', primaryColorPressed: '#18503f', primaryColorSuppl: '#2a7d67'};
  return {common: {...primary, borderRadius: '8px', fontFamily: 'system-ui, "Microsoft JhengHei", "PingFang TC", sans-serif'}};
});

// Screen widths in CSS px: laptops 1280–1366, 1080p 1920, 2K 2048–2560, 4K at 150–200% scaling
// 1920–2560, 21:9 ultrawide 2560–3440. The whole shell is capped at --shell-max (see styles) and
// centred; at 1440px and below (laptops) the menu collapses to icons so tables keep their room.
const narrowQuery = matchMedia('(max-width: 1440px)');
const collapsed = ref(narrowQuery.matches);
const onNarrow = event => { collapsed.value = event.matches; };
const backdrop = computed(() => dark.value ? '#0b0b0e' : '#e9eef3');

const loadError = ref('');
onMounted(() => {
  addEventListener('hashchange', onHash);
  narrowQuery.addEventListener('change', onNarrow);
  load().catch(error => { loadError.value = error.message || '無法讀取設定'; });
});
onBeforeUnmount(() => {
  removeEventListener('hashchange', onHash);
  narrowQuery.removeEventListener('change', onNarrow);
});
</script>

<template>
  <n-config-provider :theme="dark ? darkTheme : null" :theme-overrides="themeOverrides" :locale="zhTW" :date-locale="dateZhTW">
    <n-global-style />
    <n-dialog-provider>
      <n-message-provider>
        <div class="backdrop" :style="{background: backdrop}">
        <div class="shell">
        <n-layout has-sider position="absolute">
          <!-- Collapsing is done from the menu button in the header, where the eye already is. -->
          <n-layout-sider v-model:collapsed="collapsed" bordered collapse-mode="width" :collapsed-width="64" :width="220"
            :native-scrollbar="false">
            <div class="brand">
              <img :src="logo" alt="" width="36" height="36">
              <span v-show="!collapsed" class="brand-name">字讀<small class="brand-meta">設定</small></span>
            </div>
            <n-menu :value="current" :options="menuOptions" :collapsed-width="64" :collapsed-icon-size="22" @update:value="navigate" />
          </n-layout-sider>
          <!-- Header takes its natural height; only the content area below it scrolls. -->
          <n-layout content-style="display: flex; flex-direction: column; height: 100%;">
            <n-layout-header bordered class="header">
              <n-tooltip placement="bottom">
                <template #trigger>
                  <n-button quaternary size="large" class="menu-toggle" :aria-label="collapsed ? '展開選單' : '收合選單'"
                    :aria-expanded="String(!collapsed)" @click="collapsed = !collapsed">
                    <template #icon><n-icon :size="24"><menu-outline /></n-icon></template>
                  </n-button>
                </template>
                {{ collapsed ? '展開選單' : '收合選單' }}
              </n-tooltip>
              <div class="heading">
                <div class="title">{{ views[current].label }}</div>
                <n-text depth="3">{{ views[current].description }}</n-text>
              </div>
            </n-layout-header>
            <n-layout-content content-style="padding: var(--shell-gutter);" :native-scrollbar="false" class="content">
              <n-text v-if="loadError" type="error">{{ loadError }}</n-text>
              <n-spin v-else-if="!store.loaded" class="loading" />
              <component :is="views[current].component" v-else @navigate="navigate" />
            </n-layout-content>
          </n-layout>
        </n-layout>
        </div>
        </div>
      </n-message-provider>
    </n-dialog-provider>
  </n-config-provider>
</template>

<style scoped>
.brand { display: flex; align-items: center; gap: 12px; padding: 20px 16px 16px; overflow: hidden; white-space: nowrap; }
.brand img { border-radius: 6px; flex: none; }
.brand-name { font-weight: 700; font-size: 20px; }
.brand-meta { margin-inline-start: 8px; font-size: 14px; font-weight: 500; opacity: .6; }
.backdrop { position: fixed; inset: 0; --shell-max: 1600px; --shell-gutter: clamp(16px, 2vw, 32px); }
/* Wider screens show the backdrop on both sides instead of stretching tables and forms. */
.shell { position: relative; height: 100%; max-width: var(--shell-max); margin: 0 auto; box-shadow: 0 0 0 1px rgba(127, 127, 127, .15); }
.header { display: flex; align-items: center; gap: 12px; padding: 16px var(--shell-gutter) 16px 12px; }
.menu-toggle { flex: none; }
.heading { min-width: 0; }
.title { font-size: 20px; font-weight: 700; margin-bottom: 2px; }
.header { flex: none; }
.content { flex: 1 1 auto; min-height: 0; }
.loading { display: flex; justify-content: center; padding: 48px; }
</style>
