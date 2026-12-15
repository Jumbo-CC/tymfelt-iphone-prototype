import React,{useEffect,useRef,useState} from 'react';
import {View,ScrollView,Pressable,AppState as NativeAppState,Platform,ActivityIndicator} from 'react-native';
import {SafeAreaProvider,useSafeAreaInsets} from 'react-native-safe-area-context';
import {StatusBar} from 'expo-status-bar';
import {Image} from 'expo-image';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {useFonts} from 'expo-font';
import {Inter_200ExtraLight} from '@expo-google-fonts/inter/200ExtraLight';
import {Inter_400Regular} from '@expo-google-fonts/inter/400Regular';
import {Inter_500Medium} from '@expo-google-fonts/inter/500Medium';
import {Inter_600SemiBold} from '@expo-google-fonts/inter/600SemiBold';
import {Inter_700Bold} from '@expo-google-fonts/inter/700Bold';
import {Repository} from './src/core/repository';
import {initialState,defaultDetails,summarize,shortDuration,dayBounds,saveTracked,saveManual,updateDetails,deleteActivity,csvExport,categories,linkActivity,editEntry} from './src/core/activities';
import type {AppState,Activity} from './src/core/activities';
import {startTimer,pauseTimer,resumeTimer,elapsedMilliseconds,durationInRange} from './src/core/timer';
import {T,Art,Button,Sheet,TimerButton,ErrorText,colors,fonts,styles} from './src/ui/components';
import ActivityForm from './src/ui/ActivityForm';
import type {ActivityFormHandle,FormValue} from './src/ui/ActivityForm';
import ElapsedTimer from './src/ui/ElapsedTimer';
import ActivitiesPage from './src/ui/ActivitiesPage';
import Library from './src/ui/Library';
import Reports from './src/ui/Reports';
import DaySky from './src/ui/DaySky';
import Feelings,{blankFeelings} from './src/ui/Feelings';
import {exportCSV} from './src/platform/export';
type Tab='Track'|'Activities'|'Summary';
type OpenSheet={kind:'manual'|'edit'|'feel';id?:string}|{kind:'library'|'options'|'reminder'|'pick'}|null;
const uid=()=>`${Date.now().toString(36)}-${Math.random().toString(36).slice(2,12)}`;
export default function App(){
 const [loaded,error]=useFonts({Inter_200ExtraLight,Inter_400Regular,Inter_500Medium,Inter_600SemiBold,Inter_700Bold});
 if(!loaded&&!error)return <View style={{flex:1,backgroundColor:colors.bg,justifyContent:'center'}}><ActivityIndicator color={colors.orange}/></View>;
 return <SafeAreaProvider><StatusBar style="light"/><Tymfelt/></SafeAreaProvider>;
}
function Tymfelt(){
 const insets=useSafeAreaInsets(),repository=useRef(new Repository(AsyncStorage)).current;
 const [state,setState]=useState(initialState()),[ready,setReady]=useState(false),[loadError,setLoadError]=useState('');
 const [error,setError]=useState(''),[busy,setBusy]=useState(false),[tab,setTab]=useState<Tab>('Track'),[sheet,setSheet]=useState<OpenSheet>(null),[now,setNow]=useState(Date.now());
 const [query,setQuery]=useState(''),[ratings,setRatings]=useState(blankFeelings()),[picker,setPicker]=useState<'Recent'|'Frequent'|'All'>('Recent');
 const [lastSaved,setLastSaved]=useState<string|null>(null);
 const form=useRef<ActivityFormHandle>(null),pending=useRef(false),nextReminder=useRef(25*60000);
 const load=()=>{setLoadError('');repository.load().then(s=>{setState(s);setReady(true);}).catch(e=>setLoadError(e.message));};
 useEffect(load,[repository]);
 useEffect(()=>{const timer=setInterval(()=>setNow(Date.now()),1000);const listener=NativeAppState.addEventListener('change',status=>{if(status==='active')setNow(Date.now());});return()=>{clearInterval(timer);listener.remove();};},[]);
 const active=state.timer.active,duration=active?elapsedMilliseconds(active,now):0;
 useEffect(()=>{if(ready&&active?.runningSince!==null&&active&&state.reminder&&duration>=nextReminder.current&&!sheet){setSheet({kind:'reminder'});}},[ready,active,state.reminder,duration,sheet]);
 async function commit(change:(s:AppState)=>AppState){const s=await repository.commit(change);setState(s);setNow(Date.now());return s;}
 async function act(action:()=>Promise<unknown>){if(pending.current)return;pending.current=true;setBusy(true);setError('');try{await action();}catch(e){setError((e as Error).message);}finally{pending.current=false;setBusy(false);}}
 const today=new Date(now),summary=summarize(state,today,now);
 const [dayStart,dayEnd]=dayBounds(today);
 const activeToday=active?durationInRange(active,dayStart,dayEnd,now):0;
 const elapsedToday=Math.max(0,Math.min(now,dayEnd)-dayStart);
 const totalToday=summary.total+activeToday;
 const activeCategory=categories.find(c=>c.name===state.catalog.find(a=>a.id===active?.projectId)?.category)?.color??colors.text;
 const latest=state.timer.entries.find(e=>e.id===lastSaved);
 const editing=sheet?.kind==='edit'?state.timer.entries.find(e=>e.id===sheet.id):undefined;
 const liveLibrary=state.catalog.filter(a=>!a.archived);
 const ordered=[...liveLibrary].sort((a,b)=>{const ea=state.timer.entries.filter(e=>e.projectId===a.id),eb=state.timer.entries.filter(e=>e.projectId===b.id);return picker==='Frequent'?eb.length-ea.length:picker==='Recent'?Math.max(0,...eb.map(e=>e.createdAt))-Math.max(0,...ea.map(e=>e.createdAt)):a.name.localeCompare(b.name);});
 async function start(a:Activity){await commit(s=>({...s,timer:startTimer(s.timer,uid(),a.name,Date.now(),a.id)}));nextReminder.current=25*60000;setLastSaved(null);setSheet(null);}
 async function stop(){const id=active!.id;await commit(s=>{const a=s.catalog.find(a=>a.id===s.timer.active?.projectId);return linkActivity(saveTracked(s,s.timer.active!.title,{...defaultDetails(),category:a?.category??'Other'},Date.now()),id);});setLastSaved(id);setSheet(null);}
 async function saveActivity(value:FormValue){const id=sheet?.kind==='edit'?sheet.id!:uid();await commit(s=>sheet?.kind==='edit'?editEntry(s,id,value.title,value.details,+value.start,+value.end,Date.now()):linkActivity(saveManual(s,id,value.title,{...value.details,feelings:null},+value.start,+value.end,Date.now()),id));if(sheet?.kind==='manual'){setRatings(blankFeelings());setSheet({kind:'feel',id});}else setSheet(null);}
 function closeSheet(){if(sheet?.kind==='edit'){void form.current?.save();return;}if(sheet?.kind==='reminder')nextReminder.current=duration+25*60000;setSheet(null);setError('');}
 if(!ready)return <View style={{flex:1,backgroundColor:colors.bg,padding:32,justifyContent:'center',gap:20}}>{loadError?<><T style={styles.title}>Your data is preserved</T><ErrorText message={loadError}/><Button title="Try again" onPress={load}/></>:<ActivityIndicator color={colors.orange}/>}</View>;
 return <View style={{flex:1,backgroundColor:colors.bg}}><View style={{flex:1,width:'100%',maxWidth:480,alignSelf:'center',paddingTop:Math.max(insets.top,Platform.OS==='web'?16:0)}}>
 <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{paddingHorizontal:24,paddingBottom:30}}>
 {tab==='Track'?<><View style={[styles.row,{paddingVertical:12}]}><View style={{flexDirection:'row',alignItems:'center',gap:10}}><Image source={require('./assets/brand.svg')} style={{width:32,height:32}} contentFit="contain"/><T style={{fontFamily:fonts.semibold,letterSpacing:3,fontSize:16}}>tymfelt</T></View><T style={{fontSize:12,color:colors.muted}}>TEST PREVIEW</T></View>
 <View style={{paddingTop:16,gap:14}}>
 <T style={{textAlign:'center',fontSize:13,color:colors.muted}}>{today.toLocaleDateString(undefined,{weekday:'long',month:'long',day:'numeric'})}</T>
 <DaySky state={state} day={today} now={now} compact>
  {active?<View style={{alignItems:'center',width:'100%',gap:5}}>
    <T numberOfLines={2} style={{fontSize:13,color:activeCategory,textAlign:'center',fontFamily:fonts.medium}}>{active.title}</T>
    <ElapsedTimer timer={active} compact/>
    <T style={{fontSize:11,color:colors.muted,textAlign:'center'}}>{active.runningSince===null?'Paused':'Tracking'}</T>
  </View>:<Pressable accessibilityRole="button" accessibilityLabel="Start activity" onPress={()=>{setPicker('Recent');setSheet({kind:'pick'});}} disabled={busy} style={{minHeight:72,width:'100%',alignItems:'center',justifyContent:'center',gap:6}}>
    <T style={{color:colors.orange,fontSize:27,fontFamily:fonts.medium}}>+</T><T style={{fontSize:14,fontFamily:fonts.semibold,color:colors.text,textAlign:'center'}}>Start activity</T>
  </Pressable>}
 </DaySky>
 {active?<View style={{flexDirection:'row',gap:22,alignItems:'center',justifyContent:'center'}}><TimerButton kind="pause" title={active.runningSince===null?'Resume':'Pause'} disabled={busy} onPress={()=>act(()=>commit(s=>({...s,timer:s.timer.active?.runningSince===null?resumeTimer(s.timer,Date.now()):pauseTimer(s.timer,Date.now())})))}/><TimerButton kind="stop" title="Stop" disabled={busy} onPress={()=>act(stop)}/></View>:<View style={{gap:10}}>
 <View style={styles.row}><T style={{fontFamily:fonts.semibold}}>Recent activities</T><Button secondary title="All activities" onPress={()=>{setPicker('All');setSheet({kind:'pick'});}}/></View>
 <View style={{flexDirection:'row',flexWrap:'wrap',gap:8}}>{[...liveLibrary].sort((a,b)=>Math.max(0,...state.timer.entries.filter(e=>e.projectId===b.id).map(e=>e.createdAt))-Math.max(0,...state.timer.entries.filter(e=>e.projectId===a.id).map(e=>e.createdAt))).slice(0,4).map(a=><Pressable key={a.id} accessibilityRole="button" accessibilityLabel={`Start ${a.name}`} disabled={busy} onPress={()=>act(()=>start(a))} style={({pressed})=>({width:'48%',minHeight:48,padding:12,borderRadius:12,backgroundColor:pressed?colors.field:colors.surface,flexDirection:'row',gap:8,alignItems:'center'})}><View style={{width:8,height:8,borderRadius:4,backgroundColor:categories.find(c=>c.name===a.category)?.color}}/><T numberOfLines={2} style={{fontSize:13,flex:1}}>{a.name}</T></Pressable>)}</View>
 {!liveLibrary.length&&<Button secondary title="Create an activity" onPress={()=>setSheet({kind:'library'})}/>}
 </View>}
 <ErrorText message={error}/>
 {active&&<Button secondary title={state.reminder?'25-minute reminder on':'Remind me after 25 minutes'} disabled={busy} onPress={()=>act(()=>commit(s=>({...s,reminder:!s.reminder})))}/>}
 {latest&&!active&&<View style={{backgroundColor:colors.surface,borderRadius:14,padding:12,gap:4}}><T style={{fontSize:14}}>Saved · {latest.title}</T><Button secondary title="How did it feel? (optional)" onPress={()=>{setRatings(state.details[latest.id]?.feelings??blankFeelings());setSheet({kind:'feel',id:latest.id});}}/></View>}
 <View style={{borderTopWidth:1,borderColor:colors.line,paddingTop:18,gap:10}}><View style={styles.row}><T style={{fontFamily:fonts.semibold}}>Today so far</T><Button secondary title="View summary" onPress={()=>setTab('Summary')}/></View>
 <View style={styles.row}><View><T style={{fontSize:22,fontFamily:fonts.semibold}}>{shortDuration(totalToday)}</T><T style={styles.muted}>Tracked</T></View><View><T style={{fontSize:22,fontFamily:fonts.semibold}}>{shortDuration(Math.max(0,elapsedToday-totalToday))}</T><T style={styles.muted}>Untracked since midnight</T></View></View>
 <Button secondary title="Add past activity" onPress={()=>setSheet({kind:'manual'})}/>
 {!active&&<Button secondary title={state.reminder?'25-minute reminder on':'Remind me after 25 minutes'} disabled={busy} onPress={()=>act(()=>commit(s=>({...s,reminder:!s.reminder})))}/>}
 </View></View></>:tab==='Activities'?<ActivitiesPage state={state} today={today} query={query} onQueryChange={setQuery} onEdit={id=>setSheet({kind:'edit',id})} onExport={()=>act(()=>exportCSV(csvExport(state)))} onOptions={()=>setSheet({kind:'options'})} onAdd={()=>setSheet({kind:'manual'})} busy={busy} error={error}/>:<Reports state={state} now={now} onEdit={id=>setSheet({kind:'edit',id})}/>}
 </ScrollView>
 <View accessibilityRole="tablist" style={{flexDirection:'row',backgroundColor:colors.surface,borderTopWidth:1,borderColor:colors.line,paddingBottom:Math.max(insets.bottom,12)}}>{(['Track','Activities','Summary'] as Tab[]).map((name,i)=><Pressable accessibilityRole="tab" accessibilityState={{selected:tab===name}} accessibilityLabel={name} key={name} onPress={()=>{setTab(name);setError('');}} style={{flex:1,minHeight:60,alignItems:'center',justifyContent:'center',gap:8}}>{tab===name&&<View style={{position:'absolute',top:0,width:36,height:3,borderRadius:2,backgroundColor:colors.orange}}/>}<Art name={(['track','activities','summary'] as const)[i]} tintColor={tab===name?colors.orange:'#99979b'}/><T style={{fontSize:13,color:tab===name?colors.orange:colors.muted,fontFamily:tab===name?fonts.semibold:fonts.regular}}>{name}</T></Pressable>)}</View>
 <Sheet visible={sheet!==null} onClose={closeSheet} compact={sheet?.kind==='options'||sheet?.kind==='reminder'||sheet?.kind==='pick'}>
 {sheet?.kind==='options'&&<><T style={styles.title}>Tymfelt prototype</T><T style={{lineHeight:24,color:colors.muted}}>Your data stays in this browser on this device. Export a copy before clearing browser storage.</T><Button title="Manage activities" onPress={()=>setSheet({kind:'library'})}/><Button secondary title="Export activities CSV" onPress={()=>act(()=>exportCSV(csvExport(state)))}/><T style={styles.muted}>Browser reminders appear in-app. Keep this page open; no background notification is promised.</T><ErrorText message={error}/></>}
 {sheet?.kind==='pick'&&<><View style={styles.row}><T style={styles.title}>Start activity</T><Button secondary title="Manage" onPress={()=>setSheet({kind:'library'})}/></View><View style={{flexDirection:'row',gap:8}}>{(['Recent','Frequent','All'] as const).map(p=><Pressable key={p} accessibilityRole="button" accessibilityState={{selected:p===picker}} onPress={()=>setPicker(p)} style={[styles.chip,p===picker&&styles.chipSelected]}><T style={{fontSize:14}}>{p}</T></Pressable>)}</View>{(picker==='All'?ordered:ordered.slice(0,6)).map(a=><Pressable key={a.id} accessibilityRole="button" accessibilityLabel={`Start ${a.name}`} disabled={busy||!!active} onPress={()=>act(()=>start(a))} style={{minHeight:50,flexDirection:'row',alignItems:'center',gap:12}}><View style={{width:9,height:9,borderRadius:5,backgroundColor:categories.find(c=>c.name===a.category)?.color}}/><T style={{flex:1}}>{a.name}</T><T style={{color:colors.orange}}>Start</T></Pressable>)}{!ordered.length&&<Button title="Create an activity" onPress={()=>setSheet({kind:'library'})}/>}<ErrorText message={error}/></>}
 {sheet?.kind==='library'&&<Library state={state} commit={commit}/>}
 {(sheet?.kind==='manual'||(sheet?.kind==='edit'&&editing))&&<ActivityForm ref={form} key={`${sheet.kind}-${sheet.id??''}`} mode={sheet.kind} canEditTime={!editing||editing.segments.length===1} duration={editing?elapsedMilliseconds(editing,now):0} initial={editing?{title:editing.title,details:state.details[editing.id],start:new Date(editing.segments[0]?.start??editing.createdAt),end:new Date(editing.segments.at(-1)?.end??editing.savedAt)}:undefined} onSave={saveActivity} onDelete={async()=>{await commit(s=>deleteActivity(s,sheet.id!));setSheet(null);}}/>}
 {sheet?.kind==='feel'&&<><T style={{fontSize:13,color:colors.orange}}>ACTIVITY SAVED</T><T style={styles.title}>How did it feel?</T><T style={{color:colors.muted,lineHeight:23}}>Choose any rating, or skip all three. Your time is already saved.</T><Button secondary title="Skip for now" disabled={busy} onPress={()=>setSheet(null)}/><Feelings value={ratings} onChange={setRatings}/><ErrorText message={error}/><Button title="Save reflection" disabled={busy} onPress={()=>act(async()=>{const id=sheet.id!;await commit(s=>{const e=s.timer.entries.find(e=>e.id===id)!;return updateDetails(s,id,e.title,{...s.details[id],feelings:ratings});});setSheet(null);})}/></>}
 {sheet?.kind==='reminder'&&<><T style={styles.title}>A moment to check in</T><T>You’ve spent {shortDuration(duration)} on {active?.title}. What would you like to do?</T><Button title="Continue tracking" onPress={()=>{nextReminder.current=duration+25*60000;setSheet(null);}}/><Button secondary title="Pause timer" disabled={busy} onPress={()=>act(async()=>{await commit(s=>({...s,timer:pauseTimer(s.timer,Date.now())}));nextReminder.current=duration+25*60000;setSheet(null);})}/><Button secondary title="Stop and save" disabled={busy} onPress={()=>act(stop)}/><ErrorText message={error}/></>}
 </Sheet></View></View>;
}
