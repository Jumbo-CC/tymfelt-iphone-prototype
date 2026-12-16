import React, { useEffect, useState } from 'react';
import { AppState, useWindowDimensions, Platform } from 'react-native';
import { elapsedMilliseconds, formatStopwatch } from '../core/timer';
import type { Timer } from '../core/timer';
import { T, fonts } from './components';

export default function ElapsedTimer({ timer, compact=false }: { timer: Timer | null; compact?:boolean }) {
  const [now, setNow] = useState(Date.now());

  // Refresh only this display; elapsed time always comes from saved timestamps.
  useEffect(() => {
    let interval: ReturnType<typeof setInterval> | undefined;
    const refresh = () => setNow(Date.now());
    const update = (status: string) => {
      clearInterval(interval);
      refresh();
      if ((Platform.OS === 'web' || status === 'active') && timer?.runningSince != null) {
        interval = setInterval(refresh, compact?250:32);
      }
    };
    update(AppState.currentState ?? 'active');
    const listener = AppState.addEventListener('change', update);
    return () => { clearInterval(interval); listener.remove(); };
  }, [timer,compact]);

  const {width}=useWindowDimensions();
  const ms=timer?elapsedMilliseconds(timer,now):0;
  const seconds=Math.floor(ms/1000),hours=Math.floor(seconds/3600),minutes=Math.floor(seconds/60)%60;
  const text=compact?String(hours).padStart(2,'0')+':'+String(minutes).padStart(2,'0')+':'+String(seconds%60).padStart(2,'0'):formatStopwatch(ms);
  const size=compact?Math.min(35,(Math.min(width,400)*.58)/(text.length*.61)):Math.min(70,(Math.min(width,480)-48)/(text.length*.62));
  return <T accessibilityLabel="Elapsed time" adjustsFontSizeToFit numberOfLines={1} style={{fontSize:size,fontFamily:fonts.medium,color:'#F5F5F7',lineHeight:compact?42:undefined,textAlign:'center',fontVariant:['tabular-nums'],letterSpacing:compact?0:-2}}>
    {compact?<>{text.slice(0,-2)}<T style={{color:'#A0A0A8',fontSize:size,fontFamily:fonts.medium}}>{text.slice(-2)}</T></>:text}
  </T>;
}
