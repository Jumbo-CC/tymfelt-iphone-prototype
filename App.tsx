import React,{useEffect,useRef,useState} from 'react';
import {View,ScrollView,Pressable,AppState as NativeAppState,Platform,ActivityIndicator} from 'react-native';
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
import type {LibraryScreen} from './src/ui/Library';
import SwipeActivityRow from './src/ui/SwipeActivityRow';
import DeleteActivityConfirmation from './src/ui/DeleteActivityConfirmation';
import Reports from './src/ui/Reports';
import DaySky from './src/ui/DaySky';
import {MINUTE} from './src/core/daySky';
import Feelings,{blankFeelings} from './src/ui/Feelings';
import {exportCSV} from './src/platform/export';
type Tab='Track'|'Activities'|'Summary';
type OpenSheet =
 | {kind:'manual'|'edit'|'feel'|'tracked';id?:string}
 | {kind:'options'|'reminder'|'pick'}
 | {kind:'delete-entry';id:string}
 | {kind:'library';screen:LibraryScreen}
 | null;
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
 
 const [swipedToday,setSwipedToday]=useState<string|null>(null);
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
 const savedToday=summarize(state,today,now);const totalToday=savedToday.total,elapsedToday=coverage.elapsed;
 const todayEntries=[...savedToday.entries].sort((a,b)=>a.createdAt-b.createdAt);
 const starsTotal=Math.round((dayEnd-dayStart)/MINUTE),starsLit=Math.min(starsTotal,Math.floor(elapsedToday/MINUTE));
 const distribution=[...coverage.byCategory.filter(c=>c.duration>0).sort((a,b)=>b.duration-a.duration),{name:'Untracked',color:'#E8DFCB',duration:coverage.untracked}].filter(c=>c.duration>0);
 const editing=sheet?.kind==='edit'||sheet?.kind==='tracked'?state.timer.entries.find(e=>e.id===sheet.id):undefined;
 const deleting=sheet?.kind==='delete-entry'?state.timer.entries.find(e=>e.id===sheet.id):undefined;
 const contentKey=sheet?.kind==='library'?'library-'+sheet.screen.kind+('id' in sheet.screen?'-'+sheet.screen.id:''):sheet?.kind;
 const liveLibrary=state.catalog.filter(a=>!a.archived);
 const ordered=[...liveLibrary].sort((a,b)=>{const ea=state.timer.entries.filter(e=>e.projectId===a.id),eb=state.timer.entries.filter(e=>e.projectId===b.id);return picker==='Frequent'?eb.length-ea.length:picker==='Recent'?Math.max(0,...eb.map(e=>e.createdAt))-Math.max(0,...ea.map(e=>e.createdAt)):a.name.localeCompare(b.name);});
 async function start(a:Activity){await commit(s=>({...s,timer:startTimer(s.timer,uid(),a.name,Date.now(),a.id)}));nextReminder.current=25*60000;setSheet(null);}
 async function startNow(){await commit(s=>({...s,timer:startTimer(s.timer,uid(),'Unknown',Date.now())}));nextReminder.current=25*60000;setSheet(null);}
 async function stop(){const id=active!.id;await commit(s=>{const a=s.catalog.find(a=>a.id===s.timer.active?.projectId);return saveTracked(s,s.timer.active!.title,{...defaultDetails(),category:a?.category??'Other'},Date.now());});setSheet({kind:'tracked',id});}
 async function saveActivity(value:FormValue){const existing=sheet?.kind==='edit'||sheet?.kind==='tracked';const id=sheet?.kind==='edit'||sheet?.kind==='tracked'?sheet.id!:uid();await commit(s=>existing?editEntry(s,id,value.title,value.details,+value.start,+value.end,Date.now()):linkActivity(saveManual(s,id,value.title,value.details,+value.start,+value.end,Date.now()),id));setSheet(null);}
 function openLibrary(){setSheet({kind:'library',screen:{kind:'list'}});}
 function navigateLibrary(screen:LibraryScreen){setSheet(current=>current?.kind==='library'?{kind:'library',screen}:current);}
 function openEntry(kind:'edit'|'delete-entry',id:string){setSwipedToday(null);setSheet({kind,id});}
 async function removeEntry(id:string){
   await commit(s=>deleteActivity(s,id));
   setSheet(current=>current&&'id' in current&&current.id===id?null:current);
 }
 function closeSheet(){if(sheet?.kind==='reminder')nextReminder.current=duration+25*60000;setSheet(null);setError('');}
 if(!ready)return <View style={{flex:1,backgroundColor:colors.bg,padding:32,justifyContent:'center',gap:20}}>{loadError?<><T style={styles.title}>Your data is preserved</T><ErrorText message={loadError}/><Button title="Try again" onPress={load}/></>:<ActivityIndicator color={colors.orange}/>}</View>;
 return <View style={{flex:1,backgroundColor:colors.bg}}><View style={{flex:1,width:'100%',maxWidth:480,alignSelf:'center',paddingTop:Math.max(insets.top,Platform.OS==='web'?16:0)}}>
 <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{paddingHorizontal:24,paddingBottom:12}}>
 {tab==='Track'?<><View style={{height:Platform.OS==='web'?40:Math.max(0,56-insets.top)}}/>
 <View>
 <View style={{gap:5,marginBottom:19}}>
  <T style={{fontSize:14,lineHeight:17,letterSpacing:.7,color:colors.muted}}>A DAY IN STARS</T>
  <T accessibilityRole="header" style={{fontSize:20,lineHeight:24,fontFamily:fonts.bold,color:colors.text}}>{today.toLocaleDateString(undefined,{weekday:'long',month:'short',day:'numeric'}).toUpperCase()}</T>
  <T style={{fontSize:11,lineHeight:13,letterSpacing:.22,color:colors.muted}}>One star lights up with every passing minute</T>
 </View>
 <View style={{marginHorizontal:-24}}><DaySky state={state} day={today} now={now} onStart={!active&&!busy?()=>act(startNow):undefined}>
  {active?<View style={{alignItems:'center',width:'100%',gap:5}}>
    <ElapsedTimer timer={active} compact/>
    <T style={{fontSize:13,color:'#8ACBFA',textAlign:'center',letterSpacing:1.88}}>{active.runningSince===null?'PAUSED':'IN PROGRESS'}</T>
  </View>:<View pointerEvents="none" style={{minHeight:64,width:'100%',alignItems:'center',justifyContent:'center',gap:6}}>
    <ElapsedTimer timer={null} compact/><T style={{fontSize:13,letterSpacing:1.88,color:colors.orange,textAlign:'center'}}>START NOW</T>
  </View>}
 </DaySky></View>
 {active?<View style={{alignItems:'center',marginTop:16}}>
 <View style={{flexDirection:'row',gap:22,justifyContent:'center'}}>
 <Pressable accessibilityRole="button" accessibilityLabel={active.runningSince===null?'Resume':'Pause'} disabled={busy} onPress={()=>act(()=>commit(s=>({...s,timer:s.timer.active?.runningSince===null?resumeTimer(s.timer,Date.now()):pauseTimer(s.timer,Date.now())})))} style={({pressed})=>({width:62,height:62,borderRadius:31,borderWidth:1,borderColor:colors.line,alignItems:'center',justifyContent:'center',opacity:(pressed||busy)?0.6:1})}><SkyIcon name={active.runningSince===null?'play':'pause'} color={colors.text}/></Pressable>
 <Pressable accessibilityRole="button" accessibilityLabel="Stop" disabled={busy} onPress={()=>act(stop)} style={({pressed})=>({width:62,height:62,borderRadius:31,backgroundColor:colors.text,alignItems:'center',justifyContent:'center',opacity:(pressed||busy)?0.6:1})}><SkyIcon name="stop" color={colors.bg}/></Pressable>
 </View></View>:null}
 <View style={{flexDirection:'row',alignItems:'center',justifyContent:'space-between',minHeight:44,marginTop:19,marginBottom:27,paddingRight:18,gap:12}}>
  <T style={{fontSize:13,lineHeight:16,color:colors.muted,flex:1}}>Remind me to stop/pause after 25min</T>
  <Pressable accessibilityRole="switch" accessibilityLabel="25-minute reminder" aria-checked={state.reminder} accessibilityState={{checked:state.reminder,disabled:busy}} disabled={busy} onPress={()=>act(async()=>{nextReminder.current=duration+25*60000;await commit(s=>({...s,reminder:!s.reminder}));})} style={({pressed})=>({width:48,height:44,justifyContent:'center',opacity:(pressed||busy)?0.65:1})}>
   <View pointerEvents="none" style={{width:48,height:28,borderRadius:14,padding:4,backgroundColor:state.reminder?colors.orange:colors.line,alignItems:state.reminder?'flex-end':'flex-start',justifyContent:'center'}}><View style={{width:20,height:20,borderRadius:10,backgroundColor:'#FFFFFF'}}/></View>
  </Pressable>
 </View>
 <ErrorText message={error}/>
 <View style={{borderTopWidth:1,borderColor:colors.line,paddingTop:20,gap:20}}>
 <View style={{gap:23}}>
  <View style={{gap:5}}>
   <View style={{flexDirection:'row',alignItems:'center',justifyContent:'space-between',gap:8,flexWrap:'wrap'}}><T style={{fontSize:12,lineHeight:15,color:colors.muted}}>{today.toLocaleDateString(undefined,{weekday:'short',month:'short',day:'numeric'})}</T><T accessibilityLabel={`${starsLit} of ${starsTotal} stars lit today`} style={{fontSize:12,lineHeight:15,color:colors.muted,textAlign:'right',fontVariant:['tabular-nums']}}>{starsLit.toLocaleString()} / {starsTotal.toLocaleString()} stars(mins) lit</T></View>
   <T accessibilityRole="header" style={{fontSize:17,lineHeight:21,fontFamily:fonts.semibold,color:'#F5F1E9'}}>Today’s activities</T>
  </View>
  <View style={{flexDirection:'row',justifyContent:'space-between',alignItems:'center',gap:24}}><View style={{gap:2}}><T style={{fontSize:25,lineHeight:30,fontFamily:fonts.semibold,color:'#F5F1E9'}}>{shortDuration(totalToday)}</T><T style={{fontSize:12,lineHeight:15,color:colors.muted}}>Time logged</T></View><View style={{gap:2}}><T style={{fontSize:25,lineHeight:30,fontFamily:fonts.semibold,color:'#F5F1E9'}}>{todayEntries.length}</T><T style={{fontSize:12,lineHeight:15,color:colors.muted}}>Activities</T></View></View>
 </View>
 <View style={{flexDirection:'row',height:6,overflow:'hidden',backgroundColor:colors.field}}>{distribution.map(c=><View key={c.name} style={{flex:c.duration/Math.max(1,elapsedToday),backgroundColor:c.color,borderRightWidth:distribution.length>1?1:0,borderColor:colors.bg}}/>)}</View>
 {!!todayEntries.length&&<View style={{backgroundColor:colors.surface,borderRadius:10,overflow:'hidden'}}>{todayEntries.map((entry,i)=>{const details=state.details[entry.id]??defaultDetails();return <React.Fragment key={entry.id}>{i>0&&<View style={{height:1,marginLeft:28,backgroundColor:colors.line}}/>}<SwipeActivityRow name={entry.title} open={swipedToday===entry.id} onOpenChange={open=>setSwipedToday(current=>open?entry.id:current===entry.id?null:current)} onEdit={()=>openEntry('edit',entry.id)} onDelete={()=>openEntry('delete-entry',entry.id)} style={{minHeight:68,paddingVertical:13,paddingLeft:13,paddingRight:15,flexDirection:'row',gap:14,alignItems:'center'}}><View style={{width:4,height:40,borderRadius:2,backgroundColor:categories.find(c=>c.name===details.category)?.color??colors.muted}}/><View style={{flex:1,minWidth:0,gap:5}}><T numberOfLines={2} style={{fontSize:15,lineHeight:18}}>{entry.title}</T><T style={{fontSize:12,lineHeight:15,color:colors.muted}}>{details.category} · {new Date(entry.createdAt).toLocaleTimeString(undefined,{hour:'numeric',minute:'2-digit'})}</T></View><T style={{fontSize:15,color:'#AAAAAA',textAlign:'right',fontVariant:['tabular-nums'],flexShrink:0}}>{shortDuration(elapsedMilliseconds(entry,entry.savedAt))}</T></SwipeActivityRow></React.Fragment>;})}</View>}
 <View><T style={{fontSize:16,lineHeight:19,color:'#F5F1E9'}}>Forgot to track something?</T><Pressable accessibilityRole="button" accessibilityLabel="Add past activity" onPress={()=>setSheet({kind:'manual'})} style={{minHeight:44,paddingTop:9,justifyContent:'flex-start'}}><T style={{fontSize:14,lineHeight:17,color:colors.orange}}>Add past activity</T></Pressable></View>
 </View>
</View></>:tab==='Activities'?<ActivitiesPage state={state} today={today} query={query} onQueryChange={setQuery} onEdit={id=>openEntry('edit',id)} onDelete={id=>openEntry('delete-entry',id)} onExport={()=>act(()=>exportCSV(csvExport(state)))} onOptions={()=>setSheet({kind:'options'})} onManage={openLibrary} onAdd={()=>setSheet({kind:'manual'})} busy={busy} error={error}/>:<Reports state={state} now={now} onEdit={id=>setSheet({kind:'edit',id})} onExport={()=>act(()=>exportCSV(csvExport(state)))}/>}
 </ScrollView>
 <View accessibilityRole="tablist" style={{flexDirection:'row',backgroundColor:'#211F1C',paddingBottom:Math.max(insets.bottom,12)}}>{(['Track','Activities','Summary'] as Tab[]).map((name,i)=><Pressable accessibilityRole="tab" accessibilityState={{selected:tab===name}} accessibilityLabel={name} key={name} onPress={()=>{setTab(name);setSwipedToday(null);setError('');}} style={{flex:1,minHeight:60,alignItems:'center',justifyContent:'center',gap:8}}>{tab===name&&<View style={{position:'absolute',top:0,width:36,height:3,backgroundColor:colors.orange,borderRadius:2}}/>}<Art name={(['track','activities','summary'] as const)[i]} tintColor={tab===name?colors.orange:colors.muted}/><T style={{fontSize:13,color:tab===name?colors.orange:colors.muted,fontFamily:tab===name?fonts.semibold:fonts.regular}}>{name}</T></Pressable>)}</View>
 <Sheet visible={sheet!==null} onClose={closeSheet} contentKey={contentKey} compact={sheet?.kind==='options'||sheet?.kind==='reminder'||sheet?.kind==='pick'}>
 {sheet?.kind==='options'&&<><T style={styles.title}>Settings</T><T style={{lineHeight:24,color:colors.muted}}>Your data stays in this browser on this device. Export a copy before clearing browser storage.</T><Button secondary title={state.reminder?'25-minute reminder on':'Remind me after 25 minutes'} disabled={busy} onPress={()=>act(()=>commit(s=>({...s,reminder:!s.reminder})))}/><Button secondary title="Add past activity" labelStyle={{fontFamily:fonts.regular}} onPress={()=>setSheet({kind:'manual'})}/><Button title="Manage activities" onPress={openLibrary}/><Button secondary title="Export activities CSV" onPress={()=>act(()=>exportCSV(csvExport(state)))}/><T style={styles.muted}>Browser reminders appear in-app. Keep this page open; no background notification is promised.</T><ErrorText message={error}/></>}
 {sheet?.kind==='pick'&&<><View style={styles.row}><T style={styles.title}>Start activity</T><Button secondary title="Manage" onPress={openLibrary}/></View><View style={{flexDirection:'row',gap:8}}>{(['Recent','Frequent','All'] as const).map(p=><Pressable key={p} accessibilityRole="button" accessibilityState={{selected:p===picker}} onPress={()=>setPicker(p)} style={[styles.chip,p===picker&&styles.chipSelected]}><T style={{fontSize:14}}>{p}</T></Pressable>)}</View>{(picker==='All'?ordered:ordered.slice(0,6)).map(a=><Pressable key={a.id} accessibilityRole="button" accessibilityLabel={`Start ${a.name}`} disabled={busy||!!active} onPress={()=>act(()=>start(a))} style={{minHeight:50,flexDirection:'row',alignItems:'center',gap:12}}><View style={{width:9,height:9,borderRadius:5,backgroundColor:categories.find(c=>c.name===a.category)?.color}}/><T style={{flex:1}}>{a.name}</T><T style={{color:colors.orange}}>Start</T></Pressable>)}{!ordered.length&&<Button title="Create an activity" onPress={openLibrary}/>}<ErrorText message={error}/></>}
 {sheet?.kind==='library'&&<Library state={state} commit={commit} screen={sheet.screen} onNavigate={navigateLibrary}/>}
 {deleting&&<DeleteActivityConfirmation name={deleting.title} description="Its logged time, notes, and ratings will be removed from this device." onCancel={closeSheet} onDelete={()=>removeEntry(deleting.id)}/>}
 {(sheet?.kind==='manual'||((sheet?.kind==='edit'||sheet?.kind==='tracked')&&editing))&&<ActivityForm key={`${sheet.kind}-${sheet.id??''}`} mode={sheet.kind} canEditTime={!editing||editing.segments.length===1} duration={editing?elapsedMilliseconds(editing,now):0} initial={editing?{title:sheet.kind==='tracked'&&editing.title==='Unknown'?'':editing.title,details:state.details[editing.id],start:new Date(editing.segments[0]?.start??editing.createdAt),end:new Date(editing.segments.at(-1)?.end??editing.savedAt)}:undefined} onSave={saveActivity} onDelete={()=>removeEntry(sheet.id!)}/>}
 {sheet?.kind==='feel'&&<><T style={{fontSize:13,color:colors.orange}}>ACTIVITY SAVED</T><T style={styles.title}>How did it feel?</T><T style={{color:colors.muted,lineHeight:23}}>Choose any rating, or skip all three. Your time is already saved.</T><Button secondary title="Skip for now" disabled={busy} onPress={()=>setSheet(null)}/><Feelings value={ratings} onChange={setRatings}/><ErrorText message={error}/><Button title="Save reflection" disabled={busy} onPress={()=>act(async()=>{const id=sheet.id!;await commit(s=>{const e=s.timer.entries.find(e=>e.id===id)!;return updateDetails(s,id,e.title,{...s.details[id],feelings:ratings});});setSheet(null);})}/></>}
 {sheet?.kind==='reminder'&&<><T style={styles.title}>A moment to check in</T><T>You’ve spent {shortDuration(duration)} on {active?.title}. What would you like to do?</T><Button title="Continue tracking" onPress={()=>{nextReminder.current=duration+25*60000;setSheet(null);}}/><Button secondary title="Pause timer" disabled={busy} onPress={()=>act(async()=>{await commit(s=>({...s,timer:pauseTimer(s.timer,Date.now())}));nextReminder.current=duration+25*60000;setSheet(null);})}/><Button secondary title="Stop and save" disabled={busy} onPress={()=>act(stop)}/><ErrorText message={error}/></>}
 </Sheet></View></View>;
}
