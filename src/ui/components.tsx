import React, { useState } from 'react';
import { useWindowDimensions, Text, View, Pressable, TextInput, StyleSheet, Modal, ScrollView, KeyboardAvoidingView, Platform } from 'react-native';
import type { TextProps, TextInputProps, TextStyle } from 'react-native';
import { Image } from 'expo-image';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { artwork } from './artwork';

export const colors = { bg: '#121110', surface: '#1C1C1E', field: '#38383A', line: '#38383A', text: '#F5F5F7', muted: '#A0A0A8', orange: '#FF9F0A', selected: '#38383A', red: '#FF453A', green: '#4CDB6C' };
export const fonts = { timer: 'Inter_200ExtraLight', regular: 'Inter_400Regular', medium: 'Inter_500Medium', semibold: 'Inter_600SemiBold', bold: 'Inter_700Bold' };
export function T({ style, ...props }: TextProps) { return <Text {...props} style={[styles.text, style]} />; }
export function Button({ title, onPress, secondary = false, danger = false, disabled = false, accessibilityLabel, labelStyle }: { accessibilityLabel?:string; title: string; onPress: () => void; secondary?: boolean; danger?: boolean; disabled?: boolean; labelStyle?: TextStyle }) {
  return <Pressable accessibilityRole="button" accessibilityLabel={accessibilityLabel??title} disabled={disabled} accessibilityState={{ disabled }} onPress={onPress} style={({pressed}) => [styles.button, secondary && { backgroundColor: 'transparent' }, (pressed || disabled) && { opacity: .55 }]}><T style={[{fontFamily: fonts.semibold, color: danger ? colors.red : secondary ? colors.orange : colors.surface, textAlign: 'center'}, labelStyle]}>{title}</T></Pressable>;
}
export function Field({ label, onFocus, onBlur, ...props }: TextInputProps & { label: string }) {
  const [focused, setFocused] = useState(false);
  return <View style={{ gap: 10 }}><T style={styles.label}>{label}</T><TextInput accessibilityLabel={label} placeholderTextColor="#98989F" selectionColor={colors.orange} {...props} onFocus={event=>{setFocused(true);onFocus?.(event);}} onBlur={event=>{setFocused(false);onBlur?.(event);}} style={[styles.input, props.multiline && { height: 88, textAlignVertical: 'top' },props.style,{borderWidth:1,borderColor:'transparent'},Platform.OS==='web'&&{outlineWidth:0,outlineStyle:'solid'},focused&&styles.chipSelected]} /></View>;
}
export function Art({ name, tintColor }: { name: keyof typeof artwork; tintColor?: string }) { const item=artwork[name]; return <Image source={item.source} tintColor={tintColor} style={{width:item.width,height:item.height}} contentFit="contain" accessible={false} />; }
export function TimerButton({ kind, title, onPress, disabled }: {kind: 'idle'|'start'|'pause'|'stop'; title: string; onPress:()=>void; disabled?:boolean}) {
  const layers = kind === 'idle' ? ['idleOuter','ring','idleInner'] : kind === 'start' ? ['startOuter','ring','startInner'] : kind === 'pause' ? ['pauseOuter','pauseRing','pauseInner'] : ['stopOuter','pauseRing','stopInner'];
  return <Pressable onPress={onPress} disabled={disabled} accessibilityRole="button" accessibilityLabel={title} accessibilityState={{disabled:!!disabled}} style={({pressed})=>[{width:86,height:86,alignItems:'center',justifyContent:'center'},pressed&&{opacity:.6}]}>
    {layers.map(name=><View key={name} pointerEvents="none" style={{position:'absolute'}}><Art name={name as keyof typeof artwork}/></View>)}
    <T style={{fontFamily:fonts.bold,fontSize:kind==='stop'?20:16,color:kind==='start'?colors.green:kind==='stop'?colors.red:kind==='idle'?'#666':'#DDD'}}>{title}</T>
  </Pressable>;
}
// A floating status display can leave the regular top inset at zero.
export function useContentInsets() {
  const insets = useSafeAreaInsets({cornerAdaptation:'vertical'});
  const regular = useSafeAreaInsets();
  const {width} = useWindowDimensions();
  // Only the trailing controls need to clear the status display. The centered
  // 480-point content column already provides clearance on wider windows.
  const gutter = Math.max(0,(width-480)/2);
  const trailing = Platform.OS==='ios' && regular.top===0 ? Math.max(0,76-gutter) : 0;
  return {...regular,top:insets.top,trailing};
}
export function Sheet({ visible, onClose, children, compact=false, contentKey }: { visible:boolean; onClose:()=>void; children:React.ReactNode; compact?:boolean; contentKey?:string }) {
  const insets=useContentInsets();
  const {height}=useWindowDimensions();
  return <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose} statusBarTranslucent>
    <KeyboardAvoidingView behavior={Platform.OS==='ios'?'padding':undefined} style={{flex:1,backgroundColor:'#0009',justifyContent:'flex-end'}}>
      <View style={{maxHeight:Math.min(height*.94,height-insets.top),height:compact?undefined:'94%',backgroundColor:'#211F1C',borderTopLeftRadius:28,borderTopRightRadius:28,width:'100%',maxWidth:480,alignSelf:'center',paddingBottom:Math.max(16,insets.bottom)}}>
        <View style={{height:40,alignItems:'center',justifyContent:'center'}}><View style={{width:36,height:4,backgroundColor:colors.line,borderRadius:2}}/><Pressable accessibilityRole="button" accessibilityLabel="Close sheet" onPress={onClose} style={{position:'absolute',right:12+insets.trailing,minHeight:44,minWidth:64,alignItems:'center',justifyContent:'center'}}><T style={{color:colors.muted,fontSize:13}}>Close</T></Pressable></View>
        <ScrollView key={contentKey} keyboardShouldPersistTaps="handled" contentContainerStyle={{paddingHorizontal:24,paddingTop:16,paddingBottom:24,gap:30}}>{children}</ScrollView>
      </View>
    </KeyboardAvoidingView>
  </Modal>;
}
export function ErrorText({ message }: {message:string}) { return message ? <T accessibilityRole="alert" style={{color:colors.red,lineHeight:21}}>{message}</T> : null; }
export const styles=StyleSheet.create({
  text:{fontFamily:fonts.regular,fontSize:16,color:colors.text},
  label:{fontFamily:fonts.semibold,fontSize:14},
  title:{fontFamily:fonts.bold,fontSize:32},
  input:{backgroundColor:'#302E2B',color:colors.text,borderRadius:12,paddingHorizontal:14,paddingVertical:14,minHeight:48,fontFamily:fonts.regular,fontSize:15},
  button:{minHeight:52,borderRadius:14,backgroundColor:colors.orange,alignItems:'center',justifyContent:'center',paddingHorizontal:14,paddingVertical:14},
  row:{flexDirection:'row',alignItems:'center',justifyContent:'space-between'},
  muted:{color:colors.muted,fontSize:12},
  chip:{minHeight:44,borderRadius:12,paddingHorizontal:12,paddingVertical:12,backgroundColor:colors.field,borderWidth:1,borderColor:'transparent',justifyContent:'center',alignItems:'center'},
  chipSelected:{backgroundColor:colors.selected,borderColor:colors.orange},
});
