import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { readFile, writeFile, mkdir, readdir, rm, rmdir } from 'node:fs/promises';
import { join } from 'node:path';
import { FunWorld } from '../src/world.js';
import { StoryRuntime } from '../src/story-runtime.js';
import { BUILTIN_STORY_PACKS, storyFixtureJson } from './fixtures/story-presets.mjs';
import { cleanupAll, tempDir, trackWorld } from './tmp.mjs';
after(cleanupAll);
const at=(text)=>Date.parse(text);
async function boot(opts={}) {
 const dir=opts.dir ?? await tempDir('fun-story-');
 const now=typeof opts.now==='function'?opts.now:()=>opts.now ?? at('2026-11-19T14:00:00+08:00');
 const world=trackWorld(new FunWorld({cfg:{enabled:true,funStoryTextOn:true,...opts.cfg},dataDir:dir,timezone:'Asia/Shanghai',now,random:()=>0}));
 await world.start({log:{info(){},warn(){}},...(opts.cognition?{cognition:opts.cognition}:{}),...opts.host});
 return {dir,world,tool:(name,args={})=>world.tools().find((x)=>x.name===name).handler(args),panel:(method,args={})=>world.webUi().invoke('stories',method,[args]),invoke:(panel,method,args=[])=>world.webUi().invoke(panel,method,args)};
}
async function custom(b) {
 const saved=await b.invoke('places','save',[{name:'自己的书屋',areas:['窗边','门口'],hours:{open:'00:00',close:'23:59'},randomEvents:[]}]);
 assert.equal(saved.ok,true,saved.error);
 return (await b.invoke('places','list')).places.find((p)=>p.name==='自己的书屋');
}
async function startStory(b,id) {
 const current=JSON.parse((await b.tool('fun_story_current')).text);
 const {candidates}=await b.tool('fun_story_candidates',{full:true});
 const card=candidates.find((row)=>row.id===id);
 assert.ok(card,id);
 const result=await b.tool('fun_story_start',{packId:id,revision:card.revision,startStamp:current.startStamp,confirm:true});
 assert.equal(result.failed,undefined,result.text);
 return JSON.parse(result.text);
}
async function sayStory(b,tripId,stamp,say) {
 const result=await b.tool('fun_story_act',{tripId,stamp,intent:'say',say});
 assert.equal(result.failed,undefined,result.text);
 return JSON.parse(result.text);
}
async function autoplayBridge(app,driver='main-chat') {
 const rpc=(method,payload={})=>app.invoke('story',method,[payload]);
 const initial=await rpc('status');
 const card=initial.catalog.find(({id})=>id==='bridge-echo-solo');
 const start=await rpc('start',{packId:card.id,revision:card.revision,startStamp:initial.startStamp});
 assert.equal(start.ok,true,start.error);
 const active=await rpc('mode',{tripId:start.trip.id,stamp:start.trip.stamp,enabled:true});
 assert.equal(active.ok,true,active.error);
 assert.equal(active.autonomy.driver,driver);
 return active;
}

test('主对话自演《桥底下的回声》先听后继续，过渡没有选项也能走到结局',async()=>{
 const events=[];
 const app=await boot({host:{pushEvent:async(event)=>events.push(event)},cfg:{funStoryImages:true,funStoryAutoImages:true}});
 const active=await autoplayBridge(app);
 const tripId=active.trip.id;
 const current=async()=>JSON.parse((await app.tool('fun_story_current',{full:true})).text).trip;
 const first=await sayStory(app,tripId,active.trip.stamp,'走出去');
 const heard=await sayStory(app,tripId,first.stamp,'先不出声，再听一会儿');
 assert.equal(heard.step,'move');
 assert.equal(heard.nextArea,'栏杆边');
 assert.match(heard.hint,/栏杆边.*say/);
 assert.doesNotMatch(heard.hint,/走完|收尾|close/);
 assert.equal(heard.complete,false);
 assert.equal(heard.report,heard.result);
 assert.match(heard.report,/停住鳍/);
 assert.equal(heard.receipt.actor,'fish');
 assert.equal(first.receipt.actor,'fish');
 assert.match(first.hint,/鱼/);
 assert.match(heard.how,/鱼/);
 assert.doesNotMatch(heard.how,/用户/);
 assert.match((await current()).hint,/栏杆边/);
 assert.match(events.find(({type})=>type==='fun_story_autoplay').text,/as.*fish/);
 const second=await sayStory(app,tripId,heard.stamp,'到栏杆边');
 const waiting=await current();
 assert.equal(waiting.pending.actor,'fish');
 assert.match(waiting.hint,/鱼/);
 const invalid=await app.tool('fun_story_act',{tripId,stamp:second.stamp,intent:'say',say:'随便看看'});
 assert.equal(invalid.failed,true);
 const failure=JSON.parse(invalid.text);
 assert.equal(failure.current.pending.actor,'fish');
 assert.ok(failure.nextActions.some(({params})=>params?.as==='fish'&&params.say==='坐到长椅上想一想'));
 const bench=await sayStory(app,tripId,second.stamp,'第二个');
 assert.match(bench.how,/鱼/);
 const sitting=await sayStory(app,tripId,bench.stamp,'坐下');
 assert.equal(sitting.pending,null);
 assert.equal(sitting.step,'move');
 assert.match(sitting.hint,/桥底下/);
 assert.doesNotMatch(sitting.hint,/走完|收尾|close/);
 const frog=await sayStory(app,tripId,sitting.stamp,'到桥底下');
 const answer=await sayStory(app,tripId,frog.stamp,'在石头边轻轻回一声「咕——」');
 assert.equal(answer.step,'move');
 const end=await sayStory(app,tripId,answer.stamp,'继续');
 assert.equal(end.step,'close');
 assert.equal(end.complete,true);
 assert.match(end.hint,/用户.*确认.*close/);
 const saved=JSON.parse(await readFile(app.world.stateFile(),'utf8')).session;
 assert.equal(saved.storyRun.endingNodeId,'duet');
 assert.deepEqual(saved.choices.map(({actor})=>actor),['fish','fish','fish']);
 assert.equal(saved.storyRun.budget.steps,8);
 assert.equal(saved.storyRun.budget.calls,3);
 await new Promise((resolve)=>setImmediate(resolve));
 const pictures=events.filter(({type})=>type==='fun_story_image');
 assert.equal(pictures.length,5);
 assert.match(pictures[0].text,/江边 · 步道。你独自/);
 assert.match(pictures[1].text,/江边 · 栏杆边/);
 assert.doesNotMatch(pictures[1].text,/江边 · 步道/);
 assert.match(pictures[4].text,/叶子上多了一道记号/);
 assert.doesNotMatch(app.world.envPromptVars().fun_places_block,/imggen_draw/);
});

test('桥洞路线主对话只在选择时声明鱼，切走手账或超时后纯移动仍和上一幕一致',async()=>{
 for(const mode of ['active','paused','expired']){
  let now=at('2026-12-17T14:20:08+08:00');
  const app=await boot({now:()=>now,host:{pushEvent:async()=>true}});
  const active=await autoplayBridge(app);
  const tripId=active.trip.id;
  if(mode==='paused') await app.invoke('story','pause',[{tripId,token:active.autonomy.token}]);
  if(mode==='expired') now+=5*60_000;
  let stage=active.trip;
  const actors=[];
  for(const choice of [null,'c-answer',null,'c-enter-a',null,'c-reveal',null]){
   const input={tripId,stamp:stage.stamp,intent:'say',...(choice?{as:'fish',say:choice}:{})};
   const result=await app.tool('fun_story_act',input);
   assert.equal(result.failed,undefined,result.text);
   stage=JSON.parse(result.text);
   assert.equal(stage.receipt.action,choice?'choose':'move');
   assert.equal(stage.as,stage.receipt.actor);
   actors.push(stage.receipt.actor);
   if(!choice&&stage.pending&&mode!=='active'){
    const current=JSON.parse((await app.tool('fun_story_current',{full:true})).text).trip;
    assert.equal(current.pending.actor,'owner');
    assert.equal((await app.invoke('story','status',[{token:active.autonomy.token}])).autonomy.enabled,false);
   }
  }
  assert.deepEqual(actors,Array(7).fill('fish'),mode);
  assert.equal(stage.step,'close');
  const saved=JSON.parse(await readFile(app.world.stateFile(),'utf8'));
  assert.equal(saved.session.storyRun.endingNodeId,'duet');
  assert.deepEqual(saved.storyReceipts.map(({actor})=>actor),['owner',...actors]);
  assert.deepEqual(saved.storyReceipts.filter(({action})=>action==='move').map(({area})=>area),['步道','下到水边的台阶','桥底下','桥底下']);
  assert.equal(saved.session.storyRun.budget.steps,7);
 }
});

test('对岸路线带走路描述也按鱼记名，聊天开场、手账暂停、超时和宿主模式的回执与存档一致',async()=>{
 const areas=['步道','下到水边的台阶','对岸的观景点','桥底下'];
 const lines=['走到步道','下台阶','游到对岸','游回桥底下'];
 const choices=['c-answer','c-opposite-a','c-return'];
 for(const mode of ['paused','expired','chat','host','active']){
  let now=at('2026-12-17T17:47:54+08:00');
  const host={pushEvent:async()=>true};
  if(mode==='host') host.cognition={request:async()=>assert.fail('移动不应请求模型')};
  const app=await boot({now:()=>now,host});
  const active=mode==='chat'?null:await autoplayBridge(app,mode==='host'?'host':'main-chat');
  let stage=active?.trip??await startStory(app,'bridge-echo-solo');
  const tripId=active?.trip.id??stage.tripId;
  if(mode==='paused') await app.invoke('story','pause',[{tripId,token:active.autonomy.token}]);
  if(mode==='expired') now+=5*60_000;
  const actors=[];
  const submit=async(extra)=>{
   const result=await app.tool('fun_story_act',{tripId,stamp:stage.stamp,intent:'say',...extra});
   assert.equal(result.failed,undefined,result.text);
   stage=JSON.parse(result.text);
   assert.equal(stage.as,stage.receipt.actor);
   actors.push(stage.receipt.actor);
  };
  for(const [index,say] of lines.entries()){
   await submit({say,...(index===2?{from:'青'}:{})});
   assert.equal(stage.receipt.area,areas[index]);
   if(choices[index]) await submit({as:'fish',say:choices[index]});
  }
  assert.deepEqual(actors,Array(7).fill('fish'),mode);
  assert.equal(stage.step,'close');
  assert.match(stage.how,/鱼.*桥底下/);
  const state=JSON.parse(await readFile(app.world.stateFile(),'utf8'));
  assert.equal(state.session.storyRun.endingNodeId,'duet');
  assert.equal(state.session.storyRun.budget.steps,7);
  assert.deepEqual(state.storyReceipts.map(({actor})=>actor),['owner',...actors]);
 }
});

test('聊天移动的指引区分本次走动与下一票，明确代用户走和接管后都按用户记名',async()=>{
 const app=await boot({host:{pushEvent:async()=>true}});
 const {trip,autonomy}=await autoplayBridge(app);
 const tripId=trip.id;
 await app.invoke('story','pause',[{tripId,token:autonomy.token}]);
 const current=async()=>JSON.parse((await app.tool('fun_story_current',{full:true})).text).trip;
 assert.equal((await current()).actor,'fish');
 const stale=await app.tool('fun_story_act',{tripId,stamp:'old',intent:'say'});
 const retry=JSON.parse(stale.text).nextActions.find(({params})=>params?.intent==='say');
 assert.equal(retry.params.as,'fish');
 const arrived=await sayStory(app,tripId,trip.stamp,'继续');
 assert.match(arrived.how,/鱼.*步道/);
 assert.equal(arrived.receipt.actor,'fish');
 assert.equal((await current()).pending.actor,'owner');
 const choice=await app.tool('fun_story_act',{tripId,stamp:arrived.stamp,intent:'say',as:'fish',say:'c-answer'});
 const next=JSON.parse(choice.text);
 assert.match(next.hint,/as: fish/);
 assert.match(next.hint,/as: owner/);
 assert.equal((await current()).actor,'fish');
 const manual=await app.tool('fun_story_act',{tripId,stamp:next.stamp,intent:'say',as:'owner',say:'下台阶'});
 const receipt=JSON.parse(manual.text);
 assert.match(receipt.how,/用户.*台阶/);
 assert.equal(receipt.receipt.actor,'owner');
 const chosen=await sayStory(app,tripId,receipt.stamp,'第二个');
 assert.equal(chosen.receipt.actor,'owner');
 assert.equal((await sayStory(app,tripId,chosen.stamp,'游到对岸')).receipt.actor,'owner');
});

test('单人移动记名不覆盖用户操作、失败的唤醒或已关闭的自演，也不越过步数上限',async()=>{
 for(const mode of ['manual','owner','spoken','off','failed','limit']){
  const app=await boot({host:{pushEvent:async()=>mode!=='failed'},cfg:{funAutoSteps:2}});
  const active=await autoplayBridge(app);
  const tripId=active.trip.id;
  const first={tripId,stamp:active.trip.stamp};
  if(mode==='manual'){
   assert.equal((await app.invoke('story','move',[first])).receipt.actor,'owner');
   continue;
  }
  if(mode==='limit'){
   const moved=await sayStory(app,tripId,first.stamp,'出发');
   const chosen=await sayStory(app,tripId,moved.stamp,'第一个');
   first.stamp=chosen.stamp;
  }
  if(mode==='off') await app.invoke('story','mode',[{...first,enabled:false}]);
  else await app.invoke('story','pause',[{tripId,token:active.autonomy.token}]);
  const move=(extra={})=>app.tool('fun_story_act',{...first,intent:'say',...extra});
  if(mode==='limit'){
   for(const extra of [{},{as:'fish'}]){
    const rejected=await move(extra);
    assert.equal(rejected.failed,true);
    const failure=JSON.parse(rejected.text);
    assert.match(failure.error,/步数|额度/);
    assert.ok(failure.nextActions.some(({params,needsUserConfirm})=>params?.intent==='say'&&params.as==='owner'&&needsUserConfirm));
   }
   assert.equal((await app.invoke('story','status')).trip.stamp,first.stamp);
  }
  const result=await move(mode==='spoken'?{say:'继续',as:'owner'}:mode==='owner'||mode==='limit'?{as:'owner'}:{});
  assert.equal(JSON.parse(result.text).receipt.actor,'owner',mode);
 }
});

test('重启只保留已经提交的鱼选项，未走的那一步不继承上次聊天的记名',async()=>{
 const host={pushEvent:async()=>true};
 const first=await boot({host});
 const {trip}=await autoplayBridge(first);
 const moved=await sayStory(first,trip.id,trip.stamp,'走到步道');
 const choice=await sayStory(first,trip.id,moved.stamp,'第一个');
 assert.equal(choice.receipt.actor,'fish');
 await first.world.stop();
 const second=await boot({dir:first.dir,host});
 const next=await second.tool('fun_story_act',{tripId:trip.id,stamp:choice.stamp,intent:'say'});
 assert.equal(JSON.parse(next.text).receipt.actor,'owner');
 const saved=JSON.parse(await readFile(second.world.stateFile(),'utf8'));
 assert.deepEqual(saved.storyReceipts.map(({actor})=>actor),['owner','fish','fish','owner']);
 assert.equal(saved.session.storyRun.budget.steps,2);
});

test('单人主对话自演尊重步数和决定上限，用户接管后按用户记名',async()=>{
 for(const cfg of [{funAutoSteps:1},{funAutoCalls:1}]){
  const app=await boot({host:{pushEvent:async()=>true},cfg});
  const {trip}=await autoplayBridge(app);
  let stage=await sayStory(app,trip.id,trip.stamp,'走出去');
  if(cfg.funAutoCalls){
   const heard=await sayStory(app,trip.id,stage.stamp,'第二个');
   stage=await sayStory(app,trip.id,heard.stamp,'继续');
  }
  assert.match(stage.hint,/额度|用满/);
  const input={tripId:trip.id,stamp:stage.stamp,intent:'say',say:'第二个'};
  for(const as of [undefined,'fish']){
   const rejected=await app.tool('fun_story_act',{...input,as});
   assert.equal(rejected.failed,true);
   assert.equal(JSON.parse(rejected.text).current.stamp,stage.stamp);
  }
  const taken=JSON.parse((await app.tool('fun_story_act',{...input,as:'owner'})).text);
  assert.equal(taken.receipt.actor,'owner');
  assert.match(taken.how,/用户/);
  assert.equal((await sayStory(app,trip.id,taken.stamp,'继续')).receipt.actor,'owner');
 }
});

test('关闭鱼自己玩后单人选项记用户，手动选项和再次开启互不干扰',async()=>{
 const app=await boot({host:{pushEvent:async()=>true}});
 const {trip}=await autoplayBridge(app);
 const first=await sayStory(app,trip.id,trip.stamp,'走出去');
 const mode=(enabled,stamp)=>app.invoke('story','mode',[{tripId:trip.id,stamp,enabled}]);
 assert.equal((await mode(false,first.stamp)).autoplay,false);
 const chosen=await sayStory(app,trip.id,first.stamp,'先不出声，再听一会儿');
 assert.equal(chosen.receipt.actor,'owner');
 assert.match(chosen.how,/按用户原话/);
 assert.equal((await mode(true,chosen.stamp)).autoplay,true);
 const next=await sayStory(app,trip.id,chosen.stamp,'继续');
 assert.equal(next.receipt.actor,'fish');
 const explicit=await app.tool('fun_story_act',{tripId:trip.id,stamp:next.stamp,intent:'say',say:'下去桥洞看看',as:'owner'});
 assert.equal(JSON.parse(explicit.text).receipt.actor,'owner');
 assert.equal((await app.invoke('story','status')).trip.choices.at(-1).actor,'owner');
});

test('主对话唤醒失败、暂停或超时后，不凭持久偏好把用户的选择记给鱼',async()=>{
 for(const reason of ['failed','paused','expired']){
  let now=at('2026-12-17T13:15:52+08:00');
  const app=await boot({now:()=>now,host:{pushEvent:async()=>reason!=='failed'}});
  const active=await autoplayBridge(app);
  const tripId=active.trip.id;
  const first=await sayStory(app,tripId,active.trip.stamp,'走出去');
  const current=async()=>JSON.parse((await app.tool('fun_story_current')).text);
  if(reason==='failed'){
   assert.equal(active.autoplayUndelivered,true);
   assert.equal(active.autonomy.enabled,false);
  } else {
   assert.equal((await current()).trip.pending.actor,'fish');
   if(reason==='paused') await app.invoke('story','pause',[{tripId,token:active.autonomy.token}]);
   else now+=5*60_000;
  }
  assert.equal((await current()).trip.pending.actor,'owner');
  const chosen=await sayStory(app,tripId,first.stamp,'第二个');
  assert.equal(chosen.receipt.actor,'owner');
 }
});

test('停在先听后的旧进度重开可继续到栏杆边，不改过去记名也不重发旧图',async()=>{
 const first=await boot();
 const started=await startStory(first,'bridge-echo-solo');
 const moved=await sayStory(first,started.tripId,started.stamp,'走出去');
 const heard=await sayStory(first,started.tripId,moved.stamp,'先不出声，再听一会儿');
 await first.world.stop();
 const events=[];
 const second=await boot({dir:first.dir,cfg:{funStoryImages:true},host:{pushEvent:async(event)=>events.push(event)}});
 const current=JSON.parse((await second.tool('fun_story_current')).text).trip;
 assert.equal(current.stamp,heard.stamp);
 assert.equal(current.step,'move');
 assert.match(current.hint,/栏杆边/);
 assert.equal(events.length,0);
 const arrived=await sayStory(second,started.tripId,current.stamp,'继续');
 assert.equal(arrived.pending.options[1].id,'c-bench');
 assert.equal((await second.invoke('story','status')).trip.choices[0].actor,'owner');
 assert.equal(events.length,1);
 assert.match(events[0].text,/江边 · 栏杆边/);
});

function pack(venue,id='user-window') {
 return {version:1,id,title:'窗边的一页',placeId:venue.id,start:'start',nodes:[
  {id:'start',area:'窗边',event:'窗边有一页翻开的书',prompt:'想停一会儿还是去门口看看？',choices:[{id:'stay',label:'停一会儿',result:'决定在窗边停一会儿',next:'end-a'},{id:'walk',label:'去门口',result:'决定去门口看看',next:'end-b'}]},
  {id:'end-a',area:'窗边',event:'又看了一会儿窗边的书页'},
  {id:'end-b',area:'门口',event:'从窗边走到门口，回头看了一眼书屋'},
 ]};
}

test('偶遇由鱼决定参加，跨天重启并收尾后恢复原行程和收获', async () => {
 const config={funStoryDirect:false};
 const first=await boot({cfg:config});
 const read=async()=>JSON.parse(await readFile(first.world.stateFile(),'utf8'));
 const id='swapped-plaque-riddle';
 const card=(await first.invoke('story','status')).catalog.find((item)=>item.id===id);
 assert.equal(card.available,false);
 await first.tool('fun_go',{place:'museum',company:'小蓝'});
 const receipt=await first.tool('fun_wander',{area:'临展',note:'窗外有雨',buy:'一枚冰箱贴'});
 assert.match(receipt.text,/偶遇.*fun_story_start/);
 const original=(await read()).session;
 const {encounter}=await first.invoke('story','status');
 assert.equal(encounter.packId,id);
 assert.deepEqual(JSON.parse((await first.tool('fun_story_current',{full:true})).text).encounter,encounter);
 const input={packId:id,revision:card.revision,startStamp:encounter.startStamp,confirm:false};
 assert.equal((await first.tool('fun_story_start',{...input,packId:'other'})).failed,true);
 assert.equal((await first.tool('fun_story_start',{...input,startStamp:'stale'})).failed,true);
 const started=await first.tool('fun_story_start',input);
 assert.equal(started.failed,undefined,started.text);
 assert.equal(JSON.parse(started.text).receipt.actor,'fish');
 assert.equal((await read()).suspendedOuting.session.id,original.id);
 await first.world.stop();
 const nextDay=at('2026-11-20T14:00:00+08:00');
 const second=await boot({dir:first.dir,cfg:config,now:nextDay});
 const paused=await second.invoke('story','status');
 assert.equal(paused.returnTo,'博物馆',paused.error);
 assert.equal(paused.trip.state,'draft');
 const closed=await second.tool('fun_home',{draftId:paused.trip.id});
 assert.match(closed.text,/已回到「博物馆」/);
 const restored=await read();
 assert.equal(restored.suspendedOuting,undefined);
 assert.equal(restored.session.id,original.id);
 assert.equal(restored.session.company,original.company);
 assert.equal(restored.session.pausedMs,86400000);
 assert.equal(restored.session.encounter,undefined);
 assert.deepEqual(restored.session.visited,original.visited);
 assert.deepEqual(restored.session.souvenirs,['一枚冰箱贴']);
 assert.equal(restored.session.timeline.at(-1).storyTripId,restored.trips[0].id);
 assert.match(restored.session.timeline.at(-1).text,/途中冒险/);
 assert.deepEqual(restored.exploration,[]);
 assert.equal((await second.tool('fun_wander',{area:'陶瓷展厅'})).failed,undefined);
 await second.tool('fun_home');
 assert.equal((await read()).trips.length,2);
 const archived=(await read()).trips.find(item=>item.placeId===original.placeId);
 const journal=await second.invoke('journal','trip',[{id:archived.id}]);
 assert.equal(journal.ok,true,journal.error);
 const link=journal.trips[0].timeline.find(item=>item.storyTripId);
 assert.equal((await second.invoke('journal','trip',[{id:link.storyTripId}])).trips[0].id,restored.trips[0].id);
 assert.equal((await read()).collection.length,1);
});

test('重访同一区域不重复提醒偶遇，聊天收尾只在本次恢复时提示原行程', async () => {
 const app=await boot();
 await app.tool('fun_go',{place:'museum'});
 await app.tool('fun_wander',{area:'临展'});
 const again=await app.tool('fun_wander',{area:'临展'});
 assert.doesNotMatch(again.text,/fun_story_start/);
 const {encounter}=await app.invoke('story','status');
 const entered=await app.invoke('outing','joinEncounter',[encounter]);
 assert.equal(entered.ok,true,entered.error);
 const {trip}=await app.invoke('story','status');
 const close=async()=>JSON.parse((await app.tool('fun_story_act',{intent:'close',tripId:trip.id,stamp:trip.stamp,confirm:true})).text);
 const receipt=await close();
 assert.equal(receipt.returnTo,'博物馆');
 assert.match(receipt.hint,/fun_wander/);
 const repeat=await close();
 assert.equal(repeat.alreadyCommitted,true);
 assert.equal(repeat.returnTo,undefined);
});

test('出游面板进入偶遇，完整通关恢复一次，迟到的收尾不再碰原行程', async () => {
 const app=await boot();
 const venue=await custom(app);
 const rpc=(method,payload={})=>app.invoke('story',method,[payload]);
 await app.panel('import',{json:JSON.stringify(pack(venue))});
 await app.tool('fun_go',{place:venue.id});
 const plan=await app.invoke('outing','list');
 const result=await app.invoke('outing','outingStep',[{tripId:plan.session.id,place:venue.id,area:'窗边',
   stamp:plan.session.stamp,revision:plan.step.revision,notify:false}]);
 assert.equal(result.ok,true,result.error);
 const {encounter}=await app.invoke('outing','list');
 const join=()=>app.invoke('outing','joinEncounter',[encounter]);
 const entered=await join();
 assert.equal(entered.ok,true,entered.error);
 assert.equal((await join()).ok,false);
 const step=({trip})=>({tripId:trip.id,stamp:trip.stamp});
 let status=await rpc('status');
 status=await rpc('move',step(status));
 status=await rpc('choose',{...step(status),choiceId:status.trip.pending.id,optionId:'walk'});
 status=await rpc('move',step(status));
 assert.equal(status.trip.step,'close');
 const close=step(status);
 const ended=await rpc('close',close);
 assert.equal(ended.ok,true,ended.error);
 assert.equal(ended.memories[0].complete,true);
 assert.equal((await rpc('close',close)).replayed,true);
 const restored=await app.invoke('outing','list');
 assert.equal(restored.session.id,plan.session.id);
 assert.deepEqual(restored.step.areas,['门口']);
 assert.equal(restored.encounter,undefined);
 assert.equal(JSON.parse(await readFile(app.world.stateFile(),'utf8')).trips.length,1);
});

test('进入与收尾写盘失败都可重试，损坏的暂存行程不能覆盖', async () => {
 const app=await boot();
 const file=app.world.stateFile();
 await app.tool('fun_go',{place:'museum'});
 await app.tool('fun_wander',{area:'临展',buy:'一枚冰箱贴'});
 const {encounter,session}=await app.invoke('outing','list');
 const join=()=>app.invoke('outing','joinEncounter',[encounter]);
 const before=await readFile(file);
 await mkdir(`${file}.tmp`);
 assert.equal((await join()).ok,false);
 assert.deepEqual(await readFile(file),before);
 assert.equal((await app.invoke('outing','list')).session.id,session.id);
 await rmdir(`${file}.tmp`);
 assert.equal((await join()).ok,true);
 const {trip}=await app.invoke('story','status');
 const close=()=>app.invoke('story','close',[{tripId:trip.id,stamp:trip.stamp}]);
 const during=await readFile(file);
 await mkdir(`${file}.tmp`);
 assert.equal((await close()).ok,false);
 assert.deepEqual(await readFile(file),during);
 assert.equal((await app.invoke('story','status')).trip.id,trip.id);
 await rmdir(`${file}.tmp`);
 assert.equal((await close()).ok,true);
 assert.equal((await app.invoke('outing','list')).session.id,session.id);
 await app.world.stop();
 const broken=JSON.parse(during);
 broken.suspendedOuting.session.visited='损坏';
 const original=JSON.stringify(broken);
 await writeFile(file,original);
 const restarted=await boot({dir:app.dir});
 assert.equal((await restarted.tool('fun_home')).failed,true);
 await restarted.world.stop();
 assert.equal(await readFile(file,'utf8'),original);
});

test('批量游逛保留一次偶遇，不额外通知，单独记收获不重抽',async()=>{
 const events=[];
 const app=await boot({host:{pushEvent:async(event)=>{events.push(event);}}});
 const batch=await app.invoke('outing','outingGo',[{place:'cafe',steps:8,notify:true}]);
 assert.equal(batch.batch.completed,5);
 assert.equal(events.length,1);
 assert.equal(events[0].text.match(/fun_story_start/g)?.length,1);
 const {session,encounter,step}=await app.invoke('outing','list');
 assert.equal(encounter.packId,'free-cafe-recipe');
 const saved=await app.invoke('outing','outingCollect',[{tripId:session.id,place:'cafe',stamp:session.stamp,revision:step.revision,consume:'拿铁',notify:true}]);
 assert.equal(saved.ok,true,saved.error);
 assert.equal(events.length,2);
 assert.doesNotMatch(events[1].text,/fun_story_start/);
 const after=await app.invoke('outing','list');
 assert.equal(after.encounter.packId,encounter.packId);
 assert.notEqual(after.encounter.startStamp,encounter.startStamp);
 assert.equal((await app.invoke('outing','joinEncounter',[encounter])).ok,false);
 assert.equal((await app.invoke('outing','joinEncounter',[after.encounter])).ok,true);
 assert.equal((await app.invoke('story','status')).trip.mode,'free');
 await app.tool('fun_home');
 const restored=await app.invoke('outing','list');
 assert.equal(restored.session.id,session.id);
 assert.equal(restored.session.ate.length,1);
});

test('开关相互独立，偶遇只在本地判定，取消偶遇后旧入口不能挤掉日常行程', async () => {
 let calls=0;
 const app=await boot({cognition:{request:async()=>{calls++;}}});
 const settings=async(input)=>app.invoke('story','saveStorySettings',[input]);
 const status=()=>app.invoke('story','status');
 const venue=await custom(app);
 const story=pack(venue);
 story.nodes[1].when={from:'18:00',to:'22:00'};
 await app.panel('import',{json:JSON.stringify(story)});
 assert.equal((await settings({direct:false,encounters:true})).direct,false);
 assert.equal((await status()).catalog.find((item)=>item.id===story.id).available,false);
 assert.equal((await settings({direct:'yes'})).ok,false);
 await app.tool('fun_go',{place:venue.id});
 const step=await app.tool('fun_wander',{area:'窗边'});
 assert.match(step.text,/偶遇/);
 const {encounter}=await status();
 assert.equal(encounter.packId,story.id);
 await settings({encounters:false});
 assert.equal((await status()).encounter,undefined);
 assert.equal((await app.invoke('story','start',[encounter])).ok,false);
 await app.tool('fun_home');
 await settings({direct:true});
 const opened=await startStory(app,story.id);
 const moved=await sayStory(app,opened.tripId,opened.stamp,'走到窗边');
 const chosen=await sayStory(app,opened.tripId,moved.stamp,'停一会儿');
 assert.match(chosen.hint,/18:00/);
 assert.doesNotMatch(chosen.hint,/走完|close/);
 const blocked=(await status()).trip;
 assert.equal(blocked.step,'blocked');
 assert.match(blocked.blocked,/18:00/);
 assert.equal(calls,0);
});

test('auto 无行程不使用调用者旧标识，journal 无效枚举给出可执行参数', async () => {
 const b=await boot();
 const auto=await b.tool('fun_story_act',{intent:'auto',tripId:'old-trip',stamp:'old-stamp',batch:2});
 assert.equal(auto.failed,true);
 const body=JSON.parse(auto.text);
 assert.equal(body.tripId,null);
 assert.equal(body.stamp,null);
 assert.equal(body.current.state,'none');
 assert.equal(body.current.tripId,undefined);
 assert.equal(body.batch.completed,0);
 assert.equal(body.batch.remaining,2);
 assert.equal(body.batch.stop,'changed');
 assert.ok(body.nextActions.some(({tool})=>tool==='fun_story_start'));
 assert.doesNotMatch(body.error,/读取最新/);
 const journal=JSON.parse((await b.tool('fun_journal',{view:'invalid'})).text);
 assert.match(journal.error,/trips、shelf 或 keepsake/);
 assert.deepEqual(journal.nextActions.map(({params})=>params.view),['trips','shelf','keepsake']);
});

test('commitStoryAction 失败字段穿透至文字，异步兜底也有当前快照', async () => {
 const b=await boot();
 const venue=await custom(b);
 assert.equal((await b.panel('import',{json:JSON.stringify(pack(venue))})).ok,true);
 const started=await startStory(b,'user-window');
 const moved=await sayStory(b,started.tripId,started.stamp,'走过去');
 const original=StoryRuntime.prototype.storyChoiceTool;
 try {
  StoryRuntime.prototype.storyChoiceTool=async()=>({failed:true,code:'STORY_STEP_CONFLICT',text:'这一步已提交'});
  const failed=await b.tool('fun_story_act',{tripId:started.tripId,stamp:moved.stamp,intent:'say',say:'停一会儿'});
  const body=JSON.parse(failed.text);
  assert.equal(body.code,'STORY_STEP_CONFLICT');
  assert.equal(body.current.stamp,moved.stamp);
  assert.equal(body.current.pending.options.length,2);
  assert.ok(body.nextActions.length);
  StoryRuntime.prototype.storyChoiceTool=async()=>{throw new Error('模拟异步超时');};
  const thrown=await b.tool('fun_story_act',{tripId:started.tripId,stamp:moved.stamp,intent:'say',say:'停一会儿'});
  const error=JSON.parse(thrown.text);
  assert.equal(thrown.failed,true);
  assert.match(error.error,/模拟异步超时/);
  assert.equal(error.current.stamp,moved.stamp);
  assert.ok(error.nextActions.length);
 } finally {StoryRuntime.prototype.storyChoiceTool=original;}
});

test('故事画面投递中与成功后都不在提示词里重复催画，宿主不阻塞推进', {timeout:5000}, async()=>{
 const events=[];
 let release;
 const pending=new Promise((resolve)=>{release=resolve;});
 const b=await boot({cfg:{funStoryImages:true,funStoryAutoImages:true,funStoryImageSource:''},host:{pushEvent:(event,options)=>{events.push({event,options});return pending;}}});
 try {
  const venue=await custom(b);
  assert.equal((await b.panel('import',{json:JSON.stringify(pack(venue))})).ok,true);
  const started=await startStory(b,'user-window');
  const first=await b.invoke('story','status');
  for(let refresh=0;refresh<3;refresh++) assert.equal((await b.invoke('story','status')).trip.stamp,first.trip.stamp);
  assert.equal(events.length,0);
  const moved=await sayStory(b,started.tripId,started.stamp,'走到窗边');
  assert.notEqual(moved.stamp,first.trip.stamp);
  await new Promise((resolve)=>setImmediate(resolve));
  assert.equal(events.length,1);
  const {event,options}=events[0];
  assert.deepEqual(options,{deliver:true,trigger:'flush'});
  assert.equal(event.type,'fun_story_image');
  assert.equal(event.source,b.world.id);
  assert.equal(event.senderKey,'fun-story-image');
  assert.equal(event.origin,'internal');
  assert.equal(event.ts,new Date(at('2026-11-19T14:00:00+08:00')).toISOString());
  assert.deepEqual(event.meta,{tripId:started.tripId,stamp:moved.stamp,by:'auto',scene:'',outfits:''});
  assert.match(event.text,/请调用 imggen_draw/);
  assert.match(event.text,/"scene":.*"outfits":.*"prompt":/);
  assert.ok(event.text.includes(venue.name));
  assert.match(event.text,/窗边有一页翻开的书/);
  assert.doesNotMatch(b.world.envPromptVars().fun_places_block,/imggen_draw/);
  assert.equal((await b.invoke('story','status')).images.delivery,'pending');
  release({ok:true});
  await new Promise((resolve)=>setImmediate(resolve));
  assert.equal((await b.invoke('story','status')).images.delivery,'delivered');
  assert.doesNotMatch(b.world.envPromptVars().fun_places_block,/imggen_draw/);
  assert.equal(events.length,1);
 } finally {release({ok:true});}
});

test('两种配图节奏均跳过空开场和未换画面的选择，autoHome 遇故事保留行程', async()=>{
 for (const cadence of ['default','step']) {
  const events=[];
  const b=await boot({cfg:{funStoryImages:true,funStoryAutoImages:true,...(cadence==='default'?{}:{funStoryAutoImageCadence:cadence})},host:{pushEvent:(event)=>{events.push(event);}}});
  const venue=await custom(b);
  assert.equal((await b.panel('import',{json:JSON.stringify(pack(venue))})).ok,true);
  const started=await startStory(b,'user-window');
  await b.invoke('story','status');
  await b.invoke('story','status');
  await new Promise((resolve)=>setImmediate(resolve));
  assert.equal(events.length,0,`${cadence}: opening`);
  const blocked=await b.tool('fun_go',{place:venue.id,steps:2,autoHome:true});
  assert.equal(blocked.autoHomed,undefined);
  assert.match(blocked.text,/未自动回家/);
  assert.equal(JSON.parse(await readFile(b.world.stateFile(),'utf8')).session.id,started.tripId);
  const moved=await sayStory(b,started.tripId,started.stamp,'走到窗边');
  await b.invoke('story','status');
  await new Promise((resolve)=>setImmediate(resolve));
  assert.equal(events.length,1,`${cadence}: node transition`);
  const repeated=await b.invoke('story','status');
  await new Promise((resolve)=>setImmediate(resolve));
  assert.equal(events.length,1,`${cadence}: duplicate status`);
  assert.equal(repeated.trip.stamp,moved.stamp);
  const chosen=await b.tool('fun_story_act',{tripId:started.tripId,stamp:moved.stamp,intent:'say',say:'去门口'});
  assert.equal(chosen.failed,undefined,chosen.text);
  await b.invoke('story','status');
  await new Promise((resolve)=>setImmediate(resolve));
  assert.equal(events.length,1,`${cadence}: choice`);
  await sayStory(b,started.tripId,JSON.parse(chosen.text).stamp,'继续');
  await new Promise((resolve)=>setImmediate(resolve));
  assert.equal(events.length,2,`${cadence}: ending transition`);
  assert.notEqual(events[1].meta.stamp,events[0].meta.stamp);
  assert.match(events[1].text,/自己的书屋 · 门口。从窗边走到门口/);
 }
});

test('手动委派配图推送完整参数，宿主可重入串行写操作', {timeout:5000}, async()=>{
 const events=[];
 const deliveries=[];
 const b=await boot({cfg:{funStoryImages:true,funStoryAutoImages:false,funStoryImageSource:''},host:{pushEvent:(event,options)=>{
  events.push({event,options});
  const delivery=b.invoke('outing','save',[{name:'配图回执地点'+events.length,desc:'收到配图'}]);
  deliveries.push(delivery);
  return delivery;
 }}});
 const venue=await custom(b);
 assert.equal((await b.panel('import',{json:JSON.stringify(pack(venue))})).ok,true);
 const started=await startStory(b,'user-window');
 const result=await b.invoke('story','storyImage');
 assert.equal(result.ok,true,result.error);
 assert.equal(result.image.status,'delegated');
 await new Promise((resolve)=>setImmediate(resolve));
 assert.equal(events.length,1);
 const {event,options}=events[0];
 assert.deepEqual(options,{deliver:true,trigger:'flush'});
 assert.equal(event.type,'fun_story_image');
 assert.deepEqual(event.meta,{tripId:started.tripId,stamp:started.stamp,by:'owner',scene:result.image.scene,outfits:result.image.outfits});
 assert.ok(event.text.includes(JSON.stringify({scene:result.image.scene,outfits:result.image.outfits,prompt:result.image.prompt})));
 assert.match(event.text,/请调用 imggen_draw/);
 const again=await b.invoke('story','storyImage');
 assert.equal(again.ok,true,again.error);
 for(const delivery of await Promise.all(deliveries)) assert.notEqual(delivery.ok,false,delivery.error);
 await new Promise((resolve)=>setImmediate(resolve));
 assert.equal(events.length,2,'手动请求不受自动 cadence 的去重限制');
});

test('故事配图投递失败只补一次提示，不影响面板', async()=>{
 for(const pushEvent of [undefined,()=>false,()=>({ok:false}),()=>({contextDelivery:'archive-only'}),()=>{throw new Error('sync failure');},async()=>{throw new Error('async failure');}]){
  const warnings=[];
  const b=await boot({cfg:{funStoryImages:true,funStoryAutoImages:true,funStoryImageSource:''},host:{pushEvent,log:{warn:(...args)=>warnings.push(args)}}});
  const venue=await custom(b);
  assert.equal((await b.panel('import',{json:JSON.stringify(pack(venue))})).ok,true);
  const started=await startStory(b,'user-window');
  const moved=await sayStory(b,started.tripId,started.stamp,'走到窗边');
  assert.equal((await b.invoke('story','status')).trip.id,started.tripId);
  assert.equal((await b.invoke('story','status')).trip.id,started.tripId);
  await new Promise((resolve)=>setImmediate(resolve));
  assert.equal(warnings.length,1);
  assert.equal((await b.invoke('story','status')).images.delivery,'fallback');
  assert.match(b.world.envPromptVars().fun_places_block,/请调用 imggen_draw/);
  assert.doesNotMatch(b.world.envPromptVars().fun_places_block,/imggen_draw/);
  const result=await b.invoke('story','storyImage');
  assert.equal(result.ok,true);
  assert.equal(result.image.status,'delegated');
  await new Promise((resolve)=>setImmediate(resolve));
  assert.equal(warnings.length,2);
  assert.equal((await b.invoke('story','status')).trip.stamp,moved.stamp);
 }
});

test('故事配图尊重指定来源，关闭开关、换幕和收尾均不补发旧提醒',async()=>{
 const events=[];
 const finishes=[];
 const app=await boot({cfg:{funStoryImages:true,funStoryAutoImages:true,funStoryImageSource:'手绘水彩工作室'},
  host:{pushEvent:(event)=>{events.push(event);return new Promise((resolve)=>finishes.push(resolve));}}});
 const started=await startStory(app,'bridge-echo-solo');
 const first=await sayStory(app,started.tripId,started.stamp,'走出去');
 const heard=await sayStory(app,started.tripId,first.stamp,'第二个');
 const next=await sayStory(app,started.tripId,heard.stamp,'走到栏杆边');
 assert.equal(events.length,2);
 assert.match(events[0].text,/手绘水彩工作室/);
 assert.doesNotMatch(events[0].text,/imggen_draw/);
 finishes[0](false);
 await new Promise((resolve)=>setImmediate(resolve));
 assert.doesNotMatch(app.world.envPromptVars().fun_places_block,/步道/);
 assert.equal((await app.invoke('story','saveStoryAutoImages',[{auto:false}])).ok,true);
 finishes[1](false);
 await new Promise((resolve)=>setImmediate(resolve));
 assert.doesNotMatch(app.world.envPromptVars().fun_places_block,/手绘水彩工作室/);
 await app.invoke('story','saveStoryAutoImages',[{auto:true}]);
 await app.invoke('story','status');
 await app.tool('fun_story_current',{full:true});
 assert.equal(events.length,2);
 const chosen=await sayStory(app,started.tripId,next.stamp,'第二个');
 const bench=await sayStory(app,started.tripId,chosen.stamp,'继续');
 assert.equal(events.length,3);
 await app.tool('fun_story_act',{tripId:started.tripId,stamp:bench.stamp,intent:'close',confirm:true});
 finishes[2](false);
 await new Promise((resolve)=>setImmediate(resolve));
 assert.doesNotMatch(app.world.envPromptVars().fun_places_block,/手绘水彩工作室/);
});

test('fun_go 批量不越过故事提交与待选项，保留行程 ID、戳和选项 ID', async () => {
 const b=await boot(); const venue=await custom(b);
 assert.equal((await b.panel('import',{json:JSON.stringify(pack(venue))})).ok,true);
 const started=await startStory(b,'user-window');
 const before=await b.tool('fun_go',{place:venue.id,steps:3});
 assert.equal(before.batch.completed,0);
 assert.equal(before.batch.remaining,3);
 assert.equal(before.batch.stop,'story');
 assert.equal(before.tripId,started.tripId);
 assert.equal(before.stamp,started.stamp);
 const moved=await sayStory(b,started.tripId,started.stamp,'走到窗边');
 const waiting=await b.tool('fun_go',{place:venue.id,steps:3});
 assert.equal(waiting.batch.completed,0);
 assert.equal(waiting.batch.remaining,3);
 assert.equal(waiting.batch.stop,'choice');
 assert.equal(waiting.stamp,moved.stamp);
 assert.match(waiting.text,/stay|walk/);
 const stillWaiting=await b.tool('fun_go',{place:venue.id,steps:3,autoHome:true});
 assert.equal(stillWaiting.autoHomed,undefined);
 assert.match(stillWaiting.text,/未自动回家/);
 const state=JSON.parse(await readFile(b.world.stateFile(),'utf8'));
 assert.equal(state.session.choices.length,0);
 assert.equal(state.session.pendingChoice.id,moved.pending.id);
 assert.equal(state.session.visited.length,1);
});

test('自演批量到用户回合立即停下，不移动或替投用户的下一步',async()=>{
 let calls=0;
 const b=await boot({cognition:{request:async()=>{calls++;return{text:JSON.stringify({optionId:'share-book',reason:'想一起看书。'})};}}});
 const story=JSON.parse(storyFixtureJson(BUILTIN_STORY_PACKS.find(({id})=>id==='duo-cafe-date')));
 story.id='user-batch-duo';story.start='fish-turn';
 story.nodes=story.nodes.filter(({id})=>['fish-turn','owner-turn','date-ending-reading'].includes(id));
 for(const node of story.nodes){
  if(node.id==='fish-turn') for(const choice of node.choices) choice.next='owner-turn';
  if(node.id==='owner-turn') for(const choice of node.choices) choice.next='date-ending-reading';
 }
 const imported=await b.panel('import',{json:JSON.stringify(story)});assert.equal(imported.ok,true,imported.error);
 const started=await startStory(b,story.id);
 const mode=await b.invoke('story','mode',[{tripId:started.tripId,stamp:started.stamp,enabled:true}]);assert.equal(mode.ok,true,mode.error);
 const result=await b.tool('fun_story_act',{tripId:started.tripId,stamp:started.stamp,intent:'auto',token:mode.autonomy.token,batch:10});
 assert.equal(result.failed,undefined,result.text);
 const payload=JSON.parse(result.text);
 assert.equal(payload.batch.completed,2);
 assert.equal(payload.batch.remaining,8);
 assert.equal(payload.batch.stop,'owner');
 assert.equal(payload.actor,'owner');
 assert.equal(payload.step,'move');
 assert.equal(calls,1);
 const state=JSON.parse(await readFile(b.world.stateFile(),'utf8'));
 assert.equal(state.session.visited.length,1);
 assert.equal(state.session.choices.length,1);
 assert.equal(state.session.storyRun.budget.steps,2);
 assert.equal(state.storyReceipts.filter(({actor})=>actor==='fish').length,2);
});

test('草稿隔离试玩逐步返回当前节点，但不保存故事、行程或解锁状态', async () => {
 const b=await boot(); const venue=await custom(b); const value=pack(venue);
 const json=JSON.stringify(value);
 const first=await b.panel('playtest',{json,path:[]});
 assert.equal(first.ok,true,first.error); assert.equal(first.playtest,true); assert.equal(first.sideEffects,false);
 assert.equal(first.current.id,'start'); assert.equal(first.current.options.length,2);
 const next=await b.panel('playtest',{json,path:['walk']});
 assert.equal(next.ok,true,next.error); assert.equal(next.current.id,'end-b');
 assert.match(next.current.event,/回头看了一眼/);
 await assert.rejects(readFile(b.world.storiesFile()),{code:'ENOENT'});
 await assert.rejects(readFile(b.world.stateFile()),{code:'ENOENT'});
 assert.equal((await b.invoke('book','list')).trips.length,0);
});

test('地点册为图鉴提供中文分类和故事绑定标记', async () => {
  const b=await boot();
  const list=await b.invoke('locations','list',[]);
  assert.equal(list.ok,true,list.error);
  const byId=new Map(list.places.map((place)=>[place.id,place]));
  assert.equal(byId.get('amusement').kindLabel,'游乐场');
  assert.equal(byId.get('riverside').kindLabel,'户外');
  assert.equal(byId.get('user-ezfvd').kindLabel,'故事地点');
  for (const id of ['user-ezfvd','user-f3u9p','riverside','museum']) {
    assert.equal(byId.get(id).storyBound,true,id);
    assert.equal(byId.get(id).builtinStoryBound,true,id);
    assert.equal(byId.get(id).customStoryBound,false,id);
  }
  assert.equal(byId.get('amusement').storyBound,false);
  assert.equal(byId.get('amusement').userPlace,false);
  const created=await b.invoke('locations','create',[{input:{name:'自己的小屋'},revision:list.revision}]);
  assert.equal(created.ok,true,created.error);
  const fresh=created.places.find((place)=>place.name==='自己的小屋');
  assert.equal(fresh.kindLabel,'');
  assert.equal(fresh.userPlace,true);
  assert.equal(fresh.storyBound,false);
});

test('公共故事查询返回稳定公开字段且不泄露未来分支或写盘', async () => {
 const b=await boot();
 assert.equal((await b.panel('import',{json:storyFixtureJson(BUILTIN_STORY_PACKS.find(({id})=>id==='duo-cafe-date'))})).ok,true);
 const beforePacks=await b.panel('list');
 const beforeStories=await readFile(b.world.storiesFile(),'utf8');
 const candidates=await b.tool('fun_story_candidates');
 assert.equal(candidates.ok,true);
 assert.ok(candidates.candidates.some((card)=>card.id==='duo-cafe-date'));
 assert.ok(candidates.candidates.every((card)=>!('nodes' in card)));
 assert.ok(!JSON.stringify(candidates).includes('鱼把书合上'));
 const detail=await b.tool('fun_story_detail',{id:'duo-cafe-date'});
 assert.equal(detail.ok,true); assert.equal(detail.story.participation,'duo');
 assert.equal(typeof detail.story.duration,'string'); assert.ok(!('nodes' in detail.story));
 const places=await b.tool('fun_story_places');
 assert.equal(places.ok,true); assert.ok(places.places.some((place)=>place.id==='cafe'));
 const current=await b.tool('fun_story_current'); assert.equal(current.state,'none');
 const schedule=await b.tool('fun_story_schedule',{id:'duo-cafe-date'});
 assert.equal(schedule.ok,true); assert.match(schedule.text,/不会开始故事/);
 assert.equal((await b.panel('list')).packs.length,beforePacks.packs.length);
 assert.equal(await readFile(b.world.storiesFile(),'utf8'),beforeStories);
 await assert.rejects(readFile(b.world.stateFile()),{code:'ENOENT'});
});


 test('校验预览与模板只读，未导入的故事不影响普通地点游玩', async () => {
 const b=await boot(); const venue=await custom(b); const value=pack(venue);
 const validated=await b.panel('validate',{json:JSON.stringify(value)}); assert.equal(validated.ok,true,validated.error);
 const preview=await b.panel('preview',{json:JSON.stringify(value)}); assert.equal(preview.ok,true);assert.equal(preview.eligible,true);
 await b.panel('list'); await b.panel('template',{placeId:venue.id});
 await assert.rejects(readFile(b.world.storiesFile()),{code:'ENOENT'});
 await b.tool('fun_go',{place:venue.id});const walked=await b.tool('fun_wander',{area:'窗边'});
 assert.equal(walked.failed,undefined);assert.doesNotMatch(walked.text,/窗边有一页翻开的书/);
 await b.tool('fun_home');assert.equal((await b.invoke('book','list')).trips.length,1);
});

test('自填剧情可导入、选分支、重启续接，完成后不重复触发',async()=>{
 const b=await boot(); const venue=await custom(b);
 assert.equal((await b.panel('import',{json:JSON.stringify(pack(venue))})).ok,true);
 const started=await startStory(b,'user-window');
 const moved=await sayStory(b,started.tripId,started.stamp,'走到窗边');
 assert.ok(moved.pending,'走到故事节点后应给出包内选项');
 await b.world.stop();
 const again=await boot({dir:b.dir});
 const resumed=JSON.parse((await again.tool('fun_story_current')).text).trip;
 const chosen=await sayStory(again,resumed.id,resumed.stamp,'去门口');
 assert.match(chosen.result,/决定去门口/);
 const current=JSON.parse((await again.tool('fun_story_current')).text).trip;
 const ended=await sayStory(again,current.id,current.stamp,'走到门口');
 assert.match(ended.narration,/回头看了一眼书屋/);
 const final=JSON.parse((await again.tool('fun_story_current')).text).trip;
 const closed=await again.tool('fun_story_act',{tripId:final.id,stamp:final.stamp,intent:'close',confirm:true});
 assert.equal(closed.failed,undefined,closed.text);
 const {trips:[trip]}=await again.invoke('book','list');
 assert.ok(trip.choices.some((c)=>c.option==='walk'));
 assert.ok(trip.timeline.some((p)=>p.kind==='event'&&p.text.includes('书屋')));
});

test('更新启动不覆盖用户文件，自填剧情启停与替换保护持久保留',async()=>{
 const b=await boot();const venue=await custom(b);
 await b.panel('import',{json:JSON.stringify(pack(venue))});
 const disabled=pack(venue,'user-disabled');
 assert.equal((await b.panel('import',{json:JSON.stringify(disabled)})).ok,true);
 assert.equal((await b.panel('disable',{id:disabled.id})).ok,true);
 const before=await readFile(b.world.storiesFile(),'utf8');
 const again=await boot({dir:b.dir});
 assert.equal(await readFile(again.world.storiesFile(),'utf8'),before);
 const listed=await again.panel('list');
 assert.equal(listed.packs.find((p)=>p.id==='user-window').builtin,false);
 assert.equal(listed.packs.find((p)=>p.id===disabled.id).enabled,false);
 const replacement=pack(venue);replacement.title='用户第二稿';
 assert.equal((await again.panel('import',{json:JSON.stringify(replacement)})).ok,false);
 assert.equal(await readFile(again.world.storiesFile(),'utf8'),before);
 assert.equal((await again.panel('import',{json:JSON.stringify(replacement),replace:true})).ok,true);
});

test('清理完成后作者新建曾用预设 ID 的作品，重启不再清除或覆盖',async()=>{
 const b=await boot();const venue=await custom(b);
 assert.equal((await b.panel('import',{json:JSON.stringify(pack(venue))})).ok,true);
 const migrations=JSON.parse(await readFile(b.world.storiesFile(),'utf8')).migrations;
 const owned=pack(venue,'duo-cafe-date');owned.title='用户原先保存的内容';
 await b.world.stop();
 const source=JSON.stringify({version:1,packs:[owned],disabledIds:[],migrations},null,2);
 await writeFile(b.world.storiesFile(),source,'utf8');
 const again=await boot({dir:b.dir});
 const rows=(await again.panel('list')).packs.filter((p)=>p.id===owned.id);
 assert.equal(rows.length,1);assert.equal(rows[0].builtin,false);assert.equal(rows[0].title,owned.title);
 assert.equal(await readFile(again.world.storiesFile(),'utf8'),source);
 owned.title='用户继续修改';
 assert.equal((await again.panel('import',{json:JSON.stringify(owned),replace:true})).ok,true);
});

test('清空出游记录不删除用户写的剧情和故事启停设置',async()=>{
 const b=await boot();const venue=await custom(b);
 await b.panel('import',{json:JSON.stringify(pack(venue))});
 const disabled=pack(venue,'user-disabled');
 await b.panel('import',{json:JSON.stringify(disabled)});
 await b.panel('disable',{id:disabled.id});
 const before=await readFile(b.world.storiesFile(),'utf8');
 await b.world.webUi().storage[0].clear();
 assert.equal(await readFile(b.world.storiesFile(),'utf8'),before);
 const data=await b.panel('list');
 assert.ok(data.packs.some((p)=>p.id==='user-window'));
 assert.equal(data.packs.find((p)=>p.id===disabled.id).enabled,false);
});

test('替换或删除包不破坏已给出的选择，旧版本本趟不重启',async()=>{
 const b=await boot();const venue=await custom(b);let value=pack(venue);
 await b.panel('import',{json:JSON.stringify(value)});
 const started=await startStory(b,'user-window');
 const moved=await sayStory(b,started.tripId,started.stamp,'走到窗边');
 assert.ok(moved.pending);
 value=pack(venue);value.nodes[0].event='改版后的新开场';
 const protectedUpdate=await b.panel('import',{json:JSON.stringify(value),replace:true});
 assert.equal(protectedUpdate.ok,false);
 assert.match(protectedUpdate.error,/正在游玩/);
 assert.equal((await b.panel('remove',{id:value.id})).ok,true);
 assert.equal((await b.panel('import',{json:JSON.stringify(value)})).ok,true);
 let current=JSON.parse((await b.tool('fun_story_current')).text).trip;
 assert.match((await sayStory(b,current.id,current.stamp,'停一会儿')).result,/决定在窗边停一会儿/);
 current=JSON.parse((await b.tool('fun_story_current')).text).trip;
 assert.equal(current.step,'blocked');
 assert.ok(current.events.every((event)=>!event.includes('改版后的新开场')));
 const closed=await b.tool('fun_story_act',{tripId:current.id,stamp:current.stamp,intent:'close',confirm:true});
 assert.equal(closed.failed,undefined,closed.text);
 const fresh=await startStory(b,'user-window');
 const newOpen=await sayStory(b,fresh.tripId,fresh.stamp,'走到窗边');
 assert.match(newOpen.narration,/改版后的新开场/);
 current=JSON.parse((await b.tool('fun_story_current')).text).trip;
 assert.equal((await b.panel('remove',{id:value.id})).ok,true);
 current=JSON.parse((await b.tool('fun_story_current')).text).trip;
 assert.ok(current.pending,'已发出的包内选项仍可提交');
 assert.match((await sayStory(b,current.id,current.stamp,'去门口')).result,/决定去门口/);
});

test('移除日常区域或地点仍能游玩故事，原来的日常出游保持可用',async()=>{
 const b=await boot();const venue=await custom(b);
 await b.panel('import',{json:JSON.stringify(pack(venue))});
 await b.invoke('places','save',[{id:venue.id,name:venue.name,areas:['门口'],hours:{open:'00:00',close:'23:59'}}]);
 let row=(await b.panel('list')).packs.find((p)=>p.id==='user-window');assert.equal(row.available,true);
 await b.tool('fun_go',{place:venue.id});assert.equal((await b.tool('fun_wander',{area:'门口'})).failed,undefined);await b.tool('fun_home');
 await b.invoke('places','remove',[{id:venue.id}]);
 row=(await b.panel('list')).packs.find((p)=>p.id==='user-window');assert.equal(row.available,true);assert.equal(row.placeMissing,true);
 const started=await startStory(b,'user-window');
 assert.ok((await sayStory(b,started.tripId,started.stamp,'走到窗边')).pending);
 assert.equal((await b.panel('export',{id:row.id})).ok,true);
});

test('错误包不落盘，只读方法不能通过参数变成导入，重复并发导入只成功一次',async()=>{
 const b=await boot();const venue=await custom(b);const json=JSON.stringify(pack(venue));
 assert.equal((await b.panel('import',{json:'{ broken'})).ok,false);
 assert.equal((await b.panel('validate',{json:JSON.stringify({...pack(venue),script:'throw new Error()'})})).ok,false);
 assert.equal((await b.invoke('stories','preview',[{action:'import',json}])).ok,true);
 await assert.rejects(readFile(b.world.storiesFile()),{code:'ENOENT'});
 const results=await Promise.all([b.panel('import',{json}),b.panel('import',{json})]);
 assert.deepEqual(results.map((r)=>r.ok),[true,false]);
 assert.equal((await b.panel('list')).packs.filter((p)=>!p.builtin).length,1);
});

test('坏文件不影响启动，未恢复前拒写保留原件；显式备份恢复后可写，写盘失败保留原剧情设置',async()=>{
 const dir=await tempDir('fun-story-bad-');await mkdir(join(dir,'fun'));
 const file=join(dir,'fun','stories.json');
 await writeFile(file,'{broken','utf8');
 const b=await boot({dir});assert.ok((await b.panel('list')).warnings.length);
 const venue=await custom(b);
 assert.equal((await b.panel('disable',{id:'foldtide-reply-lite'})).ok,false);
 assert.equal((await b.panel('import',{json:JSON.stringify(pack(venue))})).ok,false);
 assert.equal(await readFile(file,'utf8'),'{broken');
 assert.equal((await readdir(join(dir,'fun'))).some((f)=>f.endsWith('.bak')),false);
 // 显式将损坏原件挪到备份并重启，验证备份内容与恢复可写
 const backup=join(dir,'fun','stories.json.manual.bak');
 await writeFile(backup,await readFile(file));
 await rm(file);
 const recovered=await boot({dir});
 assert.equal(await readFile(backup,'utf8'),'{broken');
 assert.equal((await recovered.panel('import',{json:JSON.stringify(pack(venue))})).ok,true);
 const before=await readFile(recovered.world.storiesFile(),'utf8');await mkdir(recovered.world.storiesFile()+'.tmp');
 assert.equal((await recovered.panel('disable',{id:'user-window'})).ok,false);
 assert.equal((await recovered.panel('list')).packs.find((p)=>p.id==='user-window').enabled,true);
 assert.equal(await readFile(recovered.world.storiesFile(),'utf8'),before);
});
