// 多言語の切り替え（15 言語）
// 文言は lang/<言語>.js にあり、それぞれ I18N.add() で登録する（このファイルのあとに読み込む）
// 言語の選び方：URL の ?lang=xx → 前回選んだ言語 → 端末の言語 → 英語
// HTML は data-i18n="キー"（中身を置き換え）、data-i18n-aria="キー"（aria-label）、data-i18n-href="キー"（リンク先）で指定する
window.I18N = (() => {
  // 表示順（タイトル画面の言語メニューもこの順）
  const ORDER = ['ja', 'en', 'es', 'pt', 'de', 'fr', 'it', 'ko', 'zh-TW', 'id', 'ru', 'vi', 'tr', 'th', 'ar'];
  const D = {};
  let lang = null;
  const listeners = [];

  // ブラウザ・端末の言語コード（ja-JP、pt-BR、zh-Hant-TW、in など）を、このゲームの言語に合わせる
  function normalize(code) {
    const c = String(code || '').toLowerCase().replace('_', '-');
    if (!c) return null;
    if (c.startsWith('zh')) return 'zh-TW';
    if (c === 'in' || c.startsWith('in-')) return 'id';
    const base = c.split('-')[0];
    return ORDER.includes(base) ? base : null;
  }
  function detect() {
    try {
      const q = new URLSearchParams(location.search).get('lang');
      if (normalize(q) && D[normalize(q)]) return normalize(q);
    } catch (e) { /* なし */ }
    try {
      const saved = localStorage.getItem('nazka_lang');
      if (saved && D[saved]) return saved;
    } catch (e) { /* 保存できない環境 */ }
    for (const l of navigator.languages || [navigator.language]) {
      const n = normalize(l);
      if (n && D[n]) return n;
    }
    return 'en';
  }
  function cur() { if (!lang) lang = detect(); return lang; }

  function t(key, vars) {
    const l = cur();
    let s = (D[l] && D[l].ui[key]) ?? (D.en && D.en.ui[key]) ?? key;
    if (vars) s = s.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? vars[k] : m));
    return s;
  }
  // 地上絵の名前（i=0）と解説（i=1）
  function glyph(id, i) {
    const l = cur();
    const g = (D[l] && D[l].glyphs[id]) || (D.en && D.en.glyphs[id]);
    return g ? g[i] : null;
  }
  function apply(root = document) {
    const l = cur();
    document.documentElement.lang = l;
    document.documentElement.dir = (D[l] && D[l].dir) || 'ltr';
    document.title = t('doc.title');
    root.querySelectorAll('[data-i18n]').forEach(el => { el.innerHTML = t(el.dataset.i18n); });
    root.querySelectorAll('[data-i18n-aria]').forEach(el => el.setAttribute('aria-label', t(el.dataset.i18nAria)));
    root.querySelectorAll('[data-i18n-href]').forEach(el => el.setAttribute('href', t(el.dataset.i18nHref)));
  }
  function set(l) {
    if (!D[l]) return;
    lang = l;
    try { localStorage.setItem('nazka_lang', l); } catch (e) { /* 保存できなくても続ける */ }
    apply();
    listeners.forEach(f => f(l));
  }
  return {
    add(code, data) { D[code] = data; },
    get lang() { return cur(); },
    get langs() { return ORDER.filter(l => D[l]).map(l => ({ code: l, name: D[l].name })); },
    t, glyph, apply, set, normalize,
    onChange(f) { listeners.push(f); },
  };
})();
