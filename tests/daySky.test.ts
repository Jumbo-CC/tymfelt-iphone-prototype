import test from 'node:test';
import assert from 'node:assert/strict';
import {initialState,saveManual,defaultDetails,dayBounds,periodBounds} from '../src/core/activities.ts';
import {startTimer,pauseTimer,resumeTimer} from '../src/core/timer.ts';
import {daySky,MINUTE,summarySky} from '../src/core/daySky.ts';
const day=new Date(2026,11,14),[start,end]=dayBounds(day);
const at=(n:number)=>start+n*MINUTE;
test('midnight is dark, elapsed minutes light even without a timer',()=>{
 const s=initialState();
 assert.equal(daySky(s,day,start).elapsed,0);
 assert.ok(daySky(s,day,start).stars.every(x=>x==='future'));
 assert.equal(daySky(s,day,at(1)-1).elapsed,0);
 assert.deepEqual(daySky(s,day,at(2)).stars.slice(0,3),['untracked','untracked','future']);
 assert.equal(daySky(s,day,end).elapsed,(end-start)/MINUTE);
});
test('live, paused and resumed timer color only tracked minutes',()=>{
 let s=initialState();
 s={...s,timer:startTimer(s.timer,'a','Work',at(1),'focus')};
 assert.deepEqual(daySky(s,day,at(3)).stars.slice(0,4),['untracked','Productive','Productive','future']);
 s={...s,timer:pauseTimer(s.timer,at(3))};
 assert.equal(daySky(s,day,at(4)).stars[3],'untracked');
 s={...s,timer:resumeTimer(s.timer,at(4))};
 assert.equal(daySky(s,day,at(5)).stars[4],'Productive');
});
test('backfilled records recolor past stars; future stays dark',()=>{
 const s=saveManual(initialState(),'m','Walk',{...defaultDetails(),category:'Health & fitness'},at(2),at(4),at(5));
 assert.deepEqual(daySky(s,day,at(5)).stars.slice(0,6),['untracked','untracked','Health & fitness','Health & fitness','untracked','future']);
});
test('mixed minutes use greatest coverage and ties are untracked',()=>{
 const s=saveManual(initialState(),'m','Read',{...defaultDetails(),category:'Productive'},at(0)+30000,at(1)+45000,at(2));
 assert.deepEqual(daySky(s,day,at(2)).stars.slice(0,2),['untracked','Productive']);
});
test('cross-midnight entry is clipped to the requested local day',()=>{
 const s=saveManual(initialState(),'m','Sleep',{...defaultDetails(),category:'Rest & sleep'},start-MINUTE,at(2),at(3));
 assert.deepEqual(daySky(s,day,at(3)).stars.slice(0,4),['Rest & sleep','Rest & sleep','untracked','future']);
});
test('calendar day length follows daylight saving boundaries',()=>{
 for(const d of [new Date(2026,2,8),new Date(2026,10,1)]){
   const [a,b]=dayBounds(d);const sky=daySky(initialState(),d,b);
   assert.equal(sky.total,(b-a)/MINUTE);assert.equal(sky.elapsed,sky.total);
 }
});

test('Summary preserves 1,440 positions across calendar periods of different lengths',()=>{
 for(const [date,period] of [
   [new Date(2026,2,8),'Day'], [new Date(2026,2,8),'Week'],
   [new Date(2026,1,1),'Month'], [new Date(2028,1,1),'Month'],
   [new Date(2026,3,1),'Month'], [new Date(2026,2,1),'Month'],
 ] as const){
   const [from,to]=periodBounds(date,period);
   assert.equal(summarySky(initialState(),from,to,from).elapsed,0);
   const halfway=summarySky(initialState(),from,to,(from+to)/2);
   assert.equal(halfway.total,1440);
   assert.equal(halfway.elapsed,720);
   assert.equal(halfway.stars[719],'untracked');
   assert.equal(halfway.stars[720],'future');
   assert.equal(summarySky(initialState(),from,to,to).elapsed,1440);
 }
});

test('Summary assigns weekly stars by actual coverage and leaves the current interval dark',()=>{
 const [from,to]=periodBounds(day,'Week');
 const t=(minutes:number)=>from+minutes*MINUTE;
 let state=saveManual(initialState(),'first','Read',{...defaultDetails(),category:'Leisure'},t(0),t(3.5),t(21));
 state=saveManual(state,'second','Work',{...defaultDetails(),category:'Productive'},t(7),t(11),t(21));
 state={...state,timer:startTimer(state.timer,'live','Sleep',t(14),'sleep')};
 assert.deepEqual(summarySky(state,from,to,t(20)).stars.slice(0,4),['untracked','Productive','future','future']);
 assert.deepEqual(summarySky(state,from,to,t(21)).stars.slice(0,4),['untracked','Productive','Rest & sleep','future']);
});
