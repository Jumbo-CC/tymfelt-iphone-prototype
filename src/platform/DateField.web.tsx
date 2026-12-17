import React from 'react';
import { View } from 'react-native';
import { T, styles, colors } from '../ui/components';
function local(date:Date) { return new Date(date.getTime()-date.getTimezoneOffset()*60000).toISOString().slice(0,16); }
export default function DateField({label,value,onChange}:{label:string;value:Date;onChange:(date:Date)=>void}) {
  const update=(text:string)=>{const date=new Date(text);if(Number.isFinite(date.getTime()))onChange(date);};
  return <View style={{gap:10}}><T style={styles.label}>{label}</T><input aria-label={label} type="datetime-local" value={local(value)} onInput={e=>update(e.currentTarget.value)} onChange={e=>update(e.currentTarget.value)} onBlur={e=>update(e.currentTarget.value)} style={{boxSizing:'border-box',colorScheme:'dark',width:'100%',border:0,borderRadius:12,padding:14,minHeight:48,background:colors.field,color:colors.text,fontFamily:'Inter_400Regular, sans-serif',fontSize:15}} /></View>;
}
