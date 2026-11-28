// npm run dev：同時監看後台（vite.config.js）與閱讀介面（vite.reader.config.js），存檔後自動重新打包到 dist/。
// 修改後到 chrome://extensions 對字讀按「重新載入」。
import {build} from 'vite';

function firstBuild(watcher) {
  return new Promise(resolve => {
    watcher.on('event', event => {
      if (event.code === 'END' || event.code === 'ERROR') resolve();
    });
  });
}

// Never empty dist/ while watching: both builds write into it.
const options = await build({configFile: 'vite.config.js', mode: 'development', build: {watch: {}, emptyOutDir: false}});
await firstBuild(options);
await build({configFile: 'vite.reader.config.js', mode: 'development', build: {watch: {}}});
