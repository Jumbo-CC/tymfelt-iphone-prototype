import React from 'react';
import { View } from 'react-native';
import Slider from '@react-native-community/slider';
import { T, styles, colors } from '../ui/components';
export type RatingProps={label:string;low:string;high:string;value:number;onChange:(n:number)=>void};
export default function Rating({label,low,high,value,onChange}:RatingProps) {
  return <View style={{gap:10}}><T style={[styles.label,{fontSize:16,lineHeight:24}]}>{label}</T><Slider accessibilityLabel={label} minimumValue={0} maximumValue={100} step={1} value={value} onValueChange={onChange} minimumTrackTintColor={colors.orange} maximumTrackTintColor="#777" thumbTintColor={colors.orange} style={{height:44}}/><View style={styles.row}><T style={{fontSize:11,color:colors.muted}}>{low}</T><T style={{fontSize:11,color:colors.muted}}>{high}</T></View></View>;
}
