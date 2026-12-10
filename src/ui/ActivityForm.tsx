import React,{forwardRef,useImperativeHandle,useRef,useState} from 'react';
import {View,Pressable} from 'react-native';
import {categories,defaultDetails,shortDuration} from '../core/activities';
import type {Details} from '../core/activities';
import {T,Field,Button,ErrorText,colors,styles} from './components';
import DateField from '../platform/DateField';
import Feelings,{blankFeelings} from './Feelings';
export type FormValue={title:string;details:Details;start:Date;end:Date};
export type ActivityFormHandle={save:()=>Promise<boolean>};
type Props={mode:'tracked'|'manual'|'edit';initial?:Partial<FormValue>;duration?:number;canEditTime?:boolean;onSave:(value:FormValue)=>Promise<void>;onDelete:()=>Promise<void>};
const ActivityForm=forwardRef<ActivityFormHandle,Props>(function ActivityForm({mode,initial,duration=0,canEditTime=true,onSave,onDelete},ref){
 const [name,setName]=useState(initial?.title??'');const [details,setDetails]=useState(initial?.details??defaultDetails());
 const [start,setStart]=useState(initial?.start??new Date(Date.now()-1800000));const [end,setEnd]=useState(initial?.end??new Date());
 const [error,setError]=useState('');const [saving,setSaving]=useState(false);const [confirm,setConfirm]=useState(false);const pending=useRef(false);
 async function save(){if(pending.current)return false;pending.current=true;setSaving(true);setError('');try{await onSave({title:name,details,start,end});return true;}catch(e){setError((e as Error).message);return false;}finally{pending.current=false;setSaving(false);}}
 useImperativeHandle(ref,()=>({save}));
 async function remove(){if(pending.current)return;pending.current=true;setSaving(true);try{await onDelete();}catch(e){setError((e as Error).message);}finally{pending.current=false;setSaving(false);}}
 if(confirm)return <><T style={styles.title}>Delete activity?</T><T>Its time and ratings will be removed from this device.</T><Button title="Keep activity" onPress={()=>setConfirm(false)}/><Button secondary danger title="Confirm delete" disabled={saving} onPress={remove}/><ErrorText message={error}/></>;
 return <><T style={styles.title}>{mode==='manual'?'Log my time manually':'Edit activity'}</T><Field label="What did you do?" value={name} onChangeText={setName} placeholder="Activity name" maxLength={120}/><View style={{gap:10}}><T style={styles.label}>Category</T><View style={{flexDirection:'row',flexWrap:'wrap',gap:8}}>{categories.map(c=><Pressable key={c.name} accessibilityRole="button" accessibilityState={{selected:details.category===c.name}} onPress={()=>setDetails({...details,category:c.name})} style={[styles.chip,details.category===c.name&&styles.chipSelected]}><T style={{fontSize:14,color:c.color}}>{c.name==='Daily living'?'🪥 ':''}{c.name}</T></Pressable>)}</View></View>
 {canEditTime?<><DateField label="Start date & time" value={start} onChange={setStart}/><DateField label="End date & time" value={end} onChange={setEnd}/></>:<T style={styles.muted}>Paused sessions keep their original time segments. Recorded: {shortDuration(duration)}.</T>}
 <Field label="Notes" value={details.notes} onChangeText={notes=>setDetails({...details,notes})} multiline maxLength={5000} placeholder="Anything you’d like to remember"/>
 {mode==='edit'&&<><T style={styles.label}>Optional reflection</T><Feelings value={details.feelings??blankFeelings()} onChange={feelings=>setDetails({...details,feelings})}/></>}
 <ErrorText message={error}/><Button title={saving?'Saving…':'Save activity'} disabled={saving} onPress={save}/>{mode==='edit'&&<Button secondary danger title="Delete activity" disabled={saving} onPress={()=>setConfirm(true)}/>}
 <T style={styles.muted}>{mode==='manual'?'Save first. Reflection comes next, if you feel like it.':'Save or close to keep your edits.'}</T></>;
});export default ActivityForm;
