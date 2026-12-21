// Web 版とアプリ（Android）に使うファイルを www/ にまとめる。アプリ用は --app を付ける
//   npm run build     … Web 版用（そのままコピー）
//   npm run build:app … アプリ用。Web 版だけの要素（テスト・撮影用の window.__nazka など。行末に @web-only）を取り除く
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const out = path.join(root, 'www');
fs.rmSync(out, { recursive: true, force: true });
for (const item of ['index.html', 'js', 'lang', 'vendor']) {
  const src = path.join(root, item);
  if (fs.existsSync(src)) fs.cpSync(src, path.join(out, item), { recursive: true });
}
// Google Play 用のビルドでは本番の広告を使う
const mode = process.env.ADMOB_MODE === 'production' ? 'production' : 'test';
fs.writeFileSync(path.join(out, 'js', 'ads-config.js'), `// ビルド時に生成\nwindow.AD_MODE = '${mode}';\n`);
// タイトル画面に出すバージョン（CI では VERSION_NAME / VERSION_CODE を使う）
const version = process.env.VERSION_CODE
  ? `v${process.env.VERSION_NAME || require('../package.json').version} (build ${process.env.VERSION_CODE})`
  : 'dev';
fs.writeFileSync(path.join(out, 'js', 'build-info.js'), `// ビルド時に生成\nwindow.APP_VERSION = '${version}';\n`);
// アプリに入れるときは、Web 版だけの要素をファイルから取り除く。
// 非表示にするだけだと「審査で見えない機能」が入ったままになる（App Store Guideline 5.6）ため
const app = process.argv.includes('--app');
if (app) {
  // 行末に @web-only を付けた行を取り除く（Google Play へのリンク、テスト・撮影用の window.__nazka など）
  const langFiles = fs.readdirSync(path.join(out, 'lang')).map(f => `lang/${f}`);
  for (const file of ['index.html', 'js/main.js', ...langFiles]) {
    const f = path.join(out, file);
    const lines = fs.readFileSync(f, 'utf8').split('\n');
    const kept = lines.filter(l => !l.includes('@web-only'));
    if (kept.length === lines.length) throw new Error(`@web-only not found in ${file}`);
    fs.writeFileSync(f, kept.join('\n'));
  }
  // 取り除き忘れがあればビルドを止める
  const banned = [/__nazka/, /play\.google\.com/i, /Google Play/i, /apps\.apple\.com/i, /storeLink/, /@web-only/];
  for (const file of ['index.html', 'js/main.js', 'js/i18n.js', 'js/ads.js', 'js/glyphs.js', ...langFiles]) {
    const text = fs.readFileSync(path.join(out, file), 'utf8');
    for (const b of banned) if (b.test(text)) throw new Error(`アプリ用のビルドに Web 版だけの要素が残っています: ${file} ${b}`);
  }
}
console.log(`built web assets into www/ (${app ? 'app' : 'web'}, ads: ${mode}, version: ${version})`);
