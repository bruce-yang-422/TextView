// 字讀：閱讀介面的樣式（注入 closed Shadow DOM）。
export default `
    :host { color-scheme: light; }
    dialog { all:initial; position:fixed; inset:0; width:100%; height:100%; max-width:none;
      --brand-navy:#13243b; --brand-mint:#76e2c1; --brand-white:#f8fafc;
      --canvas:#edf2f7; --surface:var(--brand-white); --ink:var(--brand-navy); --muted:#4b6178; --border:#cbd7e3;
      --hover:#e1f5ee; --accent:var(--brand-mint); --accent-ink:var(--brand-navy); --focus:#206653;
      max-height:none; box-sizing:border-box; overflow:hidden; background:var(--canvas); color:var(--ink);
      font:16px/1.5 system-ui,sans-serif; }
    dialog:not([open]) { display:none; }
    dialog[data-theme=sepia] { --canvas:#e7dbc5; --surface:#f2e8d5;
      --ink:#342a20; --muted:#635342; --border:#cbb99a; --hover:#eaddc6;
      --accent:#c4e6d7; --focus:#235c50; }
    dialog[data-theme=dark] { color-scheme:dark; --canvas:#0d192a; --surface:var(--brand-navy);
      --ink:#ecf3fb; --muted:#afbed0; --border:#37485c; --hover:#25394d;
      --focus:var(--brand-mint); }
    .reader-surface { position:relative; width:100%; height:100%; display:flex; flex-direction:column; background:var(--canvas); }
    .reader-content { flex:1 1 auto; min-width:0; min-height:0; overflow:auto; }
    header { position:relative; flex:none; z-index:2; background:var(--surface); border-bottom:1px solid var(--border); }
    [data-toolbar=bottom] .reader-surface { flex-direction:column-reverse; }
    [data-toolbar=bottom] header { border-bottom:0; border-top:1px solid var(--border); }
    [data-toolbar=bottom] .export-menu { inset-block-start:auto; inset-block-end:calc(100% + .45rem); }
    [data-toolbar=left] .reader-surface { flex-direction:row; }
    [data-toolbar=right] .reader-surface { flex-direction:row-reverse; }
    dialog { --rail-width:3.35rem; }
    :is([data-toolbar=left],[data-toolbar=right]) header { box-sizing:border-box; width:var(--rail-width);
      overflow:auto; scrollbar-width:none; border-bottom:0; }
    [data-toolbar=left] header { border-inline-end:1px solid var(--border); }
    [data-toolbar=right] header { border-inline-start:1px solid var(--border); }
    .toolbar-section { display:contents; }
    :is([data-toolbar=left],[data-toolbar=right]) :is(.toolbar,.controls,.actions) {
      display:grid; grid-template-columns:minmax(0,1fr); justify-items:center; gap:.25rem; }
    :is([data-toolbar=left],[data-toolbar=right]) .toolbar { padding:.55rem .2rem; gap:.45rem; }
    :is([data-toolbar=left],[data-toolbar=right]) .brand { margin:0; }
    :is([data-toolbar=left],[data-toolbar=right]) :is(.brand-name,.brand-meta) { display:none; }
    :is([data-toolbar=left],[data-toolbar=right]) .controls { order:0; }
    :is([data-toolbar=left],[data-toolbar=right]) .toolbar-section {
      display:grid; justify-items:center; gap:.15rem; padding-top:.3rem; border-top:1px solid var(--border); }
    :is([data-toolbar=left],[data-toolbar=right]) [data-rail-icon] {
      display:grid; place-items:center; width:2.25rem; height:2rem; min-height:0;
      padding:0; font-size:0; }
    :is([data-toolbar=left],[data-toolbar=right]) [data-rail-icon]::after { display:none; }
    .rail-action-icon { display:none; width:1.15rem; height:1.15rem; }
    .actions .capture-trigger { display:inline-flex; align-items:center; gap:.35em; border-color:var(--border); }
    .actions .capture-trigger .rail-action-icon { display:block; order:-1; }
    .actions .capture-trigger:disabled { cursor:wait; opacity:.7; }
    :is([data-toolbar=left],[data-toolbar=right]) .actions .capture-trigger[data-rail-icon] {
      display:grid; gap:0; }
    .brand-mark svg { display:block; width:100%; height:100%; }
    .brand-mark:has(svg) { background:none; box-shadow:none; }
    :is(.size-control,.stepper) .rail-action-icon { display:inline-block; vertical-align:middle; }
    :is(.size-control,.stepper) [data-rail-icon] .icon-label { display:none; }
    .control-chevron { width:.85rem; height:.85rem; vertical-align:middle; margin-inline-start:.35em; }
    .export[open] .control-chevron,.preferences-toggle[aria-expanded=true] .control-chevron { transform:rotate(180deg); }
    .export summary:has(.control-chevron)::after,.preferences-toggle:has(.control-chevron)::after { display:none; }
    :is([data-toolbar=left],[data-toolbar=right]) .control-chevron { display:none; }
    :is([data-toolbar=left],[data-toolbar=right]) .rail-action-icon { display:block; }
    :is([data-toolbar=left],[data-toolbar=right]) [data-rail-icon] .icon-label,
    .line-height-controls [data-rail-icon] .icon-label { display:none; }
    .line-height-controls .rail-action-icon { display:block; }
    :is([data-toolbar=left],[data-toolbar=right]) .actions :is(.close,.capture-trigger,summary) {
      background:transparent; border-color:transparent; color:var(--ink); }
    :is([data-toolbar=left],[data-toolbar=right]) .actions :is(.close,.capture-trigger,summary):hover {
      background:var(--hover); }
    :is([data-toolbar=left],[data-toolbar=right]) .actions .export[open] summary { background:var(--accent); color:var(--accent-ink); }
    :is([data-toolbar=left],[data-toolbar=right]) .preferences-toggle[aria-expanded=true] {
      background:var(--accent); color:var(--accent-ink); }
    :is([data-toolbar=left],[data-toolbar=right]) [data-rail-icon=image][aria-pressed=true] {
      background:var(--accent); color:var(--accent-ink); }
    :is([data-toolbar=left],[data-toolbar=right]) :is(.theme-picker,.layout-picker,.line-height-controls) {
      display:grid; justify-items:center; padding:.1rem; border:0; gap:.2rem; }
    :is([data-toolbar=left],[data-toolbar=right]) .theme-picker { gap:.55rem; padding:.3rem .15rem; }
    :is([data-toolbar=left],[data-toolbar=right]) .line-height-controls button { width:2.25rem; min-height:1.8rem; }
    :is([data-toolbar=left],[data-toolbar=right]) .actions { border-top:1px solid var(--border); padding-top:.3rem; }
    :is([data-toolbar=left],[data-toolbar=right]) .preferences-panel {
      position:absolute; z-index:3; inset-block:.5rem; inset-inline-start:calc(var(--rail-width) + .45rem);
      width:min(27rem,calc(100% - var(--rail-width) - .95rem)); display:block; pointer-events:none;
      visibility:hidden; transform:translateX(-.4rem); transition:opacity .18s ease, transform .22s ease, visibility .22s; }
    [data-toolbar=right] .preferences-panel { inset-inline-start:auto; inset-inline-end:calc(var(--rail-width) + .45rem); transform:translateX(.4rem); }
    :is([data-toolbar=left],[data-toolbar=right]) .preferences-panel[data-open] { pointer-events:auto; visibility:visible; transform:none; }
    :is([data-toolbar=left],[data-toolbar=right]) .preferences-clip { max-height:100%; overflow:auto;
      background:var(--surface); border:1px solid var(--border); border-radius:.85rem; box-shadow:0 .65rem 1.6rem #101d3030; }
    .preferences-panel-top { position:sticky; top:0; z-index:1; background:var(--surface); border-bottom:1px solid var(--border); }
    .preferences-panel-heading { display:flex; flex-wrap:wrap; align-items:center; gap:.4rem;
      padding:.55rem .85rem .2rem; font-weight:700; }
    .preferences-panel-heading button { margin-inline-start:auto; min-height:2rem; }
    .preferences-panel-heading .scope-switch { margin-inline-start:auto; }
    .preferences-panel-heading .scope-switch + button { margin-inline-start:0; }
    .preferences-clip:focus { outline:none; }
    .segmented { display:inline-flex; gap:2px; padding:2px; border:1px solid var(--border); border-radius:.55rem; background:var(--canvas); }
    .segmented button { min-height:1.75rem!important; padding:.1rem .65rem; border:0; border-radius:.4rem; background:transparent;
      font-size:.8rem!important; font-weight:550; color:var(--muted); }
    .segmented button[aria-pressed=true] { background:var(--accent); color:var(--accent-ink); font-weight:700; }
    :is([data-toolbar=left],[data-toolbar=right]) .export-menu { position:fixed; z-index:4;
      inset-block:var(--export-menu-top,.5rem) auto; inset-inline-start:calc(var(--rail-width) + .45rem);
      inset-inline-end:auto; max-width:calc(100vw - var(--rail-width) - 1rem);
      max-height:calc(100% - 1rem); overflow:auto; }
    [data-toolbar=right] .export-menu { inset-inline-start:auto; inset-inline-end:calc(var(--rail-width) + .45rem); }
    .toolbar { max-width:78rem; margin:auto; padding:.65rem clamp(.6rem, 3vw, 2rem);
      display:flex; flex-wrap:wrap; align-items:center; gap:.65rem 1rem; }
    .brand { display:inline-flex; align-items:center; gap:.55rem; margin-right:auto;
      font-size:1rem; font-weight:750; white-space:nowrap; }
    .brand-mark { display:grid; place-items:center; width:1.85rem; height:1.85rem; border-radius:.55rem;
      background:var(--brand-navy); color:var(--brand-white); box-shadow:inset 0 0 0 1px #76e2c14d; font-weight:800; }
    .brand-meta { font-size:.75rem; font-weight:500; color:var(--muted); }
    .controls,.actions { display:flex; flex-wrap:wrap; align-items:center; gap:.35rem; }
    button, input, select { font:inherit; }
    button, summary { box-sizing:border-box; border:1px solid transparent; border-radius:.5rem;
      background:transparent; color:var(--ink); cursor:pointer; padding:.4rem .65rem; line-height:1.4; }
    .toolbar button,.toolbar summary,.preferences button { font-size:.875rem; min-height:2.2rem; }
    .theme-picker { display:flex; align-items:center; gap:.35rem; padding-inline:.25rem; }
    .theme-picker .theme-swatch { flex:none; width:1.5rem; height:1.5rem; min-height:0; padding:0;
      border-radius:.6rem; border:1px solid var(--muted); background:var(--swatch); }
    .theme-swatch[data-theme=light] { --swatch:#fff; }
    .theme-swatch[data-theme=sepia] { --swatch:#f2e8d5; }
    .theme-swatch[data-theme=dark] { --swatch:var(--brand-navy); }
    .theme-picker .theme-swatch[aria-pressed=true] { outline:2px solid var(--focus); outline-offset:2px; }
    .theme-picker .theme-swatch:focus-visible { outline:2px dashed var(--focus); outline-offset:3px; }
    button:hover,summary:hover { background:var(--hover); }
    button[aria-pressed=true] { background:var(--hover); border-color:var(--border); }
    button:focus-visible, summary:focus-visible, input:focus-visible, select:focus-visible {
      outline:2px solid var(--focus); outline-offset:2px; }
    .close { border-color:var(--border); }
    .export { position:relative; }
    .export summary { list-style:none; background:var(--accent); color:var(--accent-ink); font-weight:700; border-color:var(--accent); }
    .export summary::-webkit-details-marker { display:none; }
    .export summary::after { content:'▾'; margin-inline-start:.45em; }
    .export[open] summary::after { content:'▴'; }
    .export-menu { position:absolute; inset-block-start:calc(100% + .45rem); inset-inline-end:0;
      display:grid; width:min(12rem,calc(100vw - 2rem)); padding:.35rem; box-sizing:border-box;
      background:var(--surface); border:1px solid var(--border); border-radius:.65rem; box-shadow:0 .65rem 1.6rem #101d3030; }
    .export-menu button { text-align:start; }
    /* Status messages float as a toast so they never change the toolbar height; reader.js clears them. */
    .status { position:fixed; z-index:6; left:50%; bottom:1.25rem; transform:translateX(-50%);
      max-width:min(32rem,calc(100% - 2rem)); box-sizing:border-box; padding:.55rem .95rem; border-radius:.65rem;
      background:var(--ink); color:var(--surface); font-size:.85rem; line-height:1.4; text-align:center;
      box-shadow:0 .5rem 1.4rem #101d3040; pointer-events:none; }
    .status:empty { display:none; }
    /* One height for every button on the right of a horizontal toolbar, whether <button> or <summary>. */
    :is([data-toolbar=top],[data-toolbar=bottom]) :is(.actions > button,.actions summary,.preferences-toggle) {
      display:inline-flex; align-items:center; box-sizing:border-box; height:2.25rem; min-height:0; padding-block:0; }
    .preferences { display:flex; flex-direction:column; padding:0 .85rem .5rem; }
    .pref-section { display:grid; gap:.55rem; padding:.8rem 0; border-bottom:1px solid var(--border); }
    .pref-section-head { display:flex; align-items:center; justify-content:space-between; gap:.5rem; }
    .pref-title { margin:0; font-size:.9rem; font-weight:700; }
    .pref-block { display:grid; gap:.5rem; }
    .pref-row { display:grid; grid-template-columns:2.5rem minmax(0,1fr); align-items:center; gap:.6rem; }
    .pref-label { color:var(--muted); font-size:.82rem; }
    .pref-note { margin:0; color:var(--muted); font-size:.78rem; overflow-wrap:anywhere; }
    .pref-note:empty { display:none; }
    .pref-primary { background:var(--accent); color:var(--accent-ink); font-weight:700; border-color:transparent; }
    .pref-primary:hover { filter:brightness(.95); }
    .pref-link { min-height:0!important; padding:.15rem .2rem; border:0; background:none; color:var(--focus);
      font-size:.8rem!important; text-decoration:underline; text-underline-offset:.15em; }
    .pref-reset { justify-self:end; }
    .preferences button:disabled { opacity:.45; cursor:default; }
    .stepper { display:inline-flex; align-items:center; gap:.3rem; }
    .stepper button { min-width:2rem; padding:.15rem .4rem; border-color:var(--border); }
    .stepper input { width:4.6em; text-align:center; }
    .preset-row { display:flex; align-items:center; gap:.45rem; }
    .preset-row button { flex:none; white-space:nowrap; }
    .preset-row select { flex:1 1 auto; width:auto; min-width:0; }
    .preset-actions { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:.45rem; }
    .pref-secondary { border-color:var(--border); background:var(--canvas); font-weight:600; white-space:nowrap; }
    .pref-secondary[aria-expanded=true] { background:var(--hover); }
    .preset-save { display:flex; gap:.45rem; }
    .preset-save input { flex:1 1 auto; width:auto; min-width:0; }
    .preset-save button { flex:none; }
    .pref-more summary { width:fit-content; cursor:pointer; font-size:.82rem; }
    .pref-more { display:grid; gap:.55rem; padding:.7rem 0 .2rem; }
    .pref-more[open] summary { margin-bottom:.55rem; }
    .pref-more summary { color:var(--muted); font-weight:650; }
    .preferences-panel { opacity:0; }
    .preferences-panel[data-open] { opacity:1; }
    .preferences-clip { min-height:0; overflow:hidden; }
    :is([data-toolbar=top],[data-toolbar=bottom]) .preferences-panel {
      position:absolute; z-index:3; left:var(--preferences-left,.5rem); right:auto;
      top:var(--preferences-edge,3.5rem); width:min(28rem,calc(100% - 1rem));
      pointer-events:none; visibility:hidden; transform:translateY(-.3rem);
      transition:opacity .18s ease, transform .2s ease, visibility .2s; }
    [data-toolbar=bottom] .preferences-panel {
      top:auto; bottom:var(--preferences-edge,3.5rem); transform:translateY(.3rem); }
    :is([data-toolbar=top],[data-toolbar=bottom]) .preferences-panel[data-open] {
      pointer-events:auto; visibility:visible; transform:none; }
    :is([data-toolbar=top],[data-toolbar=bottom]) .preferences-clip {
      max-height:var(--preferences-available,calc(100dvh - 5rem)); overflow:auto;
      background:var(--surface); border:1px solid var(--border); border-radius:.85rem;
      box-shadow:0 .65rem 1.6rem #101d3030; }

    .preferences-toggle { display:inline-flex; align-items:center; gap:.5em; }
    .preferences-toggle[aria-expanded=true] { background:var(--hover); border-color:var(--border); }
    .preferences-toggle::after { content:''; width:.38em; height:.38em; border:solid currentColor;
      border-width:0 1.5px 1.5px 0; transform:translateY(-.1em) rotate(45deg);
      transition:transform .22s ease; }
    .preferences-toggle[aria-expanded=true]::after { transform:translateY(.1em) rotate(225deg); }
    @media (prefers-reduced-motion:reduce) {
      dialog .preferences-panel,dialog .preferences-toggle::after { transition:none!important; }
    }
    .layout-picker { display:inline-flex; flex:none; padding:.15rem; gap:.1rem;
      border:1px solid var(--border); border-radius:.6rem; }
    .layout-picker button { white-space:nowrap; min-height:1.9rem; padding:.25rem .45rem; }
    .layout-picker button[aria-pressed=true] { background:var(--accent); color:var(--accent-ink); }
    .line-height-controls { display:inline-flex; gap:.15rem; }
    .line-height-controls button { display:grid; place-items:center; width:2.15rem; padding:.35rem; }
    .line-height-controls svg { width:1.15rem; height:1.15rem; }
    main { box-sizing:content-box; max-width:var(--reader-width,75ch);
      margin:clamp(1rem, 4vw, 3rem) auto; padding:clamp(1rem, 4vw, 3rem);
      background:var(--surface); border:1px solid var(--border); border-radius:1rem; overflow-wrap:anywhere;
      user-select:text; }
    main ::selection { background:var(--accent); color:var(--accent-ink); }
    main h1 { --text-scale:1.8; margin:0 0 .55rem; font-weight:760; }
    article h2 { --text-scale:1.35; margin:1.65em 0 .55em; }
    article h3, article h4, article h5, article h6 { --text-scale:1.15; margin:1.35em 0 .5em; }
    main h1[data-lang], article :is(h1,h2,h3,h4,h5,h6)[data-lang] { line-height:1.3; }
    article :is(h1,h2,h3,h4,h5,h6) :is(.zh,.en),
    main h1 :is(.zh,.en) { line-height:1.3; }
    .lead { margin:.55rem 0 .8rem; color:var(--muted); }
    article p { margin:.85em 0; }
    article .compact-row + .compact-row { margin-block-start:0; }
    article .compact-row:has(+ .compact-row) { margin-block-end:0; }
    article blockquote { margin:1.5em 0; padding:.2em .9em;
      border-inline-start:3px solid var(--focus); }
    article figure { margin:1.4em 0; }
    article figcaption { --text-scale:.84; margin:.3rem 0 0; color:var(--muted); }
    .home-list figure { margin:0; padding:.7em 0; border-bottom:1px solid var(--border); }
    .home-list figure img { display:block; max-height:15rem; object-fit:contain; }
    .home-list figcaption { --text-scale:1; margin:0; }
    .home-list figure:has(img:not([hidden])) figcaption { margin-top:.4rem; }
    .table-scroll { max-width:100%; overflow-x:auto; margin:1.3em 0; }
    .reader-content:focus { outline:none; }
    .table-scroll:focus-visible { outline:2px solid var(--focus); outline-offset:2px; }
    article table { width:100%; border-collapse:collapse; }
    article :is(th,td) { border:1px solid var(--border); padding:.55em .65em; vertical-align:top; }
    article th { background:var(--hover); text-align:start; }
    article caption { padding:.4em 0; color:var(--muted); text-align:start; }
    main > small { display:block; color:var(--muted); margin-bottom:1.8rem; }
    main a { color:var(--focus); }
    main img { max-width:100%; height:auto; }
    main pre { white-space:pre-wrap; }
    .zh,.en { font-family:var(--font); font-size:calc(var(--size) * var(--text-scale,1)); letter-spacing:var(--spacing); }
    .zh { --font:var(--zh-font); --size:var(--zh-size); --spacing:var(--zh-spacing); }
    .en { --font:var(--en-font); --size:var(--en-size); --spacing:var(--en-spacing); }
    [data-lang=zh] { line-height:var(--zh-height); }
    [data-lang=en] { line-height:var(--en-height); }
    [data-lang=mixed] { line-height:max(var(--zh-height),var(--en-height)); }
    .preferences input, .preferences select { box-sizing:border-box; border:1px solid var(--border); border-radius:.4rem;
      background:var(--canvas); color:var(--ink); padding:.3rem .45rem; font:inherit; font-size:.85rem; }
    .preferences select { width:100%; }
    .size-control { display:flex; align-items:center; gap:.35rem; min-width:0; }
    .size-control button { min-width:2rem; border-color:var(--border); padding:.15rem .4rem; }
    .size-control button:disabled { opacity:.45; cursor:default; }
    .size-control input[type=range] { flex:1 1 auto; width:auto; min-width:4rem; padding:0; border:0; background:none; accent-color:var(--brand-mint); }
    .size-control output { min-width:3.2em; text-align:end; font-size:.85rem; font-variant-numeric:tabular-nums; }
    @media (max-width:680px) {
      .brand-meta { display:none; }
      .controls { order:3; flex-basis:100%; }
      .status { order:4; }
      main { margin-inline:.5rem; }
      .preferences { max-height:42vh; overflow:auto; }
    }
    [hidden] { display:none!important; }
`;
