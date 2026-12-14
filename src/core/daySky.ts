import {dayBounds} from './activities.ts';
import type {AppState,Category} from './activities.ts';

export type Star = Category | 'untracked' | 'future';
export const MINUTE = 60000;

/** One star per completed real minute, using local midnight boundaries.
 * A mixed minute takes the category with the most coverage, including untracked time.
 * Paused time is not tracked; ties favor untracked, then the first category encountered.
 */
export function daySky(state: AppState, day: Date, now: number) {
  const [from,to] = dayBounds(day);
  const total = Math.round((to-from)/MINUTE);
  const elapsed = Math.min(total,Math.max(0,Math.floor((now-from)/MINUTE)));
  const coverage = Array.from({length:elapsed},()=>new Map<Category,number>());
  function add(start:number,end:number,category:Category) {
    const a=Math.max(from,start), b=Math.min(from+elapsed*MINUTE,end);
    if(b<=a)return;
    for(let i=Math.floor((a-from)/MINUTE);i<Math.ceil((b-from)/MINUTE);i++){
      const ms=Math.max(0,Math.min(b,from+(i+1)*MINUTE)-Math.max(a,from+i*MINUTE));
      const m=coverage[i];
      if(m&&ms>0)m.set(category,(m.get(category)??0)+ms);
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
    let winner:Star='untracked',best=Math.max(0,MINUTE-[...m.values()].reduce((a,b)=>a+b,0));
    for(const [category,ms] of m){if(ms>best){winner=category;best=ms;}}
    return winner;
  });
  return {stars,total,elapsed};
}
