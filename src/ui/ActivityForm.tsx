import React,{forwardRef,useImperativeHandle,useRef,useState} from 'react';
import {View,Pressable,useWindowDimensions} from 'react-native';
import {categories,defaultDetails,shortDuration} from '../core/activities';
import type {Details} from '../core/activities';
import {T,Field,Button,ErrorText,colors,fonts,styles} from './components';
import DateField from '../platform/DateField';
import {formatDuration} from '../core/timer';
import Feelings,{blankFeelings} from './Feelings';
import ActivityTags,{addActivityTag} from './ActivityTags';
import DeleteActivityConfirmation from './DeleteActivityConfirmation';
export type FormValue={title:string;details:Details;start:Date;end:Date};
export type ActivityFormHandle={save:()=>Promise<boolean>};
type Props={mode:'tracked'|'manual'|'edit';initial?:Partial<FormValue>;duration?:number;canEditTime?:boolean;onSave:(value:FormValue)=>Promise<void>;onDelete:()=>Promise<void>};
const ActivityForm=forwardRef<ActivityFormHandle,Props>(function ActivityForm({mode,initial,duration=0,canEditTime=true,onSave,onDelete},ref){
 const {width}=useWindowDimensions();
 const [name,setName]=useState(initial?.title??'');const [details,setDetails]=useState(initial?.details??defaultDetails());
 const [tagDraft,setTagDraft]=useState('');
 const [start,setStart]=useState(initial?.start??new Date(Date.now()-1800000));const [end,setEnd]=useState(initial?.end??new Date());
 const [error,setError]=useState('');const [saving,setSaving]=useState(false);const [confirm,setConfirm]=useState(false);const pending=useRef(false);
 async function save(){
  if(pending.current)return false;
  pending.current=true;
  setSaving(true);
  setError('');
  try{
   const tags=addActivityTag(details.tags,tagDraft);
   await onSave({title:name,details:{...details,tags},start,end});
   return true;
  }catch(e){setError((e as Error).message);return false;}
  finally{pending.current=false;setSaving(false);}
 }
 useImperativeHandle(ref,()=>({save}));
 if(confirm)return <DeleteActivityConfirmation name={initial?.title || 'Unknown'} description="Its logged time, notes, and ratings will be removed from this device." onCancel={()=>setConfirm(false)} onDelete={onDelete}/>;
 return <>{mode==='manual'?<T style={[styles.title,{fontSize:27}]}>Log my time manually</T>:<View style={{alignItems:'center',gap:8}}>{mode==='edit'&&<T accessibilityRole="header" style={{fontSize:17,color:colors.muted}}>Edit activity</T>}<T style={{fontSize:Math.min(58,(width-48)/5.2),fontFamily:fonts.medium,fontVariant:['tabular-nums']}}>{formatDuration(duration)}</T><T style={{fontSize:10,color:'#B4B0A8'}}>TIME LOGGED</T></View>}<Field label="What did you do?" value={name} onChangeText={setName} placeholder="Activity name" maxLength={120}/><View style={{gap:10}}><T style={styles.label}>Category</T><View style={{flexDirection:'row',flexWrap:'wrap',gap:8}}>{categories.map(c=><Pressable key={c.name} accessibilityRole="button" accessibilityState={{selected:details.category===c.name}} onPress={()=>setDetails({...details,category:c.name})} style={[styles.chip,{backgroundColor:'#302E2B'},details.category===c.name&&{backgroundColor:'#412D0E',borderColor:colors.orange}]}><View style={{flexDirection:'row',alignItems:'center',gap:6}}><T style={{fontSize:13,color:details.category===c.name?colors.text:'#B4B0A8'}}>{c.name}</T></View></Pressable>)}</View></View>
 {mode==='tracked'?null:canEditTime?<><DateField label="Start date & time" value={start} onChange={setStart}/><DateField label="End date & time" value={end} onChange={setEnd}/>{mode==='manual'&&<View style={styles.row}><T style={styles.muted}>Duration</T><T>{shortDuration(Math.max(0,+end-+start))}</T></View>}</>:<T style={styles.muted}>Paused sessions keep their original time segments. Recorded: {shortDuration(duration)}.</T>}
 <Field label="Notes" value={details.notes} onChangeText={notes=>setDetails({...details,notes})} multiline maxLength={5000} placeholder="Anything you’d like to remember"/>
 <ActivityTags value={details.tags} draft={tagDraft} onChange={tags=>setDetails(previous=>({...previous,tags}))} onDraftChange={setTagDraft}/>
 <Feelings value={details.feelings??blankFeelings()} onChange={feelings=>setDetails(previous=>({...previous,feelings}))}/>
 <View style={{gap:8}}><ErrorText message={error}/><Button title={saving?'Saving…':'Save activity'} disabled={saving} onPress={save}/>{mode!=='manual'&&<Button secondary danger title="Delete activity" disabled={saving} onPress={()=>setConfirm(true)}/>}</View>
 {mode==='tracked'&&<T style={styles.muted}>Time is already recorded. You can add details later.</T>}</>;
});export default ActivityForm;
