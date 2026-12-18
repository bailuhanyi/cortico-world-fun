import { elIn } from '../dom.js';

export const SHARED_CSS = `
.fun-ui {
  color-scheme: var(--color-scheme, light dark);
  --fun-ui-surface: var(--surface, light-dark(#fbfbfb, #242628));
  --fun-ui-foreground: var(--foreground, light-dark(#1b1a1e, #eeeeef));
  --fun-ui-muted: var(--muted-foreground, light-dark(#5c5c60, #b2b2b8));
  --fun-ui-border: var(--border, light-dark(#e3e4e3, #45474a));
  --fun-ui-accent: var(--accent, light-dark(#006e4c, #62d4a3));
  --fun-ui-accent-foreground: var(--accent-foreground, light-dark(#fff, #102b20));
  --fun-ui-radius: var(--radius-sm, 6px);
  --fun-ui-font: var(--sans, -apple-system, "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif);
  --fun-ui-soft: color-mix(in srgb, var(--fun-ui-surface) 92%, var(--fun-ui-foreground));
  --fun-ui-warm: color-mix(in srgb, #a45d1b 45%, var(--fun-ui-foreground));
  --fun-ui-open: color-mix(in srgb, var(--fun-ui-accent) 68%, var(--fun-ui-foreground));
  --fun-ui-danger: var(--destructive, light-dark(#b3261e, #ffb4ab));
  font: 13px/1.6 var(--fun-ui-font);
  color: var(--fun-ui-foreground);
  overflow-wrap: anywhere;
}
.fun-ui, .fun-ui :where(*) { box-sizing: border-box; }
.fun-ui[hidden], .fun-ui [hidden] { display: none !important; }
.fun-ui .fun-ui-title { margin: 0; font-size: 15px; line-height: 1.4; font-weight: 600; }
.fun-ui .fun-ui-subtitle, .fun-ui .fun-ui-description { margin: 4px 0 0; color: var(--fun-ui-muted); }
.fun-ui-muted { color: var(--fun-ui-muted); }
.fun-ui .fun-ui-button {
  display: inline-flex; align-items: center; justify-content: center; gap: 6px;
  padding: 5px 9px; border: 1px solid var(--fun-ui-border); border-radius: var(--fun-ui-radius);
  background: var(--fun-ui-surface); color: var(--fun-ui-foreground); font: inherit; cursor: pointer;
}
.fun-ui .fun-ui-button-primary { background: var(--fun-ui-accent); border-color: var(--fun-ui-accent); color: var(--fun-ui-accent-foreground); font-weight: 600; }
.fun-ui .fun-ui-button-secondary { background: var(--fun-ui-soft); }
.fun-ui .fun-ui-button-ghost { background: transparent; border-color: transparent; }
.fun-ui .fun-ui-button-danger { background: color-mix(in srgb, var(--fun-ui-danger) 10%, var(--fun-ui-surface)); border-color: var(--fun-ui-danger); color: var(--fun-ui-danger); }
.fun-ui .fun-ui-button:hover:not(:disabled) { border-color: var(--fun-ui-accent); filter: brightness(1.06); }
.fun-ui .fun-ui-button:focus-visible { outline: 2px solid var(--fun-ui-accent); outline-offset: 2px; }
.fun-ui .fun-ui-button:disabled { opacity: .55; cursor: default; filter: none; }
.fun-ui-card { min-width: 0; padding: 14px; border: 1px solid var(--fun-ui-border); border-radius: var(--fun-ui-radius); background: var(--fun-ui-surface); }
.fun-ui-card-header { display: flex; align-items: start; justify-content: space-between; gap: 10px; }
.fun-ui-card-heading { min-width: 0; }
.fun-ui-card-header + .fun-ui-card-body, .fun-ui-card-actions { margin-top: 10px; }
.fun-ui-action-bar { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.fun-ui-tone-neutral { --fun-ui-tone: var(--fun-ui-muted); }
.fun-ui-tone-accent { --fun-ui-tone: var(--fun-ui-accent); }
.fun-ui-tone-warm { --fun-ui-tone: var(--fun-ui-warm); }
.fun-ui-tone-open { --fun-ui-tone: var(--fun-ui-open); }
.fun-ui-tone-danger { --fun-ui-tone: var(--fun-ui-danger); }
.fun-ui-badge, .fun-ui-chip {
  display: inline-flex; align-items: center; gap: 4px; max-width: 100%; padding: 2px 8px;
  border: 1px solid color-mix(in srgb, var(--fun-ui-tone, var(--fun-ui-muted)) 35%, var(--fun-ui-border));
  border-radius: var(--fun-ui-radius); font-size: 12px;
  background: color-mix(in srgb, var(--fun-ui-tone, var(--fun-ui-muted)) 8%, var(--fun-ui-surface));
  color: var(--fun-ui-tone, var(--fun-ui-muted));
}
.fun-ui-chip { border-radius: 999px; }
.fun-ui-empty-state { padding: 22px 12px; text-align: center; border: 1px dashed var(--fun-ui-border); border-radius: var(--fun-ui-radius); background: var(--fun-ui-surface); }
.fun-ui-empty-icon { margin-bottom: 8px; font-size: 22px; }
.fun-ui-empty-state > .fun-ui-button { margin-top: 12px; }
.fun-ui-banner, .fun-ui-toast {
  padding: 9px 12px; border: 1px solid var(--fun-ui-border); border-left: 3px solid var(--fun-ui-tone, var(--fun-ui-accent));
  border-radius: var(--fun-ui-radius); background: var(--fun-ui-soft); color: var(--fun-ui-foreground);
}
`;

export const JOURNAL_CSS = `
.fun-ui .fj-logo { display:inline-flex; flex:none; color:var(--fun-ui-open) }
.fun-ui .fj-logo svg { width:34px; height:30px }
.fun-ui .fj-art {
  --fj-sky:light-dark(#c1e3db,#385c68); --fj-river:light-dark(#8dd2be,#317779);
  --fj-stone:light-dark(#d7c391,#928268); --fj-sand:light-dark(#f5d99e,#755644);
  display:block; flex:none; overflow:hidden; color:var(--fun-ui-open);
  background:color-mix(in srgb,var(--fun-ui-accent) 10%,var(--fun-ui-surface));
}
.fun-ui .fj-art svg { display:block; width:100%; height:100% }
.fun-ui .fj-cover {
  --fj-tint:color-mix(in srgb,var(--fun-ui-accent) 12%,var(--fun-ui-surface));
  position:relative; isolation:isolate; display:grid; grid-template-columns:minmax(0,1fr); align-content:center; overflow:hidden;
  background:var(--fj-tint); border-radius:16px; color:var(--fun-ui-foreground); min-height:156px;
}
.fun-ui .fj-cover:has(>.fj-museum) { --fj-tint:color-mix(in srgb,#e1a13e 16%,var(--fun-ui-surface)) }
.fun-ui .fj-cover>.fj-art { position:absolute; inset:0 0 0 auto; width:54%; z-index:-2 }
.fun-ui .fj-cover>.fj-bridge { width:65% }
.fun-ui .fj-cover>.fj-venue { width:43%; padding-right:2%; background:none }
.fun-ui .fj-cover:before {
  content:''; pointer-events:none; position:absolute; inset:0; z-index:-1;
  background:linear-gradient(90deg,var(--fj-tint) 46%,color-mix(in srgb,var(--fj-tint) 94%,transparent) 54%,transparent 76%);
}
.fun-ui .fj-cover>.fj-copy {
  display:flex; flex-direction:column; align-items:flex-start; gap:6px; min-width:0;
  width:57%; padding:16px 0 16px clamp(14px,3cqi,24px); overflow-wrap:anywhere;
}
.fun-ui .fj-copy :is(h2,h3) { margin:0; color:inherit; font:650 clamp(20px,3.8cqi,26px)/1.38 var(--fun-ui-font) }
.fun-ui .fj-copy :is(p,small,.fj-meta) { margin:0; font-size:14px; line-height:1.55; color:inherit }
.fun-ui .fj-copy :is(small,.fj-meta) { color:var(--fun-ui-open); font-weight:600 }
.fun-ui .fj-cover .fun-ui-button { min-height:40px; margin-top:5px; padding:7px 13px; font-size:15px; border-radius:9px }
.fun-ui .fj-fold { min-width:0; margin:8px 0 }
.fun-ui .fj-fold>summary { width:fit-content; max-width:100%; cursor:pointer; color:var(--fun-ui-open); font-size:14px; padding:8px 0; font-weight:550 }
.fun-ui .fj-fold>summary:focus-visible { outline:2px solid var(--fun-ui-accent); outline-offset:2px }
@container(max-width:420px){
  .fun-ui .fj-cover { min-height:140px }
  .fun-ui .fj-cover>.fj-copy { width:65%; padding:13px 0 13px 12px }
  .fun-ui .fj-cover:before { background:linear-gradient(90deg,var(--fj-tint) 46%,color-mix(in srgb,var(--fj-tint) 95%,transparent) 61%,transparent 81%) }
  .fun-ui .fj-cover>.fj-art:not(.fj-bridge) { width:43% }
  .fun-ui .fj-cover .fj-copy :is(small,.fj-meta) { font-size:13px }
  .fun-ui .fj-cover .fun-ui-button { padding-inline:10px }
}
`;

export function injectSharedStyles(root) {
  const existing = root.querySelector('style.fun-ui-style')
    ?? [...root.querySelectorAll('style')].find((node) => node.tagName?.toLowerCase() === 'style');
  if (existing) {
    if (!existing.textContent.includes(SHARED_CSS)) existing.textContent = SHARED_CSS + existing.textContent;
    return existing;
  }
  const style = elIn(root.ownerDocument, 'style', { class: 'fun-ui-style', text: SHARED_CSS });
  root.appendChild(style);
  return style;
}
