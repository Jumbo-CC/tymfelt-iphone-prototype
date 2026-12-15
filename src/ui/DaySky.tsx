import React,{useMemo,useState} from 'react';
import {View,Pressable} from 'react-native';
import {Image} from 'expo-image';
import {categories,dateKey} from '../core/activities';
import type {AppState} from '../core/activities';
import {daySky,MINUTE} from '../core/daySky';
import type {Star} from '../core/daySky';
import {T,colors,fonts,styles} from './components';

const palette:Record<string,string>=Object.fromEntries([...categories.map(c=>[c.name,c.color]),['untracked','#E8DFCB']]);
const rand=(i:number)=>{const x=Math.sin(i*127.1+311.7)*43758.5453123;return x-Math.floor(x);};
const fixed=(x:number)=>x.toFixed(2);
const time=(n:number)=>String(Math.floor(n/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0');

function skySVG(stars:Star[],elapsed:number,focus:Star|null){
  const circles=stars.map((category,i)=>{
    if(category==='future')return '';
    const r=70+Math.sqrt(rand(i+90))*105;
    const a=(i+.5)/stars.length*Math.PI*2-Math.PI/2+.27*Math.sin(r/27)+.12*Math.sin(r/14);
    const size=.32+1.15*Math.pow(rand(i+41),3);
    const opacity=(.45+.55*rand(i+13))*(focus===null||focus===category?1:.10);
    const x=fixed(200+Math.cos(a)*r),y=fixed(200+Math.sin(a)*r);
    return '<circle cx="'+x+'" cy="'+y+'" r="'+fixed(size)+'" fill="'+palette[category]+'" opacity="'+fixed(opacity)+'"/>';
  }).join('');
  const rings=elapsed===0?'':[57,66,98,132,165,181].map(r=>'<circle cx="200" cy="200" r="'+r+'" fill="none" stroke="#B4B4B8" stroke-opacity=".12" stroke-width=".45"/>').join('');
  const ticks=elapsed===0?'':Array.from({length:96},(_,i)=>{const a=i*Math.PI/48,r=i%4===0?177:180;return '<path d="M'+fixed(200+Math.cos(a)*r)+' '+fixed(200+Math.sin(a)*r)+'L'+fixed(200+Math.cos(a)*184)+' '+fixed(200+Math.sin(a)*184)+'" stroke="#B4B4B8" stroke-opacity=".16" stroke-width=".5"/>';}).join('');
  return '<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400" viewBox="0 0 400 400"><rect width="400" height="400" fill="#08090b"/>'+rings+ticks+circles+'</svg>';
}

export default function DaySky({state,day,now,compact=false,children}:{state:AppState;day:Date;now:number;compact?:boolean;children?:React.ReactNode}){
  const [focus,setFocus]=useState<Star|null>(null);
  const key=dateKey(day),minute=Math.floor(now/MINUTE);
  // Snap to whole minutes; the existing app clock catches up when foregrounded.
  const sky=useMemo(()=>daySky(state,day,minute*MINUTE),[state,key,minute]);
  const counts=useMemo(()=>{const m=new Map<Star,number>();for(const s of sky.stars)if(s!=='future')m.set(s,(m.get(s)??0)+1);return m;},[sky]);
  const selected=!compact&&focus!==null&&counts.has(focus)?focus:null;
  const uri=useMemo(()=>'data:image/svg+xml;utf8,'+encodeURIComponent(skySVG(sky.stars,sky.elapsed,selected)),[sky,selected]);
  const tracked=sky.elapsed-(counts.get('untracked')??0);
  const live=key===dateKey(new Date(now));
  const legend:Star[]=[...categories.map(c=>c.name),'untracked'];
  return <View style={{marginVertical:compact?0:18,gap:compact?6:14}}>
    {!compact&&<View style={{gap:5}}><T style={{fontSize:12,letterSpacing:2,color:colors.muted}}>A DAY IN STARS</T><T style={{fontSize:24,fontFamily:fonts.semibold}}>Your daily sky</T><T style={styles.muted}>{live?'One star lights up with every passing minute.':'A constellation of the time you lived.'}</T></View>}
    <View style={{backgroundColor:'#08090b',borderRadius:compact?999:18,overflow:'hidden',position:'relative',width:'100%',maxWidth:compact?340:undefined,alignSelf:'center'}}>
      <Image source={{uri}} style={{width:'100%',aspectRatio:1}} contentFit="contain" accessible={false}/>
      <View pointerEvents={compact?"box-none":"none"} style={{position:'absolute',top:0,left:0,right:0,bottom:0,alignItems:'center',justifyContent:'center',gap:5}}>
        {compact?<View pointerEvents="box-none" style={{width:'43%',alignItems:'center',justifyContent:'center'}}>{children}</View>:<><T style={{fontSize:28,fontFamily:fonts.timer,color:colors.text,fontVariant:['tabular-nums']}}>{time(selected===null?sky.elapsed:counts.get(selected)??0)}</T>
        <T style={{fontSize:10,color:'#A1A1A6',letterSpacing:1,textAlign:'center',maxWidth:'32%'}}>{selected===null?'TIME PASSED':selected==='untracked'?'UNTRACKED':selected.toUpperCase()}</T></>}
      </View>
    </View>
    {compact?<T style={{...styles.muted,textAlign:'center'}}>{sky.elapsed.toLocaleString()} / {sky.total.toLocaleString()} minutes · One star per minute</T>:<><View style={styles.row}><T style={styles.muted}>{sky.elapsed.toLocaleString()} / {sky.total.toLocaleString()} stars lit</T><T style={styles.muted}>{tracked.toLocaleString()} tracked</T></View>
    <View style={{flexDirection:'row',flexWrap:'wrap',gap:6}}>
      {legend.filter(c=>counts.has(c)).map(c=><Pressable key={c} accessibilityRole="button" accessibilityState={{selected:selected===c}} accessibilityLabel={(c==='untracked'?'Untracked':c)+', '+counts.get(c)+' minutes. '+(selected===c?'Show all stars':'Isolate stars')} onPress={()=>setFocus(selected===c?null:c)} style={{minHeight:44,flexDirection:'row',alignItems:'center',gap:7,paddingHorizontal:10,borderRadius:10,borderWidth:1,borderColor:selected===c?palette[c]:colors.line}}><View style={{width:8,height:8,borderRadius:4,backgroundColor:palette[c]}}/><T style={{fontSize:12}}>{c==='untracked'?'Untracked':c}</T></Pressable>)}
    </View>
    <T style={styles.muted}>Untracked time still shines. Each star uses the largest share of its minute; future minutes stay dark.</T></>}
  </View>;
}
