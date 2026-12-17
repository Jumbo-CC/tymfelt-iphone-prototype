import { decodeState, durationInRange, elapsedMilliseconds, emptyState, saveTimer } from './timer.ts';
import type { Entry, TimerState } from './timer.ts';

export const categories = [
  { name: 'Health & fitness', color: '#55C99A' },
  { name: 'Daily living', color: '#96969F' },
  { name: 'Productive', color: '#0A84FF' },
  { name: 'Relationships', color: '#F29CB7' },
  { name: 'Leisure', color: '#FFDB4D' },
  { name: 'Rest & sleep', color: '#B1A0E5' },
  { name: 'Spirituality', color: '#B76C50' },
  { name: 'Other', color: '#B4B0A8' },
] as const;
export type Category = typeof categories[number]['name'];
export type Feelings = { energy: number | null; satisfaction: number | null; engagement: number | null };
export type Details = { category: Category; notes: string; tags: string[]; feelings: Feelings | null };
export type Reflection = { energy: number; notes: string; completed: boolean; savedAt: number };
export type AppState = { version: 2; catalog: Activity[]; timer: TimerState; details: Record<string, Details>; reflections: Record<string, Reflection>; reminder: boolean; reminderAt?: number };
export type Activity = { id: string; name: string; category: Category; archived: boolean };
export const initialCatalog = (): Activity[] => [['focus','Focused work','Productive'],['read','Reading','Productive'],['daily','Daily routine','Daily living'],['social','Social media','Leisure'],['walk','Walking','Health & fitness'],['connect','Time together','Relationships'],['sleep','Sleep','Rest & sleep']].map(([id,name,category])=>({id,name,category:category as Category,archived:false}));
export const initialState = (): AppState => ({ version: 2, catalog: initialCatalog(), timer: emptyState(), details: {}, reflections: {}, reminder: false });
export const defaultDetails = (): Details => ({ category: 'Other', notes: '', tags: [], feelings: null });

function score(value: number, low: number, high: number) {
  if (!Number.isInteger(value) || value < low || value > high) throw new Error('Invalid rating.');
}
export function validateDetails(details: Details): Details {
  if (!details || !categories.some(c => c.name === details.category)) throw new Error('Choose a category.');
  if (typeof details.notes !== 'string' || details.notes.length > 5000) throw new Error('Notes must be under 5,000 characters.');
  if (!Array.isArray(details.tags) || details.tags.length > 20 || details.tags.some(t => typeof t !== 'string' || !t.trim() || t.length > 40)) throw new Error('Use up to 20 tags of 40 characters each.');
  if (details.feelings !== null) {
    for (const key of ['energy','satisfaction','engagement'] as const) if(details.feelings[key] !== null) score(details.feelings[key]!,1,5);
  }
  return { ...details, notes: details.notes.trim(), tags: [...new Set(details.tags.map(t => t.trim()))] };
}
function activityIdentity(title: string, details: Details) {
  const name = title.trim();
  if (name.length > 120) throw new Error('Keep the activity name within 120 characters.');
  return { name: name || 'Unknown', details: validateDetails({ ...details, category: name ? details.category : 'Other' }) };
}
export function saveTracked(state: AppState, title: string, details: Details, now: number): AppState {
  if (!state.timer.active) throw new Error('No active timer.');
  const { name, details: validated } = activityIdentity(title, details);
  const timer = saveTimer({ ...state.timer, active: { ...state.timer.active, title: name } }, now);
  return { ...state, timer, details: { ...state.details, [timer.entries[0].id]: validated } };
}
export function saveManual(state: AppState, id: string, title: string, details: Details, start: number, end: number, now: number, editing = false): AppState {
  if (![start, end, now].every(n => Number.isFinite(n) && n >= 0)) throw new Error('Choose valid dates and times.');
  if (end <= start) throw new Error('End time must be after start time.');
  if (end > now) throw new Error('Past activities cannot end in the future.');
  if (end - start < 1000) throw new Error('An activity must last at least one second.');
  const { name, details: validated } = activityIdentity(title, details);
  if (!id || state.timer.active?.id === id) throw new Error('Invalid activity ID.');
  if (editing !== state.timer.entries.some(e => e.id === id)) throw new Error('Activity could not be found or already exists.');
  const other = state.timer.entries.filter(e => e.id !== id);
  const active = state.timer.active;
  if ([...other, ...(active ? [active] : [])].some(e => durationInRange(e, start, end, now) > 0)) throw new Error('This overlaps another activity. Choose an unlogged time.');
  const entry: Entry = { id, title: name, projectId: null, createdAt: start, segments: [{ start, end }], savedAt: now };
  return { ...state, timer: { ...state.timer, entries: [entry, ...other].sort((a,b) => b.createdAt - a.createdAt) }, details: { ...state.details, [id]: validated } };
}
export function updateDetails(state: AppState, id: string, title: string, details: Details): AppState {
  const { name, details: validated } = activityIdentity(title, details);
  if (!state.timer.entries.some(e => e.id === id)) throw new Error('Activity not found.');
  return { ...state, timer: { ...state.timer, entries: state.timer.entries.map(e => e.id === id ? { ...e, title: name } : e) }, details: { ...state.details, [id]: validated } };
}
export function deleteActivity(state: AppState, id: string): AppState {
  const details = { ...state.details }; delete details[id];
  return { ...state, details, timer: { ...state.timer, entries: state.timer.entries.filter(e => e.id !== id) } };
}
export function dateKey(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}-${String(date.getDate()).padStart(2,'0')}`;
}

/** History lists each activity once on its start day, newest day first. */
export function activityGroups(state: AppState, query = '') {
  const search = query.trim().toLocaleLowerCase();
  const groups = new Map<string, { key: string; day: Date; entries: Entry[] }>();
  for (const entry of [...state.timer.entries].sort((a,b) => a.createdAt - b.createdAt)) {
    const details = state.details[entry.id] ?? defaultDetails();
    if (search && ![entry.title, details.category, details.notes, ...details.tags].join(' ').toLocaleLowerCase().includes(search)) continue;
    const day = new Date(entry.createdAt);
    const key = dateKey(day);
    if (!groups.has(key)) groups.set(key, {key, day, entries:[]});
    groups.get(key)!.entries.push(entry);
  }
  return [...groups.values()].sort((a,b) => b.key.localeCompare(a.key));
}
export function dayBounds(day: Date): [number, number] {
  const start = new Date(day); start.setHours(0,0,0,0);
  const end = new Date(start); end.setDate(end.getDate()+1);
  return [start.getTime(), end.getTime()];
}
export function summarize(state: AppState, day: Date, now: number) {
  const [from,to] = dayBounds(day);
  const entries = state.timer.entries.filter(e => durationInRange(e, from, to, now) > 0 || (elapsedMilliseconds(e, now) === 0 && e.createdAt >= from && e.createdAt < to)).sort((a,b) => b.createdAt-a.createdAt);
  const total = entries.reduce((sum,e) => sum + durationInRange(e,from,to,now),0);
  const relevantSegments = entries.flatMap(e => e.segments.filter(s => s.end > from && s.start < to));
  const starts = relevantSegments.map(s => Math.max(from,s.start));
  const ends = relevantSegments.map(s => Math.min(to,s.end));
  const first = starts.length ? Math.min(...starts) : from;
  const last = ends.length ? Math.max(...ends) : from;
  const span = Math.max(0,last-first);
  return { entries, total, first, last, span, unlogged: Math.max(0,span-total), categories: categories.map(c => ({ ...c, duration: entries.filter(e => (state.details[e.id]?.category ?? 'Other') === c.name).reduce((sum,e) => sum+durationInRange(e,from,to,now),0) })).filter(c => c.duration>0).sort((a,b)=>b.duration-a.duration) };
}
export function saveReflection(state: AppState, day: Date, reflection: Reflection): AppState {
  if (state.timer.active) throw new Error('Save your current activity before reflecting on your day.');
  score(reflection.energy,0,100);
  if (typeof reflection.notes !== 'string' || reflection.notes.length > 5000 || typeof reflection.completed !== 'boolean' || !Number.isFinite(reflection.savedAt)) throw new Error('Invalid reflection.');
  return { ...state, reflections: { ...state.reflections, [dateKey(day)]: reflection } };
}
export function decodeApp(raw: string): AppState {
  const data = JSON.parse(raw);
  if (!data || data.version !== 2 || !data.timer || !data.details || !data.reflections || typeof data.reminder !== 'boolean') throw new Error('Saved data cannot be read. Your original data has been preserved.');
  if(!Array.isArray(data.catalog)) throw new Error('Invalid activity library.');
  const ids=new Set<string>();
  for(const a of data.catalog){if(!a || typeof a.id!=='string' || !a.id || ids.has(a.id) || typeof a.name!=='string' || !a.name.trim() || a.name.length>120 || typeof a.archived!=='boolean' || !categories.some(c=>c.name===a.category)) throw new Error('Invalid activity library.');ids.add(a.id);}
  if (!Number.isSafeInteger(data.reminderAt) || data.reminderAt <= 0) delete data.reminderAt;
  data.timer = decodeState(JSON.stringify(data.timer));
  for (const entry of data.timer.entries) validateDetails(data.details[entry.id]);
  for (const [key,value] of Object.entries(data.reflections) as [string,Reflection][]) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(key)) throw new Error('Invalid reflection date.');
    saveReflection(initialState(), new Date(`${key}T12:00:00`), value);
  }
  return data;
}
export function csvExport(state: AppState): string {
  const cell = (value: unknown) => {
    let s = String(value ?? '');
    // Prevent spreadsheet formula execution when opening user-entered text.
    if (/^[\s]*[=+@-]/.test(s)) s = "'" + s;
    return '"' + s.replaceAll('"','""') + '"';
  };
  const header = ['Activity','Category','Started at (ISO)','Duration seconds','Notes','Tags','Energy (1–5)','Satisfaction','Engagement'];
  const rows = state.timer.entries.map(e => {
    const d = state.details[e.id] ?? defaultDetails();
    return [e.title,d.category,new Date(e.createdAt).toISOString(),Math.round(elapsedMilliseconds(e,e.savedAt)/1000),d.notes,d.tags.join('; '),d.feelings?.energy,d.feelings?.satisfaction,d.feelings?.engagement];
  });
  return [header,...rows].map(r=>r.map(cell).join(',')).join('\r\n');
}
export function shortDuration(ms: number): string {
  const minutes = Math.floor(ms/60000);
  if (ms > 0 && minutes === 0) return '<1m';
  return minutes >= 60 ? `${Math.floor(minutes/60)}h${minutes%60 ? ` ${minutes%60}m` : ''}` : `${minutes}m`;
}

export function putActivity(state:AppState,id:string,name:string,category:Category):AppState {
  name=name.trim();
  if(!id || !name || name.length>120 || !categories.some(c=>c.name===category)) throw new Error('Enter an activity name and category.');
  if(state.catalog.some(a=>a.id!==id&&a.name.toLocaleLowerCase()===name.toLocaleLowerCase())) throw new Error('An activity with this name already exists.');
  const existing=state.catalog.find(a=>a.id===id);
  const activity={id,name,category,archived:existing?.archived??false};
  const details={...state.details};
  const entries=state.timer.entries.map(e=>{if(e.projectId!==id)return e;details[e.id]={...details[e.id],category};return {...e,title:name};});
  const active=state.timer.active?.projectId===id?{...state.timer.active,title:name}:state.timer.active;
  return {...state,catalog:existing?state.catalog.map(a=>a.id===id?activity:a):[...state.catalog,activity],details,timer:{...state.timer,entries,active}};
}
export function archiveActivity(state:AppState,id:string):AppState {
  if(state.timer.active?.projectId===id)throw new Error('Stop this activity before archiving it.');
  if(!state.catalog.some(a=>a.id===id))throw new Error('Activity not found.');
  return {...state,catalog:state.catalog.map(a=>a.id===id?{...a,archived:!a.archived}:a)};
}
export function deleteCatalogActivity(state: AppState, id: string): AppState {
  if(state.timer.active?.projectId===id)throw new Error('Stop this activity before deleting it.');
  if(!state.catalog.some(activity=>activity.id===id))throw new Error('Activity not found.');
  const entries=state.timer.entries.map(entry=>entry.projectId===id?{...entry,projectId:null}:entry);
  return {...state,catalog:state.catalog.filter(activity=>activity.id!==id),timer:{...state.timer,entries}};
}
export function mergeActivities(state:AppState,from:string,to:string):AppState {
  const target=state.catalog.find(a=>a.id===to&&!a.archived);
  if(from===to||!target||!state.catalog.some(a=>a.id===from))throw new Error('Choose a different active activity.');
  if(state.timer.active?.projectId===from||state.timer.active?.projectId===to)throw new Error('Stop the timer before merging.');
  const details={...state.details};
  const entries=state.timer.entries.map(e=>{if(e.projectId!==from)return e;details[e.id]={...details[e.id],category:target.category};return {...e,projectId:to,title:target.name};});
  return {...state,catalog:state.catalog.filter(a=>a.id!==from),details,timer:{...state.timer,entries}};
}
export function linkActivity(state:AppState,id:string):AppState {
  const entry=state.timer.entries.find(e=>e.id===id)!;
  const category=state.details[id].category;
  let activity=state.catalog.find(a=>a.name.toLocaleLowerCase()===entry.title.toLocaleLowerCase()&&a.category===category);
  if(!activity){activity={id:'activity-'+id,name:entry.title,category,archived:false};state={...state,catalog:[...state.catalog,activity]};}
  return {...state,timer:{...state.timer,entries:state.timer.entries.map(e=>e.id===id?{...e,projectId:activity!.id}:e)}};
}
export function editEntry(state:AppState,id:string,title:string,details:Details,start:number,end:number,now:number):AppState {
  const entry=state.timer.entries.find(e=>e.id===id);
  if(!entry)throw new Error('Activity not found.');
  const originalStart=entry.segments[0]?.start??entry.createdAt;
  const originalEnd=entry.segments.at(-1)?.end??entry.savedAt;
  if(start===originalStart&&end===originalEnd)return linkActivity(updateDetails(state,id,title,details),id);
  if(entry.segments.length!==1)throw new Error('Paused sessions retain their original timing. You can still edit their details.');
  return linkActivity(saveManual(state,id,title,details,start,end,now,true),id);
}
export type Period='Day'|'Week'|'Month';
export function periodBounds(day:Date,period:Period):[number,number]{
  const start=new Date(day);start.setHours(0,0,0,0);
  if(period==='Week')start.setDate(start.getDate()-(start.getDay()+6)%7);
  if(period==='Month')start.setDate(1);
  const end=new Date(start);
  if(period==='Month')end.setMonth(end.getMonth()+1);else end.setDate(end.getDate()+(period==='Week'?7:1));
  return [+start,+end];
}
export function periodReport(state:AppState,day:Date,period:Period,now:number){
  const [from,to]=periodBounds(day,period);
  const days: (ReturnType<typeof summarize> & {day:Date})[]=[];
  for(let cursor=new Date(from);+cursor<to;cursor.setDate(cursor.getDate()+1))days.push({day:new Date(cursor),...summarize(state,cursor,now)});
  const entries=state.timer.entries.filter(e=>durationInRange(e,from,to,now)>0);
  const total=days.reduce((n,d)=>n+d.total,0),untracked=days.reduce((n,d)=>n+d.unlogged,0);
  const byCategory=categories.map(c=>({...c,duration:days.reduce((n,d)=>n+(d.categories.find(x=>x.name===c.name)?.duration??0),0)}));
  const groups=new Map<string,{name:string;entries:Entry[]}>();
  for(const e of entries){const id=period==='Day'?e.id:e.projectId??e.title;const group=groups.get(id)??{name:e.title,entries:[]};group.entries.push(e);groups.set(id,group);}
  const experience=[...groups].map(([id,g])=>({id,name:g.name,ratings:Object.fromEntries((['satisfaction','energy','engagement'] as const).map(key=>{const scores=g.entries.map(e=>state.details[e.id]?.feelings?.[key]).filter((n):n is number=>typeof n==='number');return [key,scores.length?scores.reduce((n,v)=>n+v,0)/scores.length:null];})) as Feelings}));
  return {from,to,days,entries,total,untracked,byCategory,experience};
}

/** Exact elapsed wall-time coverage, shared by Track and Summary. Stars independently round to completed minutes. */
export function elapsedCoverage(state:AppState,from:number,to:number,now:number){
 const end=Math.max(from,Math.min(to,now));
 const elapsed=end-from;
 const active=state.timer.active;
 const byCategory=categories.map(c=>({...c,duration:state.timer.entries.filter(e=>(state.details[e.id]?.category??'Other')===c.name).reduce((sum,e)=>sum+durationInRange(e,from,end,now),0)+(active&&(state.catalog.find(a=>a.id===active.projectId)?.category??'Other')===c.name?durationInRange(active,from,end,now):0)}));
 const total=byCategory.reduce((n,c)=>n+c.duration,0);
 return {elapsed,total,untracked:Math.max(0,elapsed-total),byCategory};
}
