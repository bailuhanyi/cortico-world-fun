import { mountStories } from './stories.js';
import { mountFishStory } from './story-mount.js';
import { roomBackupControl } from './room-backup.js';
import { mountPlaces as mountLocations } from './places/webui.js';
import { el, errorCard, feedback, heading } from './dom.js';
import { JOURNAL_CSS, SHARED_CSS, injectSharedStyles } from './shared/styles.js';
import { journalLogo, postcardArt } from './shared/postcards.js';
import { createCard, createBadge, createEmptyState, createBanner } from './shared/components.js';
export { createCard, createBadge, createEmptyState, createActionBar, createBanner } from './shared/components.js';
/**
 * 从0开始的肥鱼大冒险面板的浏览器端（Coo WebUI 扩展面板）。
 *
 * 约定（照 feed-world 的做法，见宿主 client-panel）：
 *   · 默认导出 `{ panels: { <panelId>: { mount(ctx) } } }`
 *   · 只往 `ctx.root` 里写 DOM，不碰 document.body
 *   · 数据一律走 `ctx.invoke(method, args)`，**不读私有状态、不算时间**
 *   · 定时器只用 `ctx.interval` / `ctx.timeout`（宿主会在面板关掉时 dispose）
 *
 * 样式：注入一个 <style> 到 ctx.root 里。宿主可能是普通 DOM 也可能是 shadow root，
 * 光靠外部 css 在 shadow root 里吃不到；注入 <style> 两边都成立。
 * 颜色走宿主主题的自定义属性（--surface/--foreground/--border/--accent…），
 * 自定义属性会继承进 shadow root，所以明暗两套主题都不用自己写。
 *
 * 三个宿主面板共用单文件入口。outing 管理地点和出游，story 管理故事游玩与创作，
 * journal 展示行程与收藏，并提供旧房间的只读备份。
 */

import { venueArtwork, souvenirArtwork, souvenirCategory } from './artwork.js';

const CSS = `
.fun{
  --f-line:var(--fun-ui-border);--f-ink:var(--fun-ui-foreground);--f-dim:var(--fun-ui-muted);
  --f-card:var(--fun-ui-surface);--f-soft:var(--fun-ui-soft);--f-accent:var(--fun-ui-accent);
  --f-warm:#e0862f;--f-mint:#00a870;--f-link:color-mix(in srgb,var(--f-accent) 58%,var(--f-ink));
  --f-status-open:var(--fun-ui-open);--f-status-out:var(--fun-ui-warm);
  font:13px/1.6 var(--fun-ui-font);color:var(--f-ink);padding:4px 2px 24px
}
.fun *{box-sizing:border-box}
.fun-panel-tabs{display:flex;align-items:center;gap:8px;border-bottom:1px solid var(--fun-ui-border);margin:0 0 22px;padding:8px 2px;overflow-x:auto;scrollbar-width:thin}
 .fun-panel-tabs button{flex:0 0 auto;min-height:38px;padding:6px 13px;border:0;border-bottom:3px solid transparent;border-radius:0;background:transparent;color:var(--fun-ui-muted);font:600 14px/1.4 var(--fun-ui-font);cursor:pointer;white-space:nowrap}
 .fun-panel-tabs button:hover{color:var(--fun-ui-foreground);background:color-mix(in srgb,var(--fun-ui-accent) 8%,transparent)}
 .fun-panel-tabs button[aria-selected="true"]{color:var(--fun-ui-foreground);border-bottom-color:var(--fun-ui-accent);background:color-mix(in srgb,var(--fun-ui-accent) 10%,transparent);font-weight:700}
 .fun-panel-tabs button:focus-visible{outline:2px solid var(--fun-ui-accent);outline-offset:-2px}
.fun-onboarding{margin:6px 0 22px;border:1px solid var(--fun-ui-border);border-radius:12px;background:var(--fun-ui-surface)}
.fun-onboarding>summary{padding:12px 16px;cursor:pointer;font-weight:650}
.fun-onboarding>summary:focus-visible{outline:2px solid var(--fun-ui-accent);outline-offset:2px}
.fun-onboarding .fun-ui-card{border:0;background:transparent;padding:0 16px 16px}
.fun-onboarding a{text-decoration:none;min-height:36px}
.fun-onboarding .fun-ui-card-actions{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.fun-outing-controls{display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin-top:16px;padding-top:14px;border-top:1px solid var(--f-line)}
.fun-outing-controls .fun-bar{flex:1 1 360px;margin:0}
.fun-outing-controls select{flex:1;min-width:120px;width:auto}
.fun-live,.fun-outing-result{overflow-wrap:anywhere}
.fun-outing-result{white-space:pre-line}
.fun-step{display:grid;gap:10px;grid-template-columns:minmax(0,1fr);padding-top:12px;margin-top:12px;border-top:1px solid var(--f-line)}
.fun-step-options{display:flex;gap:7px;flex-wrap:wrap}
.fun .fun-collect{display:flex;align-items:center;flex-wrap:wrap;gap:8px;margin-top:12px}
.fun .fun-collect-open{color:var(--f-link);font-weight:600}
.fun-step button{max-width:100%;white-space:normal;overflow-wrap:anywhere}
.fun-step-options button[aria-pressed=true]{color:var(--f-link);border-color:var(--f-accent);background:color-mix(in srgb,var(--f-accent) 12%,var(--f-card));font-weight:650}
.fun-step-fields{display:grid;gap:10px;grid-template-columns:repeat(auto-fit,minmax(min(160px,100%),1fr))}
.fun-step label{display:grid;gap:4px;min-width:0}
.fun-step select,.fun-step input{min-width:0}
.fun-step .fun-primary{background:var(--f-link);color:var(--f-card);border-color:transparent}
.fun .fun-notify{position:relative;display:flex;align-items:center;gap:8px;min-height:34px;font-size:14px;cursor:pointer}
.fun .fun-notify input{position:absolute;inset:0;width:100%;height:100%;min-height:0;margin:0;padding:0;opacity:0;cursor:inherit}
.fun-notify-mark{display:grid;place-items:center;flex:none;width:18px;height:18px;border:1.5px solid var(--f-dim);border-radius:50%;pointer-events:none}
.fun-notify-state{color:var(--f-dim)}
.fun-notify input:checked + .fun-notify-mark{background:var(--f-status-open);border-color:var(--f-status-open)}
.fun-notify input:checked + .fun-notify-mark::after{content:"";width:5px;height:9px;border:solid var(--f-card);border-width:0 2px 2px 0;transform:translateY(-1px) rotate(45deg)}
.fun-notify input:checked ~ .fun-notify-state{color:var(--f-status-open);font-weight:600}
.fun-notify input:focus-visible + .fun-notify-mark{outline:2px solid var(--f-accent);outline-offset:3px}
.fun-notify:has(input:disabled){color:var(--f-dim);cursor:default}
.fun-live-summary{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}
.fun-live-summary h3{font-size:22px;line-height:1.4}
.fun-live .fun-progress{height:10px;margin:16px 0}
.fun-live .fun-ui-banner{margin-top:12px}
.fun-live .fun-ui-empty-state{background:transparent;border:0;padding:10px 0 18px}
.fun .fun-card-closed{opacity:1}
.fun .fun-card-state{padding:2px 8px;border-radius:999px;border:1px solid currentColor}
 .fun-bar{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-bottom:10px}
.fun input,.fun select,.fun button{font:inherit;color:var(--f-ink);background:var(--f-card);border:1px solid var(--f-line);border-radius:var(--radius-sm,6px);padding:5px 9px;outline:none}
.fun input:focus,.fun select:focus{border-color:var(--f-accent)}
.fun-search{flex:1;min-width:140px}
.fun button{cursor:pointer;transition:border-color .12s}
.fun button:hover{border-color:var(--f-accent)}
.fun-btn-primary{background:var(--f-accent);border-color:var(--f-accent);color:#fff;font-weight:600}
.fun-btn-primary:hover{filter:brightness(1.06)}
.fun-btn-primary[disabled]{opacity:.55;cursor:default;filter:none}
.fun-dim{color:var(--f-dim)}
.fun-sec{font-weight:600;margin:14px 0 7px;font-size:12px;letter-spacing:.04em;color:var(--f-dim);text-transform:none}
.fun-sec:first-child{margin-top:2px}

/* 正在逛的那一趟 */
.fun-draft{border:1px solid var(--f-line);border-left:3px solid var(--f-warm);border-radius:var(--radius-sm,6px);padding:12px 14px;margin-bottom:12px;background:var(--f-card)}
.fun-draft h3{margin:0 0 4px;font-size:15px;font-weight:600}
.fun-draft-actions{display:flex;gap:8px;flex-wrap:wrap;margin-top:10px}

.fun-live{border:1px solid var(--f-line);border-left:3px solid var(--f-accent);border-radius:var(--radius-sm,6px);padding:9px 12px;margin-bottom:12px;background:var(--f-card)}
.fun-live-idle{border-left-color:var(--f-line)}
.fun-live h3{margin:0 0 3px;font-size:14px;font-weight:600}
.fun-live .fun-meta{font-size:14px;color:color-mix(in srgb,var(--f-dim) 75%,var(--f-ink));margin-bottom:6px}
.fun-chips{display:flex;gap:6px;flex-wrap:wrap;margin-top:6px}
.fun-chip{font-size:12px;padding:2px 8px;border-radius:999px;border:1px solid var(--f-line);background:var(--f-soft);color:var(--f-dim)}
.fun-chip-on{color:var(--f-ink);border-color:var(--f-accent);background:color-mix(in srgb,var(--f-accent) 14%,transparent)}
.fun-chip-ate{color:var(--f-ink);border-color:var(--f-warm);background:color-mix(in srgb,var(--f-warm) 14%,transparent)}
.fun-chip-phase{color:var(--f-ink);border-color:var(--f-accent);background:color-mix(in srgb,var(--f-accent) 10%,transparent);font-size:11px}
.fun-phases{display:flex;gap:6px;flex-wrap:wrap;margin-top:2px}
.fun-detail-desc{font-size:12.5px;line-height:1.65;margin:0 0 7px}
.fun-hint{font-size:11.5px;color:var(--f-dim);margin:0 0 9px;line-height:1.55}
.fun-form{border:1px solid var(--f-accent);border-radius:var(--radius-sm,6px);padding:12px 13px;margin-bottom:12px;background:var(--f-soft)}
.fun-form-title{font-weight:600;font-size:14px;margin-bottom:4px}
.fun-form-note{font-size:11.5px;color:var(--f-dim);line-height:1.55;margin-bottom:9px}
.fun-form-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(190px,1fr));gap:8px;margin-bottom:8px}
.fun-field{display:flex;flex-direction:column;gap:3px;margin-bottom:7px;min-width:0}
.fun-field-label{font-size:11.5px;color:var(--f-dim);font-weight:600}
.fun input,.fun select,.fun textarea{font:inherit;color:inherit;background:var(--f-card);border:1px solid var(--f-line);border-radius:var(--radius-sm,6px);padding:5px 9px;outline:none;width:100%}
.fun textarea{resize:vertical;line-height:1.5}
.fun input:focus,.fun select:focus,.fun textarea:focus{border-color:var(--f-accent)}
.fun-form-actions{display:flex;gap:8px;align-items:center;margin-top:9px;flex-wrap:wrap}
.fun-form-error{color:#d9534f;font-size:12px;margin-bottom:7px;min-height:1em}
.fun-danger{margin-left:auto;border-color:#d9534f;color:#d9534f}
.fun-detail-actions{display:flex;gap:6px;align-items:center}
.fun-detail-edit{font-size:11.5px;padding:2px 9px;cursor:pointer;background:transparent;border:1px solid var(--f-accent);border-radius:999px;color:var(--f-accent)}
.fun-detail-edit:hover{background:color-mix(in srgb,var(--f-accent) 10%,transparent)}
.fun-note{font-size:11.5px;color:var(--f-dim);margin-top:5px;line-height:1.5}
.fun-stale{color:var(--f-warm)}

/* 场所卡 */
.fun-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(232px,1fr));gap:9px;align-items:start}
.fun-cell{display:flex;flex-direction:column;gap:0;min-width:0}
/* 展开的那一格跨满整行：详情太窄会被挤成一条，读起来比原来更难受。 */
.fun-cell-open{grid-column:1/-1}
.fun-card{border:1px solid var(--f-line);border-radius:var(--radius-sm,6px);padding:9px 11px;background:var(--f-card);cursor:pointer;transition:border-color .12s,background .12s}
.fun-card:hover{border-color:var(--f-accent)}
.fun-card:focus-visible{outline:2px solid var(--f-accent);outline-offset:2px}
.fun-card-closed{opacity:.62}
.fun-card-open{border-left:3px solid var(--f-mint)}
.fun-card-soon{border-left:3px solid var(--f-warm)}
.fun-card-active{border-color:var(--f-accent);border-left-color:var(--f-accent);background:color-mix(in srgb,var(--f-accent) 7%,var(--f-card));border-bottom-left-radius:0;border-bottom-right-radius:0}
.fun-card-active .fun-card-desc{-webkit-line-clamp:2}
.fun-card-head{display:flex;justify-content:space-between;gap:8px;align-items:baseline}
.fun-card-name{font-weight:600;font-size:13.5px}
.fun-card-state{font-size:11.5px;color:var(--f-dim);white-space:nowrap;margin-left:auto}
.fun-card-state-open{color:var(--f-status-open)}
.fun-card-state-soon{color:var(--f-status-out)}
.fun-card-arrow{font-size:11px;color:var(--f-dim);width:11px;text-align:center;flex:none}
.fun-card-active .fun-card-arrow{color:var(--f-accent)}
.fun-card-desc{font-size:12px;color:var(--f-dim);margin-top:4px;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}
.fun-card-foot{display:flex;gap:6px;flex-wrap:wrap;margin-top:7px;font-size:11.5px;color:var(--f-dim)}

/* 详情：紧贴它那张卡、占满整行（不再跑到列表末尾） */
.fun-detail{border:1px solid var(--f-accent);border-top:none;border-radius:0 0 var(--radius-sm,6px) var(--radius-sm,6px);padding:10px 13px 11px;background:var(--f-card)}
.fun-detail-top{display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:5px}
.fun-detail h4{margin:0;font-size:14px}
.fun-detail-close{font-size:11.5px;padding:2px 8px;cursor:pointer;background:transparent;border:1px solid var(--f-line);border-radius:999px;color:var(--f-dim)}
.fun-detail-close:hover{border-color:var(--f-accent);color:var(--f-ink)}
.fun-detail p{margin:0 0 6px;font-size:12.5px}
.fun-detail-cols{display:grid;grid-template-columns:minmax(150px,1fr) minmax(150px,1.2fr);gap:14px;align-items:start}
.fun-detail-col{min-width:0}
.fun-detail-cols .fun-sec{margin-top:0}
@media (max-width:560px){.fun-detail-cols{grid-template-columns:1fr;gap:6px}}
.fun-list{margin:5px 0 0;padding-left:17px;font-size:12.5px}
.fun-list li{margin:2px 0}
.fun-scene{font-size:12px;padding:5px 9px;border-radius:var(--radius-sm,6px);background:var(--f-soft);border:1px solid var(--f-line);margin-top:8px}
.fun-scene b{font-weight:600}

/* 纪念册 */
.fun-trip{border:1px solid var(--f-line);border-radius:var(--radius-sm,6px);padding:9px 12px;margin-bottom:8px;background:var(--f-card)}
.fun-trip-head{display:flex;justify-content:space-between;gap:10px;align-items:baseline}
.fun-trip-name{font-weight:600}
.fun-trip-auto{font-size:10.5px;padding:1px 7px;border-radius:999px;color:#7a5a26;
  background:color-mix(in srgb,var(--f-warm,#e0862f) 16%,transparent);border:1px solid color-mix(in srgb,var(--f-warm,#e0862f) 40%,transparent)}
.fun-trip-when{font-size:11.5px;color:var(--f-dim);white-space:nowrap}
.fun-trip-sum{margin-top:3px;font-size:12.5px}
.fun-trip-extras{margin-top:5px;font-size:12px;color:var(--f-dim)}
.fun-trip-actions{display:flex;gap:8px;align-items:center;margin-top:7px}
 .fun-trip-actions{display:flex;gap:6px;align-items:center;margin-top:7px}
 .fun-trip-error{font-size:12px;color:#d9534f}
 .fun-toggle[aria-pressed="true"]{border-color:var(--f-accent);background:color-mix(in srgb,var(--f-accent) 12%,var(--f-card))}
.fun-stats{display:flex;gap:16px;flex-wrap:wrap;margin-bottom:12px;padding:9px 12px;border:1px solid var(--f-line);border-radius:var(--radius-sm,6px);background:var(--f-card)}
.fun-stat b{display:block;font-size:17px;font-weight:600;line-height:1.25}
.fun-stat span{font-size:11.5px;color:var(--f-dim)}
.fun-empty{padding:22px 12px;text-align:center;color:var(--f-dim);font-size:12.5px}
.fun-err{border:1px solid #d9534f;border-radius:var(--radius-sm,6px);padding:10px 12px;color:#a63d38;background:color-mix(in srgb,#d9534f 10%,transparent);font-size:12.5px}.fun-error-state{display:grid;place-items:center;min-height:220px;padding:20px}.fun-error-card{display:flex;align-items:center;justify-content:center;gap:10px;flex-wrap:wrap;width:min(100%,460px);text-align:center;color:var(--f-ink)}.fun-error-icon{font-size:18px}.fun-error-card button{font:inherit;padding:5px 12px;border:1px solid currentColor;border-radius:999px;background:var(--f-card);color:inherit;cursor:pointer}.fun-error-card button:focus-visible{outline:2px solid var(--f-accent);outline-offset:2px}.fun-feedback .fun-error-card[data-retained="true"]{margin:0;padding:6px 10px;border:0;background:transparent;font-size:11.5px}
/* 轻手账：跟随宿主主题，只用少量色彩区分内容层次。 */
.fun{font-size:14px;line-height:1.65;padding:8px 4px 24px;--f-round:12px}
.fun button,.fun input,.fun select{min-height:34px}
.fun button:focus-visible,.fun input:focus-visible,.fun select:focus-visible,.fun textarea:focus-visible,.fun summary:focus-visible{outline:2px solid var(--f-accent);outline-offset:3px}
.fun button:disabled{cursor:default;opacity:.6}
.fun .fun-btn-primary,.fun .fun-ui-button-primary{background:var(--f-accent);border-color:var(--f-accent);color:var(--fun-ui-accent-foreground);font-weight:600}
.fun-heading{margin-bottom:16px;padding:4px 0 12px;border-bottom:1px solid var(--f-line)}
.fun-heading h2{font-size:20px;line-height:1.4;margin:0 0 4px;letter-spacing:.03em}
.fun-heading p{margin:0;color:var(--f-dim);font-size:12.5px}
.fun-kicker{margin:0 0 6px!important;font-size:11px!important;letter-spacing:.14em;color:var(--f-dim)}
.fun-heading-lead{font-size:12.5px!important;line-height:1.8}
.fun-live,.fun-trip,.fun-stats,.fun-form{border-radius:var(--f-round);padding:14px 16px}
.fun-live{margin-bottom:16px}
.fun-live h3{font-size:16px}
.fun-grid{grid-template-columns:repeat(auto-fill,minmax(min(232px,100%),1fr));gap:12px}
.fun-card{padding:14px;border-radius:var(--f-round);min-height:136px;background:linear-gradient(180deg,color-mix(in srgb,var(--f-accent) 4%,var(--f-card)),var(--f-card) 65%)}
.fun-card-name{font-size:15px}.fun-card-head{flex-wrap:wrap}.fun-card-desc{line-height:1.7;margin-top:8px}
.fun-detail{padding:16px;border-radius:0 0 var(--f-round) var(--f-round)}
.fun-card-active{border-bottom-left-radius:0;border-bottom-right-radius:0;background:color-mix(in srgb,var(--f-accent) 7%,var(--f-card))}
.fun-tabs,.fun-filters{display:flex;gap:7px;flex-wrap:wrap;margin:12px 0 16px}
.fun-tabs button,.fun-filters button{border-radius:999px;padding:5px 13px;background:transparent}
.fun-tabs button[aria-pressed="true"],.fun-filters button[aria-pressed="true"]{border-color:var(--f-accent);color:var(--f-ink);background:color-mix(in srgb,var(--f-accent) 12%,var(--f-card));font-weight:600}
.fun-stats{display:grid;grid-template-columns:repeat(auto-fit,minmax(96px,1fr));gap:14px 16px;background:var(--f-soft);border:none}.fun-stat b{font-size:21px}.fun-stat span{font-size:12px}
.fun-trip-head{flex-wrap:wrap}.fun-trip-name{font-size:14px}.fun-trip-when{white-space:normal}
.fun-date{margin:20px 0 10px;font-size:12px;color:var(--f-dim);font-weight:600;display:flex;align-items:center;gap:10px}
.fun-date:after{content:'';height:1px;background:var(--f-line);flex:1}
.fun-ticket{position:relative;border-left:3px solid color-mix(in srgb,var(--f-accent) 55%,var(--f-line));margin-bottom:12px}
.fun-trip-detail{border-top:1px dashed var(--f-line);margin-top:12px;padding-top:4px}
.fun-trip-detail .fun-sec{margin-top:10px}.fun-trip-detail p{margin:4px 0;font-size:13px;white-space:pre-wrap;overflow-wrap:anywhere}
.fun-postcard{margin:7px 0;padding:9px 12px;border-left:3px solid var(--f-warm);border-radius:8px;background:color-mix(in srgb,var(--f-warm) 10%,var(--f-card));font:italic 13px/1.7 Georgia,"Songti SC",serif;white-space:pre-wrap;overflow-wrap:anywhere}
.fun-global-progress{margin:0 0 14px;padding:12px 15px;border:1px solid var(--f-line);border-radius:var(--f-round);background:var(--f-soft)}.fun-global-progress .fun-progress{margin:8px 0 0}
.fun-prompt-actions{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin:10px 0}.fun-image-prompt{min-height:92px}.fun-prompt-status{margin:0}
.fun-visited-history{margin-top:14px}.fun-visited-history>summary{cursor:pointer;padding:8px 0;color:var(--f-dim)}
.fun-shelf-cabinet{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(180px,100%),1fr));gap:10px;margin-top:12px}
.fun-keepsake{border:1px solid var(--f-line);border-radius:10px;padding:12px;background:var(--f-soft);min-width:0}
.fun-keepsake>summary{cursor:pointer;line-height:1.7;overflow-wrap:anywhere}.fun-keepsake>summary strong{display:block;color:var(--f-ink);font-weight:600}
.fun-keepsake .fun-trip-sum{border-top:1px dashed var(--f-line);margin-top:9px;padding-top:9px}
.fun-progress{display:block;width:100%;height:7px;margin:10px 0;accent-color:var(--f-accent);border:0;border-radius:8px;overflow:hidden;background:var(--f-line)}
.fun-progress::-webkit-progress-bar{background:var(--f-line);border-radius:8px}.fun-progress::-webkit-progress-value{background:var(--f-accent);border-radius:8px}.fun-progress::-moz-progress-bar{background:var(--f-accent);border-radius:8px}
.fun-feedback:empty{display:none}.fun-feedback{margin:10px 0}.fun-feedback .fun-err{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap}
.fun-loading{padding:18px;color:var(--f-dim);font-size:13px}.fun-empty{border:1px dashed var(--f-line);border-radius:var(--f-round);margin:10px 0;background:var(--f-soft)}
@media(max-width:420px){.fun{padding-inline:0}.fun-live,.fun-trip,.fun-form{padding:12px}.fun-stats{gap:12px}.fun-detail-cols,.fun-form-grid{grid-template-columns:1fr}.fun-detail-top{flex-wrap:wrap}.fun-trip-actions{flex-wrap:wrap}}
.fun-art{display:block;color:color-mix(in srgb,var(--f-ink) 64%,var(--f-card));background:color-mix(in srgb,var(--f-accent) 5%,var(--f-card));border-radius:8px;margin-bottom:10px;overflow:hidden;pointer-events:none}.fun-art svg{display:block;width:100%;height:116px}.fun-art-detail svg{height:160px}.fun-icon{display:inline-flex;vertical-align:middle;flex:none;width:22px;height:22px;color:var(--f-dim);margin-right:5px}.fun-icon svg{width:100%;height:100%}.fun-keepsake>summary .fun-icon{width:32px;height:32px;margin-bottom:5px}.fun-recommendations{margin:18px 0 20px}.fun-recommendations h3{font-size:16px;margin:0 0 3px}.fun-recommend-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(218px,100%),1fr));gap:12px;margin-top:10px}.fun-recommend-card{padding:13px;border:1px solid var(--f-line);border-radius:var(--f-round);background:var(--f-card);cursor:pointer;transition:border-color .15s,background .15s}.fun-recommend-card:hover{border-color:var(--f-accent)}.fun-recommend-card:focus-visible{outline:2px solid var(--f-accent);outline-offset:3px}.fun-recommend-name{font-weight:650;font-size:15px}.fun-recommend-reason{margin-top:7px;color:var(--f-dim);font-size:12px}.fun-management{margin:16px 0;color:var(--f-dim);font-size:12px}.fun-management>summary{cursor:pointer;padding:6px 0}.fun-management .fun-bar{margin-top:8px}.fun-detail-actions{flex-wrap:wrap}.fun-detail-edit{border-color:var(--f-line);color:var(--f-dim)}.fun-album-filters{display:grid;grid-template-columns:minmax(160px,2fr) minmax(130px,1fr) minmax(130px,1fr);gap:8px;margin:14px 0}.fun-link{background:transparent!important;color:var(--f-link)!important;font-size:12px!important;min-height:30px!important}.fun-inspector{margin-top:10px;padding:12px;border:1px solid var(--f-line);border-radius:10px;background:var(--f-soft)}.fun-inspector h4{margin:0 0 4px}.fun-inline-status{font-size:12px;color:var(--f-dim);padding:8px 0}.fun-timeline{list-style:none;padding:0;margin:8px 0}.fun-timeline-block{border-left:2px solid var(--f-line);padding:0 0 12px 13px;margin-left:4px}.fun-timeline-block:last-child{padding-bottom:2px}.fun-timeline-area{font-size:13px;font-weight:600;margin-bottom:5px}.fun-timeline-row{display:grid;grid-template-columns:minmax(78px,auto) 1fr;gap:10px;font-size:12.5px;margin:5px 0;overflow-wrap:anywhere}.fun-timeline-time{color:var(--f-dim);font-size:11px;font-variant-numeric:tabular-nums}.fun-timeline-choice{border-left:2px solid color-mix(in srgb,var(--f-accent) 40%,var(--f-line));margin:5px 0 5px 10px;padding-left:8px}.fun-timeline-event{margin:6px 0}.fun-timeline-source{font-size:11px;color:var(--f-dim)}.fun-recommend-card,.fun-inspector,.fun-feedback,.fun-outing-result{animation:fun-appear .16s ease-out}@keyframes fun-appear{from{opacity:.4;transform:translateY(3px)}to{opacity:1;transform:translateY(0)}}.fun-trip-detail,.fun-detail,.fun-inspector{overflow-wrap:anywhere}.fun{--f-art-warm:color-mix(in srgb,#e9b97e 63%,var(--f-card));--f-art-mint:color-mix(in srgb,#79b7a6 62%,var(--f-card));--f-art-blue:color-mix(in srgb,#7cacc2 62%,var(--f-card));--f-art-pink:color-mix(in srgb,#ce91af 56%,var(--f-card))}@media(max-width:560px){.fun-album-filters{grid-template-columns:1fr}.fun-timeline-row{grid-template-columns:78px 1fr}.fun-art-detail svg{height:128px}}@media(prefers-reduced-motion:reduce){.fun *{transition:none!important;animation:none!important;scroll-behavior:auto!important}}



/* ─────────────────────────────────────────────────────────────
   旅行手账主题层（0.4.3）
   在既有类名之上统一配色、圆角、间距与层级；不改 DOM 契约。
   ───────────────────────────────────────────────────────────── */
.fun,.fpl,.sw{
  --f-paper:var(--fun-ui-surface,var(--surface,#fffef9));--f-paper-soft:color-mix(in srgb,var(--f-accent,#3d7462) 5%,var(--f-paper));
  --f-warm:#a17b4b;--f-round:14px;--f-round-sm:10px;
}
.fun-heading{border-bottom:1px solid var(--f-line);padding-bottom:14px;margin-bottom:20px}
.fun-heading h2{font-size:25px;letter-spacing:.04em;font-weight:650;line-height:1.3;margin:0 0 7px}
.fun-heading-row{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;margin:0 0 7px}
.fun-heading-row h2{margin:0}
.fun-heading p{font-size:12.5px;line-height:1.75}
.fun-tabs button,.fun-filters button{min-height:32px;font-size:12.5px;padding:6px 14px}
.fun-tabs button[aria-pressed="true"],.fun-filters button[aria-pressed="true"]{box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--f-accent) 35%,transparent)}
.fun-card{border-radius:var(--f-round);box-shadow:0 1px 0 color-mix(in srgb,var(--f-ink) 4%,transparent)}
.fun-card:focus-visible{outline:3px solid color-mix(in srgb,var(--f-accent) 55%,transparent);outline-offset:2px}
.fun-stats{border-radius:var(--f-round);background:var(--f-soft);padding:16px 20px}
.fun-stat{min-width:64px}
.fun-stat b{font:26px/1.3 Georgia,serif;font-weight:600;letter-spacing:.02em}
.fun-stat span{font-size:11.5px;letter-spacing:.02em}
.fun-ticket{border-left:3px solid color-mix(in srgb,var(--f-accent) 50%,var(--f-line));border-radius:var(--f-round);padding:16px 18px}
.fun-ticket .fun-trip-head{align-items:center}
.fun-trip-name{font-size:15px;letter-spacing:.02em}
.fun-trip-sum{font-size:13px;line-height:1.8;color:color-mix(in srgb,var(--f-ink) 88%,var(--f-dim))}
.fun-detail{border-radius:0 0 var(--f-round) var(--f-round);padding:18px;border-top:0}
.fun-detail h4{font-size:15.5px;letter-spacing:.02em}
.fun-detail .fun-sec{margin-top:12px;font-size:11px;letter-spacing:.12em;text-transform:uppercase}
.fun .fun-live{border-left:3px solid var(--f-accent);border-radius:var(--f-round);padding:16px 18px;font-size:15px;background:var(--f-card);color:var(--f-ink)}
.fun-live .fun-ui-badge{font-size:13px}
.fun-live :is(button,select,input:not([type=checkbox])){min-height:38px;border-color:color-mix(in srgb,var(--f-ink) 30%,var(--f-line))}
.fun .fun-live :is(button,select,input:not([type=checkbox])):disabled{opacity:1;color:var(--f-dim);-webkit-text-fill-color:currentColor;background:var(--f-soft);border-color:var(--f-line);cursor:default}
.fun .fun-live-idle{border-left-color:var(--f-line)}
/* 纪念品架：展示柜网格（跨地点一格一件）与进度卡片 */
.fun-shelf-cabinet{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(198px,100%),1fr));gap:14px;margin-top:12px}
.fun-shelf-cabinet .fun-keepsake{border-radius:var(--f-round);padding:0;background:var(--f-paper);overflow:hidden;transition:border-color .15s,background .15s}
.fun-shelf-cabinet .fun-keepsake:hover,.fun-shelf-cabinet .fun-keepsake[open]{border-color:color-mix(in srgb,var(--f-accent) 45%,var(--f-line))}
.fun-shelf-cabinet .fun-keepsake>summary{display:grid;grid-template-columns:minmax(0,1fr);justify-items:center;gap:3px;padding:18px 14px 14px;text-align:center;border-bottom:1px solid transparent}
.fun-shelf-cabinet .fun-keepsake[open]>summary{border-bottom-color:var(--f-line)}
.fun-shelf-cabinet .fun-keepsake>summary .fun-icon{width:46px;height:46px;margin:0 0 7px;color:var(--f-warm)}
.fun-shelf-cabinet .fun-keepsake>summary strong{font-size:14px;letter-spacing:.02em}
.fun-keepsake-place{font-size:10.5px;color:var(--f-dim);line-height:1.55;overflow-wrap:anywhere}
.fun-keepsake-count{width:100%;margin-top:7px;padding-top:8px;border-top:1px dashed var(--f-line);font-size:10.5px;color:var(--f-dim)}
.fun-shelf-cabinet .fun-keepsake>.fun-note,.fun-shelf-cabinet .fun-keepsake>.fun-trip-sum{padding:0 14px}
.fun-shelf-cabinet .fun-keepsake>.fun-note{padding-top:12px}
.fun-shelf-cabinet .fun-keepsake>.fun-trip-sum:last-child{padding-bottom:14px}
.fun-shelf-places{margin-top:14px}
.fun-sec-row{display:flex;justify-content:space-between;align-items:baseline;gap:12px;flex-wrap:wrap;margin:20px 0 4px}
.fun-sec-row .fun-sec{margin:0}
.fun-sec-row .fun-note{margin:0;font-size:11.5px}
.fun-progress-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(320px,100%),1fr));gap:14px;margin-top:12px}
.fun-progress-card{margin-bottom:0}
.fun-progress-card .fun-trip-sum{margin-top:8px}
.fun-empty{border-radius:var(--f-round);padding:34px 16px}
.fun-form{border-radius:var(--f-round);border-width:1px}
.fun-form-title{font-size:15px;letter-spacing:.03em}
.fun-field-label{font-size:11.5px;letter-spacing:.04em}
.fun input,.fun select,.fun textarea{border-radius:9px}
.fun-chip{border-radius:6px;letter-spacing:.02em}
.fun-recommend-card{box-shadow:0 1px 0 color-mix(in srgb,var(--f-ink) 4%,transparent)}
.fun-art-detail svg{height:180px}
.fun-ticket-main{min-width:0;overflow-wrap:anywhere}
.fun-book-main{min-width:0}
@media(max-width:640px){
  .fun-album-filters{grid-template-columns:minmax(0,1fr) minmax(0,1fr)}
  .fun-album-filters .fun-book-search{grid-column:1/-1}
  /* 统计改三列：五条数在一块里排整齐，不用挤成 4+1。 */
  .fun-stats{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px 14px}
}
.fun-quickstats{display:flex;gap:10px;flex-wrap:wrap;margin:0 0 16px}
.fun-quickstat{flex:1 1 120px;border:1px solid var(--f-line);border-radius:var(--f-round-sm);padding:12px 14px;background:var(--f-paper-soft);min-width:0}
.fun-quickstat b{display:block;font:20px/1.3 Georgia,serif}
.fun-quickstat span{font-size:11px;color:var(--f-dim)}
/* 故事：底部提示与作品库卡片 */
.sw-bottom-note{font-size:11px;color:var(--sw-muted);text-align:center;padding:22px 0 6px;border-top:1px solid var(--sw-line);margin-top:26px}
.sw-story-card{overflow:hidden}
.sw-story-info{padding:16px 18px}
.sw-story-info h3{font-size:16px;letter-spacing:.02em}
.sw-story-info p{font-size:12.5px;line-height:1.8;color:var(--sw-muted);margin-top:6px}
@media(max-width:420px){
  .fun-heading h2{font-size:20px}
  .fun-stat b{font:22px/1.3 Georgia,serif}
  .fun-shelf-cabinet{grid-template-columns:repeat(auto-fill,minmax(min(140px,100%),1fr));gap:10px}
  .fun-shelf-cabinet .fun-keepsake>summary{padding:14px 10px 11px}
  .fun-shelf-cabinet .fun-keepsake>summary .fun-icon{width:38px;height:38px}
  .fun-progress-grid{grid-template-columns:minmax(0,1fr)}
}
@media(prefers-reduced-motion:reduce){
  .fun *,.fpl *,.sw *{transition:none!important;animation:none!important;scroll-behavior:auto!important}
}
.fun-memories{--fun-ui-radius:12px}
.fun-memories .fun-memory-overview{margin:16px 0;background:var(--f-soft)}
.fun-memories .fun-memory-overview .fun-stats{margin:0;border:0;padding:0;background:transparent}
.fun-memories .fun-album-filters{padding:14px;border:1px solid var(--f-line);border-radius:12px;background:var(--f-paper);align-items:center}
.fun-memories .fun-memory-filter-field{display:grid;gap:5px;min-width:0;font-size:12px;color:var(--fun-ui-muted)}
.fun-memories .fun-memory-filter-field>input,.fun-memories .fun-memory-filter-field>select{width:100%;min-width:0;min-height:38px}
.fun-memories .fun-memory-filter-field:first-child{grid-column:1/-1}
.fun-memories .fun-book-results{margin-top:18px}
.fun-memories .fun-date{border-left:3px solid var(--f-accent);padding-left:10px}
.fun-memories .fun-ticket{padding:16px;margin-block:12px}
.fun-memories .fun-trip-actions{flex-wrap:wrap}
.fun-memories .fun-empty{margin:18px 0}
.fun-memories .fun-empty .fun-ui-empty-icon{display:grid;place-items:center}
.fun-memories .fun-memory-outing{display:inline-flex;margin-top:12px;text-decoration:none}
.fun-memories .fun-shelf-filters{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin:14px 0}
.fun-memories .fun-shelf-filters select,.fun-memories .fun-shelf-filters input{min-height:38px;max-width:100%}
.fun-memories .fun-shelf-filters .fun-search{flex:1 1 185px;min-width:0}
.fun-memories .fun-shelf-filters label{min-width:0}
.fun-memories .fun-keepsake-records .fun-trip-sum{overflow-wrap:anywhere}
.fun.fun-room-backup{margin-top:18px;border-top:1px solid var(--f-line);padding:12px 0;font-size:13px}
.fun-room-backup summary{cursor:pointer;color:var(--f-dim);padding:6px 0}
.fun-room-backup-json{margin-top:8px}
.fun-room-backup textarea{display:block;width:100%;margin-top:8px;box-sizing:border-box}
.fun-memories .fun-keepsake .fun-keepsake-records{border:0;border-radius:0;border-top:1px solid var(--f-line);background:var(--f-soft);padding:12px 14px;text-align:left}
.fun-memories .fun-progress-card{margin:0}
.fun-memories .fun-progress-card .fun-ui-card-body{margin-top:0}
@media(max-width:520px){.fun-memories .fun-album-filters{grid-template-columns:minmax(0,1fr)}.fun-memories .fun-ticket{padding:12px}.fun-memories .fun-trip-actions>button{min-height:36px}}
.fun:not(.fun-room-backup){container-type:inline-size;max-width:960px;margin-inline:auto;font-size:15px}
.fun-panel-tabs{max-width:960px;margin:0 auto 10px;padding:2px 0;gap:4px;flex-wrap:wrap}
.fun-panel-tabs button{font-size:15px;padding:7px 10px}
.fun .fun-heading{margin:0 0 12px;padding:0;border:0}
.fun .fun-heading-row{gap:7px;margin:0}
.fun .fun-heading-row h2{margin-right:auto;font-size:18px}
.fun .fun-heading-row button{min-height:36px;border:0;background:none;color:var(--f-link);font-size:14px}
.fun .fun-live{border:1px solid var(--f-line);padding:14px;border-radius:16px}
.fun .fun-live:has(.fj-cover){border:0;padding:0 12px 12px;background:var(--f-card)}
.fun .fun-live>.fj-cover{margin-inline:-12px}
.fun .fun-live-summary.fj-cover{display:grid}
.fun .fun-encounter{justify-content:space-between;padding:12px 16px;background:color-mix(in srgb,#efb658 15%,var(--f-card));border-radius:14px}
.fun .fun-encounter h3{font-size:18px;margin:2px 0}
.fun .fun-encounter .fun-meta{margin:0;color:var(--f-ink)}
.fun .fun-encounter .fun-ui-button{min-height:40px;font-size:15px}
.fun .fun-encounter small{font-size:13px}
.fun .fun-step-options[role=group]{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(126px,100%),1fr));gap:8px}
.fun .fun-step-options[role=group] button{min-height:44px;font-size:15px;border-radius:10px}
.fun .fun-outing-controls{gap:8px 16px;justify-content:space-between}
.fun .fun-outing-controls>.fj-fold,.fun .fun-outing-controls .fun-draft-actions{margin:0}
.fun .fun-live-idle .fun-outing-controls{padding:0;border:0;margin-top:10px}
.fun .fun-outing-controls .fun-bar{min-width:0}
.fun .fun-outing-controls .fun-bar select{min-width:0;max-width:100%;font-size:14px;flex:1 1 105px}
.fun .fun-outing-controls .fun-bar button{font-size:14px;white-space:normal}
.fun .fun-hero.fj-cover{padding:0;margin:0 0 12px}
.fun .fun-hero .fj-copy{gap:5px}
.fun .fun-hero .fun-recommend-reason{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden}
.fun .fun-hero .fun-card-head{flex-wrap:wrap;gap:5px}
.fun .fun-hero .fun-card-state{font-size:13px}
.fun .fun-recommend-grid .fun-art svg{height:82px}
.fun .fun-recommend-grid .fun-recommend-reason{font-size:14px;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden}
.fun .fun-live-idle .fun-primary{color:var(--fun-ui-accent-foreground);background:var(--fun-ui-accent);font-weight:600;border-color:transparent}
.fun-memories .fun-ticket{border:0;border-bottom:1px solid var(--f-line);border-radius:0;margin:0;padding:14px 0;background:none}
.fun-memories .fun-ticket-featured{padding-top:0;border-bottom:0}
.fun-memories .fun-ticket-line{display:grid;grid-template-columns:92px minmax(0,1fr);align-items:start;gap:14px}
.fun-memories .fun-ticket-line .fj-art{height:74px;border-radius:12px;overflow:hidden}
.fun-memories .fun-trip-head{justify-content:flex-start;gap:4px 10px}
.fun-memories .fun-trip-name{font-size:17px}
.fun-memories .fj-copy .fun-trip-name{font-size:22px}
.fun-memories .fun-trip-when,.fun-memories .fun-trip-extras{font-size:13px;color:var(--f-dim)}
.fun-memories .fun-ticket-featured .fun-trip-when{color:var(--f-ink)}
.fun-memories .fun-ticket :is(.fun-trip-sum,.fun-postcard){margin:4px 0;font:15px/1.65 var(--fun-ui-font);color:var(--f-ink);padding:0;background:none;border:0}
.fun-memories .fun-ticket:has(.fun-detail-toggle[aria-expanded=false]) :is(.fun-trip-sum,.fun-postcard){display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}
.fun-memories .fun-trip-actions{gap:6px;margin-top:6px}
.fun-memories .fun-trip-actions button{font-size:14px;min-height:36px;padding:5px 9px}
.fun-memories .fun-ticket .fun-detail-toggle{color:var(--f-link);font-weight:600}
@container(max-width:520px){
  .fun .fun-album-filters,.fun .fun-detail-cols,.fun .fun-form-grid{grid-template-columns:minmax(0,1fr)}
  .fun .fun-outing-controls>.fj-fold,.fun .fun-live-idle .fun-bar button{flex-basis:100%}
  .fun .fun-outing-controls{gap:6px 8px}
  .fun .fun-live-idle{padding:12px}
  .fun .fun-encounter{padding:12px}
  .fun-memories .fun-ticket-line{grid-template-columns:58px minmax(0,1fr);gap:10px}
  .fun-memories .fun-ticket-line .fj-art{height:50px}
  .fun-memories .fun-shelf-cabinet{grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
  .fun-memories .fun-shelf-cabinet .fun-keepsake>summary{padding:12px 8px;overflow-wrap:anywhere}
}
@media(prefers-contrast:more){
  .fun,.fpl,.sw{--f-line:currentColor}
}
`;

/** 只注入一次样式（同一 root 反复 mount 时别叠 <style>）。 */
function ensureStyle(root) {
  if (root.querySelector('style.fun-style')) return;
  root.appendChild(el('style', { class: 'fun-style', text: SHARED_CSS + JOURNAL_CSS + CSS }));
}

/** 顶层容器。 */
function shell(root) {
  ensureStyle(root);
  const box = el('div', { class: 'fun fun-ui' });
  root.appendChild(box);
  return box;
}

/** 带右侧操作按钮的抬头（保留 .fun-heading > ... h2 结构）。 */
function actionHeading(title, subtitle, action) {
  return el('header', { class: 'fun-heading' },
    el('div', { class: 'fun-heading-row' }, journalLogo(), el('h2', { text: title }), action),
    subtitle ? el('p', { class: 'fun-heading-lead', text: subtitle }) : null);
}

function panelFolds() {
  const opened = new Set();
  return (key, label, ...children) => {
    const section = el('details', { class: 'fj-fold', 'data-fold': key },
      el('summary', { text: label, 'data-focus-key': `fold-${key}` }), ...children);
    section.open = opened.has(key);
    section.addEventListener('toggle', () => {
      if (section.isConnected === false) return;
      if (section.open) opened.add(key); else opened.delete(key);
    });
    return section;
  };
}

function sceneArt(place, detail = false) {
  return el('div', { class: `fun-art${detail ? ' fun-art-detail' : ''}`, 'aria-hidden': 'true', 'data-artwork': place.userVenue ? 'custom' : place.id,
    html: venueArtwork(place.userVenue ? '' : place.id) });
}
function itemIcon(name) {
  return el('span', { class: 'fun-icon', 'aria-hidden': 'true', 'data-category': souvenirCategory(name), html: souvenirArtwork(name) });
}

// Refreshes and explicit view changes can repaint; typing only repaints results.
function rememberFocus(container) {
  const active = document.activeElement;
  let parent = active;
  while (parent && parent !== container) parent = parent.parentNode;
  const key = parent ? active?.getAttribute?.('data-focus-key') : null;
  const start = active?.selectionStart;
  const end = active?.selectionEnd;
  return () => {
    if (!key) return;
    const target = [...container.querySelectorAll('input'), ...container.querySelectorAll('select'), ...container.querySelectorAll('button')]
      .find((node) => node.getAttribute('data-focus-key') === key);
    target?.focus?.();
    if (typeof start === 'number' && typeof target?.setSelectionRange === 'function' && target.type !== 'date') {
      try { target.setSelectionRange(start, end); } catch { /* Some input types do not support a caret. */ }
    }
  };
}

function tripImagePrompt(trip) {
  const events = [...new Set([
    ...(trip.events ?? []),
    ...(trip.timeline ?? []).filter((entry) => entry.kind === 'event').map((entry) => entry.text),
    ...(trip.choices ?? []).flatMap((choice) => [choice.event, choice.result]),
  ].filter((value) => typeof value === 'string' && value.trim()))];
  const souvenirs = (trip.souvenirs ?? []).filter((value) => typeof value === 'string' && value.trim());
  return [
    `地点：${trip.placeName || '未记地点'}`,
    `事件：${events.join('、') || '未记录'}`,
    `纪念品：${souvenirs.join('、') || '未记录'}`,
  ].join('\n');
}

function tripDetails(trip, storyTrip) {
  const detail = el('section', { class: 'fun-trip-detail', 'aria-label': `${trip.placeName}行程详情` });
  if (trip.postcard) detail.appendChild(el('div', { class: 'fun-postcard', 'aria-label': '明信片', text: trip.postcard }));
  if (trip.company) detail.appendChild(el('p', { text: `同行 · ${trip.company}` }));
  if (trip.timelineTruncated) detail.appendChild(el('p', { class: 'fun-note', text: '这趟记录较长，时间线保留进门与最近的活动；较早的逐项细节已省略。' }));
  const supplied = Array.isArray(trip.timeline) && trip.timeline.length > 0;
  // Old arrays have no per-action clock. Preserve their text, explicitly unknown.
  const timeline = supplied ? trip.timeline : [
    ...(trip.visited ?? []).map((area) => ({ kind: 'area', text: typeof area === 'string' ? area : area.area, area: typeof area === 'string' ? area : area.area, at: null })),
    ...(trip.events ?? []).map((text) => ({ kind: 'event', text, event: text, at: null })),
    ...(trip.choices ?? []).map((choice) => ({ kind: 'choice', text: choice.result, event: choice.event, at: null })),
    ...(trip.souvenirs ?? []).map((text) => ({ kind: 'buy', text, at: null })),
    ...(trip.photos ?? []).map((text) => ({ kind: 'photo', text, at: null })),
    ...(trip.ate ?? []).map((item) => ({ kind: 'consume', text: `${item.verb}了 ${item.item}`, at: null })),
  ];
  if (timeline.length) {
    detail.appendChild(el('div', { class: 'fun-sec', text: '沿途时间线' }));
    if (!supplied) detail.appendChild(el('p', { class: 'fun-note', text: '这趟旧记录没有保存逐项时间，以下均标为时间不详。' }));
    const list = el('ol', { class: 'fun-timeline' });
    const blocks = [];
    let current = null;
    const block = (area) => {
      const node = el('li', { class: 'fun-timeline-block', 'data-area': area || '' }, el('div', { class: 'fun-timeline-area', text: area || '途中记录（区域未记）' }));
      const value = { area, node, events: [] };
      blocks.push(value); list.appendChild(node); return value;
    };
    const labels = { enter: '进门', area: '逛到', event: '小事', choice: '选择', buy: '带回', photo: '拍照', consume: '吃喝', close: '回家' };
    for (const entry of timeline) {
      const known = typeof entry.at === 'number' && Number.isFinite(entry.at);
      const clock = known ? [entry.day, entry.hm].filter(Boolean).join(' ') || '时间未标注' : '时间不详';
      const row = el('div', { class: 'fun-timeline-row', 'data-kind': entry.kind, 'data-at': known ? String(entry.at) : 'unknown' },
        el('span', { class: 'fun-timeline-time', text: clock }),
        el('span', null, entry.kind === 'buy' ? itemIcon(entry.text) : null, `${labels[entry.kind] ?? '记录'} · ${entry.text || (entry.kind === 'area' ? entry.area : '') || '未记内容'}`));
      if (entry.storyTripId && storyTrip) row.appendChild(storyTrip(entry.storyTripId));
      if (entry.kind === 'enter' || entry.kind === 'close') {
        current = block(entry.kind === 'enter' ? '出发与进门' : '回家');
        current.node.appendChild(row); current = null; continue;
      }
      const source = entry.kind === 'choice' ? [...blocks].reverse().flatMap((group) => [...group.events].reverse())
        .find((event) => entry.event && event.name === entry.event && (!entry.area || event.area === entry.area)) : null;
      if (source && current === source.group && current.lastNode === source.node) {
        source.node.appendChild(el('div', { class: 'fun-timeline-choice', 'data-event': entry.event }, row));
        continue;
      }
      // Never move a late choice ahead of an intervening saved action just to
      // nest it. Its source label links it while chronological order stays put.
      const area = entry.area || '';
      if (!current || area !== current.area) current = block(area);
      if (entry.kind === 'event') {
        const event = el('div', { class: 'fun-timeline-event', 'data-event': entry.event || entry.text }, row);
        current.events.push({ name: entry.event || entry.text, area: current.area, group: current, node: event });
        current.node.appendChild(event); current.lastNode = event;
      } else {
        if (entry.kind === 'choice' && entry.event) {
          row.appendChild(el('span', { class: 'fun-timeline-source', text: `对应小事：${entry.event}` }));
          const choice = el('div', { class: 'fun-timeline-choice', 'data-event': entry.event }, row);
          current.node.appendChild(choice); current.lastNode = choice;
        } else { current.node.appendChild(row); current.lastNode = row; }
      }
    }
    detail.appendChild(list);
  }
  if (trip.note) detail.appendChild(el('p', { text: `回家备注 · ${trip.note}` }));
  if (trip.scene) detail.appendChild(el('p', { class: 'fun-dim', text: `生图 scene：${trip.scene}${trip.outfit ? ` · outfits：${trip.outfit}` : ''}` }));
  const prompt = tripImagePrompt(trip);
  const promptField = el('textarea', { class: 'fun-image-prompt', rows: '3', readonly: 'readonly', hidden: true, 'aria-label': '配图提示文本' });
  promptField.value = prompt;
  const promptStatus = el('span', { class: 'fun-note fun-prompt-status', role: 'status' });
  detail.appendChild(el('div', { class: 'fun-prompt-actions' },
    el('button', { type: 'button', class: 'fun-copy-prompt', onclick: async () => {
      const clipboard = globalThis.navigator?.clipboard;
      if (typeof clipboard?.writeText === 'function') {
        try {
          await clipboard.writeText(prompt);
          promptStatus.textContent = '配图提示已复制。';
          return;
        } catch {}
      }
      promptField.hidden = false;
      promptField.focus?.();
      promptField.select?.();
      promptStatus.textContent = '剪贴板暂不可用，可从下方文本框手动复制。';
    } }, '复制配图提示'), promptStatus));
  detail.appendChild(promptField);
  return detail;
}

/** Read-only inline lookup; its own pending/error repaint leaves search controls intact. */
function tripLookup(ctx, method, parameter, label) {
  const states = new Map();
  const views = new Map();
  const redraw = (id) => {
    for (const view of views.get(id) ?? []) {
      if (view.host.isConnected === false) views.get(id).delete(view);
      else view.paint();
    }
  };
  return (id) => {
    const state = states.get(id) ?? { opened: false, pending: false, trips: null, error: '' };
    states.set(id, state);
    const host = el('section', { class: 'fun-history', 'data-lookup-id': id });
    const paint = () => {
      let focused = document.activeElement;
      while (focused && focused !== host) focused = focused.parentNode;
      host.replaceChildren(el('button', { type: 'button', class: 'fun-link fun-history-toggle', 'aria-expanded': String(state.opened), disabled: state.pending ? 'disabled' : null,
        onclick: () => { if (state.pending) return; state.opened = !state.opened; if (state.opened && state.trips === null) void load(); else redraw(id); } },
      state.pending ? '读取中…' : state.opened ? '收起回看' : label));
      const restore = () => {
        if (!focused) return;
        if (state.pending) { host.setAttribute('tabindex', '-1'); host.focus?.(); }
        else host.querySelector('.fun-history-toggle')?.focus?.();
      };
      if (!state.opened) { restore(); return; }
      const content = el('div', { class: 'fun-history-content', 'aria-live': 'polite' }); host.appendChild(content);
      if (state.pending) content.appendChild(el('div', { class: 'fun-inline-status', role: 'status', text: '正在找这段回忆…' }));
      if (state.error) content.appendChild(el('div', { class: 'fun-err', role: 'alert' }, el('span', { text: state.error }), el('button', { type: 'button', onclick: () => { void load(); } }, '重试')));
      if (state.trips?.length === 0) content.appendChild(el('div', { class: 'fun-note', text: '没有可回看的详细行程；较早记录可能已经归档。' }));
      for (const trip of state.trips ?? []) content.appendChild(el('details', { class: 'fun-inspector', open: state.trips.length === 1 ? 'open' : null, 'data-trip-id': trip.id },
        el('summary', { text: `${trip.placeName} · ${trip.day || '日期不详'} · ${trip.summary || '行程记录'}` }), tripDetails(trip)));
      restore();
    };
    const load = async () => {
      if (state.pending) return;
      state.pending = true; state.error = ''; redraw(id);
      try {
        const result = await ctx.invoke(method, [{ [parameter]: id }]);
        if (!result?.ok) throw new Error(result?.error ?? '详细行程暂时读不到');
        if (!Array.isArray(result.trips)) throw new Error('详细行程格式不正确');
        state.trips = result.trips;
      } catch (error) { state.error = error?.message ?? String(error); }
      finally { state.pending = false; if (!ctx.signal?.aborted) redraw(id); }
    };
    if (!views.has(id)) views.set(id, new Set());
    views.get(id).add({ host, paint }); paint(); return host;
  };
}

// ---------------------------------------------------------------------------
// places —— 去哪儿
// ---------------------------------------------------------------------------

function mountPlaces(ctx) {
  const root = ctx.root;
  root.replaceChildren();
  const box = shell(root);
  const fold = panelFolds();
  const body = el('div');
  box.appendChild(body);

  let keyword = '';
  let quickFilter = '全部';
  let expanded = null;
  let expandedOrigin = 'list';
  const historyView = tripLookup(ctx, 'history', 'placeId', '回看这里的行程');
  let outingAction = '';
  let closing = null;
  let savedTrip = null;
  let showTrip = false;
  let notice = null;
  let outingPlace = '';
  let outingSteps = 1;
  let outingNotify;
  let outingNotifyDefault;
  let choice = null;
  let loadSequence = 0;
  /** 最近一次拿到的数据（刷新/操作后用同一份补画）。 */
  let currentData = null;
  const status = feedback(box);
  body.appendChild(el('div', { class: 'fun-loading', role: 'status', text: '正在看看有哪些地方开着…' }));

  function hasGains(step) {
    return step && (step.buy.length || step.photo.length || step.consume.length);
  }

  function openCollection(data) {
    if (outingAction || closing || currentData !== data || !data.outing.available || !hasGains(data.step)) return;
    const { session, step } = data;
    choice = { collectOnly: true, tripId: session.id, place: session.placeId, stamp: session.stamp, revision: step.revision };
    render(data);
    body.querySelector('.fun-step-fields')?.querySelector('select')?.focus?.();
  }

  function stepPicker(data, venue) {
    const { session, step } = data;
    const disabled = outingAction || closing || !data.outing.available ? 'disabled' : null;
    const stale = choice && (choice.stamp !== session.stamp || choice.revision !== step?.revision);
    const collectOnly = choice?.collectOnly === true;
    const picker = el('section', { class: 'fun-step', 'aria-label': collectOnly ? '只记收获' : '选一处' });
    if (collectOnly) {
      picker.appendChild(el('strong', { text: '只记收获 · 不移动' }));
    } else if (step?.areas.length) {
      picker.appendChild(el('div', { class: 'fun-live-summary' }, el('strong', { text: '接下来去哪儿？' }),
        el('span', { class: 'fun-meta', text: `${step.areas.length} 处可去` })));
      picker.appendChild(el('div', { class: 'fun-step-options', role: 'group', 'aria-label': '下一处区域' },
        step.areas.map((area) => {
          const selected = !stale && choice?.area === area;
          return el('button', { type: 'button', 'data-focus-key': `area-${area}`, disabled,
            'aria-pressed': String(selected), onclick: () => {
              if (disabled || currentData !== data) return;
              const retained = stale ? (choice?.area === area && choice.note ? { note: choice.note } : {}) : choice;
              choice = { ...retained, area, tripId: session.id, place: session.placeId,
                stamp: session.stamp, revision: step.revision };
              render(data);
            } }, selected ? `✓ ${area}` : area);
        })));
    }
    if (!choice) return picker;
    const cancel = el('button', { type: 'button', disabled: outingAction ? 'disabled' : null,
      onclick: () => {
        choice = null;
        render(currentData);
        if (collectOnly) body.querySelector('.fun-collect-open')?.focus?.();
      } }, '取消选择');
    if (stale) {
      const previous = [choice.area, choice.buy, choice.photo, choice.consume, choice.note].filter(Boolean).join(' · ');
      const visited = !collectOnly && session.visited.some(({ area }) => area === choice.area);
      const message = visited ? `本趟已去过「${choice.area}」。请核对上方的行程和收获，无需重复提交。`
        : collectOnly && !hasGains(step) ? '当前没有可记录的收获。' : `请重新选择${collectOnly ? '收获' : '区域和收获'}。`;
      picker.appendChild(el('div', { role: 'status', text: `上次选择已失效。${message}${previous ? `原选择为 ${previous}` : ''}` }));
      if (collectOnly && hasGains(step)) {
        picker.appendChild(el('button', { type: 'button', disabled, onclick: () => {
          if (choice?.collectOnly) openCollection(data);
        } }, '重新选择收获'));
      }
      picker.appendChild(cancel);
      return picker;
    }
    const draft = choice;
    const fields = el('div', { class: 'fun-step-fields' });
    const confirm = el('button', { type: 'button', class: 'fun-primary', 'data-focus-key': collectOnly ? 'outing-collect' : 'outing-step', disabled,
      onclick: () => {
        if (!confirm.disabled && currentData === data && choice === draft) void goOuting(draft);
      } });
    const label = () => {
      confirm.disabled = Boolean(disabled || (collectOnly && !draft.buy && !draft.photo && !draft.consume));
      confirm.textContent = outingAction === 'outingCollect' ? '正在记录收获…' : outingAction === 'outingStep' ? '正在保存这一处…' : [
        collectOnly ? '确认只记收获' : `去${draft.area}`, draft.buy && `买${draft.buy}`, draft.photo && `在${draft.photo}拍照`,
        draft.consume && `${venue.food.verb}${draft.consume}`,
      ].filter(Boolean).join(' · ');
    };
    for (const [key, title] of [['buy', '纪念品'], ['photo', '拍照点'], ['consume', '吃喝']]) {
      if (!step[key].length) continue;
      const select = el('select', { 'aria-label': title, 'data-focus-key': `step-${key}`, disabled },
        el('option', { value: '', text: '这次不选' }), step[key].map((item) => el('option', { value: item, text: item })));
      select.value = draft[key] ?? '';
      select.addEventListener('change', () => {
        if (select.value) draft[key] = select.value;
        else delete draft[key];
        label();
      });
      fields.appendChild(el('label', null, title, select));
    }
    const note = collectOnly ? null : el('input', { type: 'text', 'aria-label': '游逛备注', 'data-focus-key': 'step-note', disabled,
      value: draft.note ?? '', maxlength: step.noteMax, placeholder: `选填，最多 ${step.noteMax} 字`,
      oninput: (event) => { draft.note = event.target.value; } });
    label();
    picker.appendChild(fields);
    if (note) picker.appendChild(el('label', null, '游逛备注', note));
    const instruction = collectOnly ? '至少选一项。不会前往新区域，也不会触发小事件。' : '确认只逛这一处。';
    picker.append(el('div', { class: 'fun-meta', text: instruction + (step.photo.length ? '开启「通知她聊一聊」后，确认拍照会把场景和拍照点告诉她，由她决定是否生图。' : '') }),
      el('div', { class: 'fun-step-options' }, confirm, cancel));
    return picker;
  }

  const render = (data) => {
    const restoreFocus = rememberFocus(body);
    currentData = data;
    if (outingNotifyDefault !== (data.outing?.notifyOnGo !== false)) {
      outingNotifyDefault = data.outing?.notifyOnGo !== false;
      outingNotify = outingNotifyDefault;
    }
    const trip = data.session ?? data.draft;
    const story = data.outing?.storyActive;
    if (choice && (choice.tripId !== data.session?.id || story)) choice = null;
    if (trip) savedTrip = null;
    if (closing && (closing.id !== trip?.id || closing.stamp !== trip?.stamp || closing.draft !== Boolean(data.draft) || story)) closing = null;
    body.replaceChildren(actionHeading(story ? '故事还在继续' : trip ? '自己去逛' : '今天，想去哪儿？',
      story ? data.outing.reason : '', el('button', { type: 'button', class: 'fun-refresh',
        disabled: outingAction ? 'disabled' : null, onclick: () => { closing = null; notice = null; void load(); } }, '刷新行程')));
    if (savedTrip) body.appendChild(settlement(savedTrip));
    if (data.current?.kind === 'route') body.appendChild(createBanner(data.current.hint));

    const draft = data.draft;
    const closeButton = (target, label) => {
      const paused = Boolean(draft);
      if (closing) return el('div', { class: 'fun-close-check', role: 'group', 'aria-label': '确认结束这趟出游' },
        el('div', { class: 'fun-meta', text: `「${target.placeName}」走过 ${target.visited.length} 处 · 纪念品 ${target.souvenirs.length} 件 · 拍照点 ${target.photos.length} 个。收好后只能回看，不能续逛。` }),
        el('div', { class: 'fun-draft-actions' },
          el('button', { type: 'button', class: 'fun-primary', 'data-focus-key': 'outing-close',
            disabled: outingAction ? 'disabled' : null, onclick: () => {
              if (closing) void changeTrip(paused ? 'closeDraft' : 'closeOuting', target);
            } }, outingAction ? '正在收好…' : '确认回家'),
          el('button', { type: 'button', disabled: outingAction ? 'disabled' : null,
            onclick: () => { closing = null; render(currentData); } }, '暂不结束')));
      return el('button', { type: 'button', 'data-focus-key': 'outing-close',
        disabled: outingAction ? 'disabled' : null, onclick: () => {
          closing = { id: target.id, stamp: target.stamp, draft: paused };
          render(currentData);
        } }, label);
    };
    if (draft && !story) {
      const draftAction = (method, label) => el('button', {
        type: 'button',
        disabled: outingAction || closing || (method === 'resume' && draft.canResume === false) ? 'disabled' : null,
        onclick: () => changeTrip(method, draft),
      }, outingAction === method ? '处理中…' : label);
      body.appendChild(el('section', { class: 'fun-draft' },
        el('h3', { text: `未逛完 · ${draft.placeName}` }),
        el('div', { class: 'fun-meta', text: `最后活动 ${draft.lastDay ? `${draft.lastDay} ` : ''}${draft.lastHm} · 逛了 ${draft.visited.length} 处` }),
        el('div', { class: 'fun-meta', text: draft.visited.length ? `逛过：${draft.visited.map((v) => v.area).join('、')}` : '还没逛到哪儿' }),
        draft.canResume === false ? el('div', { class: 'fun-meta', text: '这处已不在地点清单中，可以按已有记录回家。' }) : null,
        el('div', { class: 'fun-draft-actions' }, draftAction('resume', '继续逛'), closeButton(draft, '按已有记录回家'))));
    }

    const actionHub = createCard({ className: `fun-live${!data.session ? ' fun-live-idle' : ''}` });
    actionHub.setAttribute('aria-label', '让她去逛');
    if (!draft && !story) body.appendChild(actionHub);
    if (story) body.appendChild(createCard({ className: 'fun-live', title: trip.placeName,
      badge: createBadge(draft ? '等待恢复' : '故事进行中', 'warm'),
      body: `上次活动 ${trip.lastDay} ${trip.lastHm} · 走过 ${trip.visited.length} 处` }));
    // ---- 正在逛的那一趟 ----
    let exhausted = false;
    if (data.session && !story) {
      const s = data.session;
      const venue = data.places.find((p) => p.id === s.placeId);
      const leftAreas = data.step?.areas ?? [];
      const leftText = venue?.state === 'closed' ? '这处已经打烊'
        : leftAreas.length ? '' : '这会儿没有新的区域可选。';
      exhausted = !leftAreas.length;
      const lastArea = s.visited.at(-1)?.area;
      actionHub.appendChild(el('div', { class: 'fun-live-summary fj-cover' }, postcardArt(s),
        el('div', { class: 'fj-copy' }, el('small', { text: `正在${venue?.name ?? s.placeName}逛` }),
          el('h3', { text: lastArea || '刚刚进门' }),
          el('p', { text: `${s.enteredHm} 进门 · ${s.stayedMin} 分钟${venue?.phase ? ` · ${venue.phase}` : ''}` }))));
      if (s.stale) actionHub.appendChild(el('span', { class: 'fun-stale', text: '这一趟挂得有点久了' }));
      const gains = s.souvenirs.length + s.photos.length + (s.ate?.length || 0);
      actionHub.appendChild(fold(`gains-${s.id}`, `本趟已逛 ${s.visited.length} 处 · 查看收获（${gains}）`,
        el('div', { class: 'fun-meta', text: `逛过：${s.visited.length ? s.visited.map((v) => v.area).join('、') : '还没逛到哪儿'}` }),
        el('div', { class: 'fun-chips' }, createBadge(`已买 ${s.souvenirs.length} 件`, 'accent'),
          createBadge(`拍照点 ${s.photos.length} 个`)),
        s.souvenirs.length ? el('div', { class: 'fun-chips' }, s.souvenirs.map((x) => createBadge(`买了 ${x}`, 'accent'))) : null,
        s.photos.length ? el('div', { class: 'fun-chips' }, s.photos.map((x) => createBadge(`📷 ${x}`))) : null,
        (s.ate && s.ate.length)
          ? el('div', { class: 'fun-chips' }, s.ate.map((x) => el('span', { class: 'fun-chip fun-chip-ate', text: `${x.verb}了 ${x.item}` })))
          : null,
        s.events.length && !notice?.stamp ? el('ul', { class: 'fun-list' }, s.events.slice(-3).map((e) => el('li', { text: e }))) : null,
      ));
      if (!venue || leftText) actionHub.appendChild(el('div', { class: 'fun-meta', text: venue ? leftText : '地点已不在清单中，仍可收好这一趟。' }));
      if (notice) actionHub.appendChild(outingResult());
      if (data.encounter) {
        const { packId, revision, startStamp, title, area } = data.encounter;
        const join = el('button', { type: 'button', class: 'fun-ui-button fun-ui-button-primary', text: '进入故事',
          disabled: outingAction || choice || closing ? 'disabled' : null });
        join.addEventListener('click', async () => {
          if (outingAction || closing || choice || currentData !== data) return;
          outingAction = 'joinEncounter';
          join.disabled = true;
          try {
            const result = await ctx.invoke('joinEncounter', [{ packId, revision, startStamp }]);
            notice = result?.ok ? { text: `已进入《${title}》。打开「故事手账 → 当前故事」继续。` }
              : { error: true, text: result?.error || '请刷新查看偶遇。' };
          } catch {
            notice = { error: true, text: '没有收到回执，请核对当前行程。' };
          } finally {
            outingAction = '';
            await load();
          }
        });
        actionHub.appendChild(el('section', { class: 'fun-collect fun-encounter', 'aria-label': '日常偶遇' },
          el('div', {}, el('small', { text: `${area} · 偶遇故事` }), el('h3', { text: title }),
            el('p', { class: 'fun-meta', text: '结束后回到这里，收获照常保留。' })), join));
      }
      if (leftAreas.length || choice) actionHub.appendChild(stepPicker(data, venue));
      if (!choice && hasGains(data.step)) {
        actionHub.appendChild(el('div', { class: 'fun-collect' },
          el('button', { type: 'button', class: 'fun-collect-open', 'data-focus-key': 'outing-collect-open',
            disabled: outingAction || closing || !data.outing.available ? 'disabled' : null,
            onclick: () => { if (!choice) openCollection(data); } }, '只记收获'),
          el('span', { class: 'fun-meta', text: '留在原处，不触发小事件' })));
      }
    } else if (!draft && !story) {
      actionHub.appendChild(el('div', { class: 'fun-meta', text: `这会儿没在逛 · ${data.nowHm} · ${data.openCount} 处开着` }));
    }

    const availablePlaces = data.places.filter((place) => place.state !== 'closed');
    const plan = data.outing;
    const blocked = Boolean(outingAction || closing || exhausted || choice) || plan?.available !== true || !availablePlaces.length;
    if (!availablePlaces.some((place) => place.id === outingPlace)) outingPlace = data.recommendationIds?.[0] ?? availablePlaces[0]?.id ?? '';
    if (data.session) outingPlace = data.session.placeId;
    const placeSelect = el('select', { 'aria-label': '让她去逛的地点', 'data-focus-key': 'outing-place',
      disabled: blocked || data.session ? 'disabled' : null },
    availablePlaces.map((place) => el('option', { value: place.id, text: place.name })));
    placeSelect.value = outingPlace;
    placeSelect.addEventListener('change', () => { outingPlace = placeSelect.value; });
    const stepSelect = el('select', { 'aria-label': '这次逛几处', 'data-focus-key': 'outing-steps',
      disabled: blocked ? 'disabled' : null }, Array.from({ length: 8 }, (_, index) =>
      el('option', { value: index + 1, text: `${index + 1}${!data.session && index === 0 ? ' 步（只进门）' : ' 处'}` })));
    stepSelect.value = String(outingSteps);
    stepSelect.addEventListener('change', () => { outingSteps = Number(stepSelect.value); render(currentData); });
    const goLabel = data.session ? `再逛 ${outingSteps} 处` : outingSteps === 1 ? '只进门' : `进门并逛 ${outingSteps} 处`;
    const notifyState = el('span', { class: 'fun-notify-state', 'aria-hidden': 'true' });
    const showNotifyState = () => { notifyState.textContent = outingNotify ? '已开启' : '已关闭'; };
    showNotifyState();
    const departure = el('div', { class: 'fun-bar' }, placeSelect, stepSelect,
        el('button', { type: 'button', 'aria-label': goLabel, 'data-focus-key': 'outing-go',
          disabled: blocked || !availablePlaces.some((place) => place.id === outingPlace) ? 'disabled' : null,
          class: data.session ? '' : 'fun-primary', onclick: () => { void goOuting(); } }, outingAction === 'outingGo' ? '正在逛…' : goLabel));
    const progressHint = plan?.reason || (exhausted ? '可以按已有记录回家。' : choice ? '想随便逛或批量续逛，请先取消选择。' : '');
    actionHub.appendChild(el('div', { class: 'fun-outing-controls' },
      data.session ? fold('batch', '随便逛 1–8 处', departure,
        el('div', { class: 'fun-meta', text: '不会代买、拍照或记录吃喝。' })) : departure,
      el('label', { class: 'fun-notify' },
        el('input', { type: 'checkbox', 'aria-label': '通知她聊一聊', checked: outingNotify ? 'checked' : null,
          'data-focus-key': 'outing-notify', disabled: outingAction ? 'disabled' : null,
          onchange: (event) => { outingNotify = event.currentTarget.checked; showNotifyState(); } }),
        el('span', { class: 'fun-notify-mark', 'aria-hidden': 'true' }), '通知她聊一聊', notifyState),
      data.session ? el('div', { class: 'fun-draft-actions' }, closeButton(data.session, '回家收好')) : null));
    if (progressHint || (!data.session && outingSteps > 1)) actionHub.appendChild(el('div', { class: 'fun-meta',
      text: progressHint || '在同一地点随便逛，不会代选、购买或拍照。' }));
    if (notice && (!data.session || story)) body.appendChild(outingResult());
    const recommendBox = el('section', { class: 'fun-recommendations', 'aria-label': '此刻推荐' });
    const directory = trip || story ? fold('destinations', '浏览其他地点') : body;
    if (directory !== body) body.appendChild(directory);
    directory.appendChild(recommendBox);
    directory.appendChild(el('div', { class: 'fun-sec', text: '全部地方' }));
    const management = el('details', { class: 'fun-management' }, el('summary', { text: '地点管理与说明' }));

    // ---- 搜索条 ----
    const input = el('input', {
      class: 'fun-search',
      type: 'search',
      placeholder: '搜地方名、别名或标签（庙会 / 室内 / 夜…）',
      'aria-label': '搜索全部地方', 'data-focus-key': 'places-search',
      value: keyword,
    });
    input.addEventListener('input', () => {
      keyword = input.value;
      // 只重画列表，不重画搜索框——否则每敲一个字就丢焦点（feast 踩过这条）。
      renderList();
    });
    directory.appendChild(el('div', { class: 'fun-bar' }, input));

    // C 版：去哪儿只看/出发，编辑与添加入口都收进「地点册」。
    management.appendChild(el('div', { class: 'fun-hint' },
      `这里只负责看和出发。要改地点（名字、描写、时间、能逛的、纪念品、画风、封面、关联）或添加新地点，请到「地点册」。`
      + `　预设 ${data.total - data.userVenueCount} 处，自己加了 ${data.userVenueCount} 处。`
      + (data.overriddenCount ? `　已改过 ${data.overriddenCount} 处预设，可在地点册恢复。` : '')
      + (data.feast
        ? '　吃喝的味道会去「鱼的每一天」拿（可在配置里关掉）。'
        : '　吃喝只记名字、不描述味道（可在配置里打开「去鱼的每一天拿」）。')));

    const filterBar = el('div', { class: 'fun-filters', role: 'group', 'aria-label': '地点快捷筛选' });
    const filterButtons = [];
    for (const label of ['全部', '现在开着', '常去', '室内', '户外', '夜游', '能吃喝', '有纪念品', '我的地点']) {
      const button = el('button', { type: 'button', 'aria-pressed': String(quickFilter === label), onclick: () => {
        quickFilter = label;
        for (const item of filterButtons) item.button.setAttribute('aria-pressed', String(item.label === label));
        renderList();
      } }, label);
      filterButtons.push({ label, button });
      filterBar.appendChild(button);
    }
    directory.appendChild(fold('place-filters', '按条件筛选', filterBar));
    const listBox = el('div');
    directory.appendChild(listBox);
    directory.appendChild(management);

    /**
     * 重画列表。
     *
     * 展开的详情**就地插在它那张卡下面**，占满一整行（grid-column: 1/-1），
     * 而不是像 0.1.1 那样统统追加到列表末尾——那样点第一张卡要滑过十二张才看得见。
     */
    function renderList() {
      listBox.replaceChildren();
      const kw = keyword.trim().toLowerCase();
      recommendBox.replaceChildren();
      const recommendations = [...new Set(data.recommendationIds ?? [])].map((id) => data.places.find((p) => p.id === id && p.state !== 'closed')).filter(Boolean).slice(0, 3);
      if (!kw && quickFilter === '全部' && recommendations.length) {
        const [hero, ...rest] = recommendations;
        const heroOpen = expanded === hero.id && expandedOrigin === 'recommend';
        const heroCard = el('div', {
          class: `fun-recommend-card fun-hero fj-cover${heroOpen ? ' fun-card-active' : ''}`,
          role: 'button',
          tabindex: '0',
          'aria-expanded': heroOpen ? 'true' : 'false',
          'aria-label': `${hero.name}，${hero.stateLabel}，查看详情`, 'data-place-id': hero.id,
          onclick: () => toggle(hero.id, true),
          onkeydown: (ev) => {
            if (ev.key === 'Enter' || ev.key === ' ' || ev.key === 'Spacebar') {
              ev.preventDefault?.();
              toggle(hero.id, true, true);
            }
          },
        },
        postcardArt({ placeId: hero.id, placeName: hero.name }),
        el('div', { class: 'fj-copy' },
          el('small', { text: ['此刻推荐', hero.phase].filter(Boolean).join(' · ') }),
          el('div', { class: 'fun-card-head' }, el('h3', { class: 'fun-recommend-name', text: hero.name }),
            el('span', { class: 'fun-card-state', text: hero.stateLabel })),
          el('p', { class: 'fun-recommend-reason', text: hero.revisitReason || hero.desc }),
          el('small', { text: `${hero.hours.open}–${hero.hours.close} · ${heroOpen ? '收起详情' : '查看详情'}` })));
        recommendBox.appendChild(heroCard);
        if (heroOpen) recommendBox.appendChild(detail(hero));
        if (rest.length) {
          recommendBox.appendChild(el('div', { class: 'fun-recommend-grid' }, rest.map((p) => {
            const selected = expanded === p.id && expandedOrigin === 'recommend';
            const cell = el('div', { class: selected ? 'fun-cell fun-cell-open' : 'fun-cell' }, card(p, true));
            if (selected) cell.appendChild(detail(p));
            return cell;
          })));
        }
      }
      const filtered = data.places.filter((p) => {
        const tags = p.tags ?? [];
        if (quickFilter === '现在开着') return p.state !== 'closed';
        if (quickFilter === '能吃喝') return p.food?.items?.length > 0;
        if (quickFilter === '有纪念品') return p.souvenirs?.length > 0;
        if (quickFilter === '我的地点') return p.userVenue;
        if (quickFilter === '常去') return p.visitCount >= 2;
        if (quickFilter === '室内') return tags.some((tag) => tag.includes('室内'));
        if (quickFilter === '户外') return tags.some((tag) => /户外|室外/.test(tag));
        if (quickFilter === '夜游') return tags.some((tag) => /夜/.test(tag));
        return true;
      });
      const matched = kw
        ? filtered.filter((p) => p.name.toLowerCase().includes(kw)
          || p.aliases.some((a) => a.toLowerCase().includes(kw))
          || p.tags.some((t) => t.toLowerCase().includes(kw)))
        : filtered;

      const open = matched.filter((p) => p.state !== 'closed');
      const closed = matched.filter((p) => p.state === 'closed');

      /** 一格里画卡；展开时它后面紧跟一条详情，并且这一格跨满整行。 */
      const cell = (p) => {
        const isOpen = expanded === p.id && expandedOrigin === 'list';
        const wrap = el('div', { class: isOpen ? 'fun-cell fun-cell-open' : 'fun-cell' });
        wrap.appendChild(card(p));
        if (isOpen) wrap.appendChild(detail(p));
        return wrap;
      };

      const section = (title, items) => {
        if (!items.length) return;
        listBox.appendChild(el('div', { class: 'fun-sec', text: title }));
        listBox.appendChild(el('div', { class: 'fun-grid' }, items.map(cell)));
      };
      section(kw || quickFilter !== '全部' ? `筛选结果 · 开着的（${open.length}）` : `开着的（${open.length}）`, open);
      section('已经关了', closed);
      if (!matched.length) {
        const empty = createEmptyState({ title: '没有符合条件的地方',
          description: kw ? `没有匹配「${keyword}」的地方，试试其他筛选。` : '这个筛选下还没有地方，换一项看看。',
          actionLabel: '查看全部地方', onAction: () => {
            keyword = ''; quickFilter = '全部'; input.value = '';
            for (const item of filterButtons) item.button.setAttribute('aria-pressed', String(item.label === '全部'));
            renderList(); input.focus();
          } });
        empty.classList.add('fun-empty');
        listBox.appendChild(empty);
      }
    }

    const card = (p, recommended = false) => {
      const selected = expanded === p.id && expandedOrigin === (recommended ? 'recommend' : 'list');
      const cls = [recommended ? 'fun-recommend-card' : 'fun-card'];
      if (p.state === 'closed') cls.push('fun-card-closed');
      else if (p.state === 'closingSoon') cls.push('fun-card-soon');
      else cls.push('fun-card-open');
      if (selected) cls.push('fun-card-active');
      const stateCls = p.state === 'open' ? 'fun-card-state-open'
        : (p.state === 'closingSoon' ? 'fun-card-state-soon' : '');
      const node = el('div', {
        class: cls.join(' '),
        role: 'button',
        tabindex: '0',
        'aria-expanded': selected ? 'true' : 'false',
        'aria-label': `${p.name}，${p.stateLabel}，查看详情`, 'data-place-id': p.id,
        onclick: () => toggle(p.id, recommended),
        onkeydown: (ev) => {
          // 键盘也能开合：卡片是 role=button，不能只认鼠标。
          if (ev.key === 'Enter' || ev.key === ' ' || ev.key === 'Spacebar') {
            ev.preventDefault?.();
            toggle(p.id, recommended, true);
          }
        },
      },
      sceneArt(p),
      el('div', { class: 'fun-card-head' },
        el('span', { class: recommended ? 'fun-recommend-name' : 'fun-card-name', text: p.name }),
        p.phase ? el('span', { class: 'fun-chip fun-chip-phase', text: p.phase }) : null,
        el('span', { class: `fun-card-state ${stateCls}`, text: p.stateLabel }),
        el('span', { class: 'fun-card-arrow', text: selected ? '⌃' : '⌄' })),
      recommended ? el('div', { class: 'fun-recommend-reason', text: p.revisitReason || p.desc }) : null,
      recommended ? null : el('div', { class: 'fun-card-desc', text: p.desc }),
       !recommended && p.revisitReason ? el('div', { class: 'fun-meta', text: p.revisitReason }) : null,
      el('div', { class: 'fun-card-foot' },
        el('span', { text: `${p.hours.open}–${p.hours.close}` }),
        el('span', { text: p.crowdLabel }),
        el('span', { text: `${p.areaCount} 处可逛` }),
        p.food ? el('span', { class: 'fun-chip fun-chip-ate', text: p.food.verb === '喝' ? '能喝' : '能吃' }) : null,
        p.visitCount > 0 && p.familiarity ? el('span', { class: 'fun-chip fun-familiarity', text: p.familiarity }) : null,
        p.visitCount > 0 ? el('span', { class: 'fun-chip', text: `去过 ${p.visitCount} 次` }) : null,
        p.visitCount > 0 && p.recent ? el('span', { class: 'fun-chip', text: '刚去过' }) : null));
      return node;
    };

    /**
     * 开合一张卡。
     *
     * 重画之后把刚展开的那一块滚进视野——否则点上面第一张、展开的内容在下面一屏以外，
     * 用户会以为自己点错了。`block: 'nearest'` 保证「已经看得见就不动」，
     * 不会因为点一张本来就在屏幕里的卡而把页面跳一下。
     */
    function toggle(id, recommended = false, keyboard = false) {
      const origin = recommended ? 'recommend' : 'list';
      const wasOpen = expanded === id && expandedOrigin === origin;
      expanded = wasOpen ? null : id;
      expandedOrigin = origin;
      renderList();
      if (keyboard) [...(recommended ? recommendBox : listBox).querySelectorAll(recommended ? '.fun-recommend-card' : '.fun-card')]
        .find((node) => node.getAttribute('data-place-id') === id)?.focus?.();
      if (!wasOpen) {
        // 滚的是**整格**（卡 + 详情），不是只滚卡片：
        // 卡片恰好贴在视口底部时，只保证卡片可见等于详情还在屏幕外。
        const active = (recommended ? recommendBox : listBox).querySelector('.fun-card-active');
        const target = active?.parentNode ?? active;
        // 真 DOM 有 scrollIntoView；测试桩没有，判一下再用。
        if (target && typeof target.scrollIntoView === 'function') {
          target.scrollIntoView({ block: 'nearest', behavior: 'auto' });
        }
      }
    }

    const detail = (p) => {
      const d = el('div', { class: 'fun-detail' },
        el('div', { class: 'fun-detail-top' },
          el('h4', { text: p.name },
            p.overridden ? el('span', { class: 'fun-chip fun-chip-on', text: '已改', style: { marginLeft: '6px' } }) : null),
          el('div', { class: 'fun-detail-actions' },
            p.state !== 'closed' && !exhausted && data.outing?.available === true && (!data.session || data.session.placeId === p.id)
              ? el('button', { type: 'button', class: 'fun-primary', disabled: blocked ? 'disabled' : null,
                onclick: (ev) => { ev?.stopPropagation?.(); outingPlace = p.id; void goOuting(); } },
              outingAction === 'outingGo' ? '正在逛…' : goLabel) : null,
            el('button', {
              class: 'fun-detail-close',
              type: 'button',
              title: '收起',
              onclick: (ev) => {
                // 卡片自己也绑了 onclick：不拦住的话会先收起再被卡片重新展开。
                ev?.stopPropagation?.();
                expanded = null;
                renderList();
              },
            }, '收起'))),
        sceneArt(p, true),
        el('p', { class: 'fun-dim', text: `${p.kindLabel} · ${p.crowdLabel} · ${p.hours.open}–${p.hours.close} · ${p.stateLabel}` }),
        // 此刻的那段描写：有阶段的场所显示的是「这会儿的样子」，不是通用那段。
        el('p', { class: 'fun-detail-desc', text: p.desc }),
        // 时段一览：让她和主人都看得出「换个时间来是另一副样子」。
        (p.phases && p.phases.length > 1)
          ? el('div', {},
            el('div', { class: 'fun-sec', text: '不同时段' }),
            el('div', { class: 'fun-phases' }, p.phases.map((ph) => el('span', {
              class: ph.label === p.phase ? 'fun-chip fun-chip-phase fun-chip-on' : 'fun-chip',
              title: `${ph.from}–${ph.to}`,
              text: `${ph.label} ${ph.from}–${ph.to}`,
            }))))
          : null,
        // 三块并成一排：能逛的 / 纪念品 / 拍照点，省纵向高度（原来三个小节摞起来很高）。
        el('div', { class: 'fun-detail-cols' },
          el('div', { class: 'fun-detail-col' },
            el('div', { class: 'fun-sec', text: '能逛的' }),
            el('ul', { class: 'fun-list' }, p.areas.map((a) => el('li', { text: a })))),
          el('div', { class: 'fun-detail-col' },
            el('div', { class: 'fun-sec', text: '纪念品' }),
            el('div', { class: 'fun-chips' }, p.souvenirs.map((s) => el('span', { class: 'fun-chip' }, itemIcon(s), s))),
            el('div', { class: 'fun-sec', text: '拍照点' }),
            el('div', { class: 'fun-chips' }, p.photoSpots.map((s) => el('span', { class: 'fun-chip', text: s }))),
            p.food
              ? el('div', {},
                el('div', { class: 'fun-sec', text: `能${p.food.verb}的` }),
                el('div', { class: 'fun-chips' }, p.food.items.map((s) => el('span', { class: 'fun-chip', text: s }))),
                el('div', { class: 'fun-note', text: `味道不在这儿——装了「鱼的每一天」才有九维口感，没装就只知道${p.food.verb}了什么。` }))
              : null)),
        el('div', { class: 'fun-scene' },
          p.hasScene
            ? el('span', {}, '生图时 ', el('b', { text: `scene 填「${p.scene}」` }), `，outfits 建议「${p.outfit}」`)
            : el('span', {}, '素材库里没有这处的场景，生图时 ', el('b', { text: 'scene 不用填' }), '，把地方写进 prompt 就行')),
        el('div', { class: 'fun-note', text: '要改这处地点（名字、描写、时间、能逛的、纪念品、画风、封面、关联），请到「地点册」——那里是唯一的编辑器。' }));

      d.appendChild(historyView(p.id));
      return d;
    };

    renderList();
    restoreFocus();
  };

  const load = async () => {
    const sequence = ++loadSequence;
    try {
      const data = await ctx.invoke('list');
      if (sequence !== loadSequence || ctx.signal?.aborted) return;
      if (!data?.ok) throw new Error(data?.error ?? '返回不正常');
      if (notice?.stamp && (notice.tripId !== data.session?.id || notice.stamp !== data.session?.stamp)) {
        notice = null;
      } else if (!outingAction && currentData) {
        const previous = currentData.session ?? currentData.draft;
        const next = data.session ?? data.draft;
        if (previous?.id !== next?.id || previous?.stamp !== next?.stamp || Boolean(currentData.draft) !== Boolean(data.draft)) notice = null;
      }
      status.replaceChildren();
      render(data);
    } catch (err) {
      if (sequence !== loadSequence || ctx.signal?.aborted) return;
      if (currentData) status.replaceChildren(errorCard(err, load, true));
      else {
        status.replaceChildren();
        body.replaceChildren(heading('今天，想去哪儿？', '有些地方适合热闹，有些地方适合慢慢待着。'),
          el('div', { class: 'fun-error-state' }, errorCard(err, load)));
      }
    }
  };

  function outingResult() {
    return el('div', { class: 'fun-meta fun-outing-result', role: notice.error ? 'alert' : 'status',
      tabindex: '-1', text: notice.text });
  }

  async function goOuting(step) {
    if (outingAction || closing || currentData?.outing?.available !== true || (choice && !step)) return;
    const { collectOnly, ...selection } = step ?? {};
    const payload = step ? { ...selection, notify: outingNotify } : { place: outingPlace, steps: outingSteps, notify: outingNotify,
      ...(currentData.current?.kind === 'route' ? { routeId: currentData.current.id } : {}),
      ...(currentData.session ? { tripId: currentData.session.id, stamp: currentData.session.stamp } : {}) };
    outingAction = collectOnly ? 'outingCollect' : step ? 'outingStep' : 'outingGo';
    notice = null;
    ++loadSequence;
    render(currentData);
    try {
      const result = await ctx.invoke(outingAction, [payload]);
      const batch = result.batch;
      if (!result.ok) notice = { text: result.error || result.text || '未能更新行程，请刷新后重试。', error: true };
      else if (step) {
        choice = null;
        const photoNotice = {
          sent: '已向主对话发送拍照提示，由她决定是否生图。',
          off: '已记录拍照点。通知已关闭，未发送生图提示。',
          failed: '已记录拍照点。主对话未收到拍照提示，无需重复游逛。',
        }[result.photoNotice];
        notice = { tripId: result.tripId, stamp: result.stamp,
          text: [result.text, result.visit?.note && `备注 · ${result.visit.note}`, photoNotice].filter(Boolean).join('\n') };
      } else if (batch) notice = { text: [
        `${batch.requested === 1 ? '本次' : '批量'}逛了 ${batch.completed} 处，剩 ${batch.remaining} 步未走。`,
        ...batch.visits.map(({ area, event }) => event ? `${area} · ${event}` : area),
        batch.stop !== 'requested' ? batch.reason : '',
      ].filter(Boolean).join('\n') };
      else notice = { text: '已进门。选一处自己逛，或选步数随便逛。' };
    } catch (error) {
      notice = { text: error?.message ?? String(error), error: true };
    } finally {
      if (!ctx.signal?.aborted) {
        currentData = { ...currentData, outing: { ...currentData.outing, available: false, reason: '请刷新确认当前行程。' } };
        await load();
        outingAction = '';
        render(currentData);
        body.querySelector('.fun-outing-result')?.focus?.();
      }
    }
  }

  function settlement(trip) {
    const busy = outingAction ? 'disabled' : null;
    const card = el('section', { class: 'fun-live fun-settlement', 'aria-label': '本趟结算', tabindex: '-1' },
      el('div', { class: 'fun-live-summary' }, el('h3', { text: trip.placeName }), createBadge('已收进回忆手账', 'open')),
      el('div', { class: 'fun-meta', text: [trip.day, trip.company && `同行 · ${trip.company}`, `走过 ${trip.visited.length} 处`, `纪念品 ${trip.souvenirs.length} 件`, `拍照点 ${trip.photos.length} 个`].filter(Boolean).join(' · ') }),
      !showTrip && trip.postcard ? el('p', { class: 'fun-postcard', text: trip.postcard }) : null,
      !showTrip && trip.events.length ? el('p', { class: 'fun-note', text: trip.events.at(-1) }) : null,
      el('div', { class: 'fun-draft-actions' },
        el('button', { type: 'button', 'aria-expanded': String(showTrip), 'data-focus-key': 'outing-detail',
          onclick: () => { showTrip = !showTrip; render(currentData); } }, showTrip ? '收起详情' : '查看这趟'),
        el('button', { type: 'button', disabled: trip.kept ? 'disabled' : busy,
          onclick: () => { void changeTrip('keepTrip', trip); } }, trip.kept ? '已珍藏' : '珍藏行程'),
        el('button', { type: 'button', disabled: busy, onclick: () => { savedTrip = null; notice = null; render(currentData); } }, '再选地点')),
      showTrip ? tripDetails(trip) : null);
    return card;
  }

  async function changeTrip(method, trip) {
    if (outingAction) return;
    outingAction = method;
    ++loadSequence;
    notice = null;
    render(currentData);
    try {
      const result = await ctx.invoke(method, [{ id: trip.id, ...(trip.stamp ? { stamp: trip.stamp } : {}) }]);
      if (!result?.ok) throw new Error(result?.error ?? '行程更新失败');
      if (method === 'keepTrip') {
        savedTrip = { ...trip, kept: true };
        notice = { text: '已珍藏这趟行程。' };
      } else {
        notice = { text: result.text || '行程已更新。' };
        savedTrip = result.trip ?? null;
        showTrip = false;
        // 写入成功而重读失败时，不再允许从旧页面重复提交。
        currentData = { ...currentData, current: null, session: null, draft: null,
          outing: { ...currentData.outing, available: false, reason: '请刷新确认当前行程。' } };
      }
    } catch (err) {
      notice = { text: err?.message ?? String(err), error: true };
    } finally {
      closing = null;
      if (!ctx.signal?.aborted && method !== 'keepTrip') await load();
      outingAction = '';
      if (!ctx.signal?.aborted) {
        render(currentData);
        body.querySelector(savedTrip && !notice.error ? '.fun-settlement' : '.fun-outing-result')?.focus?.();
      }
    }
  }

  const refresh = ({ passive = false } = {}) => {
    if (passive && outingAction) return;
    return load();
  };

  void load();
  // 状态会随时间变（几点、开没开）：一分钟刷一次就够，不打断操作；隐藏页签不浪费请求。
  if (typeof ctx.interval === 'function') ctx.interval(() => { if (!outingAction && !root.hidden) void load(); }, 60000);
  return { refresh };
}

// ---------------------------------------------------------------------------
// book —— 纪念册
// ---------------------------------------------------------------------------

function memoryEmpty(ctx, title, description) {
  const empty = createEmptyState({ title, description });
  empty.classList.add('fun-empty');
  empty.appendChild(el('a', { class: 'fun-ui-button fun-ui-button-primary fun-memory-outing',
    href: `#/provider/${encodeURIComponent(ctx.pageId || 'world:fun')}/outing`, text: '前往「自己去逛」' }));
  return empty;
}

function mountBook(ctx) {
  const storyTrip = tripLookup(ctx, 'trip', 'id', '回看途中冒险');
  const fold = panelFolds();
  const root = ctx.root;
  root.replaceChildren();
  const box = shell(root);
  box.classList.add('fun-ui', 'fun-memories');
  const body = el('div');
  box.appendChild(body);
  let bookTab = 'all';
  let bookKeyword = '';
  let bookPlace = '';
  let bookDate = '';
  const expandedTrips = new Set();
  const status = feedback(box);
  body.appendChild(el('div', { class: 'fun-loading', role: 'status', text: '正在翻开纪念册…' }));
  const pending = new Set();
  const errors = new Map();
  let bookNotice = '';
  let currentData = null;
  let loadSequence = 0;
  let loading = false;
  let refreshButton = null;
  const render = (data) => {
    const restoreFocus = rememberFocus(body);
    currentData = data;
    refreshButton = el('button', {
      type: 'button',
      class: 'fun-ui-button fun-ui-button-ghost',
      disabled: loading || pending.size ? 'disabled' : null,
      onclick: () => { void load(); },
    }, '刷新手账');
    body.replaceChildren(actionHeading('回忆手账', '', refreshButton));
    if (bookNotice) body.appendChild(el('div', { class: 'fun-note fun-book-notice', role: 'status', text: bookNotice }));
    if (data.current?.kind === 'route') body.appendChild(createBanner(data.current.hint));
    if (data.session) body.appendChild(createCard({ className: 'fun-live', title: '正在逛 · ' + data.session.placeName,
      badge: createBadge('进行中', 'open'), body: [data.session.summary, data.current?.hint].filter(Boolean).join(' ') }));
    else if (data.draft) body.appendChild(createCard({ className: 'fun-live', title: '未完行程 · ' + data.draft.placeName,
      badge: createBadge('等待继续', 'warm'), body: data.current?.hint || '这趟还没有收进手账，回到「自己去逛」即可继续。' }));

    const tabs = el('nav', { class: 'fun-tabs', 'aria-label': '纪念册分类' });
    for (const [id, label] of [['all', '全部行程'], ['kept', '珍藏']]) tabs.appendChild(el('button', {
      type: 'button', 'aria-pressed': String(bookTab === id), onclick: () => { bookTab = id; render(currentData); },
    }, label));
    if (!data.total && !(data.keepsakeCount > 0)) {
      body.appendChild(tabs);
      body.appendChild(memoryEmpty(ctx, '纪念册还是空的', data.session || data.draft
        ? '这趟行程还在路上，回家收好后就能在这里翻看。'
        : '去「自己去逛」选个地方，逛一逛再回家，第一趟行程就会留在这里。'));
      restoreFocus();
      return;
    }
    const overview = fold('book-totals', '行程统计与常去的地方', createCard({ className: 'fun-memory-overview', body: el('div', { class: 'fun-stats' },
      stat(data.totalRecent ?? data.total, '近期行程'), stat(data.keepsakeCount ?? 0, '珍藏'),
      stat(data.visitedAreaCount, '处逛过'), stat(data.souvenirCount, '件纪念品'), stat(data.photoCount, '张照片')) }));
    if (data.mostVisited?.length) overview.appendChild(el('div', { class: 'fun-chips fun-visited-history' },
      data.mostVisited.slice(0, 8).map((m) => el('span', { class: 'fun-chip', text: `${m.name} ×${m.times}` }))));
    const main = el('div', { class: 'fun-book-main' });
    body.append(main, overview);
    main.appendChild(tabs);
    const search = el('input', { class: 'fun-book-search', type: 'search', placeholder: '搜地点、同行人、日期、备注或沿途回忆', value: bookKeyword, 'aria-label': '搜索纪念册', 'data-focus-key': 'book-search' });
    const placeOptions = new Map((data.trips ?? []).map((trip) => [trip.placeId, trip.placeName]));
    if (bookPlace && !placeOptions.has(bookPlace)) bookPlace = '';
    const place = el('select', { class: 'fun-book-place', 'aria-label': '按地点筛选行程', 'data-focus-key': 'book-place' },
      el('option', { value: '', text: '所有地点' }), [...placeOptions].map(([id, name]) => el('option', { value: id, text: name })));
    place.value = bookPlace;
    const days = [...new Set((data.trips ?? []).map((trip) => trip.day || 'unknown'))];
    if (bookDate && !days.includes(bookDate)) bookDate = '';
    const date = el('select', { class: 'fun-book-date', 'aria-label': '按日期筛选行程', 'data-focus-key': 'book-date' },
      el('option', { value: '', text: '所有日期' }), days.map((day) => el('option', { value: day, text: day === 'unknown' ? '日期不详' : day })));
    date.value = bookDate;
    const reset = el('button', { type: 'button', class: 'fun-ui-button fun-ui-button-ghost', text: '清除筛选', onclick: () => {
      bookKeyword = bookPlace = bookDate = ''; search.value = place.value = date.value = ''; renderResults(); search.focus();
    } });
    main.appendChild(fold('book-search', '搜索与筛选', el('div', { class: 'fun-album-filters' },
      el('label', { class: 'fun-memory-filter-field' }, '搜索回忆', search),
      el('label', { class: 'fun-memory-filter-field' }, '地点', place),
      el('label', { class: 'fun-memory-filter-field' }, '日期', date), reset)));
    const results = el('div', { class: 'fun-book-results' }); main.appendChild(results);
    const allTrips = data.trips ?? [];
    const textFor = (trip) => [trip.placeName, trip.company, trip.day, trip.note, trip.summary,
      ...(trip.visited ?? []).map((area) => typeof area === 'string' ? area : area.area), ...(trip.events ?? []),
      ...(trip.souvenirs ?? []), ...(trip.photos ?? []), ...(trip.choices ?? []).map((choice) => choice.event + ' ' + choice.result),
      ...(trip.timeline ?? []).map((entry) => entry.text)].filter(Boolean).join(' ').toLowerCase();
    const renderResults = () => {
      results.replaceChildren();
      const keyword = bookKeyword.trim().toLowerCase();
      const trips = allTrips.filter((trip) => {
        if (bookTab === 'kept' && !trip.kept) return false;
        if (bookPlace && trip.placeId !== bookPlace) return false;
        if (bookDate && (trip.day || 'unknown') !== bookDate) return false;
        if (!keyword) return true;
        return textFor(trip).includes(keyword);
      });
      if (keyword || bookPlace || bookDate) results.appendChild(el('div', { class: 'fun-note', role: 'status', text: '找到 ' + trips.length + ' 趟行程。' }));
      const appendTrip = (trip, parent) => {
        const open = expandedTrips.has(trip.id);
        const toggleKeep = async () => {
          if (pending.has(trip.id)) return;
          pending.add(trip.id); errors.delete(trip.id);
          if (refreshButton) refreshButton.disabled = true;
          renderResults();
          try {
            const result = await ctx.invoke('favorite', [{ id: trip.id, keep: !trip.kept }]);
            if (!result?.ok) throw new Error(result?.error ?? '珍藏状态保存失败');
            bookNotice = result.notice || (result.kept
              ? `已珍藏「${trip.placeName}」这一趟，之后仍可在纪念册查看。`
              : result.movedToTrash
                ? `已取消珍藏「${trip.placeName}」这一趟；因近期纪念册已满 40 趟，唯一副本已暂移至「故事手账 → 故事足迹 → 回收站」以免丢失，随时可恢复。`
                : result.movedToRecent
                  ? `已取消珍藏「${trip.placeName}」这一趟；已移回近期行程手账保留。`
                  : `已取消珍藏「${trip.placeName}」这一趟；近期行程手账中的记录不受影响。`);
            await load(true);
          } catch (error) { bookNotice = ''; errors.set(trip.id, error?.message ?? String(error)); }
          finally { pending.delete(trip.id); render(currentData ?? data); }
        };
        const featured = trip === trips[0] && !keyword && !bookPlace && !bookDate;
        const card = createCard({ className: `fun-trip fun-ticket${featured ? ' fun-ticket-featured' : ''}` });
        const preview = trip.postcard && !open
          ? (trip.souvenirs?.length ? `带回了${trip.souvenirs.join('、')}` : '') : trip.summary;
        const text = el('div', { class: featured ? 'fj-copy' : 'fun-ticket-copy' },
            el('div', { class: 'fun-trip-head' }, el('span', { class: 'fun-trip-name', text: trip.placeName }),
              trip.auto ? createBadge('自己出门', 'open') : null,
              trip.kept ? createBadge('已珍藏', 'warm') : null,
              el('span', { class: 'fun-trip-when', text: (() => {
                const enteredHm = trip.enteredHm || '时间不详';
                const leftHm = trip.leftHm || '时间不详';
                const when = enteredHm === leftHm ? enteredHm : `${enteredHm}–${leftHm}`;
                return when + (trip.stayedMin ? ` · ${trip.stayedMin} 分钟` : '');
              })() })),
            trip.postcard && !open ? el('div', { class: 'fun-postcard', 'aria-label': '明信片', text: trip.postcard }) : null,
            preview ? el('div', { class: 'fun-trip-sum', text: preview }) : null,
            trip.company && !open ? el('div', { class: 'fun-trip-extras', text: `同行 · ${trip.company}` }) : null,
            el('div', { class: 'fun-trip-actions' },
              el('button', { type: 'button', class: 'fun-detail-toggle', 'data-trip-id': trip.id, 'aria-expanded': String(open), onclick: () => {
                if (open) expandedTrips.delete(trip.id); else expandedTrips.add(trip.id);
                renderResults();
                [...results.querySelectorAll('.fun-detail-toggle')].find((button) => button.getAttribute('data-trip-id') === trip.id)?.focus?.();
              } }, open ? '收起详情' : '查看详情'),
              el('button', { type: 'button', disabled: pending.has(trip.id) ? 'disabled' : null, onclick: toggleKeep }, pending.has(trip.id) ? '保存中…' : trip.kept ? '取消珍藏' : '珍藏'),
              errors.has(trip.id) ? el('span', { class: 'fun-trip-error', role: 'alert', text: errors.get(trip.id) }) : null));
        card.appendChild(el('div', { class: 'fun-ticket-main' },
          el('div', { class: featured ? 'fj-cover' : 'fun-ticket-line' }, postcardArt(trip), text)));
        card.setAttribute('data-trip-id', trip.id);
        if (open) card.querySelector('.fun-ticket-main').appendChild(tripDetails(trip, storyTrip));
        parent.appendChild(card);
      };
      let previousDay = null;
      for (const trip of trips) {
        if (trip.day !== previousDay) { results.appendChild(el('div', { class: 'fun-date', text: trip.day || '日期不详' })); previousDay = trip.day; }
        appendTrip(trip, results);
      }
      if (!trips.length) {
        const filtered = Boolean(keyword || bookPlace || bookDate);
        const empty = filtered || bookTab === 'kept' ? createEmptyState({
          title: filtered ? '没有匹配的行程' : '还没有珍藏的行程。',
          description: filtered ? '试试其他地点、日期或搜索词。' : '在全部行程中点「珍藏」，就能把喜欢的日子留在这里。',
          actionLabel: filtered ? '清除筛选' : '查看全部行程', onAction: () => {
            bookTab = 'all'; bookKeyword = bookPlace = bookDate = ''; render(currentData);
          } }) : memoryEmpty(ctx, '还没有可回看的行程。', '前往「自己去逛」完成一趟行程，再来翻翻手账。');
        empty.classList.add('fun-empty'); results.appendChild(empty);
      }
    };
    search.addEventListener('input', () => { bookKeyword = search.value; renderResults(); });
    place.addEventListener('change', () => { bookPlace = place.value; renderResults(); });
    date.addEventListener('change', () => { bookDate = date.value; renderResults(); });
    renderResults();
    restoreFocus();
  };

  const stat = (n, label) => el('div', { class: 'fun-stat' },
    el('b', { text: String(n) }), el('span', { text: label }));

  const load = async (propagate = false) => {
    const sequence = ++loadSequence;
    loading = true;
    if (refreshButton) refreshButton.disabled = true;
    try {
      const data = await ctx.invoke('list');
      if (sequence !== loadSequence || ctx.signal?.aborted) return;
      if (!data?.ok) throw new Error(data?.error ?? '返回不正常');
      loading = false;
      status.replaceChildren();
      render(data);
    } catch (err) {
      if (sequence !== loadSequence || ctx.signal?.aborted) return;
      loading = false;
      if (refreshButton) refreshButton.disabled = pending.size > 0;
      if (propagate) throw err;
      if (currentData) status.replaceChildren(errorCard(err, load, true));
      else {
        status.replaceChildren();
        body.replaceChildren(heading('那些一起出门的日子。', '每一趟都留在这里，想起时再翻一翻。'),
          el('div', { class: 'fun-error-state' }, errorCard(err, load)));
      }
    }
  };

  const refresh = ({ passive = false } = {}) => {
    if (passive && pending.size) return;
    return load();
  };

  void load();
  if (typeof ctx.interval === 'function') ctx.interval(() => { if (!root.hidden && !pending.size) void load(); }, 60000);
  return { refresh };
}

/**
 * 纪念品架：跨趟归集的收藏 + 每处的集齐进度。
 *
 * 数据全部由服务端的 `shelf/list` 算好（`keepsakes.js` 是纯函数），
 * 这里只负责画。**不自己聚合、不自己算日期**——两边各算一遍必然会不一致。
 */
function mountShelf(ctx) {
  const fold = panelFolds();
  const root = ctx.root;
  root.replaceChildren();
  const box = shell(root);
  box.classList.add('fun-ui', 'fun-memories');
  const body = el('div');
  box.appendChild(body);
  const status = feedback(box);
  let currentData = null;
  let shelfPlace = '';
  let shelfQuery = '';
  let loadSequence = 0;
  let loading = false;
  let refreshButton = null;
  const expandedKeepsakes = new Set();
  body.appendChild(el('div', { class: 'fun-loading', role: 'status', text: '正在整理纪念品架…' }));

  const stat = (n, label) => el('div', { class: 'fun-stat' },
    el('b', { text: String(n) }), el('span', { text: label }));

  const pct = (part) => `${part.done}/${part.total}`;
  const memoryTrip = tripLookup(ctx, 'trip', 'id', '回看这趟行程');

  // 展示柜是跨地点的一格一格；服务端给了扁平 items 就用它，没有就从按地点归集里摊平。
  const shelfKeepsakes = (data) => {
    if (Array.isArray(data.items) && data.items.length) return data.items;
    return (data.byPlace ?? []).flatMap((group) => (group.items ?? [])
      .map((item) => ({ ...item, placeName: item.placeName || group.placeName })));
  };

  const keepsakeCard = (it) => {
    const key = `${it.placeName}::${it.name}`;
    const isOpen = expandedKeepsakes.has(key);
    const details = el('details', { class: 'fun-keepsake', open: isOpen ? 'open' : null },
      el('summary', null, itemIcon(it.name), el('strong', { text: it.name }),
        el('span', { class: 'fun-keepsake-place', text: `${it.placeName || '未记地点'}${it.firstDay ? ` · ${it.firstDay}` : ''}` }),
        createBadge(it.times > 1 ? `收藏 ${it.times} 次` : '收藏 1 次', 'warm')),
      createCard({ className: 'fun-keepsake-records', body: [
        it.lastDay && it.firstDay !== it.lastDay ? el('div', { class: 'fun-note', text: `最近带回 · ${it.lastDay}` }) : null,
        it.archivedCount ? el('div', { class: 'fun-note', text: `${it.archivedCount} 次收藏仅保留账本，详细行程已不在近期记录中。` }) : null,
        ...(it.memories ?? []).map((m) => el('div', { class: 'fun-trip-sum' },
          el('div', { text: `${m.day || '日期不详'} · ${m.summary}` }),
          m.purchased ? el('div', { class: 'fun-note', text: `购于 ${m.purchased}` }) : null,
          m.discovery ? el('div', { text: `${m.discoveryArea || '途中'} · ${m.discovery}` }) : null,
          m.storyTitle ? el('div', { text: `同行故事《${m.storyTitle}》` }) : null,
          m.note ? el('div', { text: `你记的：${m.note}` }) : null,
          m.id ? memoryTrip(m.id) : null))] }));
    details.open = isOpen;
    details.addEventListener('toggle', () => {
      if (details.open) expandedKeepsakes.add(key);
      else expandedKeepsakes.delete(key);
    });
    return details;
  };

  const render = (data) => {
    const restoreFocus = rememberFocus(body);
    currentData = data;
    refreshButton = el('button', {
      type: 'button',
      class: 'fun-ui-button fun-ui-button-ghost',
      disabled: loading ? 'disabled' : null,
      onclick: () => { void load(); },
    }, '刷新珍藏柜');
    body.replaceChildren(actionHeading('珍藏柜', '', refreshButton));
    const totals = fold('shelf-totals', '收藏统计与探索进度');
    const progressRows = Array.isArray(data.progress) ? data.progress : [];
    if (progressRows.length) {
      const visitedPlaces = Number.isFinite(data.visitedPlaces) ? data.visitedPlaces : progressRows.filter((place) => place.visits > 0).length;
      const placeCount = progressRows.length;
      const pieces = Number.isFinite(data.pieces) ? data.pieces : 0;
      totals.appendChild(el('section', { class: 'fun-global-progress', 'aria-label': '全图鉴探索进度' },
        el('div', { text: `已踏足 ${visitedPlaces} / ${placeCount} 处地点 · 收集 ${pieces} 件纪念品` }),
        el('progress', { class: 'fun-progress', max: placeCount, value: Math.min(visitedPlaces, placeCount),
          'aria-label': `已踏足 ${visitedPlaces} / ${placeCount} 处地点` })));
    }
    if (!data.total) {
      body.appendChild(memoryEmpty(ctx, '架子上还什么都没有', '去「自己去逛」带回一件纪念品，这里会记录它来自哪里、连着哪一天。'));
    }

    totals.appendChild(createCard({ className: 'fun-memory-overview', body: el('div', { class: 'fun-stats' },
      stat(data.total, '样东西'),
      stat(data.pieces, '件'),
      stat(data.places, '处地方'),
      stat(data.completePlaces, '处逛遍')) }));

    totals.appendChild(el('div', { class: 'fun-note', text: '收藏账本长期保留。详细行程可查看最近 40 趟与珍藏行程。进度按当前场所清单统计，移除或改名不删除旧回忆。' }));

    // 展示柜：所有东西按带回的日期排开，归在哪一处写在格子里，不再分块占版面。
    const keepsakes = shelfKeepsakes(data);
    const shelves = (data.byPlace ?? []).filter((group) => (group.items ?? []).length);
    if (keepsakes.length) {
      const places = [...new Set(keepsakes.map((item) => item.placeName || '未记地点'))];
      if (!places.includes(shelfPlace)) shelfPlace = '';
      const place = el('select', { 'aria-label': '按地点筛选纪念品', 'data-focus-key': 'shelf-place' },
        el('option', { value: '', text: '所有地点' }), places.map((name) => el('option', { value: name, text: name })));
      place.value = shelfPlace;
      const search = el('input', { type: 'search', class: 'fun-search', 'data-focus-key': 'shelf-search',
        'aria-label': '搜索纪念品、地点或故事', placeholder: '搜索纪念品、地点或故事' });
      search.value = shelfQuery;
      const cabinet = el('div', { class: 'fun-shelf-cabinet' });
      const count = el('span', { role: 'status', class: 'fun-note' });
      const paintCabinet = () => {
        const query = shelfQuery.trim().toLowerCase();
        const visible = keepsakes.filter((item) => {
          if (shelfPlace && (item.placeName || '未记地点') !== shelfPlace) return false;
          return !query || [item.name, item.placeName, ...(item.memories ?? []).map((m) => m.storyTitle)]
            .some((value) => value?.toLowerCase().includes(query));
        });
        cabinet.replaceChildren(...visible.map(keepsakeCard));
        count.textContent = visible.length ? `${visible.length} 样纪念品` : '没有匹配的纪念品，试试其他关键词或地点。';
      };
      place.addEventListener('change', () => { shelfPlace = place.value; paintCabinet(); });
      search.addEventListener('input', () => { shelfQuery = search.value; paintCabinet(); });
      body.appendChild(el('div', { class: 'fun-shelf-filters' }, search, el('label', {}, '纪念品地点 ', place), count));
      body.appendChild(cabinet); paintCabinet();
      if (shelves.length) totals.appendChild(el('div', { class: 'fun-chips fun-shelf-places' },
        shelves.map((group) => el('span', { class: 'fun-chip', text: `${group.placeName} ${group.items.length} 样` }))));
    }
    body.appendChild(totals);

    // 进度：只列去过的。服务端已按「快逛遍的」排好，这里照顺序画。
    const visited = (data.progress ?? []).filter((p) => p.visits > 0);
    if (visited.length) {
      totals.appendChild(el('div', { class: 'fun-sec-row' },
        el('div', { class: 'fun-sec', text: '快要逛遍的地方' }),
        el('span', { class: 'fun-note', text: `逛过的 ${visited.length} 处 · 按当前地点内容统计` })));
      totals.appendChild(el('div', { class: 'fun-progress-grid' }, visited.map((p) => {
        const left = p.areas.left.length;
        return createCard({ className: 'fun-trip fun-progress-card', body: [
          el('div', { class: 'fun-trip-head' },
            el('span', { class: 'fun-trip-name', text: p.placeName }),
            el('span', { class: 'fun-trip-when', text: `去过 ${p.visits} 次 · ${p.percent}%` })),
          el('progress', { class: 'fun-progress', max: '100', value: String(p.percent), 'aria-label': `${p.placeName}探索进度 ${p.percent}%` }),
          el('div', { class: 'fun-meta', text: `逛过 ${pct(p.areas)}${p.souvenirs.total ? ` · 纪念品 ${pct(p.souvenirs)}` : ''}${p.photos.total ? ` · 拍过 ${pct(p.photos)}` : ''}` }),
          p.phases?.length ? el('div', { class: 'fun-note fun-visited-phases', text: `去过的时段：${p.phases.join('、')}` }) : null,
          left
            ? el('div', { class: 'fun-trip-sum', text: `还差：${p.areas.left.slice(0, 6).join('、')}${left > 6 ? ` 等 ${left} 处` : ''}` })
            : el('div', { class: 'fun-trip-sum', text: '这一处已经逛遍了。' })] });
      })));
    }
    restoreFocus();
  };

  const load = async () => {
    const sequence = ++loadSequence;
    loading = true;
    if (refreshButton) refreshButton.disabled = true;
    try {
      const data = await ctx.invoke('list');
      if (sequence !== loadSequence || ctx.signal?.aborted) return;
      if (!data?.ok) throw new Error(data?.error ?? '返回不正常');
      loading = false;
      status.replaceChildren();
      render(data);
    } catch (err) {
      if (sequence !== loadSequence || ctx.signal?.aborted) return;
      loading = false;
      if (refreshButton) refreshButton.disabled = false;
      if (currentData) status.replaceChildren(errorCard(err, load, true));
      else {
        status.replaceChildren();
        body.replaceChildren(heading('带回来的小东西。', '一件纪念品，连着一处地方，也连着那一天。'),
          el('div', { class: 'fun-error-state' }, errorCard(err, load)));
      }
    }
  };

  void load();
  if (typeof ctx.interval === 'function') ctx.interval(() => { if (!root.hidden) void load(); }, 60000);
  return { refresh: () => load() };
}

let panelSequence = 0;
function mergedPanel(ctx, sections, initial = 0) {
  ctx.root.replaceChildren();
  ensureStyle(ctx.root);
  const doc = ctx.root.ownerDocument;
  const nav = doc.createElement('div');
  const key = `fun-panel-${++panelSequence}`;
  let active = Math.min(Math.max(initial, 0), sections.length - 1);
  nav.className = 'fun-ui fun-panel-tabs';
  nav.setAttribute('role', 'tablist');
  nav.setAttribute('aria-orientation', 'horizontal');
  const panes = [];
  const buttons = [];
  const handles = [];
  const activate = (next, focus = false) => {
    const prev = active;
    active = (next + sections.length) % sections.length;
    sections.forEach((_, i) => {
      const selected = i === active;
      panes[i].hidden = !selected;
      buttons[i].setAttribute('aria-selected', selected ? 'true' : 'false');
      buttons[i].setAttribute('tabindex', selected ? '0' : '-1');
    });
    if (focus) buttons[active].focus();
    if (active !== prev) void handles[active]?.refresh?.({ passive: true });
  };
  sections.forEach((section, index) => {
    const pane = doc.createElement('section');
    const button = doc.createElement('button');
    pane.setAttribute('id', `${key}-panel-${index}`);
    pane.hidden = index !== active;
    pane.setAttribute('role', 'tabpanel');
    pane.setAttribute('aria-labelledby', `${key}-tab-${index}`);
    button.setAttribute('id', `${key}-tab-${index}`);
    button.type = 'button';
    button.textContent = section.title;
    button.setAttribute('role', 'tab');
    button.setAttribute('aria-controls', pane.getAttribute('id'));
    button.setAttribute('aria-selected', index === active ? 'true' : 'false');
    button.setAttribute('tabindex', index === active ? '0' : '-1');
    button.addEventListener('click', () => activate(index));
    button.addEventListener('keydown', (event) => {
      if (event.key === 'ArrowRight' || event.key === 'ArrowDown') { event.preventDefault(); activate(index + 1, true); }
      else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') { event.preventDefault(); activate(index - 1, true); }
      else if (event.key === 'Home') { event.preventDefault(); activate(0, true); }
      else if (event.key === 'End') { event.preventDefault(); activate(sections.length - 1, true); }
    });
    buttons.push(button);
    panes.push(pane);
    nav.appendChild(button);
    ctx.root.appendChild(pane);
    const childCtx = { ...ctx, root: pane, invoke: (method, args = []) => ctx.invoke(method, [...args, { __panelSource: section.source }]) };
    handles[index] = section.mount(childCtx);
  });
  ctx.root.prepend(nav);
  return { refresh: () => handles[active]?.refresh?.() };
}

function mountOuting(ctx) {
  return mergedPanel(ctx, [
    { title: '此刻去逛', source: 'places', mount: mountPlaces },
    { title: '地点册', source: 'locations', mount: mountLocations },
  ]);
}

function mountJournal(ctx) {
  const handle = mergedPanel(ctx, [
    { title: '行程手账', source: 'book', mount: mountBook },
    { title: '珍藏柜', source: 'shelf', mount: mountShelf },
  ]);
  ctx.root.appendChild(roomBackupControl(ctx));
  return handle;
}

function mountStoryJournal(ctx) {
  const doc = ctx.root.ownerDocument;
  const main = doc.createElement('section');
  main.className = 'fun-story-host';
  const library = doc.createElement('section');
  library.className = 'fun-story-pane';
  // 作品库（已收录故事包）与编写表单拆到两个页签：这一块只在需要时挂一次，
  // 切页签只改 data-mode，草稿、列表和滚动位置都留着。
  ctx.root.replaceChildren(main);
  let authoring = null;
  let panel = null;
  const pane = () => {
    if (!authoring) {
      authoring = mountStories({ ...ctx, root: library, openEditor: () => {
        if (library.getAttribute('data-mode') !== 'author') panel?.goAuthor?.();
      }, lazyList: true, preview: ctx.preview === true,
      notebookCreate: (story) => panel.notebookCreate(story),
      onNotebookSaveStart: () => panel?.notebookSaveStart?.(),
      onNotebookSaved: (result, started, active) => panel?.notebookSaved?.(result, started, active) });
    }
    return library;
  };
  const show = (mode) => {
    pane();
    library.setAttribute('data-mode', mode);
    if (mode === 'packs') void authoring.ensureLoaded?.();
    return library;
  };
  panel = mountFishStory({
    ...ctx, root: main,
    authorNode: () => show('author'),
    packNode: () => show('packs'),
    openAuthor: () => { show('author'); authoring.expand(); },
    disposeAuthor: () => authoring?.dispose?.(),
  });
  injectSharedStyles(ctx.root);
  return panel;
}

export const testMounts = { places: mountPlaces, locations: mountLocations, story: mountFishStory, stories: mountStories, book: mountBook, shelf: mountShelf };

export default {
  panels: {
    outing: { mount: mountOuting },
    story: { mount: mountStoryJournal },
    journal: { mount: mountJournal },
  },
};
