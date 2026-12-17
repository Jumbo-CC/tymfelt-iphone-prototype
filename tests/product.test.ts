import test from 'node:test';
import assert from 'node:assert/strict';
import {initialState,defaultDetails,putActivity,archiveActivity,deleteCatalogActivity,mergeActivities,linkActivity,saveManual,editEntry,deleteActivity,summarize,periodReport,periodBounds,decodeApp,validateDetails} from '../src/core/activities.ts';
import {startTimer} from '../src/core/timer.ts';
const at=(d:number,h:number)=>new Date(2026,11,d,h).getTime();
const now=at(10,20),day=new Date(at(10,12));
const details={...defaultDetails(),category:'Productive' as const,feelings:{satisfaction:4,energy:null,engagement:null}};
function entry(id='a',name='Reading',start=at(10,8),end=at(10,9)){return linkActivity(saveManual(initialState(),id,name,details,start,end,now),id);}
test('independent ratings remain blank through save, reload and averages',()=>{
 let s=entry();s=linkActivity(saveManual(s,'b','Reading',{...details,feelings:{satisfaction:null,energy:2,engagement:5}},at(10,10),at(10,11),now),'b');
 s=decodeApp(JSON.stringify(s));const r=periodReport(s,day,'Week',now);
 assert.deepEqual(r.experience[0].ratings,{satisfaction:4,energy:2,engagement:5});
 assert.equal(periodReport(s,day,'Day',now).experience.length,2);
});
test('rename, archive, restore and merge retain durations and independent ratings',()=>{
 let s=entry();const before=s.timer.entries[0].segments;s=putActivity(s,'read','Books','Productive');assert.equal(s.timer.entries[0].title,'Books');
 s=archiveActivity(s,'read');assert.equal(s.catalog.find(a=>a.id==='read')!.archived,true);assert.equal(s.timer.entries.length,1);
 s=archiveActivity(s,'read');s=mergeActivities(s,'read','focus');assert.equal(s.timer.entries[0].projectId,'focus');assert.deepEqual(s.timer.entries[0].segments,before);assert.deepEqual(s.details.a.feelings,details.feelings);assert.equal(s.catalog.some(a=>a.id==='read'),false);
});
test('activity validation rejects duplicate names and invalid merges',()=>{assert.throws(()=>putActivity(initialState(),'x','Reading','Productive'));assert.throws(()=>mergeActivities(initialState(),'read','read'));assert.throws(()=>putActivity(initialState(),'x',' ','Productive'));});
test('deleting a library activity keeps its logged time and details through reload',()=>{
 const before=entry();
 const running={...before,timer:startTimer(before.timer,'running','Reading',now,'read')};
 assert.throws(()=>deleteCatalogActivity(running,'read'),/Stop this activity/);
 const after=decodeApp(JSON.stringify(deleteCatalogActivity(before,'read')));
 assert.equal(after.catalog.some(activity=>activity.id==='read'),false);
 assert.deepEqual(after.timer.entries,[{...before.timer.entries[0],projectId:null}]);
 assert.deepEqual(after.details,before.details);
});
test('manual timing edits recalculate day start and gaps, reject overlaps',()=>{
 let s=entry();s=linkActivity(saveManual(s,'b','Walking',{...defaultDetails(),category:'Health & fitness'},at(10,10),at(10,11),now),'b');
 s=editEntry(s,'a','Reading',details,at(10,7),at(10,9),now);assert.equal(summarize(s,day,now).first,at(10,7));assert.equal(summarize(s,day,now).unlogged,3600000);
 assert.throws(()=>editEntry(s,'a','Reading',details,at(10,7),at(10,10)+1,now));
 s=deleteActivity(s,'a');assert.equal(summarize(s,day,now).first,at(10,10));
});
test('week starts Monday; calendar month and previous period stay aligned',()=>{
 const [from,to]=periodBounds(day,'Week');assert.equal(new Date(from).getDay(),1);assert.equal(new Date(to).getDate(),14);
 const [month,next]=periodBounds(day,'Month');assert.equal(new Date(month).getDate(),1);assert.equal(new Date(next).getMonth(),0);
});
test('monthly totals split overnight time and never invent untracked full days',()=>{
 const s=entry('night','Sleep',new Date(2026,10,30,23).getTime(),at(1,1));const report=periodReport(s,day,'Month',now);assert.equal(report.total,3600000);assert.equal(report.untracked,0);assert.equal(report.days.length,31);
});
test('scores outside 1–5 or missing dimensions are rejected at storage boundary',()=>{
 const s=entry();for(const n of [0,6])assert.throws(()=>decodeApp(JSON.stringify({...s,details:{a:{...details,feelings:{satisfaction:n,energy:null,engagement:null}}}})));
 assert.throws(()=>validateDetails({...details,feelings:{satisfaction:NaN,energy:null,engagement:null}}));
 assert.throws(()=>decodeApp(JSON.stringify({...s,details:{a:{...details,feelings:{satisfaction:3}}}})));
 assert.throws(()=>decodeApp(JSON.stringify({...s,catalog:[{id:'bad'}]})));
});
