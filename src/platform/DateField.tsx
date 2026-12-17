import React from 'react';
import { View } from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import { T, styles } from '../ui/components';
export default function DateField({label,value,onChange}:{label:string;value:Date;onChange:(date:Date)=>void}) {
  return <View style={{gap:10}}><T style={styles.label}>{label}</T><DateTimePicker accessibilityLabel={label} value={value} mode="datetime" display="compact" themeVariant="dark" onChange={(_,date)=>{if(date)onChange(date);}} /></View>;
}
