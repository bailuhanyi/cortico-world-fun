import { JOURNAL_CSS, SHARED_CSS } from '../shared/styles.js';

export const NOTEBOOK_EDITOR_STYLES = `
:is(.sw,.fun-stories) .nb-editor{display:flex;flex-direction:column;gap:14px;min-width:0;width:100%;max-width:760px;margin-inline:auto;overflow-wrap:anywhere}
:is(.sw,.fun-stories) .nb-editor [hidden]{display:none!important}
:is(.sw,.fun-stories) .nb-editor *{box-sizing:border-box;min-width:0;max-width:100%}
:is(.sw,.fun-stories) .nb-editor .nb-stack{display:flex;flex-direction:column;gap:14px}
:is(.sw,.fun-stories) .nb-editor .nb-field{display:grid;gap:6px;font-size:13px;font-weight:600;color:var(--sw-ink,var(--fs-ink))}
:is(.sw,.fun-stories) .nb-editor :is(input,textarea){display:block;width:100%;margin:0;resize:vertical;padding:10px 12px;border:1px solid var(--sw-line,var(--fs-line));border-radius:10px;color:var(--sw-ink,var(--fs-ink));background:var(--sw-base,var(--fs-card));font:400 14px/1.7 var(--sans,-apple-system,"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif)}
:is(.sw,.fun-stories) .nb-editor .sw-btn{display:inline-flex;align-items:center;justify-content:center;min-height:36px;padding:7px 14px;border:1px solid var(--sw-line,var(--fs-line));border-radius:9px;background:var(--sw-paper,var(--fs-card));color:var(--sw-ink,var(--fs-ink));font:inherit;line-height:1.6;white-space:normal;cursor:pointer}
:is(.sw,.fun-stories) .nb-editor .sw-btn-primary{background:var(--sw-green,var(--fs-accent));border-color:var(--sw-green,var(--fs-accent));color:var(--accent-foreground,#fff);font-weight:600}
:is(.sw,.fun-stories) .nb-editor :is(input,textarea,button):focus-visible{outline:2px solid var(--sw-green,var(--fs-accent));outline-offset:2px}
:is(.sw,.fun-stories) .nb-editor button:hover:not(:disabled){filter:brightness(.96)}
:is(.sw,.fun-stories) .nb-editor :disabled{opacity:.6;cursor:wait}
:is(.sw,.fun-stories) .nb-more{border:1px solid var(--sw-line,var(--fs-line));border-radius:12px;background:var(--sw-paper,var(--fs-card));padding:0 12px}
:is(.sw,.fun-stories) .nb-more>summary{padding:10px 0;cursor:pointer;font-weight:600}
:is(.sw,.fun-stories) .nb-more>summary small{margin-left:8px;font-weight:400;color:var(--sw-muted,var(--fs-dim))}
:is(.sw,.fun-stories) .nb-more>summary[aria-disabled=true]{opacity:.6;cursor:wait}
:is(.sw,.fun-stories) .nb-more>.nb-stack{padding:4px 0 12px}
:is(.sw,.fun-stories) .nb-editor .nb-row{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap}
:is(.sw,.fun-stories) .nb-proof{padding:clamp(14px,3cqi,24px);border:1px solid var(--sw-line,var(--fs-line));border-radius:14px;background:var(--sw-paper,var(--fs-card));font-size:15px;line-height:1.9}
:is(.sw,.fun-stories) .nb-proof h2{margin:6px 0 12px;font-size:22px}
:is(.sw,.fun-stories) .nb-proof p{white-space:pre-wrap;margin:10px 0}
:is(.sw,.fun-stories) .nb-proof-premise{color:var(--sw-muted,var(--fs-dim));padding-bottom:12px;border-bottom:1px dashed var(--sw-line,var(--fs-line));font-size:13px}
:is(.sw,.fun-stories) .nb-proof-rules{margin-top:16px;padding:10px 12px;border-radius:10px;background:var(--sw-soft,var(--fs-soft));color:var(--sw-muted,var(--fs-dim));font-size:13px}
:is(.sw,.fun-stories) .nb-proof-rules p{margin:4px 0 0}
:is(.sw,.fun-stories) .nb-form-status{margin:0;padding:9px 12px;border-radius:9px;background:var(--sw-soft,var(--fs-soft));font-size:13px;white-space:pre-wrap}
:is(.sw,.fun-stories) .nb-form-status[data-error=true],:is(.sw,.fun-stories) .nb-editor [data-over=true]{color:var(--sw-error,var(--fs-error))}
:is(.sw,.fun-stories) .nb-editor-foot{padding-top:12px;border-top:1px solid var(--sw-line,var(--fs-line))}
:is(.sw,.fun-stories) .nb-editor small{font-size:11px;color:var(--sw-muted,var(--fs-dim))}
:is(.sw,.fun-stories) .nb-buttons{display:flex;flex:0 1 auto;gap:8px;flex-wrap:wrap}
@container(max-width:460px){:is(.sw,.fun-stories) .nb-editor-foot>.nb-buttons{width:100%;flex:1 1 100%}:is(.sw,.fun-stories) .nb-buttons .sw-btn{flex:1 1 120px}:is(.sw,.fun-stories) .nb-editor :is(input,textarea){padding:8px 10px}}
@container(max-width:320px){:is(.sw,.fun-stories) .nb-buttons .sw-btn{flex-basis:100%}:is(.sw,.fun-stories) .nb-proof{padding:12px}}
`;

export const STYLES = SHARED_CSS + JOURNAL_CSS + NOTEBOOK_EDITOR_STYLES + `
.sw .nb,.sw .nb-stack{display:flex;flex-direction:column;gap:14px;min-width:0}
.sw .nb{max-width:760px;margin:0 auto;width:100%}
.sw .nb-row{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:10px}
.sw .nb-row>*{min-width:0;overflow-wrap:anywhere}
.sw .nb-row>div:first-child{flex:1 1 210px}
.sw .nb .sw-btn-primary,.sw .nb-sheet .sw-btn-primary{color:var(--accent-foreground,#fff)}
.sw .nb-sheet,.sw .nb-reading{background:var(--sw-paper);border:1px solid var(--sw-line);border-radius:16px;padding:clamp(14px,3cqi,24px)}
.sw .nb.nb-immersive{max-width:100%;margin:0 auto;gap:10px}
.sw .nb-immersive .nb-reading{border:none;min-height:34vh;max-height:60vh;font-size:17px;line-height:1.95;overflow:auto;padding:clamp(14px,4cqi,34px)}
.sw .nb-immersive .nb-sheet{background:transparent;border:0;padding:4px}
.sw .nb-demo{background:linear-gradient(110deg,var(--sw-paper),var(--sw-soft));border-color:color-mix(in srgb,var(--sw-green) 38%,var(--sw-line))}
.sw .nb-demo small{color:var(--sw-green-strong);letter-spacing:.08em}
.sw .nb-demo h2{font-size:clamp(22px,4cqi,30px);margin:4px 0}
.sw .nb-demo p{margin-bottom:14px}
.sw .nb-cover{position:relative;overflow:hidden;isolation:isolate;border-radius:20px;background:linear-gradient(100deg,#123940 4%,#184953 44%,transparent 89%),radial-gradient(circle at 81% 28%,#fff3c8 0 23px,#ffdf9633 24px,transparent 95px),linear-gradient(#205064,#68a8a6 66%,#397d85 66%,#144350);color:#fffdf4;padding:clamp(20px,5cqi,38px)}
.sw .nb-cover:before,.sw .nb-cover:after{content:"";position:absolute;z-index:-1;right:0;pointer-events:none}
.sw .nb-cover:before{bottom:34%;width:38%;height:19px;background:repeating-linear-gradient(90deg,#163840 0 8px,#f4ce85 8px 15px,#163840 15px 19px) center 6px/100% 7px no-repeat,#163840;border-radius:22px 0 0 3px;box-shadow:0 3px #102e36}
.sw .nb-cover:after{bottom:0;width:38%;height:32%;background:repeating-linear-gradient(177deg,transparent 0 7px,#b5ffeb36 8px,transparent 9px)}
.sw .nb-cover small{letter-spacing:.12em;color:#c1e8de}
.sw .nb-cover h2{margin:8px 0 4px;font:600 clamp(22px,4.6cqi,32px)/1.5 Georgia,"Songti SC",SimSun,serif;letter-spacing:.06em}
.sw .nb-cover p{max-width:60%;font-size:13px;color:#e0f0ec;margin-bottom:20px}
.sw .nb-cover .sw-btn{background:#ffedbc;color:#15393c;border-color:#ffedbc;padding-inline:20px}
.sw .nb-cover .sw-btn:hover{background:#fff7df}
.sw .nb-field{display:grid;gap:6px;font-weight:600;font-size:13px}
.sw .nb-field input,.sw .nb-field textarea{font-family:inherit;font-size:14px;line-height:1.65;font-weight:400;display:block;width:100%;resize:vertical;color:var(--sw-ink);background:var(--sw-base);border-radius:10px;border:1px solid var(--sw-line);padding:10px 12px}
.sw .nb-field :focus{outline:2px solid var(--sw-green);outline-offset:1px}
.sw .nb-details{font-size:13px;color:var(--sw-muted)}
.sw .nb-details summary{cursor:pointer}
.sw .nb-details p,.sw .nb-reading p{white-space:pre-wrap}
.sw .nb-reading{max-height:clamp(190px,38vh,490px);overflow:auto;font-size:15px;line-height:1.95;overscroll-behavior:contain}
.sw .nb-reading .nb-player{background:var(--sw-soft);color:var(--sw-green-strong);width:fit-content;max-width:87%;margin:18px 0 18px auto;border-radius:16px 16px 3px 16px;padding:8px 16px}
.sw .nb-modes{display:flex;flex-wrap:wrap;gap:8px;align-items:center;min-width:0}
.sw .nb-mode-btn{border-radius:99px;max-width:100%;min-width:0;overflow-wrap:anywhere}
.sw .nb-mode-btn[aria-pressed=true]{background:var(--sw-green);border-color:var(--sw-green);color:var(--accent-foreground,#fff);font-weight:650}
.sw .nb-mode-btn[aria-pressed=true]:hover:not(:disabled){background:color-mix(in srgb,var(--sw-green) 88%,black);border-color:var(--sw-green);color:var(--accent-foreground,#fff)}
.sw .nb-mode-alert{margin:0;padding:10px 12px;border-radius:10px;border:1px solid color-mix(in srgb,var(--sw-warm) 45%,var(--sw-line));background:color-mix(in srgb,var(--sw-warm) 10%,var(--sw-paper));color:var(--sw-warm-strong);font-size:13px;line-height:1.6;min-width:0;overflow-wrap:anywhere}
.sw .nb-turn-companion{display:flex;flex-direction:column;gap:10px;margin:18px 0;padding-top:14px;border-top:1px dashed var(--sw-line);min-width:0}
.sw .nb-turn-companion>*{min-width:0;overflow-wrap:anywhere}
.sw .nb-speaker{display:inline-block;font-size:11px;font-weight:650;letter-spacing:.08em;line-height:1.4;margin-bottom:4px;color:var(--sw-muted)}
.sw .nb-turn-companion .nb-player{margin:0 0 0 auto;max-width:87%}
.sw .nb-turn-companion .nb-player .nb-speaker{color:var(--sw-green-strong)}
.sw .nb-reading .nb-fish{background:color-mix(in srgb,var(--sw-warm) 10%,var(--sw-paper));border:1px solid color-mix(in srgb,var(--sw-warm) 32%,var(--sw-line));border-left:3px solid var(--sw-warm);color:var(--sw-ink);width:fit-content;max-width:87%;margin:0 auto 0 0;border-radius:4px 16px 16px 16px;padding:10px 16px;min-width:0;overflow-wrap:anywhere}
.sw .nb-reading .nb-fish .nb-speaker{color:var(--sw-warm-strong)}
.sw .nb-reading .nb-narration{margin:2px 0 0;padding:2px 2px 0;color:var(--sw-ink);min-width:0;overflow-wrap:anywhere}
.sw .nb-reading .nb-narration .nb-speaker{color:var(--sw-muted)}
.sw .nb .sw-actions{margin:0;justify-content:flex-start}
.sw .nb .sw-note{margin:0}
@container(max-width:470px){.sw .nb-cover:before{width:30%}.sw .nb-cover p{max-width:68%}.sw .nb-cover small{letter-spacing:0}.sw .nb-cover h2{max-width:72%}.sw .nb-reading .nb-player,.sw .nb-turn-companion .nb-player,.sw .nb-reading .nb-fish{max-width:100%}.sw .nb-modes{gap:6px}.sw .nb-mode-btn{flex:1 1 auto}}
.sw{--sw-ink:var(--foreground,#243b38);--sw-muted:var(--muted-foreground,#6a7c76);--sw-line:var(--border,#dfe6df);--sw-paper:var(--surface,#fffefa);--sw-base:var(--background,#f6f7f0);--sw-green:var(--accent,#397568);--sw-green-strong:color-mix(in srgb,var(--sw-green) 58%,var(--sw-ink));--sw-soft:color-mix(in srgb,var(--sw-green) 7%,var(--sw-paper));--sw-warm:#b1844b;--sw-warm-strong:color-mix(in srgb,#8a581f 45%,var(--sw-ink));--sw-error:#b34a45;container-type:inline-size;color:var(--sw-ink);font:14px/1.7 var(--sans,-apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif);max-width:1320px;margin:0 auto;padding:12px 10px 28px;isolation:isolate}
.sw *{box-sizing:border-box}.sw [hidden]{display:none!important}.sw h1,.sw h2,.sw h3,.sw h4,.sw p{margin:0}.sw h2{font-size:20px;font-weight:650;letter-spacing:.02em;line-height:1.5}.sw h3{font-size:16px;font-weight:650}.sw h4{font-size:14px}.sw p{overflow-wrap:anywhere}.sw button,.sw input{font:inherit}.sw button{cursor:pointer}.sw button:disabled{cursor:default;opacity:.5}.sw button:focus-visible,.sw input:focus-visible,.sw summary:focus-visible{outline:3px solid color-mix(in srgb,var(--sw-green) 65%,white);outline-offset:3px}.sw small{font-size:12px}.sw svg{display:block;width:20px;height:20px;flex:none}.sw-muted{color:var(--sw-muted)}.sw-kicker{font-size:11px;font-weight:650;letter-spacing:.16em;color:var(--sw-muted)}.sw-top{display:flex;justify-content:space-between;gap:12px;align-items:center;margin:4px 0 19px}.sw-brand{display:flex;gap:10px;align-items:center}.sw-logo{width:36px;height:36px;background:var(--sw-soft);border:1px solid var(--sw-line);border-radius:12px;display:grid;place-items:center;color:var(--sw-green)}.sw-brand strong{display:block;font-size:16px;letter-spacing:.04em;line-height:1.5}.sw-brand small{display:block;color:var(--sw-muted);font-size:11px}.sw-top-actions{display:flex;align-items:center;gap:10px}.sw-dot{display:inline-block;width:6px;height:6px;border-radius:50%;background:var(--sw-green);margin-right:6px}.sw-tabs{display:flex;border-bottom:1px solid var(--sw-line);margin-bottom:22px;gap:22px;overflow:auto;scrollbar-width:none}.sw-tab{border:0;border-bottom:2px solid transparent;background:none;color:var(--sw-muted);display:flex;gap:6px;align-items:center;padding:7px 1px 12px;white-space:nowrap;font-size:13px}.sw-tab svg{width:16px;height:16px}.sw-tab[aria-current=page]{border-bottom-color:var(--sw-green);color:var(--sw-ink);font-weight:650}.sw-count{background:var(--sw-soft);color:var(--sw-muted);border-radius:5px;padding:0 5px;font-size:10px;margin-left:1px}
.sw-btn{border:1px solid var(--sw-line);color:var(--sw-ink);background:var(--sw-paper);border-radius:9px;min-height:39px;padding:7px 13px;display:inline-flex;justify-content:center;align-items:center;gap:7px;font-size:12px;font-weight:550;transition:border-color .15s,background .15s;white-space:normal;text-align:center}.sw-btn svg{width:16px;height:16px}.sw-btn:hover:not(:disabled){border-color:var(--sw-green);background:var(--sw-soft)}.sw-btn-primary{background:var(--sw-green);border-color:var(--sw-green);color:var(--accent-foreground,#fff)}.sw-btn-primary:hover:not(:disabled){background:color-mix(in srgb,var(--sw-green) 88%,black);color:var(--accent-foreground,#fff)}.sw-btn-quiet{background:transparent;border-color:transparent;color:var(--sw-muted)}.sw-btn-small{font-size:11px;padding:4px 9px;min-height:30px}.sw-btn-danger{color:var(--sw-error)}.sw-actions{display:flex;gap:8px;flex-wrap:wrap;align-items:center}.sw-text-link{color:var(--sw-green);background:none;border:0;padding:0;font:inherit;font-size:12px;cursor:pointer}.sw-badge{display:inline-flex;align-items:center;gap:5px;max-width:100%;border-radius:5px;padding:2px 7px;font-size:11px;letter-spacing:.02em;line-height:1.7;background:var(--sw-soft);color:var(--sw-green-strong);border:1px solid color-mix(in srgb,var(--sw-green) 14%,var(--sw-line));overflow-wrap:anywhere}.sw-badge-warm{background:color-mix(in srgb,var(--sw-warm) 9%,var(--sw-paper));color:var(--sw-warm-strong);border-color:color-mix(in srgb,var(--sw-warm-strong) 38%,var(--sw-line))}.sw-section-head{display:flex;justify-content:space-between;gap:12px;align-items:baseline;margin-bottom:12px}.sw-section-head h3{font-size:14px}.sw-section-head p{font-size:11px;color:var(--sw-muted)}.sw-lead{margin:0 0 20px}.sw-lead p{font-size:12px;color:var(--sw-muted);margin-top:4px}.sw-grid{display:grid;grid-template-columns:minmax(0,1fr) 250px;gap:20px}.sw-stack{display:flex;flex-direction:column;gap:20px;min-width:0}.sw-card{background:var(--sw-paper);border:1px solid var(--sw-line);border-radius:13px;overflow:hidden;min-width:0}.sw-card-pad{padding:18px}.sw-card p+p{margin-top:8px}.sw-card-note{font-size:12px;color:var(--sw-muted);line-height:1.8}.sw-card-title{display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:12px}.sw-card-title svg{color:var(--sw-green)}.sw-divider{border:0;border-top:1px solid var(--sw-line);margin:15px 0}.sw-empty{padding:30px 18px;text-align:center;border:1px dashed var(--sw-line);border-radius:12px;background:var(--sw-soft);color:var(--sw-muted)}.sw-empty svg{margin:0 auto 10px;width:29px;height:29px;opacity:.7}.sw-empty strong{display:block;color:var(--sw-ink);font-size:14px;margin-bottom:5px}.sw-empty p{font-size:12px}.sw-empty .sw-actions{justify-content:center;margin-top:13px}
.sw-scene{container:fun-scene/inline-size;position:relative;width:100%;max-width:100%;min-width:0;min-height:0;aspect-ratio:2.5/1;overflow:hidden;background:color-mix(in srgb,var(--sw-soft) 82%,var(--sw-paper));color:var(--sw-ink)}.sw-scene svg.sw-illustration{position:absolute;inset:0;width:100%;height:100%;opacity:.9}.sw-scene>img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}.sw-scene:after{content:'';position:absolute;inset:35% 0 0;background:linear-gradient(transparent,rgba(23,51,44,.55));pointer-events:none}.sw-scene-label{position:absolute;z-index:1;bottom:20px;left:22px;right:22px;color:#fff}.sw-scene-label .sw-kicker{color:rgba(255,255,255,.78);font-size:10px}.sw-scene-label h2{font-size:27px;letter-spacing:.09em;margin:3px 0}.sw-scene-label p{font-size:12px;max-width:440px;color:rgba(255,255,255,.92)}.sw-scene-tag{position:absolute;top:15px;left:17px;z-index:1;backdrop-filter:blur(8px);background:color-mix(in srgb,var(--sw-paper) 78%,transparent);border:1px solid color-mix(in srgb,var(--sw-paper) 60%,var(--sw-line));padding:3px 9px;border-radius:99px;font-size:10px;color:var(--sw-ink)}.sw-scene-tag:before{content:'';display:inline-block;background:var(--sw-green);width:5px;height:5px;border-radius:50%;margin-right:5px}.sw-scene-art-note{position:absolute;z-index:1;right:13px;top:15px;color:var(--sw-ink);background:color-mix(in srgb,var(--sw-paper) 65%,transparent);border-radius:4px;padding:2px 6px;font-size:9px}.sw-home-caption{padding:17px 21px;display:flex;justify-content:space-between;align-items:center;gap:15px}.sw-home-caption strong{display:block;font-size:14px;margin-bottom:3px}.sw-home-caption p{font-size:12px;color:var(--sw-muted)}.sw-quotation{padding:17px 20px;background:var(--sw-soft);border-left:2px solid color-mix(in srgb,var(--sw-green) 40%,transparent);font-size:13px;line-height:1.9;color:var(--sw-ink)}.sw-quotation:before{content:'“';font:32px Georgia,serif;display:block;height:22px;color:var(--sw-green);opacity:.55}.sw-quotation small{display:block;margin-top:9px;font-size:10px;letter-spacing:.05em;color:var(--sw-muted)}.sw-stat-row{display:grid;grid-template-columns:1fr 1fr;gap:16px;padding-top:3px}.sw-stat-row strong{display:block;font-size:23px;font-weight:500;font-variant-numeric:tabular-nums;line-height:1.3}.sw-stat-row span{font-size:11px;color:var(--sw-muted)}.sw-side-title{display:flex;align-items:center;gap:7px;font-size:12px;font-weight:650;margin-bottom:11px}.sw-side-title svg{width:15px;height:15px;color:var(--sw-green)}.sw-status{font-size:11px;color:var(--sw-muted);display:flex;align-items:center;gap:4px}.sw-status svg{width:13px;height:13px}.sw-story-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(280px,100%),1fr));gap:15px}.sw-story-card .sw-scene{aspect-ratio:2.5/1;min-height:150px}.sw-story-card .sw-scene-label{bottom:15px;left:17px}.sw-story-card .sw-scene-label h2{font-size:20px}.sw-story-info{padding:18px}.sw-story-info h3{font-size:17px;margin:6px 0 7px}.sw-story-info>p{font-size:12px;color:var(--sw-muted);min-height:42px}.sw-story-meta{display:flex;gap:6px;flex-wrap:wrap;margin:12px 0}.sw-story-footer{padding-top:14px;border-top:1px solid var(--sw-line);display:flex;align-items:center;justify-content:space-between;gap:10px}.sw-story-footer small{color:var(--sw-muted);font-size:10px}.sw-preset{display:flex;align-items:flex-start;gap:8px;font-size:12px;color:var(--sw-muted);margin-top:14px;cursor:pointer}.sw-preset input{accent-color:var(--sw-green);margin-top:5px}.sw-details>summary{cursor:pointer;font-size:12px;color:var(--sw-muted);padding:9px 0}.sw-details[open]>summary{margin-bottom:6px}.sw-note{font-size:11px;color:var(--sw-muted);margin-top:9px;line-height:1.8}.sw-notice{display:flex;gap:10px;align-items:flex-start;border:1px solid var(--sw-line);background:var(--sw-soft);border-radius:10px;padding:11px 13px;margin-bottom:15px;font-size:12px}.sw-notice svg{width:16px;height:16px;margin-top:3px;color:var(--sw-green)}.sw-notice p{flex:1;white-space:pre-wrap}.sw-notice-error{background:color-mix(in srgb,var(--sw-error) 5%,var(--sw-paper));border-color:color-mix(in srgb,var(--sw-error) 28%,var(--sw-line));color:var(--sw-error)}.sw-notice-error svg{color:var(--sw-error)}.sw-notice .sw-btn{flex:none}.sw-loader{height:4px;border-radius:5px;background:linear-gradient(90deg,var(--sw-soft),var(--sw-green),var(--sw-soft));background-size:200% 100%;animation:sw-loading 1.7s linear infinite;margin-bottom:18px;opacity:.55}@keyframes sw-loading{to{background-position:-200% 0}}
.sw-play-head{padding:19px 22px 16px;display:flex;justify-content:space-between;gap:12px;align-items:flex-start}.sw-play-head h2{font-size:20px;margin-top:4px}.sw-story-card>.sw-scene{height:clamp(120px,36vw,150px);aspect-ratio:auto}.sw-play-scene{border-radius:0;min-height:200px;aspect-ratio:2.65/1}.sw-reading{padding:24px}.sw-reading .sw-kicker{margin-bottom:9px}.sw-reading h3{font-size:18px;margin-bottom:12px}.sw-prose{font-size:14px;line-height:2;white-space:pre-wrap;overflow-wrap:anywhere;max-width:70ch}.sw-event-history{padding:0;list-style:none;margin:0}.sw-event-history li+li{border-top:1px dashed var(--sw-line);padding-top:14px;margin-top:14px}.sw-prompt{padding-top:17px;margin-top:17px;border-top:1px solid var(--sw-line)}.sw-choices{display:grid;gap:9px;margin-top:17px}.sw-choice{width:100%;border:1px solid var(--sw-line);border-radius:10px;background:var(--sw-paper);color:var(--sw-ink);padding:13px 15px;display:flex;align-items:center;gap:12px;text-align:left;line-height:1.7;transition:border-color .15s,background .15s}.sw-choice:hover:not(:disabled){background:var(--sw-soft);border-color:var(--sw-green)}.sw-choice-index{width:24px;height:24px;border:1px solid var(--sw-line);border-radius:7px;display:grid;place-items:center;font:11px Georgia,serif;color:var(--sw-muted);flex:none}.sw-choice>span:nth-child(2){flex:1;overflow-wrap:anywhere}.sw-choice svg{width:15px;height:15px;color:var(--sw-muted)}.sw-play-foot{padding:16px 23px;border-top:1px solid var(--sw-line);background:var(--sw-soft);display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}.sw-mode{display:flex;justify-content:space-between;gap:12px;align-items:center}.sw-mode strong{font-size:13px;display:block}.sw-mode small{font-size:10px;color:var(--sw-muted);display:block;margin-top:2px}.sw-switch{flex:none;position:relative;width:38px;height:22px;border:1px solid var(--sw-line);border-radius:99px;background:color-mix(in srgb,var(--sw-muted) 20%,var(--sw-paper));padding:0;transition:background .15s}.sw-switch:after{content:'';position:absolute;width:16px;height:16px;top:2px;left:3px;background:white;border-radius:50%;box-shadow:0 1px 3px #0002;transition:transform .15s}.sw-switch[aria-checked=true]{background:var(--sw-green);border-color:var(--sw-green)}.sw-switch[aria-checked=true]:after{transform:translateX(15px)}.sw-budget{display:flex;justify-content:space-between;font-size:11px;color:var(--sw-muted);border-top:1px solid var(--sw-line);padding-top:11px;margin-top:12px}.sw-budget b{font-weight:550;color:var(--sw-ink)}.sw-reason{font-size:12px;line-height:1.9;margin-top:13px;padding:11px 12px;border-radius:8px;background:var(--sw-soft)}.sw-route{list-style:none;padding:0;margin:13px 0 0}.sw-route li{position:relative;border-left:1px solid var(--sw-line);padding:0 0 16px 17px;font-size:12px;line-height:1.7;overflow-wrap:anywhere}.sw-route li:last-child{padding-bottom:0;border-left-color:transparent}.sw-route li:before{content:'';position:absolute;left:-4px;top:6px;width:7px;height:7px;border:1px solid color-mix(in srgb,var(--sw-green) 60%,var(--sw-line));border-radius:50%;background:var(--sw-paper)}.sw-route li:last-child:before{background:var(--sw-green);border-color:var(--sw-green)}.sw-route small{display:block;color:var(--sw-muted);font-size:10px;margin-bottom:2px}.sw-route p{white-space:pre-wrap}.sw-choice-record{border-radius:8px;background:var(--sw-soft);padding:12px;margin-top:10px;font-size:12px;white-space:pre-wrap;overflow-wrap:anywhere}.sw-choice-record strong{font-size:12px}.sw-choice-record small{display:block;color:var(--sw-muted);font-size:10px;margin-top:5px}.sw-memory-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(285px,100%),1fr));gap:15px;align-items:start}.sw-memory{position:relative;overflow:hidden}.sw-memory:before{content:'';display:block;height:4px;background:color-mix(in srgb,var(--sw-green) 50%,var(--sw-paper))}.sw-memory>.sw-card-pad{padding:18px 19px}.sw-memory h3{font-size:16px;margin:9px 0 5px}.sw-memory-date{font-size:10px;color:var(--sw-muted);letter-spacing:.02em;margin-top:10px}.sw-memory-place{font-size:11px;color:var(--sw-muted)}.sw-memory-preview{font-size:12px;color:var(--sw-muted);margin:11px 0!important;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}.sw-memory-details{margin-top:11px;border-top:1px dashed var(--sw-line);padding-top:4px}.sw-memory-details>summary{display:flex;gap:7px;align-items:center;list-style:none;color:var(--sw-green)}.sw-memory-details>summary::-webkit-details-marker{display:none}.sw-memory-details>summary svg{width:13px;height:13px;transition:transform .15s}.sw-memory-details[open]>summary svg{transform:rotate(90deg)}.sw-memory-details .sw-route{margin-top:7px}.sw-memory-details .sw-route li{font-size:12px}.sw-filter{display:flex;gap:6px;margin-bottom:17px;flex-wrap:wrap}.sw-filter button{border-radius:99px;font-size:11px;min-height:31px;padding:4px 12px}.sw-filter button[aria-pressed=true]{background:var(--sw-soft);border-color:var(--sw-green);color:var(--sw-green)}.sw-settings-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(250px,100%),1fr));gap:14px}.sw-resource .sw-scene{min-height:130px;aspect-ratio:2/1}.sw-resource .sw-scene-label{left:15px;bottom:12px}.sw-resource .sw-scene-label h2{font-size:17px}.sw-resource .sw-kicker{font-size:9px}.sw-resource .sw-card-pad{padding:15px}.sw-resource code{font:10px ui-monospace,SFMono-Regular,Consolas,monospace;letter-spacing:.01em;color:var(--sw-muted);overflow-wrap:anywhere}.sw-resource .sw-actions{margin-top:12px}.sw-resource p{font-size:11px;color:var(--sw-muted);margin-top:5px}.sw-bottom-note{text-align:center;font-size:10px;color:var(--sw-muted);margin-top:24px;padding-top:15px;border-top:1px solid var(--sw-line);letter-spacing:.04em}.sw-sr{position:absolute!important;width:1px;height:1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap}.sw-main{min-width:0}.sw [aria-busy=true]{cursor:progress}
@container (max-width:820px){.sw-grid{grid-template-columns:minmax(0,1fr) 215px;gap:14px}.sw-reading{padding:20px}.sw-card-pad{padding:15px}.sw-scene{min-height:0}}
@container (max-width:650px){.sw-grid{grid-template-columns:minmax(0,1fr)}.sw-stack.sw-aside{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(245px,100%),1fr));gap:14px}.sw-scene{min-height:0}.sw-top{margin-bottom:15px}.sw-tabs{gap:19px;margin-bottom:18px}.sw-top-actions .sw-status{display:none}.sw-play-head{padding:16px 18px}.sw-reading{padding:19px}.sw-play-foot{padding:14px 18px}.sw-home-caption{padding:15px 17px}.sw-side-secondary{display:none}}
@container (max-width:400px){.sw-tabs{gap:0;justify-content:space-between}.sw-tab{font-size:12px;padding-bottom:10px;gap:4px}.sw-tab svg{width:14px;height:14px}.sw-brand strong{font-size:14px}.sw-brand small{font-size:10px}.sw-logo{width:32px;height:32px}.sw-top-actions{gap:1px}.sw-top-actions .sw-btn{padding:4px 7px}.sw-home-caption{align-items:flex-start;flex-direction:column}.sw-home-caption .sw-btn{width:100%}.sw-scene{min-height:0}.sw-scene-label{left:18px;right:18px}.sw-scene-label h2{font-size:24px}.sw-scene-label p{font-size:11px}.sw-notice{flex-wrap:wrap}.sw-notice .sw-btn{margin-left:25px}.sw-story-footer{align-items:flex-start}.sw-memory>.sw-card-pad{padding:16px}.sw-play-head .sw-badge{font-size:9px}.sw-reading{padding:17px}.sw-play-foot .sw-actions{width:100%}.sw-play-foot .sw-actions .sw-btn{flex:1}}
@container fun-scene (max-width:320px){.sw-scene-label{bottom:10px;left:14px;right:14px}.sw-scene-label h2{font-size:20px;line-height:1.3;letter-spacing:.03em;margin:2px 0}.sw-scene-label p{font-size:11px;line-height:1.45}.sw-scene-tag{top:8px;left:10px}.sw-scene-art-note{top:8px;right:10px}}
.sw-private-settings{min-width:0}.sw-settings-stack{display:flex;flex-direction:column;gap:16px;min-width:0}.sw-private-settings-card,.sw-settings-image-card{min-width:0}.sw-private-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(230px,100%),1fr));gap:12px}.sw-setting-field{display:flex;flex-direction:column;gap:5px;min-width:0;font-size:12px;margin:10px 0}.sw-setting-field input,.sw-delegation{display:block;min-width:0;width:100%;max-width:100%;padding:8px 10px;border:1px solid var(--sw-line);border-radius:8px;background:var(--sw-paper);color:var(--sw-ink);font:inherit}.sw-private-settings-card .sw-actions{margin-top:12px}.sw-private-settings h3{margin-top:20px}.sw-settings-error{color:var(--sw-error);font-size:12px;overflow-wrap:anywhere}.sw-generated-image{display:block;max-width:100%;height:auto;border-radius:10px;margin-top:12px}.sw-delegation{font:12px/1.6 ui-monospace,Consolas,monospace;resize:vertical;margin-top:10px}.sw-authoring-view{min-width:0;width:100%}.sw-main{min-width:0}.sw-tab{flex-shrink:0}.sw-image-result{min-width:0}.sw-tabs{max-width:100%}.sw-settings-card-head,.sw-settings-subhead{display:flex;justify-content:space-between;align-items:center;gap:12px;min-width:0;padding-bottom:12px;border-bottom:1px solid var(--sw-line);margin-bottom:14px}.sw-settings-card-title{display:flex;align-items:center;gap:10px;min-width:0}.sw-settings-card-title>svg{color:var(--sw-green)}.sw-settings-card-title h3,.sw-settings-subhead h3{font-size:15px;line-height:1.4}.sw-card-summary{color:var(--sw-muted);font-size:12px;line-height:1.55;margin-top:3px}.sw-settings-subhead{margin-top:20px;padding-bottom:8px;margin-bottom:10px}.sw-settings-help{margin:8px 0 12px;border:1px solid color-mix(in srgb,var(--sw-line) 80%,transparent);border-radius:9px;background:var(--sw-soft);overflow:hidden}.sw-settings-help>summary{cursor:pointer;list-style:none;padding:7px 10px;color:var(--sw-green);font-size:11.5px;font-weight:600}.sw-settings-help>summary::-webkit-details-marker{display:none}.sw-settings-help>summary:before{content:'ⓘ';margin-right:7px}.sw-settings-help[open]>.sw-note{margin:0;padding:0 10px 10px;line-height:1.65}.sw-settings-actions{padding:9px;border:1px solid var(--sw-line);border-radius:10px;background:var(--sw-soft)}.sw-settings-actions .sw-actions{margin:0}.sw-private-settings .sw-setting-field{margin:7px 0}.sw-private-settings .sw-setting-field input{height:36px;padding:7px 10px;border-radius:8px}.sw-settings-error{padding:8px 10px;border-radius:8px;background:color-mix(in srgb,var(--sw-error) 8%,var(--sw-paper))}.sw-settings-card-head .sw-badge{white-space:nowrap}@media(max-width:520px){.sw-settings-card-head,.sw-settings-subhead{align-items:flex-start}.sw-settings-card-head{gap:8px}.sw-settings-card-title{align-items:flex-start}.sw-settings-actions{padding:7px}.sw-settings-actions .sw-actions{gap:6px}.sw-settings-actions .sw-btn{flex:1;min-width:0;padding-inline:7px;font-size:11px}.sw-private-grid{gap:6px}}
.sw-settings-state{flex:none}.sw-settings-state-on{color:var(--sw-green)}
@media (prefers-reduced-motion:reduce){.sw *{animation:none!important;transition:none!important}.sw-loader{background:var(--sw-soft)}}
.sw-trash{margin-top:18px}.sw-trash>summary{cursor:pointer;font-size:12px;color:var(--sw-muted);padding:9px 0;list-style:none}.sw-trash>summary::-webkit-details-marker{display:none}.sw-trash>summary:before{content:'›';display:inline-block;margin-right:6px;transition:transform .15s}.sw-trash[open]>summary:before{transform:rotate(90deg)}.sw-trash-body{margin-top:8px}.sw-trash-list{display:flex;flex-direction:column;gap:10px;margin:10px 0}.sw-trash-row{display:flex;justify-content:space-between;gap:12px;align-items:center;flex-wrap:wrap;border-top:1px dashed var(--sw-line);padding-top:10px}.sw-trash-row:first-child{border-top:0;padding-top:0}.sw-trash-meta{display:flex;flex-direction:column;gap:3px;min-width:0}.sw-trash-meta small{color:var(--sw-muted);font-size:10px}.sw-trash-meta .sw-badge{align-self:flex-start}
.sw-free-log{list-style:none;padding:0;margin:0}
.sw-free-state .sw-story-meta{margin-top:6px;flex-wrap:wrap}
.sw-free-input{width:100%;min-height:70px;resize:vertical;font:inherit;line-height:1.7;padding:10px 12px;border:1px solid var(--sw-line);border-radius:10px;background:var(--sw-paper);color:var(--sw-ink)}
.sw-play{--page-pad:clamp(16px,4cqi,36px);width:100%;max-width:800px;margin-inline:auto;overflow-wrap:anywhere}
.sw-play>article.sw-card{display:flex;flex-direction:column;height:auto;overflow:visible}
.sw-play .sw-play-head{flex:none;padding:20px var(--page-pad) 4px;align-items:center}
.sw-play .sw-play-head>div:first-child{min-width:0}
.sw-play .sw-play-head h2{font-size:clamp(19px,3.6cqi,24px);line-height:1.45;letter-spacing:.04em}
.sw-play .sw-kicker{color:var(--sw-green-strong);letter-spacing:.08em}
.sw-play .sw-play-context{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-inline:var(--page-pad);padding-bottom:14px;border-bottom:1px solid var(--sw-line);color:var(--sw-muted);font-size:12px}
.sw-play-picture:empty{display:none}
.sw-play-picture{margin:16px var(--page-pad) 4px}
.sw-play-picture img{display:block;width:100%;height:clamp(90px,min(27cqi,21vh),200px);border-radius:11px;object-fit:cover}
.sw-play-picture img.sw-play-illustration{object-fit:contain;height:auto;max-height:min(35vh,310px)}
.sw-play .sw-reading{min-height:104px;max-height:clamp(220px,42vh,465px);overflow-y:auto;overscroll-behavior:contain;scrollbar-gutter:stable;padding:20px var(--page-pad) 24px;scrollbar-width:thin}
.sw-play .sw-reading:has(>.sw-free-log){min-height:clamp(220px,34vh,380px)}
.sw-play .sw-reading:has(>.sw-chapter){padding-block:24px 30px}
.sw-play .sw-play-action{flex:none;display:flex;flex-direction:column;gap:9px;padding:16px var(--page-pad);border-top:1px solid var(--sw-line);background:color-mix(in srgb,var(--sw-green) 4%,var(--sw-paper))}
.sw-play .sw-play-action:empty{display:none}
.sw-play .sw-free-mode{flex:none}
.sw-play .sw-free-mode,.sw-play .sw-choice-mode{display:flex;align-items:center;gap:8px;flex-shrink:0;font-size:12px;color:var(--sw-muted)}
.sw-play .sw-free-compose .sw-quick-replies{margin-bottom:0}
.sw-play .sw-free-compose .sw-actions{justify-content:flex-end}
.sw-play .sw-free-compose .sw-actions .sw-btn-primary{margin-inline-start:auto;order:1}
.sw-play .sw-free-compose .sw-details{width:100%}
.sw-play .sw-free-compose .sw-details .sw-actions{margin-top:5px}
.sw-play .sw-play-action .sw-choices{margin-top:0}
.sw-play .sw-play-action .sw-prose{font-size:15px;line-height:1.7;max-width:none;font-weight:600}
.sw-play .sw-play-foot{flex:none;background:transparent;padding:10px var(--page-pad)}
.sw-play .sw-play-foot .sw-actions{margin:0}
.sw-play .sw-play-action .sw-note{margin:0;font-size:12px}
.sw-play .sw-play-action .sw-votes{margin:0;max-width:none}
.sw-play .sw-btn-primary,.sw-top-actions .sw-btn-primary{color:var(--accent-foreground,#fff)}
.sw-btn-block{width:100%}
.sw-play>.sw-aside{margin-top:8px}
.sw-play>.sw-aside>.sw-details>summary{font-size:13px;padding:10px 4px}
.sw-advanced{gap:12px}
.sw-advanced>section{padding:14px 16px;border:1px solid var(--sw-line);background:var(--sw-paper);border-radius:12px}
.sw-advanced input[type=number]{min-height:32px;padding:4px 6px;width:4em}
.sw-advanced .sw-stack{gap:8px}
.sw-drawer{position:absolute;inset:0;z-index:8;display:flex;flex-direction:column;min-height:0;border:1px solid var(--sw-line);border-radius:16px;background:var(--sw-paper);box-shadow:0 24px 60px color-mix(in srgb,var(--sw-ink) 22%,transparent)}
.sw-drawer-head{flex:none;display:flex;justify-content:space-between;align-items:center;gap:10px;padding:12px 16px;border-bottom:1px solid var(--sw-line)}
.sw-drawer-body{flex:1 1 auto;min-height:0;overflow-y:auto;padding:14px 18px 18px}
@container (max-width:470px){.sw-play .sw-play-head{align-items:flex-start}.sw-play-picture img{height:auto;max-height:185px;object-fit:contain}.sw-play .sw-play-foot{gap:6px}.sw-play .sw-play-foot .sw-btn{padding-inline:6px;flex:auto}.sw-play .sw-choice{padding:10px;gap:7px}.sw-play .sw-quick-replies{gap:4px}.sw-play .sw-quick-replies .sw-btn{padding-inline:6px}.sw-play .sw-actions{gap:5px}}
@media (prefers-contrast:more){.sw{--sw-muted:var(--sw-ink)}.sw-badge,.sw-btn,.sw-card{border-width:2px}}
/* 自定义工作流：折叠区 + 等宽 textarea */
.sw-settings-workflow{margin:12px 0 0;border:1px solid var(--sw-line);border-radius:10px;padding:11px 13px;background:var(--sw-soft)}
.sw-settings-workflow>summary{cursor:pointer;font-weight:650;font-size:13px;display:flex;align-items:center;gap:8px;list-style:none}
.sw-settings-workflow>summary::-webkit-details-marker{display:none}
.sw-settings-workflow>summary .sw-badge{margin-left:auto;font-weight:500}
.sw-settings-workflow[open]>summary{margin-bottom:8px}
.sw-workflow-json{margin-top:6px;width:100%;min-height:150px;border:1px solid var(--sw-line);border-radius:8px;background:var(--sw-paper);color:inherit;font:12px/1.55 ui-monospace,Consolas,monospace;padding:8px 10px;resize:vertical}
.sw-workflow-json:focus-visible{outline:3px solid color-mix(in srgb,var(--sw-green) 65%,white);outline-offset:2px}
.sw-settings-image-card .sw-setting-field{margin-bottom:0}
/* 共同决定：两席各一票，票面摆在选项上方，谁还没投一眼看得见 */
.sw-votes{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:14px 0 4px}
.sw-vote{border:1px dashed var(--sw-line);border-radius:9px;padding:8px 11px;background:var(--sw-paper);min-width:0}
.sw-vote small{display:block;font-size:10px;letter-spacing:.04em;color:var(--sw-muted)}
.sw-vote strong{display:block;font-size:12px;margin-top:2px;overflow-wrap:anywhere}
.sw-vote-done{border-style:solid;border-color:color-mix(in srgb,var(--sw-green) 38%,var(--sw-line));background:var(--sw-soft)}
.sw-imm .sw-votes{grid-template-columns:1fr 1fr;max-width:520px;margin:12px auto 0}
/* 设置页的分区：一节只讲一件事，标题是名词，副句说人话 */
.sw-settings-part{display:flex;flex-direction:column;gap:12px;min-width:0}
.sw-settings-part-head h3{font-size:15px;letter-spacing:.01em}
.sw-settings-part-head p{font-size:11.5px;line-height:1.7;color:var(--sw-muted);margin-top:4px;max-width:64ch}
.sw-settings-part+.sw-settings-part{padding-top:20px;border-top:1px solid color-mix(in srgb,var(--sw-line) 70%,transparent)}
.sw{--fun-ui-surface:var(--sw-paper);--fun-ui-foreground:var(--sw-ink);--fun-ui-muted:var(--sw-muted);--fun-ui-border:var(--sw-line);--fun-ui-accent:var(--sw-green);--fun-ui-radius:12px}
.sw{
  --sw-ink:var(--foreground,light-dark(#243b38,#eff6f3));--sw-line:var(--border,light-dark(#d4e0d9,#546962));
  --sw-paper:var(--surface,light-dark(#fffefa,#222d30));--sw-base:var(--background,light-dark(#f6f7f0,#151c1e));
  --sw-green:var(--accent,light-dark(#276653,#79dfbc));--sw-muted:color-mix(in srgb,var(--muted-foreground,var(--sw-ink)) 80%,var(--sw-ink));--sw-error:var(--fun-ui-danger)
}
.sw:not(.sw-reader){padding:10px clamp(4px,1.5%,18px) 22px;max-width:960px}
.sw .sw-top{position:relative;display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin:0 0 5px}
.sw .sw-brand{gap:7px;margin-inline-end:auto}
.sw .sw-brand strong{font-size:18px}
.sw .sw-top-actions{display:contents}
.sw .sw-top .sw-details{display:contents}
.sw .sw-top .sw-btn,.sw .sw-settings-button,.sw .sw-top .sw-details>summary{margin:0;display:inline-flex;align-items:center;justify-content:center;min-width:38px;min-height:38px;padding:6px;border:0;border-radius:10px;color:var(--sw-green-strong);background:none;font-size:14px;list-style:none}
.sw .sw-top .sw-details>summary::-webkit-details-marker,.sw .sw-library-head::-webkit-details-marker,.sw-story-info summary::-webkit-details-marker{display:none}
.sw .sw-top :is(button,summary):hover,.sw .sw-top .sw-details[open]>summary,.sw .sw-settings-button[aria-current=page],.sw [data-focus=reading-size][aria-pressed=true]{background:var(--sw-soft);color:var(--sw-green-strong);box-shadow:inset 0 0 0 1px var(--sw-line)}
.sw .sw-utility-content{display:flex;align-items:center;justify-content:space-between;gap:8px;width:100%;padding:8px 12px;background:var(--sw-paper);border-radius:10px;border:1px solid var(--sw-line)}
.sw-top-switch-wrap{display:flex;align-items:center;gap:6px;flex-wrap:wrap;font-size:14px;color:var(--sw-muted)}
.sw .sw-top .sw-switch{background:var(--sw-line)}
.sw .sw-top .sw-switch[aria-checked=true]{background:var(--sw-green)}
.sw .sw-tabs{gap:clamp(10px,3cqi,24px);margin-bottom:14px;flex-wrap:wrap;overflow:visible}
.sw .sw-tab{font-size:15px;padding:8px 0 10px}
.sw .sw-tab:focus-visible{outline-offset:-2px}
.sw .sw-bottom-note{display:none}
.sw .sw-status{font-size:13px}
.sw-top-switch-note:empty{display:none}
.sw-sr-only{position:absolute;width:1px;height:1px;margin:-1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
.sw .sw-library{gap:10px}
.sw .sw-notebook-entry.nb-row{padding-block:10px;border-block-start:1px solid var(--sw-line)}
.sw .sw-notebook-entry.nb-row>div:first-child{flex-basis:132px}
.sw .sw-notebook-entry .sw-actions{margin:0}
.sw .sw-notebook-entry.nb-row p{font-size:14px;color:var(--sw-muted)}
.sw .sw-story-selection{padding:0;border:0}
.sw .sw-library-head,.sw-library-filters{display:flex;align-items:center;justify-content:space-between;gap:8px 16px;flex-wrap:wrap;margin:0;list-style:none}
.sw .sw-library-head strong{font-size:17px}
.sw .sw-library-head span{display:inline-flex;align-items:center;gap:7px;font-size:14px;color:var(--sw-green-strong)}
.sw .sw-library-head svg{width:17px;height:17px}
.sw .sw-library-filters{margin:10px 0 14px}
.sw .sw-library .sw-search-input{font-size:15px;min-height:42px}
.sw-library-filters .sw-filter{margin:0}
.sw .sw-library-filters .sw-btn{min-height:36px;font-size:14px;border-radius:10px;padding:4px 10px;background:var(--sw-paper);color:var(--sw-muted)}
.sw .sw-library-filters .sw-btn[aria-pressed=true]{color:var(--sw-green-strong)}
.sw .sw-start-guide{padding:9px 13px;margin:4px 0 7px;border-radius:10px;background:var(--sw-soft);border:0;font-size:14px}
.sw .sw-start-guide small{font-size:13px;color:var(--sw-muted)}
.sw-story-selection>.sw-details>summary{font-size:15px;color:var(--sw-ink);font-weight:600}
.sw-story-selection>.sw-details>summary small{font-size:13px;color:var(--sw-muted)}
.sw .sw-story-grid{display:block}
.sw .sw-story-card{padding:0;overflow:visible;border-radius:0;background:transparent;color:var(--sw-ink);border:0;border-block-end:1px solid var(--sw-line)}
.sw .sw-story-info{padding:0;min-width:0}
.sw .sw-story-info summary{display:flex;align-items:center;gap:13px;list-style:none;font-size:14px;color:var(--sw-green-strong);padding:10px 0}
.sw .sw-story-info summary:hover{background:var(--sw-soft)}
.sw .sw-story-info summary .fj-art{width:78px;height:54px;border-radius:10px}
.sw .sw-cover-art>.sw-scene{display:block;width:100%;height:100%;min-height:0}
.sw .sw-cover-art .sw-scene>:is(.sw-scene-label,.sw-scene-art-note,.sw-scene-tag),.sw .sw-cover-art .sw-scene:after{display:none}
.sw .sw-title-block{flex:1;min-width:0;display:grid;gap:3px;color:var(--sw-ink)}
.sw .sw-title-block strong{font-size:16px;font-weight:600;line-height:1.5}
.sw .sw-title-block small{font-size:14px;line-height:1.5;color:var(--sw-muted)}
.sw .sw-story-info details[open]>summary>svg{transform:rotate(90deg)}
.sw .sw-story-body{display:grid;justify-items:start;gap:8px;padding:2px 4px 14px;font-size:15px}
.sw .sw-story-body .sw-note{margin:0;font-size:14px;line-height:1.65}
.sw-story-problem{font-size:14px;color:var(--sw-warm-strong);padding-bottom:10px}
.sw .sw-btn-primary{color:var(--fun-ui-accent-foreground)}
.sw-main>[data-details=pack-management],.sw-library>[data-details=story-options]{border-top:1px solid var(--sw-line)}
.sw-library>[data-details=story-options]>.sw-details{padding-inline-start:14px}
.sw .sw-btn{min-height:36px}
.sw .sw-filter .sw-btn[aria-pressed=true]{border-color:var(--sw-green);background:var(--sw-soft);font-weight:650}
.sw-reading{overscroll-behavior:contain;scrollbar-gutter:stable}
.sw-reading .sw-prose{max-width:68ch;line-height:1.95;white-space:pre-wrap;overflow-wrap:anywhere}
.sw-novel .sw-chapter,.sw-novel .sw-play-head h2{font-family:Georgia,"Songti SC","Noto Serif CJK SC",SimSun,serif}
.sw-chapter .sw-prose{max-width:none;font-size:clamp(16px,2.3cqi,18px);line-height:2.05;letter-spacing:.035em;text-indent:2em;white-space:pre-wrap}
.sw-chapter .sw-prose+.sw-prose,.sw-details+.sw-chapter{margin-top:14px}
.sw-play .sw-turn{display:flex;flex-direction:column;gap:12px;padding-block:8px}
.sw-play .sw-turn+.sw-turn{margin-top:9px}
.sw-play .sw-free-say{width:fit-content;max-width:87%;padding:9px 15px;border-radius:15px 15px 15px 3px;background:var(--sw-base);white-space:pre-wrap;overflow-wrap:anywhere;font-size:14px;line-height:1.8}
.sw-play .sw-say-player{margin-left:auto;border-radius:15px 15px 3px 15px;background:color-mix(in srgb,var(--sw-green) 12%,var(--sw-paper))}
.sw-play .sw-say-fish{background:color-mix(in srgb,var(--sw-warm) 11%,var(--sw-paper));border:1px solid color-mix(in srgb,var(--sw-warm) 32%,var(--sw-line))}
.sw-free-say strong,.sw-play .sw-narration .sw-kicker{display:block;font-size:11px;line-height:1.5;margin-bottom:4px;color:var(--sw-muted)}
.sw-say-player strong{color:var(--sw-green-strong)}
.sw-say-fish strong{color:var(--sw-warm-strong)}
.sw-dialogue .sw-prose{max-width:none;line-height:1.95;font-size:15px}
.sw-play .sw-narration{padding-inline:3px}
.sw-play .sw-free-compose .sw-actions{margin:0}
.sw-play .sw-reading:focus-visible,.sw-play .sw-free-input:focus-visible{outline:2px solid var(--sw-green);outline-offset:-2px}
.sw .sw-host-settings{padding:16px;background:var(--sw-soft)}
.sw-host-settings[open]>summary{margin-bottom:14px}
.sw-host-settings>.sw-note{margin-bottom:12px}
.sw-author-note{display:flex;gap:8px;align-items:end;flex-wrap:wrap;padding:12px;border:1px solid var(--sw-line);border-radius:12px;background:var(--sw-paper)}
.sw-author-note label{flex:1;min-width:min(220px,100%);display:grid;gap:5px;font-size:11px;color:var(--sw-muted)}
.sw-author-note-input{width:100%;min-width:0;box-sizing:border-box;border:1px solid var(--sw-line);border-radius:8px;padding:8px 10px;background:var(--sw-soft);color:var(--sw-ink);font:inherit}
.sw-quick-replies{display:flex;flex-wrap:wrap;gap:7px;margin-bottom:10px}
.sw-quick-replies .sw-btn{border-radius:99px;font-size:11px;min-height:32px;padding:5px 11px}
.sw-branch-bar{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:7px 10px;margin:-4px 0 12px;border:1px solid var(--sw-line);border-radius:8px;background:var(--sw-soft)}
.sw-branch-select-wrap{display:flex;align-items:center;gap:7px;min-width:0;color:var(--sw-muted)}
.sw-branch-select{min-width:0;max-width:100%;border:0;border-radius:6px;padding:3px 22px 3px 3px;background:transparent;color:var(--sw-ink);font:inherit;font-size:12px;text-overflow:ellipsis}
.sw-branch-count{flex:0 0 auto;color:var(--sw-muted);font-size:11px;white-space:nowrap}
.sw-branch-node{display:flex;flex-wrap:wrap;align-items:center;gap:8px;padding:8px 0;font-size:12px}
.sw-author-note-input:focus-visible,.sw-quick-replies .sw-btn:focus-visible,.sw-branch-select:focus-visible{outline:2px solid var(--sw-green);outline-offset:2px}
.sw .sw-trash{margin-top:24px;border-top:1px solid var(--sw-line);padding-top:14px}
@container(max-width:520px){.sw-story-grid{grid-template-columns:minmax(0,1fr)}.sw .sw-free-say{padding:9px 11px}.sw .sw-library-head input{width:100%}.sw-tabs{gap:10px;justify-content:space-between}.sw-tab svg{display:none}.sw-top{flex-wrap:wrap}.sw .sw-library-filters .sw-btn{padding-inline:7px}}
.sw-story-selection{padding-top:8px;border-top:1px solid var(--sw-line)}.sw-search-field{display:flex;flex-direction:column;gap:5px;margin:8px 0 10px;font-size:11px;font-weight:600;color:var(--sw-muted)}.sw-search-input{width:100%;min-height:39px;padding:7px 11px;border:1px solid var(--sw-line);border-radius:9px;background:var(--sw-paper);color:var(--sw-ink);font:inherit;font-size:12px}.sw-pack-library{margin-top:8px}.sw-choice-actor{display:inline-flex!important;align-items:center;width:max-content;padding:1px 7px;border:1px solid var(--sw-line);border-radius:99px;font-size:10px;font-weight:650;line-height:1.7}.sw-choice-actor-fish{background:color-mix(in srgb,var(--sw-warm) 10%,var(--sw-paper));color:var(--sw-warm-strong);border-color:color-mix(in srgb,var(--sw-warm-strong) 34%,var(--sw-line))}.sw-choice-actor-owner{background:var(--sw-soft);color:var(--sw-green-strong);border-color:color-mix(in srgb,var(--sw-green) 34%,var(--sw-line))}.sw-choice-actor-unknown{background:var(--sw-paper);color:var(--sw-muted)}.sw-return-bottom{position:sticky;top:0;z-index:1;float:right;margin:0 0 8px 10px;box-shadow:0 2px 12px color-mix(in srgb,var(--sw-ink) 10%,transparent)}.sw-reading:after{content:'';display:block;clear:both}

.fun-story-host:has(>.sw-reader){display:grid;grid-template-rows:minmax(0,1fr);min-height:0;flex:1 1 0!important;max-width:none!important;margin:0!important}
.sw.sw-reader{display:flex;flex-direction:column;min-height:0;width:100%;height:100%;max-width:none;margin:0;padding:0;color-scheme:var(--color-scheme,inherit)}
.sw-reader>[aria-live]{max-height:30%;overflow:auto}
.sw-reader .sw-notice{margin:0;padding:7px 12px;align-items:center;flex-wrap:wrap}
.sw-reader .sw-notice .sw-btn{margin:0}
.sw-reader .sw-main{flex:1;min-height:0}
.sw-reader .sw-imm{
  --book-font:Georgia,"Songti SC","Noto Serif CJK SC","Source Han Serif SC",SimSun,serif;
  --book-ink:light-dark(#263529,#eee6d6);
  --book-accent:light-dark(#466343,#bacfa7);
  --book-line:light-dark(#788e69,#87987a);
  --book-paper:light-dark(#fbf5e7,#252923);
  --book-glass:light-dark(#fffaf177,#2c362b99);
  --book-hover:light-dark(#edeedb,#394436);
  --book-edge:clamp(12px,2.4cqi,24px);
  position:relative;isolation:isolate;container:reader / size;overflow:hidden;
  height:100%;width:100%;max-width:none;min-width:0;margin:0;border-radius:14px;
  background:radial-gradient(ellipse at 48% 38%,transparent 42%,#a8813a0e),linear-gradient(110deg,#b8853107,transparent 38%,#ffe7ae0d),var(--book-paper);
  box-shadow:inset 0 0 0 1px #98835926
}
.sw-imm>.sw-play-picture{position:absolute;inset:0;z-index:-1;margin:0;pointer-events:none}
.sw-imm>.sw-play-picture img{display:none;width:100%;height:100%;object-fit:cover;max-height:none;border-radius:0}
.sw-imm>.sw-play-picture img.sw-picture-ready{display:block}
.sw-imm:has(.sw-picture-ready){
  --book-ink:#fffcf1;--book-accent:#ffda84;--book-line:#f2d281ce;
  --book-glass:rgba(13,39,41,.84);--book-hover:rgba(38,71,67,.96);
  background:#183534
}
.sw-imm:has(.sw-picture-ready)>.sw-play-picture:after{content:"";position:absolute;inset:0;background:linear-gradient(#071f282b,transparent 25% 52%,#071b232e)}
.sw-imm-stage{height:100%;display:flex;flex-direction:column;min-width:0;color:var(--book-ink)}
.sw-imm-stage>.sw-notice{max-height:26%;overflow:auto;flex:none;margin:0 var(--book-edge)}
.sw-imm-bar{flex:none;display:flex;align-items:center;gap:10px;padding:var(--book-edge) var(--book-edge) 8px}
.sw-imm-place,.sw-imm-tool,.sw-imm .sw-btn[data-focus=imm-takeover]{display:flex;align-items:center;justify-content:center;min-height:38px;gap:7px;color:var(--book-accent);border:1px solid var(--book-line);border-radius:40px;background:var(--book-glass)}
.sw-imm-place{min-width:0;justify-content:flex-start;border-color:transparent;background:none;margin-right:auto;font:600 clamp(14px,2.3cqi,18px)/1.5 var(--book-font);letter-spacing:.06em}
.sw-imm-place span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.sw-imm-tool{flex:none;width:38px;padding:0}
.sw-imm .sw-btn[data-focus=imm-takeover]{flex:none;font-size:13px;padding:3px 11px}
.sw-imm:has(.sw-picture-ready) :is(.sw-imm-place,.sw-imm-tool){background:rgba(14,36,35,.72);color:var(--book-ink);border-color:#fff7d57a}
.sw-imm:has(.sw-picture-ready) .sw-imm-place{padding:3px 13px}
.sw-imm .sw-imm-tool:is(:hover,:focus-visible),.sw-imm .sw-btn[data-focus=imm-takeover]:hover:not(:disabled){color:var(--book-accent);background:var(--book-hover);border-color:var(--book-accent)}
.sw-imm-tool[data-focus=imm-history]{position:absolute;bottom:var(--book-edge);right:var(--book-edge);background:transparent;border-color:transparent}
.sw-imm-tool[data-focus=imm-history] svg{width:23px;height:23px}
.sw-imm-flow{flex:1;min-height:0;display:flex;align-items:center;flex-direction:column;gap:clamp(14px,4cqh,42px);padding:2px var(--book-edge) calc(var(--book-edge) + 42px);overflow:auto;overscroll-behavior:contain;scrollbar-width:thin}
.sw-imm-flow:focus-visible,.sw-imm .sw-drawer-body:focus-visible{outline:2px solid var(--book-line);outline-offset:-2px}
.sw-imm-flow:before,.sw-imm-flow:after{content:"";flex:1 0 0}
.sw-imm-body{flex:none;width:min(100%,35em);font:clamp(17px,2.65cqi,23px)/2 var(--book-font);letter-spacing:.055em}
.sw-imm-divider{display:flex;align-items:center;justify-content:center;gap:12px;margin:0 auto clamp(18px,5cqh,54px);color:var(--book-line)}
.sw-imm-divider:before,.sw-imm-divider:after{content:"";width:3.8em;height:1px;background:currentColor;opacity:.7}
.sw-imm-divider svg{width:1.65em;height:1.65em}
.sw-imm-speaker{display:none}
.sw-imm-body .sw-prose,.sw-imm-body .sw-chapter .sw-prose{font:inherit;letter-spacing:inherit;text-indent:0;line-height:inherit;max-width:none}
.sw-imm .sw-imm-body .sw-free-say{border:0;border-radius:0;padding:0;background:none;font:inherit}
.sw-imm .sw-imm-body .sw-say-player{text-align:right}
.sw-imm .sw-imm-body :is(strong,.sw-kicker,.sw-note),.sw-imm-speaker{color:var(--book-accent);font:600 13px/1.6 var(--sans,sans-serif);letter-spacing:.12em}
.sw-imm .sw-imm-body .sw-turn{gap:10px;padding:0}
.sw-imm .sw-play-action{padding:0;width:min(100%,540px);gap:12px;border:0;background:none;align-items:stretch}
.sw-imm .sw-free-compose{width:min(100%,740px);gap:9px}
.sw-imm .sw-free-input{color:var(--book-ink);border-color:var(--book-line);background:var(--book-glass);font-size:15px;min-height:54px}
.sw-imm .sw-free-input::placeholder{color:var(--book-ink);opacity:.72}
.sw-imm .sw-free-input:focus-visible{outline-color:var(--book-accent)}
.sw-imm .sw-free-compose :is(.sw-quick-replies,.sw-actions) .sw-btn:not(.sw-btn-primary){border-color:var(--book-line);background:transparent;color:var(--book-ink)}
.sw-imm .sw-free-compose .sw-actions .sw-btn:not(.sw-btn-primary){border-color:transparent;color:var(--book-accent)}
.sw-imm .sw-free-compose .sw-actions .sw-btn-primary{border-color:transparent;background:var(--book-accent);color:var(--book-paper);padding-inline:18px}
.sw-imm:has(.sw-picture-ready) .sw-free-compose .sw-actions .sw-btn-primary{color:#143637}
.sw-imm .sw-free-compose .sw-btn:hover:not(:disabled){filter:brightness(1.1);text-decoration:underline}
.sw-imm .sw-free-compose .sw-details>summary{color:var(--book-accent)}
.sw-imm .sw-play-action>.sw-prose{font:clamp(15px,2cqi,18px)/1.75 var(--book-font);letter-spacing:.04em;text-align:center}
.sw-imm .sw-play-action>:is(.sw-kicker,.sw-note){text-align:center;color:var(--book-accent)}
.sw-imm .sw-play-action :is(.sw-reason,.sw-votes){color:var(--sw-ink)}
.sw-imm-choices{display:grid;grid-template-columns:minmax(0,1fr);gap:clamp(8px,1.8cqh,16px)}
.sw-imm-choices .sw-choice,.sw-imm .sw-play-action>.sw-btn-block{
  width:100%;min-height:48px;padding:clamp(9px,1.55cqh,15px) clamp(16px,4cqi,36px);
  color:var(--book-ink);border:1px solid var(--book-accent);background:var(--book-glass);border-radius:13px;
  font:clamp(16px,2.25cqi,20px)/1.6 var(--book-font);letter-spacing:.05em;gap:16px
}
.sw-imm-choices .sw-choice .sw-choice-index{color:transparent;border:0;background:var(--book-accent);width:9px;height:9px;transform:rotate(45deg);border-radius:1px;font-size:0}
.sw-imm-choices .sw-choice svg{display:none}
.sw-imm-choices .sw-choice:hover:not(:disabled),.sw-imm .sw-play-action>.sw-btn-block:hover:not(:disabled){background:var(--book-hover);color:var(--book-accent);border-color:var(--book-accent)}
.sw-imm .sw-choice:disabled{opacity:.8;border-style:dashed}
.sw-imm:has(.sw-picture-ready) .sw-imm-flow{gap:clamp(12px,2.7cqh,26px)}
.sw-imm:has(.sw-picture-ready) .sw-imm-flow:after,.sw-imm:has(.sw-picture-ready) .sw-imm-divider{display:none}
.sw-imm:has(.sw-picture-ready) .sw-imm-body{
  width:100%;background:linear-gradient(110deg,#102f36e8,#102b34d6);border:1px solid var(--book-line);border-radius:14px;
  font-size:clamp(16px,2.25cqi,21px);line-height:1.8;padding:clamp(12px,2.4cqh,24px) clamp(16px,3.5cqi,38px);
  box-shadow:0 3px 14px #0b201b29
}
.sw-imm:has(.sw-picture-ready) .sw-imm-speaker{display:flex;gap:10px;align-items:center;margin-bottom:4px}
.sw-imm-speaker:after{content:"";width:3.4em;height:1px;background:currentColor}
.sw-imm.sw-novel:has(.sw-picture-ready) .sw-imm-flow{padding-bottom:var(--book-edge)}
.sw-imm.sw-novel:has(.sw-picture-ready) .sw-imm-body{order:1;padding-right:64px}
.sw-imm.sw-novel:has(.sw-votes,.sw-reason,.sw-imm-choices>:nth-child(4)) .sw-imm-body{order:0}
.sw-imm.sw-novel:has(.sw-picture-ready) [data-focus=imm-history]{right:calc(var(--book-edge) + 12px);bottom:calc(var(--book-edge) + 10px);border-color:transparent;color:var(--book-accent)}
.sw-imm:has(.sw-picture-ready) .sw-play-action>:is(.sw-kicker,.sw-note,.sw-prose){background:var(--book-glass);color:var(--book-ink);align-self:center;padding:3px 14px;border-radius:12px}
.sw-imm:has(.sw-picture-ready) .sw-free-compose{padding:12px;border-radius:14px;background:var(--book-glass)}
.sw-imm .sw-drawer{border-radius:14px;box-shadow:none;color:var(--sw-ink)}
.sw-imm .sw-drawer-head{padding:10px 16px;flex-wrap:wrap}
.sw-imm .sw-drawer-head strong{margin-right:auto}
.sw-imm .sw-drawer-body{width:min(100%,800px);margin-inline:auto;overscroll-behavior:contain}
.sw-imm .sw-more .sw-drawer-body{display:flex;flex-direction:column;align-items:flex-start;gap:16px;padding-top:24px}
.sw-imm .sw-more .sw-drawer-body>*{flex:none;max-width:100%}
.sw-imm .sw-more :is(.sw-play-foot,.sw-play-context){width:100%;margin:0;padding-inline:0}
@container reader (max-height:480px) or (max-width:480px){
  .sw-imm-bar{padding:9px 10px 6px;gap:6px}
  .sw-imm-tool[data-focus=imm-history]{position:static;background:var(--book-glass);border-color:var(--book-line)}
  .sw-imm.sw-novel:has(.sw-picture-ready) [data-focus=imm-history]{color:var(--book-ink);border-color:#fff7d57a}
  .sw-imm.sw-novel:has(.sw-picture-ready) .sw-imm-body{padding-right:16px}
  .sw-imm .sw-imm-flow{padding-bottom:var(--book-edge)}
  .sw-imm-place{letter-spacing:0;gap:4px}
  .sw-imm:has(.sw-picture-ready) .sw-imm-place{padding-inline:7px}
  .sw-imm-flow,.sw-imm:has(.sw-picture-ready) .sw-imm-flow{gap:10px}
  .sw-imm-divider{margin-bottom:10px}
  .sw-imm-body,.sw-imm:has(.sw-picture-ready) .sw-imm-body{font-size:16px;line-height:1.75}
  .sw-imm .sw-play-action,.sw-imm-choices{gap:7px}
  .sw-imm-choices .sw-choice,.sw-imm .sw-play-action>.sw-btn-block{min-height:42px;font-size:15px;padding:8px 12px;gap:12px}
  .sw-imm .sw-free-input{min-height:48px;padding:6px 10px}
  .sw-imm .sw-more .sw-drawer-body{gap:12px}
}
@container reader (max-height:380px){
  .sw-imm.sw-novel:has(.sw-picture-ready) .sw-imm-body{order:0}
}
.sw .sw-play:not(.sw-imm) .sw-play-head{padding-block:14px 6px;flex-wrap:wrap}
.sw .sw-play:not(.sw-imm) .sw-play-context{padding-bottom:9px;font-size:13px}
.sw .sw-play:not(.sw-imm) .sw-reading{padding-block:16px 18px;max-height:clamp(230px,47vh,510px)}
.sw .sw-play:not(.sw-imm) :is(.sw-choice-mode,.sw-free-mode,.sw-kicker){font-size:14px;letter-spacing:0}
.sw .sw-play:not(.sw-imm) :is(.sw-choice,.sw-free-input),.sw .nb-reading{font-size:16px;line-height:1.75}
.sw .sw-play:not(.sw-imm) .sw-choice{min-height:44px}
.sw .sw-play:not(.sw-imm) .sw-chapter .sw-prose{font:400 clamp(17px,2.3cqi,19px)/1.95 var(--fun-ui-font);text-indent:0;letter-spacing:.01em}
.sw :is(.sw-aside,.sw-library,.sw-main)>.sw-details>summary,.sw .nb-details,.sw .nb-field,.sw .sw-settings-part-head p{font-size:14px}
.sw .sw-main .sw-btn:not(.sw-btn-small),.sw .sw-main .nb-field :is(input,textarea){font-size:15px}
.sw .sw-main .sw-btn-small{font-size:14px}
.sw .sw-main .sw-lead:has(+.sw-private-settings){margin-bottom:0}
.sw .sw-main .sw-lead p,.sw .sw-private-settings :is(.sw-mode small,.sw-setting-field,.sw-card-note,.sw-card-summary,.sw-notice,.sw-details>summary,.sw-note){font-size:14px;line-height:1.65}
.sw .sw-private-settings .sw-mode{gap:12px;padding:10px 0;align-items:center}
.sw .sw-private-settings .sw-mode+.sw-mode{border-top:1px solid var(--sw-line)}
.sw .sw-private-settings .sw-mode strong{font-size:15px}
.sw .sw-private-settings .sw-mode small{display:block;margin-top:3px}
.sw .sw-private-settings .sw-host-settings{padding:0 14px;border-radius:12px}
.sw .sw-private-settings .sw-host-settings>summary{padding-block:12px}
.sw .sw-private-settings :is(select,input:not([type=checkbox])){min-height:40px;font-size:15px}
.sw .sw-private-settings .sw-notice:empty{display:none}
.sw[data-large=true] :is(.sw-reading,.sw-imm-body,.nb-reading,.sw-imm .sw-imm-body,.sw-imm .sw-imm-body .sw-free-say,.sw-play .sw-prose,.sw-play .sw-chapter .sw-prose,.sw-choice,.sw-free-say,.nb-reading p,.nb-reading .nb-player,.nb-reading .nb-fish,.nb-reading .nb-narration){font-size:clamp(20px,3.2cqi,25px);line-height:1.9}
@container(max-width:480px){
  .sw .sw-top{gap:2px}
  .sw .sw-top:has([data-focus=reading-size])>.sw-status{display:none}
  .sw .sw-brand strong{font-size:16px}
  .sw .sw-brand .fj-logo svg{width:28px}
  .sw .sw-tabs{gap:6px;justify-content:space-between}
  .sw .sw-tab{font-size:14px}
  .sw .sw-count{display:none}
  .sw .sw-story-info summary{gap:9px}
  .sw .sw-story-info summary .fj-art{width:58px;height:46px}
  .sw .sw-start-guide{padding:8px 10px;gap:8px}
  .sw .sw-main .sw-play-head h2{font-size:20px}
}
`;
