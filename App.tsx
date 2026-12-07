import React, { useEffect, useRef, useState } from 'react';
import { View, ScrollView, Pressable, TextInput, AppState as NativeAppState, Platform, ActivityIndicator } from 'react-native';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFonts } from 'expo-font';
import { Inter_400Regular } from '@expo-google-fonts/inter/400Regular';
import { Inter_500Medium } from '@expo-google-fonts/inter/500Medium';
import { Inter_600SemiBold } from '@expo-google-fonts/inter/600SemiBold';
import { Inter_700Bold } from '@expo-google-fonts/inter/700Bold';
import { Repository } from './src/core/repository';
import { initialState, defaultDetails, summarize, shortDuration, dateKey, saveTracked, saveManual, updateDetails, deleteActivity, saveReflection, csvExport, categories } from './src/core/activities';
import type { AppState } from './src/core/activities';
import { startTimer, pauseTimer, resumeTimer, discardTimer, elapsedMilliseconds, formatDuration } from './src/core/timer';
import type { Entry } from './src/core/timer';
import { T, Art, Button, Field, Sheet, TimerButton, ErrorText, colors, fonts, styles } from './src/ui/components';
import ActivityForm from './src/ui/ActivityForm';
import type { FormValue } from './src/ui/ActivityForm';
import Rating from './src/platform/Rating';
import { exportCSV } from './src/platform/export';
import { requestReminder, syncReminder } from './src/platform/reminder';

type Tab='Track'|'Activities'|'Summary';
type OpenSheet={kind:'tracked'|'manual'|'edit';id?:string}|{kind:'reflect'|'review';day:Date}|{kind:'delete';id?:string}|{kind:'options'|'reset'}|null;
const uid=()=>`${Date.now().toString(36)}-${Math.random().toString(36).slice(2,12)}`;
const humanDate=(date:Date)=>date.toLocaleDateString(undefined,{weekday:'short',month:'short',day:'numeric'});
const clockTime=(ms:number)=>new Date(ms).toLocaleTimeString(undefined,{hour:'numeric',minute:'2-digit'});

export default function App(){
  const [loaded,error]=useFonts({Inter_400Regular,Inter_500Medium,Inter_600SemiBold,Inter_700Bold});
  if(!loaded&&!error)return <View style={{flex:1,backgroundColor:colors.bg,justifyContent:'center'}}><ActivityIndicator color={colors.orange}/></View>;
  return <SafeAreaProvider><StatusBar style="light"/><Tymfelt/></SafeAreaProvider>;
}
function Tymfelt(){
  const insets=useSafeAreaInsets();
  const repository=useRef(new Repository(AsyncStorage)).current;
  const [state,setState]=useState(initialState());
  const [ready,setReady]=useState(false);const [loadError,setLoadError]=useState('');
  const [error,setError]=useState('');const [busy,setBusy]=useState(false);
  const [tab,setTab]=useState<Tab>('Track');const [sheet,setSheet]=useState<OpenSheet>(null);
  const [now,setNow]=useState(Date.now());const [selectedDay,setSelectedDay]=useState(new Date());
  const [query,setQuery]=useState('');const [showAll,setShowAll]=useState(false);
  const [reflectionEnergy,setReflectionEnergy]=useState(50);const [reflectionNotes,setReflectionNotes]=useState('');
  const [reflectionError,setReflectionError]=useState('');
  const load=()=>{setLoadError('');repository.load().then(s=>{setState(s);setReady(true);}).catch(e=>setLoadError(e.message));};
  useEffect(load,[repository]);
  useEffect(()=>{const timer=setInterval(()=>setNow(Date.now()),1000);const listener=NativeAppState.addEventListener('change',status=>{if(status==='active')setNow(Date.now());});return()=>{clearInterval(timer);listener.remove();};},[]);
  const reminderQueue=useRef<Promise<void>>(Promise.resolve());
  useEffect(()=>{if(!ready)return;reminderQueue.current=reminderQueue.current.catch(()=>{}).then(()=>syncReminder(state.timer.active,state.reminder)).catch(()=>{if(state.reminder)setError('Your timer is saved, but the reminder could not be scheduled. Check notification permissions.');});},[ready,state.timer.active,state.reminder]);
  async function commit(change:(s:AppState)=>AppState){const s=await repository.commit(change);setState(s);setNow(Date.now());return s;}
  async function act(action:()=>Promise<unknown>){if(busy)return;setBusy(true);setError('');try{await action();}catch(e){setError(e instanceof Error?e.message:'Something went wrong. Please try again.');}finally{setBusy(false);}}
  const today=new Date(now), active=state.timer.active;
  const summary=summarize(state,tab==='Track'?today:selectedDay,now);
  const completed=!!state.reflections[dateKey(today)]?.completed;
  const duration=active?elapsedMilliseconds(active,now):0;
  const changeDay=(amount:number)=>{const day=new Date(selectedDay);day.setDate(day.getDate()+amount);if(day.getTime()<=now){setSelectedDay(day);setShowAll(false);}};
  function reflect(day:Date){
    if(active){setError('Save your current activity before reflecting on your day.');return;}
    const prior=state.reflections[dateKey(day)];setReflectionEnergy(prior?.energy??50);setReflectionNotes(prior?.notes??'');setReflectionError('');setSheet({kind:'reflect',day:new Date(day)});
  }
  async function saveActivity(form:FormValue){
    if(sheet?.kind==='tracked')await commit(s=>saveTracked(s,form.title,form.details,Date.now()));
    if(sheet?.kind==='manual'){const id=uid();await commit(s=>saveManual(s,id,form.title,form.details,form.start.getTime(),form.end.getTime(),Date.now()));}
    if(sheet?.kind==='edit'){const id=sheet.id!;await commit(s=>updateDetails(s,id,form.title,form.details));}
    setSheet(null);
  }
  function activityList(entries:Entry[]){
    return entries.map(entry=>{const details=state.details[entry.id]??defaultDetails();return <Pressable key={entry.id} accessibilityRole="button" accessibilityLabel={`Edit ${entry.title}`} onPress={()=>setSheet({kind:'edit',id:entry.id})} style={{minHeight:79,paddingVertical:18,borderBottomWidth:1,borderColor:'#302E2B',flexDirection:'row',alignItems:'center',gap:14}}>
      <View style={{height:36,width:3,borderRadius:2,backgroundColor:categories.find(c=>c.name===details.category)?.color}}/>
      <View style={{flex:1,gap:5}}><T numberOfLines={2}>{entry.title}</T><T style={styles.muted}>{details.category} · {query?humanDate(new Date(entry.createdAt))+' · ':''}{clockTime(entry.createdAt)}</T></View>
      <T style={{fontSize:14,color:colors.muted}}>{shortDuration(elapsedMilliseconds(entry,now))}</T>
    </Pressable>;});
  }
  function totals(data:ReturnType<typeof summarize>,day:Date){return <View style={{paddingVertical:20,gap:23,borderTopWidth:tab==='Track'?1:0,borderBottomWidth:1,borderColor:'#302E2B'}}><View style={{gap:5}}><T style={styles.muted}>{humanDate(day)}</T><T style={{fontSize:17,fontFamily:fonts.semibold}}>{dateKey(day)===dateKey(today)?'Today’s activities':'Your activities'}</T></View><View style={styles.row}><View style={{gap:2}}><T style={{fontSize:25,fontFamily:fonts.semibold}}>{shortDuration(data.total)}</T><T style={styles.muted}>Time logged</T></View><View style={{gap:2}}><T style={{fontSize:25,fontFamily:fonts.semibold}}>{data.entries.length}</T><T style={styles.muted}>Activities</T></View></View></View>;}
  function bars(data:ReturnType<typeof summarize>){return <View style={{gap:30}}><View style={{gap:12}}><T style={{color:colors.muted,fontSize:14}}>Total time logged</T><View style={styles.row}><T style={{fontSize:38,fontFamily:fonts.semibold}}>{shortDuration(data.total)}</T><T style={styles.muted}>{data.entries.length} activities</T></View><View style={{height:8,borderRadius:4,backgroundColor:colors.line,overflow:'hidden'}}><View style={{height:8,width:`${data.span?Math.min(100,data.total/data.span*100):0}%`,backgroundColor:colors.orange}}/></View><View style={styles.row}><T style={{fontSize:11,color:colors.muted}}>{shortDuration(data.span)} day span</T><T style={{fontSize:11,color:colors.muted}}>{shortDuration(data.unlogged)} unlogged</T></View></View><View style={{gap:20}}>{data.categories.map(c=><View key={c.name} style={{gap:10}}><View style={styles.row}><T style={{fontSize:13}}>{c.name}</T><T style={{fontSize:13}}>{shortDuration(c.duration)}</T></View><View style={{height:3,backgroundColor:colors.line}}><View style={{height:3,width:`${data.total?c.duration/data.total*100:0}%`,backgroundColor:c.color}}/></View></View>)}</View>{data.entries.length===0&&<T style={{color:colors.muted,lineHeight:22}}>Your day takes shape as you log activities. Start the timer or add a past activity.</T>}</View>;}
  if(!ready)return <View style={{flex:1,backgroundColor:colors.bg,padding:32,justifyContent:'center',gap:20}}>{loadError?<><T style={styles.title}>Your data is preserved</T><ErrorText message={loadError}/><T>We couldn’t read your saved activities. Nothing has been overwritten.</T><Button title="Try again" onPress={load}/></>:<ActivityIndicator color={colors.orange}/>}</View>;
  const list=query?state.timer.entries.filter(e=>`${e.title} ${state.details[e.id]?.category} ${state.details[e.id]?.notes} ${state.details[e.id]?.tags.join(' ')}`.toLowerCase().includes(query.toLowerCase())):summary.entries;
  const editing=sheet?.kind==='edit'?state.timer.entries.find(e=>e.id===sheet.id):undefined;
  const reflectionDay=sheet?.kind==='reflect'||sheet?.kind==='review'?sheet.day:today;
  const reflectionSummary=summarize(state,reflectionDay,now);
  return <View style={{flex:1,backgroundColor:colors.bg}}><View style={{flex:1,width:'100%',maxWidth:480,alignSelf:'center',paddingTop:Math.max(insets.top,Platform.OS==='web'?24:0)}}>
    <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{paddingHorizontal:24,paddingBottom:28}}>
      {tab==='Track'?<>
        <View style={{paddingTop:64,paddingBottom:0}}><T style={{fontSize:13,color:colors.muted,textAlign:'center',marginBottom:14}}>{active?'Name the activity after you stop.':'Start now. Add the details when you’re done.'}</T><T accessibilityLabel="Elapsed time" adjustsFontSizeToFit numberOfLines={1} style={{fontSize:66,fontFamily:fonts.medium,color:'#F5F5F7',textAlign:'center',fontVariant:['tabular-nums'],letterSpacing:-2}}>{formatDuration(duration)}</T>
          <View style={[styles.row,{marginTop:24}]}><TimerButton kind={active?'pause':'idle'} title={active?.runningSince===null?'Resume':'Pause'} disabled={!active||busy} onPress={()=>act(()=>commit(s=>({...s,timer:s.timer.active?.runningSince===null?resumeTimer(s.timer,Date.now()):pauseTimer(s.timer,Date.now())})))}/><TimerButton kind={active?'stop':'start'} title={active?'Stop':'Start'} disabled={busy} onPress={()=>act(async()=>{if(active){await commit(s=>({...s,timer:pauseTimer(s.timer,Date.now())}));setSheet({kind:'tracked'});}else{await commit(s=>({...s,timer:startTimer(s.timer,uid(),'Activity',Date.now()),reflections:{...s.reflections,...(s.reflections[dateKey(today)]?{[dateKey(today)]:{...s.reflections[dateKey(today)],completed:false}}:{})}}));}})}/></View>
          <View style={{height:77,justifyContent:'center'}}>{active&&<Pressable accessibilityRole="button" accessibilityState={{selected:state.reminder}} onPress={()=>act(async()=>{if(!state.reminder)await requestReminder();await commit(s=>({...s,reminder:!s.reminder}));})} style={{minHeight:44,justifyContent:'center'}}><T style={{fontSize:12,color:colors.orange,textAlign:'center'}}>{state.reminder?'25-minute reminder on · Tap to turn off':'Remind me to stop/pause after 25min'}</T></Pressable>}</View>
        </View>
        <ErrorText message={error}/>{totals(summary,today)}{activityList(showAll?summary.entries:summary.entries.slice(0,5))}{summary.entries.length>5&&<Button secondary title={showAll?'Show less':'Show more'} onPress={()=>setShowAll(!showAll)}/>}
        <Pressable accessibilityRole="button" accessibilityLabel="Add past activity" onPress={()=>setSheet({kind:'manual'})} style={{backgroundColor:colors.surface,borderRadius:18,padding:14,gap:10,marginTop:30,minHeight:75}}><T style={{fontSize:16,fontFamily:fonts.semibold}}>Forgot to track something?</T><T style={{fontSize:14,color:colors.orange}}>Add past activity</T></Pressable>
        {summary.entries.length>0&&<View style={{marginTop:24}}><Button title={completed?'Day completed · Review reflection':'Reflect my day'} onPress={()=>reflect(today)}/></View>}
      </>:<>
        {tab==='Activities'&&<Pressable accessibilityRole="button" accessibilityLabel="Prototype options" onPress={()=>setSheet({kind:'options'})} style={{position:'absolute',right:0,top:12,zIndex:2,minWidth:44,minHeight:44,alignItems:'center',justifyContent:'center'}}><Art name="more"/></Pressable>}<View style={[styles.row,{paddingTop:54,marginBottom:12}]}><T style={styles.title}>{tab}</T>{tab==='Activities'&&<Pressable accessibilityRole="button" onPress={()=>act(()=>exportCSV(csvExport(state)))} style={{minHeight:44,minWidth:60,justifyContent:'center',alignItems:'flex-end'}}><T style={{color:colors.orange,fontSize:14}}>Export</T></Pressable>}</View>
        <T style={{color:colors.muted,fontSize:14,marginBottom:24}}>{tab==='Activities'?'The moments that make up your day.':'Make room for what feels worthwhile.'}</T>
        {tab==='Activities'&&<View style={{flexDirection:'row',gap:8,alignItems:'center',backgroundColor:'#1C1C1E',borderRadius:12,paddingHorizontal:12}}><Art name="search"/><TextInput accessibilityLabel="Search activities" placeholder="Search activities" placeholderTextColor="#9898A0" value={query} onChangeText={setQuery} style={[styles.input,{flex:1,backgroundColor:'transparent',paddingHorizontal:0}]}/>{query&&<Pressable accessibilityRole="button" accessibilityLabel="Clear search" onPress={()=>setQuery('')}><T>×</T></Pressable>}</View>}
        <View style={[styles.row,{marginTop:18}]}><Button secondary title="‹ Previous" onPress={()=>changeDay(-1)}/><T style={styles.muted}>{humanDate(selectedDay)}</T><Button secondary title="Next ›" disabled={dateKey(selectedDay)===dateKey(today)} onPress={()=>changeDay(1)}/></View>
        <ErrorText message={error}/>
        {tab==='Activities'?<>{!query&&totals(summary,selectedDay)}{activityList(showAll?list:list.slice(0,20))}{list.length===0&&<T style={{color:colors.muted,paddingVertical:36,lineHeight:22}}>{query?'No activities match your search.':'No activities logged for this day yet.'}</T>}{list.length>20&&<Button secondary title={showAll?'Show less':'Show more'} onPress={()=>setShowAll(!showAll)}/>}<Button secondary title="Add past activity" onPress={()=>setSheet({kind:'manual'})}/></>:<View style={{gap:30,paddingTop:24}}>{bars(summary)}<Button title="Reflect my day" onPress={()=>reflect(selectedDay)}/>{state.reflections[dateKey(selectedDay)]&&<View style={{padding:20,borderRadius:18,backgroundColor:colors.surface,gap:12}}><T style={{fontFamily:fonts.semibold}}>{state.reflections[dateKey(selectedDay)].completed?'Day completed':'Your reflection'}</T><T style={{color:colors.muted}}>Energy: {state.reflections[dateKey(selectedDay)].energy}/100</T><T>{state.reflections[dateKey(selectedDay)].notes||'No notes added.'}</T></View>}</View>}
      </>}
    </ScrollView>
    <View accessibilityRole="tablist" style={{flexDirection:'row',backgroundColor:colors.surface,borderTopWidth:1,borderColor:colors.line,paddingBottom:Math.max(insets.bottom,12)}}>{(['Track','Activities','Summary'] as Tab[]).map((name,i)=><Pressable accessibilityRole="tab" accessibilityState={{selected:tab===name}} accessibilityLabel={name} key={name} onPress={()=>{setTab(name);setError('');setShowAll(false);}} style={{flex:1,minHeight:76,alignItems:'center',justifyContent:'center',gap:8}}>{tab===name&&<View style={{position:'absolute',top:0,width:36,height:3,borderRadius:2,backgroundColor:colors.orange}}/>}<Art name={(['track','activities','summary'] as const)[i]}/><T style={{fontSize:13,color:tab===name?colors.orange:colors.muted,fontFamily:tab===name?fonts.semibold:fonts.regular}}>{name}</T></Pressable>)}</View>
    <Sheet visible={sheet!==null} onClose={()=>setSheet(null)} compact={sheet?.kind==='delete'||sheet?.kind==='options'||sheet?.kind==='reset'}>
      {sheet?.kind==='options'&&<><T style={[styles.title,{fontSize:27}]}>Tymfelt prototype</T><T style={{color:colors.muted,lineHeight:23}}>Your activities stay on this device. Export a copy before deleting the app or clearing browser data.</T><Button title="Export activities" onPress={()=>act(()=>exportCSV(csvExport(state)))}/><Button secondary danger title="Reset prototype data" onPress={()=>setSheet({kind:'reset'})}/><ErrorText message={error}/></>}
      {sheet?.kind==='reset'&&<><T style={[styles.title,{fontSize:27}]}>Start fresh?</T><T style={{color:colors.muted,lineHeight:23}}>This deletes all activities, reflections, and the current timer from this prototype on this device.</T><Button title="Keep my data" onPress={()=>setSheet(null)}/><Button secondary danger title="Delete all prototype data" disabled={busy} onPress={()=>act(async()=>{await commit(()=>initialState());setSheet(null);setTab('Track');setQuery('');setSelectedDay(new Date());})}/><ErrorText message={error}/></>}
      {(sheet?.kind==='tracked'||sheet?.kind==='manual'||sheet?.kind==='edit')&&<ActivityForm key={`${sheet.kind}-${sheet.id??''}`} mode={sheet.kind==='edit'?'edit':sheet.kind} duration={editing?elapsedMilliseconds(editing,now):duration} initial={editing?{title:editing.title,details:state.details[editing.id]}:undefined} onSave={saveActivity} onDelete={()=>{if(sheet.kind==='manual'){setSheet(null);}else{setSheet({kind:'delete',id:editing?.id});}}}/>}
      {sheet?.kind==='delete'&&<><T style={[styles.title,{fontSize:27}]}>Delete this activity?</T><T style={{color:colors.muted,lineHeight:22}}>This removes this activity from your device. Your other activities will stay.</T><Button title="Keep activity" onPress={()=>setSheet(sheet.id?{kind:'edit',id:sheet.id}:{kind:'tracked'})}/><Button secondary danger title="Confirm delete" onPress={()=>act(async()=>{await commit(s=>sheet.id?deleteActivity(s,sheet.id):{...s,timer:discardTimer(s.timer)});setSheet(null);})}/><ErrorText message={error}/></>}
      {(sheet?.kind==='reflect'||sheet?.kind==='review')&&<>
        <View style={{flexDirection:'row',gap:10}}><View style={{flex:1,height:3,backgroundColor:colors.muted}}/><View style={{flex:1,height:3,backgroundColor:sheet.kind==='review'?colors.muted:colors.line}}/></View>
        <T style={{fontSize:11,color:colors.muted,fontFamily:fonts.semibold}}>{sheet.kind==='reflect'?'STEP 1 OF 2 · Reflect my day':'STEP 2 OF 2 · Summary'}</T>
        <View style={{gap:6,marginTop:24}}><T style={styles.muted}>{humanDate(reflectionDay)}{reflectionSummary.entries.length?` · ${clockTime(reflectionSummary.first)} – ${clockTime(reflectionSummary.last)}`:''}</T><T style={[styles.title,{fontSize:27}]}>{sheet.kind==='reflect'?'Reflect my day':'Your activities'}</T></View>
        {sheet.kind==='reflect'?<><Rating label="Overall, how energized do you feel today?" low="Drained" high="Energized" value={reflectionEnergy} onChange={setReflectionEnergy}/><Field label="Notes" placeholder="Anything you’d like to remember" multiline value={reflectionNotes} onChangeText={setReflectionNotes} maxLength={5000}/><ErrorText message={reflectionError}/><Button title="Save and continue" onPress={async()=>{try{await commit(s=>saveReflection(s,reflectionDay,{energy:reflectionEnergy,notes:reflectionNotes,completed:false,savedAt:Date.now()}));setSheet({kind:'review',day:reflectionDay});}catch(e){setReflectionError((e as Error).message);}}}/></>:<>{bars(reflectionSummary)}<Button title="Keep tracking" onPress={()=>{setSheet(null);setTab('Track');}}/><Button secondary title="Mark my day as completed" onPress={()=>act(async()=>{await commit(s=>saveReflection(s,reflectionDay,{energy:reflectionEnergy,notes:reflectionNotes,completed:true,savedAt:Date.now()}));setSheet(null);setSelectedDay(reflectionDay);setTab('Summary');})}/><ErrorText message={error}/></>}
      </>}
    </Sheet>
  </View></View>;
}
