import { elIn } from '../dom.js';

export const SHARED_CSS = `
.fun-ui {
  color-scheme: var(--color-scheme, light dark);
  --fun-ui-surface: var(--surface, light-dark(#fbfbfb, #242628));
  --fun-ui-foreground: var(--foreground, light-dark(#1b1a1e, #eeeeef));
  --fun-ui-muted: var(--muted-foreground, light-dark(#5c5c60, #b2b2b8));
  --fun-ui-border: var(--border, light-dark(#e3e4e3, #45474a));
  --fun-ui-accent: var(--accent, light-dark(#00865b, #62d4a3));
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
