import {dayBounds} from './activities.ts';
import type {AppState,Category} from './activities.ts';

export type StarCategory = Category | 'untracked';
export type Star = StarCategory | 'future';
export const MINUTE = 60000;
const SUMMARY_STARS = 1440;

/** One star per completed real minute, using local midnight boundaries.
 * A mixed minute takes the category with the most coverage, including untracked time.
 * Paused time is not tracked; ties favor untracked, then the first category encountered.
 */
export function daySky(state: AppState, day: Date, now: number) {
  const [from,to] = dayBounds(day);
  return buildSky(state,from,to,now,Math.round((to-from)/MINUTE),MINUTE);
}

/** Split an entire Summary period into equally sized intervals. Only completed intervals light up. */
export function summarySky(state: AppState, from: number, to: number, now: number) {
  return buildSky(state,from,to,now,SUMMARY_STARS,(to-from)/SUMMARY_STARS);
}

function buildSky(state: AppState, from: number, to: number, now: number, total: number, step: number) {
  const elapsed = now>=to?total:Math.max(0,Math.floor((now-from)/step));
  const elapsedEnd = elapsed===total?to:from+elapsed*step;
  const coverage = Array.from({length:elapsed},()=>new Map<Category,number>());
  function add(start:number,end:number,category:Category) {
    const a=Math.max(from,start), b=Math.min(elapsedEnd,end);
    if(b<=a)return;
    const last=Math.min(elapsed,Math.ceil((b-from)/step));
    for(let i=Math.floor((a-from)/step);i<last;i++){
      const ms=Math.max(0,Math.min(b,from+(i+1)*step)-Math.max(a,from+i*step));
      if(ms>0){
        const m=coverage[i];
        m.set(category,(m.get(category)??0)+ms);
      }
    }
  }
  for(const entry of state.timer.entries){
    const category=state.details[entry.id]?.category??'Other';
    for(const segment of entry.segments)add(segment.start,segment.end,category);
  }
  const active=state.timer.active;
  if(active){
    const category=state.catalog.find(a=>a.id===active.projectId)?.category??'Other';
    for(const segment of active.segments)add(segment.start,segment.end,category);
    if(active.runningSince!==null)add(active.runningSince,now,category);
  }
  const stars:Star[]=Array.from({length:total},(_,i)=>{
    if(i>=elapsed)return 'future';
    const m=coverage[i];
    let winner:Star='untracked',best=Math.max(0,step-[...m.values()].reduce((a,b)=>a+b,0));
    for(const [category,ms] of m){if(ms>best){winner=category;best=ms;}}
    return winner;
  });
  return {stars,total,elapsed};
}
