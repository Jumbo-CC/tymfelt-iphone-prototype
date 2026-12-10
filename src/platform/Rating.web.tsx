import React from 'react';
import { View } from 'react-native';
import { T, styles, colors } from '../ui/components';
export type RatingProps={label:string;low:string;high:string;value:number;onChange:(n:number)=>void};
export default function Rating({label,low,high,value,onChange}:RatingProps) {
  return <View style={{gap:10}}><T style={[styles.label,{fontSize:16,lineHeight:24}]}>{label}</T><input aria-label={label} type="range" min={0} max={100} value={value} onChange={e=>onChange(Number(e.target.value))} style={{width:'100%',height:34,margin:0,accentColor:colors.orange}}/><View style={styles.row}><T style={{fontSize:11,color:colors.muted}}>{low}</T><T style={{fontSize:11,color:colors.muted}}>{high}</T></View></View>;
}
