import React from 'react';
import {View,Pressable} from 'react-native';
import type {Feelings as Scores} from '../core/activities';
import {T,styles,colors} from './components';
export const blankFeelings=():Scores=>({satisfaction:null,energy:null,engagement:null});
export default function Feelings({value,onChange}:{value:Scores;onChange:(v:Scores)=>void}){
 return <View style={{gap:26}}>{(['satisfaction','energy','engagement'] as const).map(key=><View key={key} style={{gap:10}}><T style={styles.label}>{key[0].toUpperCase()+key.slice(1)}</T><T style={styles.muted}>{key==='satisfaction'?'How satisfied did you feel?':key==='energy'?'How energized did you feel?':'How absorbed were you?'}</T><View style={{flexDirection:'row',gap:8}}>{[1,2,3,4,5].map(n=><Pressable key={n} accessibilityRole="button" accessibilityLabel={`${key} ${n}`} accessibilityState={{selected:value[key]===n}} onPress={()=>onChange({...value,[key]:value[key]===n?null:n})} style={[styles.chip,{flex:1,paddingHorizontal:0},value[key]===n&&styles.chipSelected]}><T>{n}</T></Pressable>)}</View><View style={styles.row}><T style={styles.muted}>1 · {key==='energy'?'Drained':key==='engagement'?'Disengaged':'Unsatisfied'}</T><T style={styles.muted}>5 · {key==='energy'?'Energized':key==='engagement'?'Absorbed':'Satisfied'}</T></View><T style={{color:colors.muted,fontSize:13}}>{value[key]===null?'Skipped':`${value[key]} of 5 · tap again to clear`}</T></View>)}</View>;
}
