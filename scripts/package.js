// npm run package：測試、打包，再把 dist/ 壓成 releases/textview-v<版本>.zip 供使用者下載。
// zip 根目錄就是 manifest.json，使用者解壓縮後即可在 chrome://extensions「載入未封裝項目」。
import {execSync} from 'node:child_process';
import {mkdirSync, readFileSync, readdirSync, statSync, writeFileSync} from 'node:fs';
import {join, relative} from 'node:path';
import {zipSync} from 'fflate';

const run = command => execSync(command, {stdio: 'inherit'});
const readJson = path => JSON.parse(readFileSync(path, 'utf8'));

// package.json and the manifest must agree, otherwise the zip name and the version Chrome shows differ.
const version = readJson('package.json').version;
const manifestVersion = readJson('public/manifest.json').version;
if (version !== manifestVersion) {
  console.error(`版本不一致：package.json 是 ${version}，public/manifest.json 是 ${manifestVersion}。請先改成相同版本。`);
  process.exit(1);
}

run('npm test');
run('npm run build');

function collect(directory, files = {}) {
  for (const name of readdirSync(directory).sort()) {
    const path = join(directory, name);
    if (statSync(path).isDirectory()) collect(path, files);
    else files[relative('dist', path).split('\\').join('/')] = readFileSync(path);
  }
  return files;
}
const files = collect('dist');
if (!files['manifest.json'] || !files['reader.js'] || !files['background.js'] || !files['options.html']) {
  console.error('dist/ 缺少必要檔案，打包中止。');
  process.exit(1);
}

mkdirSync('releases', {recursive: true});
const output = join('releases', `textview-v${version}.zip`);
// A fixed timestamp keeps the zip identical when nothing changed.
const zip = zipSync(files, {level: 9, mtime: new Date('2026-01-01T00:00:00Z')});
writeFileSync(output, zip);
console.log(`\n已建立 ${output}（${Object.keys(files).length} 個檔案，${(zip.length / 1024).toFixed(1)} KB）`);
