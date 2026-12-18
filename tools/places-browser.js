import './notebook-browser.js';
import { mountPlaces } from '../webui/places/webui.js';

const { daily, stories } = __PREVIEW_PLACES__;
const style = document.createElement('style');
style.textContent = `
body{max-width:960px;margin:auto;color:#243b38;font:14px/1.6 system-ui,"Microsoft YaHei",sans-serif;--accent:#397568;--surface:#fffefa;--foreground:#243b38;--border:#d5e0d8}
body>header{margin:0 4px 16px;display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap}
body>header small{color:#536961}
nav{display:flex;gap:6px}
nav button{font:inherit;font-weight:600;border:1px solid var(--border);border-radius:20px;background:var(--surface);color:var(--foreground);padding:7px 20px;cursor:pointer}
nav button[aria-pressed=true]{background:var(--accent);border-color:var(--accent);color:white}
#places .fpl-header .fpl-primary,#places .fpl-rail-group+.fpl-rail-group,#places .fpl-edit,#places .fpl-import,
#places .fpl-cover,#places .fpl-pane>.fpl-card>.fpl-row:last-child>:not(:last-child){display:none}
`;
document.head.appendChild(style);
mountPlaces({
  root: document.getElementById('places'),
  invoke(method, [payload]) {
    if (method === 'list') return payload?.view === 'storyPlaces' ? stories : daily;
    if (method === 'get') return { ok: true, place: daily.places.find(({ id }) => id === payload.id) };
    return { ok: false, error: '离线试玩只提供地点浏览。' };
  },
});
const tabs = document.querySelectorAll('nav button[aria-controls]');
for (const tab of tabs) {
  tab.addEventListener('click', () => {
    for (const item of tabs) {
      item.setAttribute('aria-pressed', String(item === tab));
      document.getElementById(item.getAttribute('aria-controls')).hidden = item !== tab;
    }
  });
}
