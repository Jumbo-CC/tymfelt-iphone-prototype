import React,{useMemo,useState} from 'react';
import {View,Pressable} from 'react-native';
import {Image} from 'expo-image';
import {categories,dateKey,dayBounds,elapsedCoverage,shortDuration} from '../core/activities';
import type {AppState} from '../core/activities';
import {daySky,MINUTE} from '../core/daySky';
import type {Star} from '../core/daySky';
import {T,colors,fonts,styles} from './components';

const palette:Record<string,string>=Object.fromEntries([...categories.map(c=>[c.name,c.color]),['untracked','#E8DFCB']]);
const rand=(i:number)=>{const x=Math.sin(i*127.1+311.7)*43758.5453123;return x-Math.floor(x);};
const fixed=(x:number)=>x.toFixed(2);
const time=(n:number)=>String(Math.floor(n/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0');

function skySVG(stars:Star[],elapsed:number,focus:Star|null,compact:boolean){
  const circles=stars.map((category,i)=>{
    if(category==='future')return '';
    const r=96+Math.sqrt(rand(i+90))*86;
    const a=(i+.5)/stars.length*Math.PI*2-Math.PI/2+.27*Math.sin(r/27)+.12*Math.sin(r/14);
    const size=.35+1.55*Math.pow(rand(i+41),3);
    const opacity=(.45+.55*rand(i+13))*(focus===null||focus===category?1:.10);
    const x=fixed(200+Math.cos(a)*r),y=fixed(200+Math.sin(a)*r);
    return '<circle cx="'+x+'" cy="'+y+'" r="'+fixed(size)+'" fill="'+palette[category]+'" opacity="'+fixed(opacity)+'"/>';
  }).join('');
  const rings=elapsed===0?'':(compact?[98,135,169,188]:[85,98,135,169,188]).map(r=>'<circle cx="200" cy="200" r="'+r+'" fill="none" stroke="#B4B4B8" stroke-opacity=".10" stroke-width=".6"/>').join('');
  
  return '<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400" viewBox="0 0 400 400"><rect width="400" height="400" fill="#121110"/>'+rings+circles+'</svg>';
}

export default function DaySky({state,day,now,compact=false,summary=false,children,onStart}:{state:AppState;day:Date;now:number;compact?:boolean;summary?:boolean;children?:React.ReactNode;onStart?:()=>void}){
  const [focus,setFocus]=useState<Star|null>(null);
  const key=dateKey(day),minute=Math.floor(now/MINUTE);
  // Snap to whole minutes; the existing app clock catches up when foregrounded.
  const sky=useMemo(()=>daySky(state,day,minute*MINUTE),[state,key,minute]);
  const counts=useMemo(()=>{const m=new Map<Star,number>();for(const s of sky.stars)if(s!=='future')m.set(s,(m.get(s)??0)+1);return m;},[sky]);
  const selected=!compact&&focus!==null&&counts.has(focus)?focus:null;
  const uri=useMemo(()=>'data:image/svg+xml;utf8,'+encodeURIComponent(skySVG(sky.stars,sky.elapsed,selected,compact||summary)),[sky,selected,compact,summary]);
  const tracked=sky.elapsed-(counts.get('untracked')??0);
  const live=key===dateKey(new Date(now));
  const legend:Star[]=[...categories.map(c=>c.name),'untracked'];
  const summaryLegend:Star[]=['Daily living','Health & fitness','Leisure','Relationships','Productive','Rest & sleep',...(['Spirituality','Other'] as const).filter(c=>counts.has(c))];
  const summaryName=(c:Star)=>c==='Productive'?'Productivity':c==='Relationships'?'Relationship':c;
  const [from,to]=dayBounds(day);
  const exactTracked=summary?elapsedCoverage(state,from,to,now).total:0;
  return <View style={{marginVertical:compact||summary?0:18,gap:compact?6:summary?10:14}}>
    {!compact&&!summary&&<View style={{gap:5}}><T style={{fontSize:12,letterSpacing:2,color:colors.muted}}>A DAY IN STARS</T><T style={{fontSize:24,fontFamily:fonts.semibold}}>Your daily sky</T><T style={styles.muted}>{live?'One star lights up with every passing minute.':'A constellation of the time you lived.'}</T></View>}
    <View style={{backgroundColor:colors.bg,borderRadius:compact?999:18,overflow:'hidden',position:'relative',width:'100%',maxWidth:compact||summary?400:undefined,alignSelf:'center'}}>
      <View pointerEvents="none"><Image source={{uri}} style={{width:'100%',aspectRatio:1}} contentFit="contain" accessible={false}/></View>
      <View pointerEvents="none" style={{position:'absolute',top:0,left:0,right:0,bottom:0,alignItems:'center',justifyContent:'center',gap:5}}>
        {summary?<><T accessibilityRole="header" style={{fontSize:20,fontFamily:fonts.medium,textAlign:'center',maxWidth:'56%'}}>{selected===null?'Your day in stars':selected==='untracked'?'Untracked':selected}</T><T style={{fontSize:13,letterSpacing:2,color:'#8BB5F5',textAlign:'center',maxWidth:'55%'}}>{selected===null?(live?'IN PROGRESS':'COMPLETED'):(counts.get(selected)??0)+' MINUTES'}</T></>:compact?<View pointerEvents="none" style={{width:'58%',alignItems:'center',justifyContent:'center',transform:[{translateY:10}]}}>{children}</View>:<><T style={{fontSize:28,fontFamily:fonts.timer,color:colors.text,fontVariant:['tabular-nums']}}>{time(selected===null?sky.elapsed:counts.get(selected)??0)}</T>
        <T style={{fontSize:10,color:'#A1A1A6',letterSpacing:1,textAlign:'center',maxWidth:'32%'}}>{selected===null?'TIME PASSED':selected==='untracked'?'UNTRACKED':selected.toUpperCase()}</T></>}
      </View>
      {compact&&onStart&&<Pressable accessibilityRole="button" accessibilityLabel="Start activity" onPress={onStart} style={{position:'absolute',top:'30%',bottom:'30%',left:'18%',right:'18%',zIndex:10}}/>}
    </View>
    {summary?<View style={{paddingHorizontal:24,gap:10,marginTop:24}}><View style={styles.row}><Pressable accessibilityRole="button" accessibilityLabel={'Stars lit, '+sky.elapsed+' of '+sky.total+'. '+(counts.get('untracked')??0)+' untracked minutes. '+(selected==='untracked'?'Show all stars':'Isolate untracked stars')} accessibilityState={{selected:selected==='untracked',disabled:!counts.has('untracked')}} disabled={!counts.has('untracked')} onPress={()=>setFocus(selected==='untracked'?null:'untracked')} hitSlop={{top:12,bottom:12,left:3,right:3}}><T style={{fontSize:12,color:selected==='untracked'?palette.untracked:colors.muted}}>{sky.elapsed.toLocaleString()} / {sky.total.toLocaleString()} stars lit</T></Pressable><T style={{fontSize:12,color:colors.muted}}>{exactTracked>=3600000?shortDuration(exactTracked):exactTracked>0&&exactTracked<60000?'<1 min':Math.floor(exactTracked/60000)+' mins'} tracked</T></View><View style={{flexDirection:'row',flexWrap:'wrap',gap:5}}>{summaryLegend.map(c=><Pressable key={c} accessibilityRole="button" accessibilityLabel={summaryName(c)+', '+(counts.get(c)??0)+' minutes. '+(selected===c?'Show all stars':'Isolate stars')} accessibilityState={{selected:selected===c,disabled:!counts.has(c)}} disabled={!counts.has(c)} onPress={()=>setFocus(selected===c?null:c)} hitSlop={4} style={{minHeight:36,flexDirection:'row',alignItems:'center',gap:6,paddingHorizontal:9,borderRadius:10,borderWidth:1,borderColor:selected===c?palette[c]:'transparent',backgroundColor:'#1E1E1E'}}><View style={{width:8,height:8,borderRadius:3,backgroundColor:palette[c]}}/><T style={{fontSize:12}}>{summaryName(c)}</T></Pressable>)}</View><T style={{fontSize:12,color:'#AEAEB6',lineHeight:15}}>Untracked time still shines. Each star uses the largest share of its minute. Future minutes stay dark.</T></View>:compact?null:<><View style={styles.row}><T style={styles.muted}>{sky.elapsed.toLocaleString()} / {sky.total.toLocaleString()} stars lit</T><T style={styles.muted}>{tracked.toLocaleString()} tracked</T></View>
    <View style={{flexDirection:'row',flexWrap:'wrap',gap:6}}>
      {legend.filter(c=>counts.has(c)).map(c=><Pressable key={c} accessibilityRole="button" accessibilityState={{selected:selected===c}} accessibilityLabel={(c==='untracked'?'Untracked':c)+', '+counts.get(c)+' minutes. '+(selected===c?'Show all stars':'Isolate stars')} onPress={()=>setFocus(selected===c?null:c)} style={{minHeight:44,flexDirection:'row',alignItems:'center',gap:7,paddingHorizontal:10,borderRadius:10,borderWidth:1,borderColor:selected===c?palette[c]:colors.line}}><View style={{width:8,height:8,borderRadius:4,backgroundColor:palette[c]}}/><T style={{fontSize:12}}>{c==='untracked'?'Untracked':c}</T></Pressable>)}
    </View>
    <T style={styles.muted}>Untracked time still shines. Each star uses the largest share of its minute; future minutes stay dark.</T></>}
  </View>;
}
