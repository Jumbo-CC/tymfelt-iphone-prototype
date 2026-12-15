import React, { useEffect, useState } from 'react';
import { AppState, useWindowDimensions } from 'react-native';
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
      if (status === 'active' && timer?.runningSince != null) {
        interval = setInterval(refresh, 32);
      }
    };
    update(AppState.currentState ?? 'active');
    const listener = AppState.addEventListener('change', update);
    return () => { clearInterval(interval); listener.remove(); };
  }, [timer]);

  const {width}=useWindowDimensions();
  const text=formatStopwatch(timer ? elapsedMilliseconds(timer, now) : 0);
  const size=compact?Math.min(31,(Math.min(width-48,340)*.43)/(text.length*.60)):Math.min(70,(Math.min(width,480)-48)/(text.length*.62));
  return <T accessibilityLabel="Elapsed time" adjustsFontSizeToFit numberOfLines={1} style={{fontSize:size,fontFamily:fonts.medium,color:'#F5F5F7',textAlign:'center',fontVariant:['tabular-nums'],letterSpacing:compact?-1:-2}}>
    {text}
  </T>;
}
