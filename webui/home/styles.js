/**
 * 「家」面板的样式。根元素带 `fun fhm`：`.fun` 那层是 0.4.3 的「旅行手账」主题
 * token（纸色、圆角、focus ring、明暗与减少动画），这里只补房间自己的版式。
 *
 * 没有背景图时靠 `.fhm-room` 画一间纯 CSS 的屋子：一段墙、一扇窗、一条地板线、
 * 一块地毯。颜色全部走宿主变量，暗色主题下不会变成一块白板。
 */
export const HOME_STYLES = `
/* 自己的主题 token：家是第一块页签，宿主可能只挂载这一块，
   不能指望别的面板先把 .fun 那层样式注进来。 */
.fhm{--f-line:var(--border,#e3e4e3);--f-ink:var(--foreground,#1b1a1e);--f-dim:var(--muted-foreground,#5c5c60);
  --f-card:var(--surface,#fbfbfb);--f-soft:color-mix(in srgb,var(--surface,#fbfbfb) 92%,var(--foreground,#1b1a1e));
  --f-accent:var(--accent,#00a870);--f-warm:#e0862f;--f-mint:#00a870;--f-status-open:color-mix(in srgb,var(--f-accent) 68%,var(--f-ink));--f-status-out:color-mix(in srgb,#a45d1b 45%,var(--f-ink));
  font:13px/1.6 var(--sans,-apple-system,"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif);
  color:var(--f-ink,#1b1a1e);max-width:1040px;margin:0 auto;padding:4px 2px 22px}
.fhm *{box-sizing:border-box}
.fhm{min-width:0;container:fhm/inline-size}
.fhm-head{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:8px 2px 18px}
.fhm-kicker{margin:0;font-size:10.5px;letter-spacing:.08em;color:var(--f-dim,#6b6b70)}
.fhm-title{margin:3px 0 0;font-size:21px;line-height:1.25;font-weight:650;letter-spacing:.01em}
.fhm-sub{margin:5px 0 0;font-size:12.5px;line-height:1.6;color:var(--f-dim,#6b6b70)}
.fhm-feedback{font-size:12px;line-height:1.5;margin:2px 2px 8px;color:var(--f-dim,#6b6b70)}
.fhm-feedback:empty,.fhm-feedback[hidden]{display:none}
.fhm-feedback[data-tone="error"]{color:var(--f-status-out,#8c4f1f)}
.fhm-feedback[data-tone="ok"]{color:var(--f-status-open,#126947)}
.fhm-readonly-note{margin:8px 2px;padding:9px 11px;border:1px solid color-mix(in srgb,var(--f-status-out) 46%,var(--f-line));border-radius:10px;background:color-mix(in srgb,var(--f-status-out) 9%,var(--f-card));color:var(--f-ink);font-size:12px;line-height:1.6}
.fhm-refresh-hint{margin:0 2px 6px;font-size:10.5px;line-height:1.45;color:var(--f-dim,#6b6b70)}
.fhm-error-state{display:grid;place-items:center;min-height:220px;padding:18px 8px}
.fhm-error-card{display:flex;align-items:center;justify-content:center;gap:10px;flex-wrap:wrap;width:min(100%,460px);padding:18px;border:1px solid color-mix(in srgb,var(--f-status-out) 55%,var(--f-line));border-radius:14px;background:color-mix(in srgb,var(--f-status-out) 7%,var(--f-card));color:var(--f-ink);text-align:center}
.fhm-error-card p{margin:0;max-width:34ch}
.fhm-error-card button{font:inherit;padding:5px 12px;border-radius:999px;border:1px solid var(--f-status-out);background:var(--f-card);color:var(--f-ink);cursor:pointer}
.fhm-error-icon{font-size:18px;color:var(--f-status-out)}
.fhm-art-fallback-note{margin:6px 2px 0;padding:5px 9px;border-radius:8px;background:var(--f-card);color:var(--f-dim);font-size:10.5px;text-align:center}
.fhm-char-fallback{position:absolute;z-index:2;left:50%;bottom:22%;width:12%;aspect-ratio:1;border-radius:50% 50% 42% 42%;transform:translateX(-50%);background:color-mix(in srgb,var(--f-accent) 46%,var(--f-card));border:2px solid color-mix(in srgb,var(--f-ink) 30%,transparent);box-shadow:inset 0 -18px 0 color-mix(in srgb,var(--f-ink) 10%,transparent)}
.fhm-char-fallback:after{content:'🐟';position:absolute;inset:0;display:grid;place-items:center;font-size:clamp(18px,4vw,34px);filter:grayscale(.35)}

.fhm-stage-wrap{min-width:0}
.fhm-stage{position:relative;aspect-ratio:16/9;max-height:680px;min-height:320px;border:1px solid var(--f-line,#e3e4e3);border-radius:20px;overflow:hidden;background:var(--f-soft,#f3efe9);isolation:isolate;box-shadow:0 12px 36px color-mix(in srgb,var(--f-ink) 8%,transparent)}
.fhm-stage:focus-visible{outline:2px solid var(--f-accent,#00a870);outline-offset:2px}
.fhm-default-art{position:absolute;inset:0;z-index:0;display:block;pointer-events:none}
.fhm-bg{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:center;z-index:0;display:block}
.fhm-room{position:absolute;inset:0;z-index:0;
  background:
    linear-gradient(180deg,color-mix(in srgb,var(--f-warm,#e0862f) 10%,var(--f-soft,#f3efe9)) 0%,var(--f-soft,#f3efe9) 62%),
    linear-gradient(180deg,transparent 61%,color-mix(in srgb,var(--f-warm,#e0862f) 18%,var(--f-card,#fbfbfb)) 62%,color-mix(in srgb,var(--f-warm,#e0862f) 10%,var(--f-card,#fbfbfb)) 100%)}
.fhm-window{position:absolute;left:6%;top:14%;width:22%;height:42%;border-radius:8px 8px 4px 4px;
  background:linear-gradient(160deg,color-mix(in srgb,#cfe6f3 60%,var(--f-card,#fbfbfb)),color-mix(in srgb,#eaf4f8 45%,var(--f-card,#fbfbfb)) 60%,color-mix(in srgb,#f6fbfd 35%,var(--f-card,#fbfbfb)));
  border:3px solid color-mix(in srgb,var(--f-line,#e3e4e3) 80%,transparent);
  box-shadow:inset 0 0 22px color-mix(in srgb,#ffeebe 45%,transparent)}
.fhm-window::after{content:"";position:absolute;left:50%;top:0;bottom:0;width:3px;transform:translateX(-50%);background:color-mix(in srgb,var(--f-line,#e3e4e3) 85%,transparent)}
.fhm-sofa{position:absolute;right:9%;bottom:22%;width:30%;height:22%;border-radius:12px 12px 8px 8px;
  background:linear-gradient(180deg,color-mix(in srgb,var(--f-warm,#e0862f) 22%,var(--f-card,#fbfbfb)),color-mix(in srgb,var(--f-warm,#e0862f) 30%,var(--f-card,#fbfbfb)))}
.fhm-sofa::before{content:"";position:absolute;left:4%;right:4%;top:-30%;height:34%;border-radius:12px 12px 4px 4px;background:color-mix(in srgb,var(--f-warm,#e0862f) 18%,var(--f-card,#fbfbfb))}
.fhm-sofa::after{content:"";position:absolute;left:50%;top:8%;bottom:10%;width:1px;transform:translateX(-50%);
  background:color-mix(in srgb,var(--f-warm,#e0862f) 26%,transparent)}
.fhm-baseboard{position:absolute;left:0;right:0;bottom:22%;height:2px;background:color-mix(in srgb,var(--f-line,#e3e4e3) 70%,transparent)}
.fhm-rug{position:absolute;left:28%;bottom:6%;width:34%;height:16%;border-radius:50%;
  background:color-mix(in srgb,var(--f-warm,#e0862f) 14%,var(--f-card,#fbfbfb));border:1px dashed color-mix(in srgb,var(--f-line,#e3e4e3) 90%,transparent)}
.fhm-room-note{position:absolute;left:50%;top:44%;transform:translate(-50%,-50%);margin:0;font-size:11.5px;color:var(--f-dim,#6b6b70);text-align:center;line-height:1.7;z-index:1;pointer-events:none;width:80%}
.fhm-room-note b{display:block;font-weight:600;color:var(--f-ink,#1b1a1e);font-size:12.5px;margin-bottom:3px}

.fhm-light{position:absolute;inset:0;z-index:1;pointer-events:none;transition:background 240ms ease,opacity 240ms ease}
.fhm-light[data-phase="morning"]{background:linear-gradient(160deg,rgba(255,214,150,.15),rgba(255,236,205,.04));opacity:.7}
.fhm-light[data-phase="day"]{background:linear-gradient(160deg,rgba(255,246,224,.08),transparent 60%);opacity:.5}
.fhm-light[data-phase="dusk"]{background:linear-gradient(180deg,rgba(224,134,47,.16),rgba(120,60,90,.09));opacity:.7}
.fhm-light[data-phase="night"]{background:linear-gradient(180deg,rgba(38,52,92,.22),rgba(20,28,52,.16));opacity:.8}
.fhm-foreground{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;z-index:3;pointer-events:none}
.fhm-painting{position:absolute;z-index:1;left:34%;top:37%;width:12%;max-height:30%;object-fit:contain;
  transform:translateX(-50%);border-radius:2px;box-shadow:0 2px 6px rgba(24,24,30,.18)}
.fhm-stage[data-scene="cozy"] .fhm-painting{left:40%;top:11%;width:12%;height:12%;max-height:12%;padding:3px;box-sizing:border-box;
  border:2px solid color-mix(in srgb,var(--f-warm) 55%,var(--f-line));background:var(--f-card);box-shadow:0 3px 9px color-mix(in srgb,var(--f-ink) 18%,transparent)}
.fhm-stage[data-scene="cozy"][data-room-size="narrow"] .fhm-painting{left:49%;top:14%;width:16%}
.fhm-away-note{margin:12px 0 0;background:var(--f-card);color:var(--f-dim);font-size:12px;line-height:1.6;overflow-wrap:anywhere}
.fhm-away-note .fun-ui-banner{background:var(--f-card);color:var(--f-ink);border-radius:12px}

.fhm-char{position:absolute;z-index:2;max-width:46%;object-fit:contain;object-position:bottom center;transform:translateX(-50%);transform-origin:50% 100%;
  filter:none;transition:none;animation:fhm-char-in 180ms ease-out both,fhm-char-breathe 5.2s ease-in-out 180ms infinite}
.fhm-char-shadow{position:absolute;z-index:1;height:4%;min-height:10px;transform:translate(-50%,50%);
  border-radius:50%;pointer-events:none;
  background:radial-gradient(ellipse at center,rgba(77,58,70,.20),rgba(77,58,70,.08) 42%,transparent 72%);
  filter:blur(2.5px)}
@keyframes fhm-char-in{from{opacity:.2}to{opacity:1}}
@keyframes fhm-char-breathe{0%,100%{transform:translateX(-50%) scaleY(1)}50%{transform:translateX(-50%) scaleY(1.005)}}
.fhm-stage[data-editing="1"] .fhm-char{animation:none;cursor:grab;touch-action:none}
.fhm-char-hint{position:absolute;left:50%;bottom:7%;transform:translateX(-50%);margin:0;font-size:11px;color:var(--f-dim,#6b6b70);z-index:3;white-space:nowrap}

.fhm-status{position:absolute;left:16px;top:16px;margin:0;z-index:3;max-width:64%;padding:7px 13px;border-radius:13px;font-size:15px;line-height:1.45;font-weight:600;overflow-wrap:anywhere;
  background:color-mix(in srgb,var(--f-card,#fbfbfb) 88%,transparent);color:var(--f-ink,#1b1a1e);backdrop-filter:blur(4px)}
.fhm-place{position:absolute;right:16px;top:18px;margin:0;z-index:3;padding:5px 10px;border-radius:999px;font-size:11.5px;
  background:color-mix(in srgb,var(--f-card,#fbfbfb) 86%,transparent);color:var(--f-dim,#6b6b70);max-width:29%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.fhm-place[data-out="1"]{background:var(--f-card,#fbfbfb);color:var(--f-status-out,#8c4f1f);white-space:normal;overflow-wrap:anywhere;border-radius:12px;border:1px solid currentColor;box-shadow:0 4px 12px #0002;font-weight:650}
.fhm-note{position:absolute;left:16px;bottom:14px;max-width:calc(100% - 32px);width:fit-content;margin:0;z-index:3;padding:5px 10px;border-radius:10px;font-size:12px;line-height:1.5;overflow-wrap:anywhere;
  background:color-mix(in srgb,var(--f-card,#fbfbfb) 86%,transparent);color:var(--f-ink,#1b1a1e)}
.fhm-spot{position:absolute;z-index:4;width:26px;height:26px;border-radius:50%;transform:translate(-50%,-50%);
  border:1px solid color-mix(in srgb,var(--f-accent,#00a870) 60%,transparent);
  background:color-mix(in srgb,var(--f-accent,#00a870) 20%,var(--f-card,#fbfbfb));
  color:var(--f-accent,#00a870);font:inherit;font-size:18px;line-height:1;padding:0;cursor:pointer}
.fhm-spot:hover{border-color:var(--f-accent,#00a870);background:color-mix(in srgb,var(--f-accent,#00a870) 30%,var(--f-card,#fbfbfb))}
.fhm-spot:focus-visible{outline:2px solid var(--f-accent,#00a870);outline-offset:2px}
.fhm-spot-bubble{position:absolute;z-index:6;transform:translate(-50%,-130%);max-width:74%;padding:4px 8px;border-radius:8px;
  font-size:11px;line-height:1.5;color:var(--f-ink,#1b1a1e);background:color-mix(in srgb,var(--f-card,#fbfbfb) 94%,transparent);
  border:1px solid var(--f-line,#e3e4e3);white-space:normal;pointer-events:none}
.fhm-spot-bubble[hidden]{display:none}

.fhm-keepsake{position:absolute;z-index:1;transform:translate(-50%,-50%);width:30px;height:30px;border-radius:50%;
  border:1px solid color-mix(in srgb,var(--f-line,#e3e4e3) 80%,transparent);cursor:pointer;font-size:15px;line-height:1;
  background:color-mix(in srgb,var(--f-card,#fbfbfb) 78%,transparent);padding:0}
.fhm-keepsake:hover{border-color:var(--f-accent,#00a870)}
.fhm-keepsake:focus-visible{outline:2px solid var(--f-accent,#00a870);outline-offset:2px}
.fhm-keepsake-bubble{position:absolute;z-index:5;transform:translate(-50%,-120%);max-width:74%;padding:4px 8px;border-radius:8px;
  font-size:11px;line-height:1.5;color:var(--f-ink,#1b1a1e);background:color-mix(in srgb,var(--f-card,#fbfbfb) 94%,transparent);
  border:1px solid var(--f-line,#e3e4e3);white-space:normal;pointer-events:none}
.fhm-keepsake-bubble[hidden]{display:none}
.fhm-draft{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin:8px 2px 0;padding:8px 11px;border-radius:12px;
  border:1px dashed color-mix(in srgb,var(--f-warm,#e0862f) 55%,var(--f-line,#e3e4e3));
  background:color-mix(in srgb,var(--f-warm,#e0862f) 7%,var(--f-card,#fbfbfb))}
.fhm-draft-text{margin:0;font-size:12px;color:var(--f-ink,#1b1a1e)}
.fhm-draft button{font:inherit;font-size:11.5px;padding:3px 11px;border-radius:999px;cursor:pointer;border:1px solid var(--f-accent,#00a870);
  background:var(--f-accent,#00a870);color:#fff}
.fhm-draft button:disabled{opacity:.55;cursor:default}
.fhm-wish{margin:8px 2px 0;font-size:11.5px;line-height:1.6;color:var(--f-dim,#6b6b70)}
.fhm-plan{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin:8px 2px 0}
.fhm-plan-label{font-size:12px;color:var(--f-ink,#1b1a1e)}
.fhm-plan textarea{flex:1 1 240px;min-width:0;min-height:30px;resize:vertical;font:inherit;font-size:12px;line-height:1.5;
  padding:5px 9px;border:1px solid var(--f-line,#e3e4e3);border-radius:10px;background:var(--f-soft,#f3efe9);color:var(--f-ink,#1b1a1e)}
.fhm-plan textarea:focus{border-color:var(--f-accent,#00a870);outline:none}
.fhm-plan button{font:inherit;font-size:12px;padding:4px 12px;border-radius:999px;cursor:pointer;border:1px solid var(--f-line,#e3e4e3);
  background:var(--f-card,#fbfbfb);color:var(--f-ink,#1b1a1e)}
.fhm-plan button:hover{border-color:var(--f-accent,#00a870)}
.fhm-plan .fhm-fine{margin-left:0}

.fhm-snaps{margin:10px 2px 0;border-top:1px dashed var(--f-line,#e3e4e3);padding-top:8px}
.fhm-snaps-head{display:flex;align-items:center;gap:8px}
.fhm-snaps-head button,.fhm-snap-row button{font:inherit;font-size:11px;padding:3px 9px;border-radius:999px;cursor:pointer;
  border:1px solid var(--f-line,#e3e4e3);background:var(--f-card,#fbfbfb);color:var(--f-ink,#1b1a1e)}
.fhm-snaps-head button:hover,.fhm-snap-row button:hover{border-color:var(--f-accent,#00a870)}
.fhm-snap-row{display:flex;align-items:center;gap:8px;flex-wrap:wrap;padding:3px 0;font-size:11.5px;color:var(--f-ink,#1b1a1e)}
.fhm-snap-main{flex:1 1 220px;min-width:0;word-break:break-word}
.fhm-snap-missing{font-size:10.5px;color:#c0453c}
.fhm-deps-empty{font-size:11px;color:var(--f-dim,#6b6b70);margin:3px 0}
.fhm-import{display:inline-flex;align-items:center;gap:6px;font-size:11px;color:var(--f-dim,#6b6b70);cursor:pointer}
.fhm-import input{font-size:10.5px;max-width:150px}
.fhm-backup textarea{width:100%;box-sizing:border-box;margin-top:6px;font:inherit;font-size:11px;padding:5px 8px;border-radius:8px;
  border:1px solid var(--f-line,#e3e4e3);background:var(--f-soft,#f3efe9);color:var(--f-ink,#1b1a1e)}

.fhm-pending{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin:8px 2px 0;padding:7px 10px;border-radius:10px;
  border:1px solid var(--f-line,#e3e4e3);background:color-mix(in srgb,var(--f-card,#fbfbfb) 88%,var(--f-soft,#f3efe9))}
.fhm-pending-label{font-size:11px;letter-spacing:.04em;color:var(--f-dim,#6b6b70)}
.fhm-pending-text{flex:1 1 260px;min-width:0;font-size:12px;line-height:1.5;color:var(--f-ink,#1b1a1e);word-break:break-word}
.fhm-pending button{font:inherit;font-size:11.5px;padding:3px 10px;border-radius:999px;cursor:pointer;
  border:1px solid var(--f-line,#e3e4e3);background:var(--f-card,#fbfbfb);color:var(--f-ink,#1b1a1e)}
.fhm-pending button:hover{border-color:var(--f-accent,#00a870)}
.fhm-pending textarea{flex:1 1 100%;min-height:30px;font:inherit;font-size:12px;padding:4px 8px;border-radius:8px;
  border:1px solid var(--f-line,#e3e4e3);background:var(--f-soft,#f3efe9);color:var(--f-ink,#1b1a1e);resize:vertical}

.fhm-chips{display:flex;gap:7px;flex-wrap:nowrap;overflow-x:auto;overflow-y:hidden;min-width:0;max-width:100%;padding:12px 12px 10px;scrollbar-width:thin;scrollbar-color:var(--f-line) transparent;overscroll-behavior-x:contain;
  mask-image:linear-gradient(to right,transparent,var(--f-ink) 10px,var(--f-ink) calc(100% - 10px),transparent)}
.fhm-chip{flex:none;font-size:12px;line-height:1.5;padding:5px 12px;border-radius:999px;cursor:pointer;white-space:nowrap;
  border:1px solid var(--f-line,#e3e4e3);background:var(--f-card,#fbfbfb);color:var(--f-dim,#6b6b70);font:inherit;font-size:12px}
.fhm-chip:hover{border-color:var(--f-accent,#00a870);color:var(--f-ink,#1b1a1e)}
.fhm-chip[aria-pressed="true"]{color:var(--f-ink,#1b1a1e);border-color:var(--f-accent,#00a870);
  background:color-mix(in srgb,var(--f-accent,#00a870) 12%,var(--f-card,#fbfbfb))}
.fhm-chip:disabled{opacity:.5;cursor:default}
.fhm-chip:focus-visible{outline:2px solid var(--f-accent,#00a870);outline-offset:2px}

.fhm-actions{display:flex;gap:8px;align-items:center;flex-wrap:wrap;padding:6px 2px 0}
.fhm-actions button{font:inherit;font-size:12px;padding:4px 11px;border-radius:999px;cursor:pointer;
  border:1px solid var(--f-line,#e3e4e3);background:var(--f-card,#fbfbfb);color:var(--f-ink,#1b1a1e)}
.fhm-actions button:hover{border-color:var(--f-accent,#00a870)}
.fhm-actions button:focus-visible{outline:2px solid var(--f-accent,#00a870);outline-offset:2px}
.fhm-tools{min-width:0;margin:14px 0 0;padding:0 16px;border:1px solid var(--f-line,#e3e4e3);border-radius:var(--fun-ui-radius,12px);background:var(--f-card)}
.fhm-tools-summary{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:12px 1px;list-style:none;cursor:pointer;color:var(--f-dim,#6b6b70);font-size:12px}
.fhm-tools-summary::-webkit-details-marker{display:none}
.fhm-tools-summary::after{content:'+';font-size:17px;font-weight:400;line-height:1}
.fhm-tools[open]>.fhm-tools-summary::after{content:'−'}
.fhm-tools-summary:focus-visible{outline:2px solid var(--f-accent,#00a870);outline-offset:2px;border-radius:6px}
.fhm-tools[open]{padding-bottom:10px}
.fhm-tools .fhm-actions{padding-top:0}
.fhm-tools .fhm-plan{margin-top:15px}
.fhm-tools .fhm-snaps{margin-top:15px;padding-top:12px}
.fhm-tools .fhm-pending{margin-top:14px}
.fhm-fine{margin-left:auto;font-size:11px;color:var(--f-dim,#6b6b70);line-height:1.5}
.fhm-foot{margin:8px 2px 0;font-size:10.5px;color:var(--f-dim,#6b6b70);line-height:1.6}

.fhm-dress{margin-top:10px;border:1px solid var(--f-line,#e3e4e3);border-radius:14px;padding:12px 13px;background:var(--f-card,#fbfbfb);max-width:760px}
.fhm-dress[hidden]{display:none}
.fhm-dress h3{margin:0 0 4px;font-size:14px;font-weight:600}
.fhm-dress-note{margin:0 0 10px;font-size:11.5px;line-height:1.6;color:var(--f-dim,#6b6b70)}
.fhm-dress-section{margin-top:12px;padding-top:10px;border-top:1px dashed var(--f-line,#e3e4e3)}
.fhm-dress-section h4{margin:0 0 4px;font-size:13px;font-weight:600}
.fhm-dress-section>summary{padding:4px 0;cursor:pointer;font-size:13px;font-weight:600;color:var(--f-ink)}
.fhm-dress-section>summary:focus-visible{outline:2px solid var(--f-accent);outline-offset:2px;border-radius:4px}
.fhm-hotspot-row,.fhm-place-row{display:grid;grid-template-columns:84px minmax(0,1fr) 60px;gap:6px;align-items:center;padding:4px 0}
.fhm-hotspot-row{grid-template-columns:minmax(0,1fr) minmax(0,1.4fr) 54px}
.fhm-place-row{grid-template-columns:64px 70px 70px 78px 54px}
.fhm-hotspot-row input,.fhm-place-row input{font:inherit;font-size:11.5px;min-width:0;padding:3px 7px;border-radius:8px;
  border:1px solid var(--f-line,#e3e4e3);background:var(--f-soft,#f3efe9);color:var(--f-ink,#1b1a1e)}
.fhm-hotspot-row button,.fhm-place-row button,.fhm-row-actions button{font:inherit;font-size:11px;padding:3px 9px;border-radius:999px;cursor:pointer;
  border:1px solid var(--f-line,#e3e4e3);background:var(--f-soft,#f3efe9);color:var(--f-ink,#1b1a1e)}
.fhm-hotspot-row button:hover,.fhm-place-row button:hover,.fhm-row-actions button:hover{border-color:var(--f-accent,#00a870)}
.fhm-row-actions{display:flex;gap:6px;flex-wrap:wrap;padding-top:6px}
.fhm-row{display:grid;grid-template-columns:84px minmax(0,1fr) 54px 54px;gap:8px;align-items:center;padding:5px 0;border-top:1px dashed var(--f-line,#e3e4e3)}
.fhm-row:first-of-type{border-top:none}
.fhm-row.fhm-batch{grid-template-columns:84px minmax(0,1fr)}
.fhm-batch-result{margin:2px 0 6px;font-size:11px;line-height:1.6;color:var(--f-dim,#6b6b70);word-break:break-word}
.fhm-row-name{font-size:12px;color:var(--f-ink,#1b1a1e)}
.fhm-row input[type=file]{font:inherit;font-size:11px;min-width:0;color:var(--f-dim,#6b6b70)}
.fhm-row button{font:inherit;font-size:11.5px;padding:3px 9px;border-radius:999px;cursor:pointer;border:1px solid var(--f-line,#e3e4e3);background:var(--f-soft,#f3efe9);color:var(--f-ink,#1b1a1e)}
.fhm-row button:hover{border-color:var(--f-accent,#00a870)}
.fhm-row button:disabled{opacity:.45;cursor:default}
.fhm-note-form{display:flex;gap:8px;align-items:flex-start;flex-wrap:wrap;margin-top:4px;padding-top:10px;border-top:1px dashed var(--f-line,#e3e4e3)}
.fhm-note-form textarea{flex:1;min-width:180px;min-height:52px;resize:vertical;font:inherit;font-size:12px;line-height:1.55;padding:6px 9px;
  border:1px solid var(--f-line,#e3e4e3);border-radius:10px;background:var(--f-soft,#f3efe9);color:var(--f-ink,#1b1a1e)}
.fhm-note-form textarea:focus{border-color:var(--f-accent,#00a870);outline:none}
.fhm-note-form button{font:inherit;font-size:12px;padding:5px 12px;border-radius:999px;cursor:pointer;border:1px solid var(--f-accent,#00a870);background:var(--f-accent,#00a870);color:#fff}
.fhm-note-form button:disabled{opacity:.55;cursor:default}

.fhm-stage[data-room-size="narrow"]{aspect-ratio:auto;height:min(64svh,480px);min-height:440px;max-height:none;border-radius:18px}
.fhm-stage[data-room-size="narrow"] .fhm-status{left:12px;top:12px;padding:6px 10px;font-size:13px;max-width:64%}
.fhm-stage[data-room-size="narrow"] .fhm-place{right:12px;top:14px;padding:4px 8px;font-size:10.5px;max-width:27%}
.fhm-stage[data-room-size="narrow"] .fhm-note{left:12px;bottom:12px;max-width:calc(100% - 24px);font-size:11px}
.fhm-stage[data-room-size="narrow"] .fhm-char{max-width:66%}
.fhm-stage[data-room-size="narrow"] .fhm-char-fallback{width:18%}

@container fhm (max-width:560px){
  .fhm-title{font-size:19px}
  .fhm-head{padding-bottom:11px}
  .fhm-kicker{font-size:10px;letter-spacing:.03em}
  .fhm-chips{padding-top:10px;padding-bottom:10px}
  .fhm-chip{padding:5px 11px}
  .fhm-fine{margin-left:0;flex-basis:100%}
  .fhm-row{grid-template-columns:1fr;gap:4px}
  .fhm-row button{justify-self:start}
  .fhm-dress{padding:11px 10px}
  .fhm-place-row{grid-template-columns:48px repeat(3,minmax(0,1fr)) 48px;gap:4px}
  .fhm-hotspot-row{grid-template-columns:minmax(0,1fr) minmax(0,1.4fr) 48px;gap:4px}
  .fhm-hotspot-row button,.fhm-place-row button{padding:3px 6px}
  .fhm-note-form textarea{min-width:0;flex-basis:100%}
}
@media (prefers-reduced-motion:reduce){
  .fhm *{transition:none !important;animation:none !important}
}
.fhm-head{display:none}
.fhm-stage-wrap{position:relative}
.fhm-stage{aspect-ratio:16/9;overflow:hidden}
.fhm-hud{position:absolute;z-index:12;left:14px;right:14px;top:12px;display:flex;align-items:center;gap:10px;padding:7px 11px;border:1px solid #ffffff70;border-radius:14px;background:#fff9;backdrop-filter:blur(12px);color:#413b38;font-size:12px}
.fhm-hud strong{font-size:13px;flex-shrink:0}.fhm-stage .fhm-hud .fhm-status,.fhm-stage .fhm-hud .fhm-place{position:static;margin:0;padding:0;border:0;background:none;max-width:24%;font-size:inherit;box-shadow:none}
.fhm-hud .fhm-status,.fhm-hud .fhm-place,.fhm-hud .fhm-residence{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.fhm-hud .fhm-residence{flex:1 1 40%;color:inherit;text-decoration:underline;text-decoration-color:#8b684880;text-underline-offset:3px;border-radius:3px}
.fhm-hud .fhm-residence:hover{color:#79572e;text-decoration-color:currentColor}.fhm-hud .fhm-residence:focus-visible{outline:2px solid #ba8b44;outline-offset:2px}
.fhm-hud .fhm-place{margin-left:auto}.fhm-away-note{position:absolute;z-index:13;top:58px;right:16px;padding:8px 12px;border-radius:8px;background:#8b6848d9;color:white;box-shadow:0 4px 12px #35251933;font-size:12px}
.fhm-light[data-lamp="1"]{background:radial-gradient(ellipse at 50% 80%,#ffd76b55,transparent 58%),linear-gradient(#ffcf6b18,#ffb83b1f)!important}
.fhm-sleep{position:absolute;z-index:14;left:58%;top:26%;font-weight:700;color:#7784b9;animation:fhm-float 2.4s ease-in-out infinite}
.fhm-dialogue{position:absolute;z-index:20;left:50%;top:34%;transform:translateX(-50%);padding:9px 14px;border-radius:18px;background:#fffef0eF;color:#554b43;box-shadow:0 4px 18px #40322330;animation:fhm-pop .25s ease-out}
.fhm-bounce{animation:fhm-bounce .35s ease-out}
.fhm-wish-sticker{position:absolute;z-index:15;top:60px;right:16px;max-width:30%;padding:9px 12px;border:0;border-radius:3px;background:#fff2a9;color:#554b35;box-shadow:0 4px 10px #3333;transform:rotate(-3deg);font:inherit;font-size:12px;cursor:pointer}
.fhm-wish-wrap{position:absolute;z-index:30;left:50%;top:50%;transform:translate(-50%,-50%);width:min(340px,calc(100% - 24px));box-sizing:border-box;padding:10px;border-radius:14px;background:#fffdf4ed;backdrop-filter:blur(12px);box-shadow:0 8px 28px #30251c30}
.fhm-dock{position:absolute;z-index:22;left:50%;bottom:12px;transform:translateX(-50%);display:flex;align-items:center;justify-content:center;gap:6px;max-width:calc(100% - 24px);padding:7px;border:1px solid #ffffff80;border-radius:18px;background:#fff9;box-shadow:0 6px 24px #30251c25;backdrop-filter:blur(16px)}
.fhm-dock>button{font:inherit;font-size:11px;white-space:nowrap;padding:7px 10px;border:1px solid #e7dfd4;border-radius:14px;background:#fffdf8;color:#4f463c;cursor:pointer}
.fhm-pose-pop{position:absolute;bottom:calc(100% + 9px);left:0;display:grid;grid-template-columns:repeat(5,minmax(52px,1fr));gap:5px;max-width:min(390px,90vw);padding:9px;border-radius:16px;background:#fffdf2ed;box-shadow:0 6px 24px #30251c30;backdrop-filter:blur(14px)}
.fhm-pose-pop[hidden]{display:none}.fhm-pose-pop .fhm-chip{font-size:11px;padding:6px 4px}
.fhm-dialog{position:fixed!important;z-index:1000;inset:50% auto auto 50%;transform:translate(-50%,-50%);width:min(880px,calc(100vw - 28px));max-height:86vh;overflow:auto;padding:18px;background:#fffdf4f5!important;backdrop-filter:blur(22px);box-shadow:0 18px 70px #1f17105c}
.fhm-dialog-head{display:flex;align-items:center;justify-content:space-between}.fhm-dialog-head h3{margin:0 0 12px}.fhm-dialog-tabs{display:flex;gap:7px;margin:0 0 12px;overflow:auto}.fhm-dialog-tabs button{padding:7px 11px;border:1px solid #e4dacd;border-radius:99px;background:#fff;color:#51483e;white-space:nowrap}.fhm-dialog-tabs [aria-selected="true"]{background:#f5e6c6;border-color:#cfad72}
.fhm-dock button:focus-visible,.fhm-wish-sticker:focus-visible,.fhm-dialog button:focus-visible{outline:2px solid #ba8b44;outline-offset:2px}
@keyframes fhm-float{50%{transform:translateY(-8px);opacity:.65}}@keyframes fhm-pop{from{opacity:0;transform:translate(-50%,8px) scale(.9)}to{opacity:1;transform:translate(-50%,0) scale(1)}}@keyframes fhm-bounce{40%{transform:translateY(-9px)}70%{transform:translateY(2px)}}
@container fhm (max-width:560px){.fhm-stage[data-room-size="narrow"]{aspect-ratio:4/5;height:auto;min-height:0;max-height:none}.fhm-stage[data-room-size="narrow"] .fhm-char{max-width:68%}.fhm-dock{bottom:8px;gap:3px;padding:5px}.fhm-dock>button{font-size:10px;padding:6px 7px}.fhm-wish-sticker{top:48px;right:8px;max-width:42%;font-size:10px}.fhm-hud{left:8px;right:8px;top:8px;gap:6px;padding:6px 8px;font-size:10px}.fhm-away-note{top:48px;right:8px;font-size:10px}}
@media (prefers-reduced-motion:reduce){.fhm-sleep,.fhm-dialogue,.fhm-bounce{animation:none!important}}
`;
