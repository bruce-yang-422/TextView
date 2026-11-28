<script setup>
// 依照閱讀設定即時預覽中英文排版，配色與閱讀介面的三種主題一致。
import {computed, watchEffect} from 'vue';
import {googleFamilies, widthModes} from '../../shared/settings.js';

const props = defineProps({settings: {type: Object, required: true}});

const palettes = {
  light: {background: '#f8fafc', ink: '#13243b', muted: '#4b6178', border: '#cbd7e3'},
  sepia: {background: '#f2e8d5', ink: '#342a20', muted: '#635342', border: '#cbb99a'},
  dark: {background: '#13243b', ink: '#ecf3fb', muted: '#afbed0', border: '#37485c'}
};

const loadedFonts = new Set();
watchEffect(() => {
  for (const language of ['zh', 'en']) {
    const family = googleFamilies.get(props.settings[language].font);
    if (!family || loadedFonts.has(family)) continue;
    loadedFonts.add(family);
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.referrerPolicy = 'no-referrer';
    link.href = 'https://fonts.googleapis.com/css2?family='+encodeURIComponent(family)+':wght@400;700&display=swap';
    document.head.append(link);
  }
});

const text = language => {
  const value = props.settings[language];
  return {
    fontFamily: value.font,
    fontSize: value.size+'px',
    letterSpacing: value.spacing+'em',
    lineHeight: value.size * value.line+'px'
  };
};
const surface = computed(() => {
  const palette = palettes[props.settings.theme];
  return {
    background: palette.background,
    color: palette.ink,
    borderColor: palette.border,
    maxWidth: widthModes[props.settings.width].maxWidth === 'none' ? '100%' : 'min(100%, '+widthModes[props.settings.width].maxWidth+')'
  };
});
const muted = computed(() => ({color: palettes[props.settings.theme].muted}));
</script>

<template>
  <div class="preview" :style="surface">
    <div class="preview-title" :style="{...text('zh'), fontSize: settings.zh.size * 1.4+'px', lineHeight: 1.35}">城市綠地新規上路</div>
    <div class="preview-meta" :style="muted">示範日報 · 2026-11-20</div>
    <p :style="text('zh')">市政府宣布，新版都市綠地規範將於下個月正式上路，新建案必須保留至少三成的透水鋪面。</p>
    <p :style="text('en')">Cities that plan for green space today will be cooler and safer tomorrow.</p>
    <div v-if="settings.showImages" class="preview-image" :style="{borderColor: surface.borderColor}">圖片</div>
  </div>
</template>

<style scoped>
.preview { border: 1px solid; border-radius: 12px; padding: 20px 24px; box-sizing: border-box; transition: background .2s, color .2s; }
.preview-title { font-weight: 700; }
.preview-meta { font-size: 13px; margin: 4px 0 12px; }
.preview p { margin: 0 0 10px; }
.preview-image { height: 72px; border: 1px dashed; border-radius: 8px; display: grid; place-items: center; font-size: 13px; opacity: .7; }
</style>
