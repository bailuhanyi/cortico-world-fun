import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { readFile, writeFile, mkdir, readdir } from 'node:fs/promises';
import { join } from 'node:path';
import { FunWorld } from '../src/world.js';
import { StoryRuntime } from '../src/story-runtime.js';
import { BUILTIN_STORY_PACKS, storyFixtureJson } from './fixtures/story-presets.mjs';
import { cleanupAll, tempDir, trackWorld } from './tmp.mjs';
after(cleanupAll);
const at=(text)=>Date.parse(text);
async function boot(opts={}) {
 const dir=opts.dir ?? await tempDir('fun-story-');
 let now=opts.now ?? at('2026-11-19T14:00:00+08:00');
 const world=trackWorld(new FunWorld({cfg:{enabled:true,funStoryTextOn:true,...opts.cfg},dataDir:dir,timezone:'Asia/Shanghai',now:()=>now,random:()=>0}));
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
function pack(venue,id='user-window') {
 return {version:1,id,title:'窗边的一页',placeId:venue.id,start:'start',nodes:[
  {id:'start',area:'窗边',event:'窗边有一页翻开的书',prompt:'想停一会儿还是去门口看看？',choices:[{id:'stay',label:'停一会儿',result:'决定在窗边停一会儿',next:'end-a'},{id:'walk',label:'去门口',result:'决定去门口看看',next:'end-b'}]},
  {id:'end-a',area:'窗边',event:'又看了一会儿窗边的书页'},
  {id:'end-b',area:'门口',event:'从窗边走到门口，回头看了一眼书屋'},
 ]};
}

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

test('自动配图每个故事进度只唤醒一次，并直接要求 imggen_draw 配图', {timeout:5000}, async()=>{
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
  await new Promise((resolve)=>setImmediate(resolve));
  assert.equal(events.length,1);
  const {event,options}=events[0];
  assert.deepEqual(options,{deliver:true,trigger:'flush'});
  assert.equal(event.type,'fun_story_image');
  assert.equal(event.source,b.world.id);
  assert.equal(event.senderKey,'fun-story-image');
  assert.equal(event.origin,'internal');
  assert.equal(event.ts,new Date(at('2026-11-19T14:00:00+08:00')).toISOString());
  assert.deepEqual(event.meta,{tripId:started.tripId,stamp:first.trip.stamp,by:'auto',scene:'',outfits:''});
  assert.match(event.text,/请调用 imggen_draw/);
  assert.match(event.text,/"scene":.*"outfits":.*"prompt":/);
  assert.ok(event.text.includes(venue.name));
  const prompt=b.world.envPromptVars().fun_places_block;
  assert.match(prompt,/请调用 imggen_draw/);
  assert.match(prompt,/45 分钟/);
  assert.doesNotMatch(prompt,/不是主人点的|想画就画|不想画/);
  const moved=await sayStory(b,started.tripId,started.stamp,'走到窗边');
  assert.notEqual(moved.stamp,first.trip.stamp);
  await b.invoke('story','status');
  await b.invoke('story','status');
  await new Promise((resolve)=>setImmediate(resolve));
  assert.equal(events.length,2);
  assert.equal(events[1].event.meta.stamp,moved.stamp);
  assert.match(events[1].event.text,/窗边/);
 } finally {release({ok:true});}
});

test('默认 segment 节奏抑制同段重复通知，step 按戳通知，autoHome 遇故事保留行程', async()=>{
 for (const cadence of ['default','step']) {
  const events=[];
  const b=await boot({cfg:{funStoryImages:true,funStoryAutoImages:true,...(cadence==='default'?{}:{funStoryAutoImageCadence:cadence})},host:{pushEvent:(event)=>{events.push(event);}}});
  const venue=await custom(b);
  assert.equal((await b.panel('import',{json:JSON.stringify(pack(venue))})).ok,true);
  const started=await startStory(b,'user-window');
  await b.invoke('story','status');
  await b.invoke('story','status');
  await new Promise((resolve)=>setImmediate(resolve));
  assert.equal(events.length,1,`${cadence}: opening`);
  const blocked=await b.tool('fun_go',{place:venue.id,steps:2,autoHome:true});
  assert.equal(blocked.autoHomed,undefined);
  assert.match(blocked.text,/未自动回家/);
  assert.equal(JSON.parse(await readFile(b.world.stateFile(),'utf8')).session.id,started.tripId);
  const moved=await sayStory(b,started.tripId,started.stamp,'走到窗边');
  await b.invoke('story','status');
  await new Promise((resolve)=>setImmediate(resolve));
  assert.equal(events.length,2,`${cadence}: node transition`);
  if(cadence==='step') assert.notEqual(events[1].meta.stamp,events[0].meta.stamp);
  const repeated=await b.invoke('story','status');
  await new Promise((resolve)=>setImmediate(resolve));
  assert.equal(events.length,2,`${cadence}: duplicate status`);
  assert.equal(repeated.trip.stamp,moved.stamp);
  const chosen=await b.tool('fun_story_act',{tripId:started.tripId,stamp:moved.stamp,intent:'say',say:'去门口'});
  assert.equal(chosen.failed,undefined,chosen.text);
  await b.invoke('story','status');
  await new Promise((resolve)=>setImmediate(resolve));
  assert.equal(events.length,3,`${cadence}: ending transition`);
 }
});

test('手动委派配图推送完整参数，宿主可重入串行写操作', {timeout:5000}, async()=>{
 const events=[];
 const deliveries=[];
 const b=await boot({cfg:{funStoryImages:true,funStoryAutoImages:false,funStoryImageSource:''},host:{pushEvent:(event,options)=>{
  events.push({event,options});
  const delivery=(async()=>{
   const room=await b.invoke('home','state');
   return b.invoke('home','setNote',[{note:'收到配图',revision:room.revision}]);
  })();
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

test('故事委派唤醒失败不影响面板，自动配图仍按戳去重', async()=>{
 for(const pushEvent of [undefined,()=>false,()=>({ok:false}),()=>{throw new Error('sync failure');},async()=>{throw new Error('async failure');}]){
  const warnings=[];
  const b=await boot({cfg:{funStoryImages:true,funStoryAutoImages:true,funStoryImageSource:''},host:{pushEvent,log:{warn:(...args)=>warnings.push(args)}}});
  const venue=await custom(b);
  assert.equal((await b.panel('import',{json:JSON.stringify(pack(venue))})).ok,true);
  const started=await startStory(b,'user-window');
  assert.equal((await b.invoke('story','status')).trip.id,started.tripId);
  assert.equal((await b.invoke('story','status')).trip.id,started.tripId);
  await new Promise((resolve)=>setImmediate(resolve));
  assert.equal(warnings.length,1);
  const result=await b.invoke('story','storyImage');
  assert.equal(result.ok,true);
  assert.equal(result.image.status,'delegated');
  await new Promise((resolve)=>setImmediate(resolve));
  assert.equal(warnings.length,2);
  assert.equal((await b.invoke('story','status')).trip.stamp,started.stamp);
 }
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
 await b.panel('import',{json:JSON.stringify(value),replace:true});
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

test('地点或项目被删除时剧情暂停，已有包和普通出游保持可用',async()=>{
 const b=await boot();const venue=await custom(b);
 await b.panel('import',{json:JSON.stringify(pack(venue))});
 await b.invoke('places','save',[{id:venue.id,name:venue.name,areas:['门口'],hours:{open:'00:00',close:'23:59'}}]);
 let row=(await b.panel('list')).packs.find((p)=>p.id==='user-window');assert.equal(row.available,false);assert.ok(row.warnings.length);
 await b.tool('fun_go',{place:venue.id});assert.equal((await b.tool('fun_wander',{area:'门口'})).failed,undefined);await b.tool('fun_home');
 await b.invoke('places','remove',[{id:venue.id}]);
 row=(await b.panel('list')).packs.find((p)=>p.id==='user-window');assert.equal(row.available,false);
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

test('坏文件不影响启动，后续修改先备份；写盘失败保留原剧情设置',async()=>{
 const dir=await tempDir('fun-story-bad-');await mkdir(join(dir,'fun'));
 await writeFile(join(dir,'fun','stories.json'),'{broken','utf8');
 const b=await boot({dir});assert.ok((await b.panel('list')).warnings.length);
 const venue=await custom(b);assert.equal((await b.panel('import',{json:JSON.stringify(pack(venue))})).ok,true);
 const backup=(await readdir(join(dir,'fun'))).find((f)=>f.endsWith('.bak'));
 assert.ok(backup);assert.equal(await readFile(join(dir,'fun',backup),'utf8'),'{broken');
 const before=await readFile(b.world.storiesFile(),'utf8');await mkdir(b.world.storiesFile()+'.tmp');
 assert.equal((await b.panel('disable',{id:'user-window'})).ok,false);
 assert.equal((await b.panel('list')).packs.find((p)=>p.id==='user-window').enabled,true);
 assert.equal(await readFile(b.world.storiesFile(),'utf8'),before);
});
