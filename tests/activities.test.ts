import test from 'node:test';
import assert from 'node:assert/strict';
import { activityGroups, shortDuration, initialState, defaultDetails, saveManual, saveTracked, updateDetails, deleteActivity, summarize, dayBounds, dateKey, saveReflection, decodeApp, csvExport } from '../src/core/activities.ts';
import { startTimer, pauseTimer, elapsedMilliseconds } from '../src/core/timer.ts';
import { Repository, STORAGE_KEY } from '../src/core/repository.ts';

const day=new Date(2026,11,5,12);
const at=(h:number,m=0)=>new Date(2026,11,5,h,m).getTime();
const details={...defaultDetails(),category:'Productive' as const,notes:'Chapter one',tags:['Reading'],feelings:{energy:1,satisfaction:4,engagement:5}};
const manual=()=>saveManual(initialState(),'one','Read a book',details,at(8),at(9),at(12));

test('manual activity retains notes, tags, feelings and category after restart',()=>{
  const restored=decodeApp(JSON.stringify(manual()));
  assert.deepEqual(restored.details.one,details);
  assert.equal(summarize(restored,day,at(12)).total,3_600_000);
});
test('manual entry rejects future, reversed, zero and overlapping intervals',()=>{
  const state=manual();
  for(const [from,to] of [[at(13),at(14)],[at(9),at(8)],[at(9),at(9)],[at(8,30),at(9,30)]]){
    assert.throws(()=>saveManual(state,'two','Walk',defaultDetails(),from,to,at(12)));
  }
  assert.doesNotThrow(()=>saveManual(state,'two','Walk',defaultDetails(),at(9),at(9,30),at(12)));
});
test('manual entries cannot overlap an active timer; paused gaps are available',()=>{
  let state=initialState();state.timer=startTimer(state.timer,'active','Activity',at(8));
  assert.throws(()=>saveManual(state,'manual','Walk',defaultDetails(),at(8,30),at(9),at(12)));
  state.timer=pauseTimer(state.timer,at(9));
  assert.doesNotThrow(()=>saveManual(state,'manual','Walk',defaultDetails(),at(9),at(10),at(12)));
});
test('tracking can begin unnamed and receive full details after stopping',()=>{
  const state=initialState();state.timer=startTimer(state.timer,'tracked','Activity',at(8));
  state.timer=pauseTimer(state.timer,at(9));
  const saved=saveTracked(state,'  Study  ',details,at(10));
  assert.equal(saved.timer.entries[0].title,'Study');
  assert.equal(elapsedMilliseconds(saved.timer.entries[0],at(10)),3_600_000);
  assert.equal(saved.timer.active,null);
  assert.deepEqual(saved.details.tracked,details);
});
test('editing details preserves duration, timestamps and other activities',()=>{
  const state=manual();const next=updateDetails(state,'one','Read fiction',{...details,category:'Leisure'});
  assert.equal(next.timer.entries[0].title,'Read fiction');
  assert.deepEqual(next.timer.entries[0].segments,state.timer.entries[0].segments);
  assert.equal(next.details.one.category,'Leisure');
});
test('deleting removes both entry and its metadata',()=>{
  const deleted=deleteActivity(manual(),'one');assert.equal(deleted.timer.entries.length,0);assert.equal(deleted.details.one,undefined);
});
test('overnight activity is split across local days; summary totals and gaps agree',()=>{
  const start=new Date(2026,11,4,23,30).getTime(),end=new Date(2026,11,5,0,30).getTime();
  let state=saveManual(initialState(),'night','Reading',details,start,end,at(12));
  state=saveManual(state,'morning','Breakfast',{...defaultDetails(),category:'Daily living'},at(1),at(1,30),at(12));
  const result=summarize(state,day,at(12));
  assert.equal(result.total,60*60000);assert.equal(result.span,90*60000);assert.equal(result.unlogged,30*60000);
  assert.equal(result.categories.reduce((n,c)=>n+c.duration,0),result.total);
  assert.equal(result.entries.length,2);
});
test('empty day summary contains no fabricated data',()=>{
  const result=summarize(initialState(),day,at(12));assert.equal(result.total,0);assert.equal(result.span,0);assert.deepEqual(result.categories,[]);
});
test('local calendar bounds handle a daylight-saving transition',()=>{
  const old=process.env.TZ;process.env.TZ='America/Los_Angeles';
  try{const [from,to]=dayBounds(new Date(2026,2,8,12));assert.equal(to-from,23*3600000);assert.equal(dateKey(new Date(from)),'2026-03-08');}finally{if(old===undefined)delete process.env.TZ;else process.env.TZ=old;}
});
test('daily reflection persists and completion cannot silently discard active tracking',()=>{
  const reflected=saveReflection(manual(),day,{energy:75,notes:'A good day',completed:true,savedAt:at(12)});
  assert.equal(decodeApp(JSON.stringify(reflected)).reflections['2026-12-05'].completed,true);
  reflected.timer=startTimer(reflected.timer,'active','Activity',at(10));
  assert.throws(()=>saveReflection(reflected,day,{energy:50,notes:'',completed:true,savedAt:at(12)}));
});
test('bad ratings, missing details, unknown versions and corrupt data do not load',()=>{
  assert.throws(()=>saveManual(initialState(),'id','Title',{...details,feelings:{energy:3,satisfaction:50,engagement:50}},at(8),at(9),at(12)));
  assert.throws(()=>decodeApp(JSON.stringify({...manual(),details:{}})));
  assert.throws(()=>decodeApp(JSON.stringify({...manual(),version:99})));
  assert.throws(()=>decodeApp('not json'));
});
test('CSV escapes quotes, multiline notes, and spreadsheet formulas',()=>{
  let state=manual();state=updateDetails(state,'one','=SUM(1,2)',{...details,notes:'He said "hello"\nThen read.'});
  const csv=csvExport(state);
  assert.ok(csv.includes('"\'=SUM(1,2)"'));
  assert.ok(csv.includes('"He said ""hello""\nThen read."'));
  assert.ok(csv.includes('"3600"'));
});
test('repository serializes concurrent commits, so rapid actions do not lose history',async()=>{
  let raw:string|null=null;
  const repository=new Repository({getItem:async()=>raw,setItem:async(_,s)=>{await new Promise(r=>setTimeout(r,5));raw=s;}});
  await repository.load();
  await Promise.all([
    repository.commit(s=>saveManual(s,'one','Read',details,at(8),at(9),at(12))),
    repository.commit(s=>saveManual(s,'two','Walk',defaultDetails(),at(9),at(10),at(12)))
  ]);
  assert.equal(decodeApp(raw!).timer.entries.length,2);
});
test('write failures preserve prior state and subsequent retry succeeds',async()=>{
  let raw:string|null=null,fail=true;
  const repository=new Repository({getItem:async()=>raw,setItem:async(_,s)=>{if(fail)throw new Error('Storage full');raw=s;}});
  await repository.load();
  await assert.rejects(repository.commit(()=>manual()),/Storage full/);assert.equal(raw,null);
  fail=false;const retried=await repository.commit(s=>saveManual(s,'one','Read',details,at(8),at(9),at(12)));
  assert.equal(retried.timer.entries.length,1);
});
test('corrupt saved data is never overwritten',async()=>{
  let writes=0;
  const repository=new Repository({getItem:async(key)=>{assert.equal(key,STORAGE_KEY);return 'broken';},setItem:async()=>{writes++;}});
  await assert.rejects(repository.load());await assert.rejects(repository.commit(()=>initialState()));assert.equal(writes,0);
});

test('activity history groups newest days first and orders rows chronologically without duplicating overnight entries',()=>{
  let state=manual();
  state=saveManual(state,'two','Later activity',defaultDetails(),at(10),at(11),at(12));
  state=saveManual(state,'overnight','Overnight activity',defaultDetails(),new Date(2026,11,4,23,30).getTime(),at(0,30),at(12));
  const originalOrder=state.timer.entries.map(e=>e.id);
  const groups=activityGroups(state);
  assert.deepEqual(groups.map(g=>g.key),['2026-12-05','2026-12-04']);
  assert.deepEqual(groups.map(g=>g.entries.map(e=>e.id)),[['one','two'],['overnight']]);
  assert.deepEqual(state.timer.entries.map(e=>e.id),originalOrder);
});
test('activity history search retains matching date groups and searches titles, categories, notes and tags',()=>{
  let state=manual();
  state=saveManual(state,'walk','Go for a jog',{...defaultDetails(),category:'Health & fitness'},new Date(2026,11,4,8).getTime(),new Date(2026,11,4,9).getTime(),at(12));
  for(const term of [' BOOK ', 'productive', 'CHAPTER', 'reading']){
    assert.deepEqual(activityGroups(state,term).flatMap(g=>g.entries.map(e=>e.id)),['one']);
  }
  assert.deepEqual(activityGroups(state,'jog').map(g=>g.key),['2026-12-04']);
  assert.equal(activityGroups(state,'missing').length,0);
  assert.equal(activityGroups(state,'  ').length,2);
});
test('compact activity durations omit zero minutes for whole hours',()=>{
  assert.equal(shortDuration(45*60_000),'45m');
  assert.equal(shortDuration(60*60_000),'1h');
  assert.equal(shortDuration(90*60_000),'1h 30m');
});

test('unnamed tracked activities save as Unknown in Other while retaining notes, tags and feelings',()=>{
  let state=initialState();
  state.timer=startTimer(state.timer,'unnamed','',at(8));
  state.timer=pauseTimer(state.timer,at(9));
  state=saveTracked(state,'   ',details,at(10));
  const restored=decodeApp(JSON.stringify(state));
  assert.equal(restored.timer.active,null);
  assert.equal(restored.timer.entries[0].title,'Unknown');
  assert.deepEqual(restored.details.unnamed,{...details,category:'Other'});
  assert.equal(elapsedMilliseconds(restored.timer.entries[0],at(10)),3_600_000);
});
test('manual and edited activities accept blank names and remain editable later',()=>{
  let state=saveManual(initialState(),'unnamed','',details,at(8),at(9),at(12));
  assert.equal(state.timer.entries[0].title,'Unknown');
  assert.deepEqual(state.details.unnamed,{...details,category:'Other'});
  state=updateDetails(state,'unnamed','Read a book',details);
  assert.equal(state.timer.entries[0].title,'Read a book');
  assert.equal(state.details.unnamed.category,'Productive');
  const segments=state.timer.entries[0].segments;
  state=updateDetails(state,'unnamed','  ',{...details,notes:'Kept on close'});
  assert.equal(state.timer.entries[0].title,'Unknown');
  assert.equal(state.details.unnamed.category,'Other');
  assert.equal(state.details.unnamed.notes,'Kept on close');
  assert.deepEqual(state.timer.entries[0].segments,segments);
});
test('zero and sub-second tracked sessions remain visible after saving and reopening',()=>{
  for(const duration of [0,25,999]){
    let state=initialState();
    state.timer=startTimer(state.timer,'quick','',at(8));
    state=saveTracked(state,'',defaultDetails(),at(8)+duration);
    state=decodeApp(JSON.stringify(state));
    assert.equal(summarize(state,day,at(12)).entries.length,1);
    assert.equal(activityGroups(state)[0].entries.length,1);
    assert.equal(elapsedMilliseconds(state.timer.entries[0],at(12)),duration);
  }
});
