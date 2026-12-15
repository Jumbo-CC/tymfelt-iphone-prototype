import React,{useEffect,useRef,useState} from 'react';
import {View,ScrollView,Pressable,AppState as NativeAppState,Platform,ActivityIndicator,Switch} from 'react-native';
import {SafeAreaProvider,useSafeAreaInsets} from 'react-native-safe-area-context';
import {StatusBar} from 'expo-status-bar';
import {Image} from 'expo-image';
import {elapsedCoverage} from './src/core/activities';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {useFonts} from 'expo-font';
import {Inter_200ExtraLight} from '@expo-google-fonts/inter/200ExtraLight';
import {Inter_400Regular} from '@expo-google-fonts/inter/400Regular';
import {Inter_500Medium} from '@expo-google-fonts/inter/500Medium';
import {Inter_600SemiBold} from '@expo-google-fonts/inter/600SemiBold';
import {Inter_700Bold} from '@expo-google-fonts/inter/700Bold';
import {Repository} from './src/core/repository';
import {initialState,defaultDetails,shortDuration,dayBounds,saveTracked,saveManual,updateDetails,deleteActivity,csvExport,categories,linkActivity,editEntry,summarize} from './src/core/activities';
import type {AppState,Activity} from './src/core/activities';
import {startTimer,pauseTimer,resumeTimer,elapsedMilliseconds} from './src/core/timer';
import {T,Art,Button,Sheet,ErrorText,colors,fonts,styles} from './src/ui/components';
import ActivityForm from './src/ui/ActivityForm';
import type {FormValue} from './src/ui/ActivityForm';
import ElapsedTimer from './src/ui/ElapsedTimer';
import ActivitiesPage from './src/ui/ActivitiesPage';
import Library from './src/ui/Library';
import Reports from './src/ui/Reports';
import DaySky from './src/ui/DaySky';
import Feelings,{blankFeelings} from './src/ui/Feelings';
import {exportCSV} from './src/platform/export';
type Tab='Track'|'Activities'|'Summary';
type OpenSheet={kind:'manual'|'edit'|'feel';id?:string}|{kind:'library'|'options'|'reminder'|'pick'}|null;
function SkyIcon({name,color}:{name:'settings'|'pause'|'play'|'stop'|'arrow';color:string}){
 const paths={settings:'<path d="M12 2.8 14 5l3-.1.8 2.8 2.7 1.5-.8 3 1 2.7-2.6 1.6-.8 3-3-.2-2 2.1-2-2.1-3 .2-.8-3-2.6-1.6 1-2.7-.8-3 2.7-1.5.8-2.8 3 .1Z"/><circle cx="12" cy="12" r="3"/>',pause:'<path d="M9 6v12M15 6v12" stroke-width="3"/>',play:'<path d="m9 5 11 7-11 7Z"/>',stop:'<rect x="5" y="5" width="14" height="14" rx="2"/>',arrow:'<path d="M6 18 18 6M8 6h10v10"/>'};
 const svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24"><g stroke="'+color+'" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" fill="none">'+paths[name]+'</g></svg>';
 return <Image source={{uri:'data:image/svg+xml;utf8,'+encodeURIComponent(svg)}} style={{width:name==='arrow'?18:24,height:name==='arrow'?18:24}} accessible={false}/>;
}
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
 const pending=useRef(false),nextReminder=useRef(25*60000);
 const load=()=>{setLoadError('');repository.load().then(s=>{setState(s);setReady(true);}).catch(e=>setLoadError(e.message));};
 useEffect(load,[repository]);
 useEffect(()=>{const timer=setInterval(()=>setNow(Date.now()),1000);const listener=NativeAppState.addEventListener('change',status=>{if(status==='active')setNow(Date.now());});return()=>{clearInterval(timer);listener.remove();};},[]);
 const active=state.timer.active,duration=active?elapsedMilliseconds(active,now):0;
 useEffect(()=>{if(ready&&active?.runningSince!==null&&active&&state.reminder&&duration>=nextReminder.current&&!sheet){setSheet({kind:'reminder'});}},[ready,active,state.reminder,duration,sheet]);
 async function commit(change:(s:AppState)=>AppState){const s=await repository.commit(change);setState(s);setNow(Date.now());return s;}
 async function act(action:()=>Promise<unknown>){if(pending.current)return;pending.current=true;setBusy(true);setError('');try{await action();}catch(e){setError((e as Error).message);}finally{pending.current=false;setBusy(false);}}
 const today=new Date(now);
 const [dayStart,dayEnd]=dayBounds(today);
 const coverage=elapsedCoverage(state,dayStart,dayEnd,now);
 const totalToday=coverage.total,elapsedToday=coverage.elapsed;
 const todayEntries=summarize(state,today,now).entries;
 const activeCategory=categories.find(c=>c.name===state.catalog.find(a=>a.id===active?.projectId)?.category)?.color??colors.text;
 const latest=state.timer.entries.find(e=>e.id===lastSaved);
 const distribution=[...coverage.byCategory,{name:'Untracked',color:'#E8DFCB',duration:coverage.untracked}].filter(c=>c.duration>0);
 const editing=sheet?.kind==='edit'?state.timer.entries.find(e=>e.id===sheet.id):undefined;
 const liveLibrary=state.catalog.filter(a=>!a.archived);
 const ordered=[...liveLibrary].sort((a,b)=>{const ea=state.timer.entries.filter(e=>e.projectId===a.id),eb=state.timer.entries.filter(e=>e.projectId===b.id);return picker==='Frequent'?eb.length-ea.length:picker==='Recent'?Math.max(0,...eb.map(e=>e.createdAt))-Math.max(0,...ea.map(e=>e.createdAt)):a.name.localeCompare(b.name);});
 async function start(a:Activity){await commit(s=>({...s,timer:startTimer(s.timer,uid(),a.name,Date.now(),a.id)}));nextReminder.current=25*60000;setLastSaved(null);setSheet(null);}
 async function stop(){const id=active!.id;await commit(s=>{const a=s.catalog.find(a=>a.id===s.timer.active?.projectId);return linkActivity(saveTracked(s,s.timer.active!.title,{...defaultDetails(),category:a?.category??'Other'},Date.now()),id);});setLastSaved(id);setSheet(null);}
 async function saveActivity(value:FormValue){const id=sheet?.kind==='edit'?sheet.id!:uid();await commit(s=>sheet?.kind==='edit'?editEntry(s,id,value.title,value.details,+value.start,+value.end,Date.now()):linkActivity(saveManual(s,id,value.title,value.details,+value.start,+value.end,Date.now()),id));setLastSaved(null);setSheet(null);}
 function closeSheet(){if(sheet?.kind==='reminder')nextReminder.current=duration+25*60000;setSheet(null);setError('');}
 if(!ready)return <View style={{flex:1,backgroundColor:colors.bg,padding:32,justifyContent:'center',gap:20}}>{loadError?<><T style={styles.title}>Your data is preserved</T><ErrorText message={loadError}/><Button title="Try again" onPress={load}/></>:<ActivityIndicator color={colors.orange}/>}</View>;
 return <View style={{flex:1,backgroundColor:colors.bg}}><View style={{flex:1,width:'100%',maxWidth:480,alignSelf:'center',paddingTop:Math.max(insets.top,Platform.OS==='web'?16:0)}}>
 <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{paddingHorizontal:24,paddingBottom:12}}>
 {tab==='Track'?<><View style={{height:44,alignItems:'flex-end'}}><Pressable accessibilityRole="button" accessibilityLabel="Settings" onPress={()=>setSheet({kind:'options'})} style={{width:44,height:44,alignItems:'center',justifyContent:'center'}}><SkyIcon name="settings" color={colors.muted}/></Pressable></View>
 <View style={{paddingTop:8,gap:13}}>
 <T style={{textAlign:'center',fontSize:14,color:colors.muted}}>{today.toLocaleDateString(undefined,{weekday:'long',month:'long',day:'numeric'}).toUpperCase()}</T>
 <View style={{marginHorizontal:-24}}><DaySky state={state} day={today} now={now} compact>
  {active?<View style={{alignItems:'center',width:'100%',gap:5}}>
    <T numberOfLines={2} style={{fontSize:13,color:activeCategory,textAlign:'center',fontFamily:fonts.medium,letterSpacing:.7}}>{active.title.toUpperCase()}</T>
    <ElapsedTimer timer={active} compact/>
    <T style={{fontSize:10,color:colors.muted,textAlign:'center',letterSpacing:1.7}}>{active.runningSince===null?'PAUSED':'IN PROGRESS'}</T>
  </View>:<Pressable accessibilityRole="button" accessibilityLabel="Start activity" onPress={()=>{setPicker('Recent');setSheet({kind:'pick'});}} disabled={busy} style={{minHeight:72,width:'100%',alignItems:'center',justifyContent:'center',gap:6}}>
    <ElapsedTimer timer={null} compact/><T style={{fontSize:11,letterSpacing:1.88,color:colors.orange,textAlign:'center'}}>START NOW</T>
  </Pressable>}
 </DaySky></View>
 {active?<View style={{alignItems:'center',gap:8,paddingTop:2}}>
 <View style={{flexDirection:'row',gap:22,justifyContent:'center'}}>
 <Pressable accessibilityRole="button" accessibilityLabel={active.runningSince===null?'Resume':'Pause'} disabled={busy} onPress={()=>act(()=>commit(s=>({...s,timer:s.timer.active?.runningSince===null?resumeTimer(s.timer,Date.now()):pauseTimer(s.timer,Date.now())})))} style={({pressed})=>({width:62,height:62,borderRadius:31,borderWidth:1,borderColor:colors.line,alignItems:'center',justifyContent:'center',opacity:(pressed||busy)?0.6:1})}><SkyIcon name={active.runningSince===null?'play':'pause'} color={colors.text}/></Pressable>
 <Pressable accessibilityRole="button" accessibilityLabel="Stop" disabled={busy} onPress={()=>act(stop)} style={({pressed})=>({width:62,height:62,borderRadius:31,backgroundColor:colors.text,alignItems:'center',justifyContent:'center',opacity:(pressed||busy)?0.6:1})}><SkyIcon name="stop" color={colors.bg}/></Pressable>
 </View><View style={{flexDirection:'row',alignItems:'center',justifyContent:'space-between',width:'100%',minHeight:44,marginTop:7}}><T style={{fontSize:13,color:colors.muted,flex:1}}>Remind me to stop/pause after 25min</T><Switch accessibilityLabel="25-minute reminder" value={state.reminder} disabled={busy} onValueChange={value=>act(async()=>{nextReminder.current=duration+25*60000;await commit(s=>({...s,reminder:value}));})} trackColor={{false:colors.line,true:colors.orange}} thumbColor="#FFFFFF"/></View>
 </View>:<View style={{height:24}}/>}
 <ErrorText message={error}/>
 {latest&&!active&&<View style={{backgroundColor:colors.surface,borderRadius:14,padding:12,gap:4}}><T style={{fontSize:14}}>Saved · {latest.title}</T><Button secondary title="Details & reflection" onPress={()=>setSheet({kind:'edit',id:latest.id})}/></View>}
 <View style={{borderTopWidth:1,borderColor:colors.line,paddingTop:20,gap:20}}>
 <View style={{gap:5}}><T style={{fontSize:12,color:'#B4B0A8'}}>{today.toLocaleDateString(undefined,{weekday:'short',month:'short',day:'numeric'})}</T><T style={{fontSize:17,fontFamily:fonts.semibold}}>Today’s activities</T></View>
 <View style={{flexDirection:'row',gap:24}}><View style={{flex:1,gap:2}}><T style={{fontSize:25,fontFamily:fonts.semibold}}>{shortDuration(totalToday)}</T><T style={{fontSize:12,color:'#B4B0A8'}}>Time logged</T></View><View style={{flex:1,gap:2}}><T style={{fontSize:25,fontFamily:fonts.semibold}}>{todayEntries.length}</T><T style={{fontSize:12,color:'#B4B0A8'}}>Activities</T></View></View>
 <View style={{flexDirection:'row',height:6,overflow:'hidden',backgroundColor:colors.field}}>{distribution.map(c=><View key={c.name} style={{flex:c.duration/Math.max(1,elapsedToday),backgroundColor:c.color,borderRightWidth:distribution.length>1?1:0,borderColor:colors.bg}}/>)}</View>
 {!!todayEntries.length&&<View style={{backgroundColor:colors.surface,borderRadius:10,overflow:'hidden'}}>{todayEntries.map((entry,i)=>{const details=state.details[entry.id]??defaultDetails();return <Pressable key={entry.id} accessibilityRole="button" accessibilityLabel={`Edit ${entry.title}`} onPress={()=>setSheet({kind:'edit',id:entry.id})} style={{minHeight:69,padding:15,flexDirection:'row',gap:15,alignItems:'center',borderTopWidth:i?1:0,borderColor:colors.line}}><View style={{width:4,height:40,borderRadius:2,backgroundColor:categories.find(c=>c.name===details.category)?.color??colors.muted}}/><View style={{flex:1,gap:5}}><T style={{fontSize:15}}>{entry.title}</T><T style={{fontSize:12,color:colors.muted}}>{details.category} · {new Date(entry.createdAt).toLocaleTimeString(undefined,{hour:'numeric',minute:'2-digit'})}</T></View><T style={{fontSize:15,color:'#AAAAAA'}}>{shortDuration(elapsedMilliseconds(entry,entry.savedAt))}</T></Pressable>;})}</View>}
 <View><T style={{fontSize:15}}>Forgot to track something?</T><Pressable accessibilityRole="button" accessibilityLabel="Add past activity" onPress={()=>setSheet({kind:'manual'})} style={{minHeight:44,justifyContent:'center'}}><T style={{fontSize:14,color:colors.orange}}>Add past activity</T></Pressable></View>
 </View>
</View></>:tab==='Activities'?<ActivitiesPage state={state} today={today} query={query} onQueryChange={setQuery} onEdit={id=>setSheet({kind:'edit',id})} onExport={()=>act(()=>exportCSV(csvExport(state)))} onOptions={()=>setSheet({kind:'options'})} onAdd={()=>setSheet({kind:'manual'})} busy={busy} error={error}/>:<Reports state={state} now={now} onEdit={id=>setSheet({kind:'edit',id})}/>}
 </ScrollView>
 <View accessibilityRole="tablist" style={{flexDirection:'row',backgroundColor:'#211F1C',borderTopWidth:1,borderColor:colors.line,paddingBottom:Math.max(insets.bottom,12)}}>{(['Track','Activities','Summary'] as Tab[]).map((name,i)=><Pressable accessibilityRole="tab" accessibilityState={{selected:tab===name}} accessibilityLabel={name} key={name} onPress={()=>{setTab(name);setError('');}} style={{flex:1,minHeight:60,alignItems:'center',justifyContent:'center',gap:8}}>{tab===name&&<View style={{position:'absolute',top:0,width:36,height:2,backgroundColor:colors.orange,borderRadius:1}}/>}<Art name={(['track','activities','summary'] as const)[i]} tintColor={tab===name?colors.orange:colors.muted}/><T style={{fontSize:13,color:tab===name?colors.orange:colors.muted,fontFamily:tab===name?fonts.semibold:fonts.regular}}>{name}</T></Pressable>)}</View>
 <Sheet visible={sheet!==null} onClose={closeSheet} compact={sheet?.kind==='options'||sheet?.kind==='reminder'||sheet?.kind==='pick'}>
 {sheet?.kind==='options'&&<><T style={styles.title}>Settings</T><T style={{lineHeight:24,color:colors.muted}}>Your data stays in this browser on this device. Export a copy before clearing browser storage.</T><Button secondary title={state.reminder?'25-minute reminder on':'Remind me after 25 minutes'} disabled={busy} onPress={()=>act(()=>commit(s=>({...s,reminder:!s.reminder})))}/><Button secondary title="Add past activity" onPress={()=>setSheet({kind:'manual'})}/><Button title="Manage activities" onPress={()=>setSheet({kind:'library'})}/><Button secondary title="Export activities CSV" onPress={()=>act(()=>exportCSV(csvExport(state)))}/><T style={styles.muted}>Browser reminders appear in-app. Keep this page open; no background notification is promised.</T><ErrorText message={error}/></>}
 {sheet?.kind==='pick'&&<><View style={styles.row}><T style={styles.title}>Start activity</T><Button secondary title="Manage" onPress={()=>setSheet({kind:'library'})}/></View><View style={{flexDirection:'row',gap:8}}>{(['Recent','Frequent','All'] as const).map(p=><Pressable key={p} accessibilityRole="button" accessibilityState={{selected:p===picker}} onPress={()=>setPicker(p)} style={[styles.chip,p===picker&&styles.chipSelected]}><T style={{fontSize:14}}>{p}</T></Pressable>)}</View>{(picker==='All'?ordered:ordered.slice(0,6)).map(a=><Pressable key={a.id} accessibilityRole="button" accessibilityLabel={`Start ${a.name}`} disabled={busy||!!active} onPress={()=>act(()=>start(a))} style={{minHeight:50,flexDirection:'row',alignItems:'center',gap:12}}><View style={{width:9,height:9,borderRadius:5,backgroundColor:categories.find(c=>c.name===a.category)?.color}}/><T style={{flex:1}}>{a.name}</T><T style={{color:colors.orange}}>Start</T></Pressable>)}{!ordered.length&&<Button title="Create an activity" onPress={()=>setSheet({kind:'library'})}/>}<ErrorText message={error}/></>}
 {sheet?.kind==='library'&&<Library state={state} commit={commit}/>}
 {(sheet?.kind==='manual'||(sheet?.kind==='edit'&&editing))&&<ActivityForm key={`${sheet.kind}-${sheet.id??''}`} mode={sheet.kind} canEditTime={!editing||editing.segments.length===1} duration={editing?elapsedMilliseconds(editing,now):0} initial={editing?{title:editing.title,details:state.details[editing.id],start:new Date(editing.segments[0]?.start??editing.createdAt),end:new Date(editing.segments.at(-1)?.end??editing.savedAt)}:undefined} onSave={saveActivity} onDelete={async()=>{await commit(s=>deleteActivity(s,sheet.id!));setSheet(null);}}/>}
 {sheet?.kind==='feel'&&<><T style={{fontSize:13,color:colors.orange}}>ACTIVITY SAVED</T><T style={styles.title}>How did it feel?</T><T style={{color:colors.muted,lineHeight:23}}>Choose any rating, or skip all three. Your time is already saved.</T><Button secondary title="Skip for now" disabled={busy} onPress={()=>setSheet(null)}/><Feelings value={ratings} onChange={setRatings}/><ErrorText message={error}/><Button title="Save reflection" disabled={busy} onPress={()=>act(async()=>{const id=sheet.id!;await commit(s=>{const e=s.timer.entries.find(e=>e.id===id)!;return updateDetails(s,id,e.title,{...s.details[id],feelings:ratings});});setSheet(null);})}/></>}
 {sheet?.kind==='reminder'&&<><T style={styles.title}>A moment to check in</T><T>You’ve spent {shortDuration(duration)} on {active?.title}. What would you like to do?</T><Button title="Continue tracking" onPress={()=>{nextReminder.current=duration+25*60000;setSheet(null);}}/><Button secondary title="Pause timer" disabled={busy} onPress={()=>act(async()=>{await commit(s=>({...s,timer:pauseTimer(s.timer,Date.now())}));nextReminder.current=duration+25*60000;setSheet(null);})}/><Button secondary title="Stop and save" disabled={busy} onPress={()=>act(stop)}/><ErrorText message={error}/></>}
 </Sheet></View></View>;
}
