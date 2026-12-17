import React, {useMemo} from 'react';
import {Pressable, View} from 'react-native';
import {Image} from 'expo-image';
import {categories, dateKey, shortDuration} from '../core/activities';
import type {AppState, Period, elapsedCoverage} from '../core/activities';
import {daySky, MINUTE, summarySky} from '../core/daySky';
import type {Star, StarCategory} from '../core/daySky';
import {T, colors, fonts, styles} from './components';

const palette: Record<string, string> = {
  ...Object.fromEntries(categories.map(c => [c.name, c.color])),
  untracked: '#E8DFCB',
};
const primaryCategories: StarCategory[] = [
  'Daily living', 'Health & fitness', 'Leisure', 'Relationships', 'Productive', 'Rest & sleep',
];
const categoryLabels: Partial<Record<StarCategory, string>> = {
  Productive: 'Productivity',
  Relationships: 'Relationship',
  untracked: 'Untracked',
};
const rand = (i: number) => {
  const x = Math.sin(i * 127.1 + 311.7) * 43758.5453123;
  return x - Math.floor(x);
};
const fixed = (x: number) => x.toFixed(2);
const starsLabel = (n: number) => n.toLocaleString() + (n === 1 ? ' star' : ' stars');

function skySVG(stars: Star[], elapsed: number, focus: StarCategory | null, period: Period) {
  const circles = stars.map((category, i) => {
    if (category === 'future' || (focus !== null && category !== focus)) return '';
    const r = 96 + Math.sqrt(rand(i + 90)) * 86;
    const a = period === 'Day'
      ? (i + .5) / stars.length * Math.PI * 2 - Math.PI / 2 + .27 * Math.sin(r / 27) + .12 * Math.sin(r / 14)
      : rand(i + 5160) * Math.PI * 2;
    const size = .35 + 1.55 * Math.pow(rand(i + 41), 3);
    const untrackedOpacity = period === 'Month' ? (focus === 'untracked' ? .48 : .24)
      : period === 'Week' && focus === null ? .28 : 1;
    const opacity = (.45 + .55 * rand(i + 13)) * (category === 'untracked' ? untrackedOpacity : 1);
    const x = fixed(200 + Math.cos(a) * r);
    const y = fixed(200 + Math.sin(a) * r);
    return '<circle cx="'+x+'" cy="'+y+'" r="'+fixed(size)+'" fill="'+palette[category]+'" opacity="'+fixed(opacity)+'"/>';
  }).join('');
  const rings = elapsed === 0 ? '' : [98, 135, 169, 188].map(r =>
    '<circle cx="200" cy="200" r="'+r+'" fill="none" stroke="#B4B4B8" stroke-opacity=".10" stroke-width=".6"/>'
  ).join('');
  return '<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400" viewBox="0 0 400 400"><rect width="400" height="400" fill="#121110"/>'+rings+circles+'</svg>';
}

type Sky = ReturnType<typeof daySky>;

function SkyChart({sky, period, focus, children, onStart, round = false}: {
  sky: Sky; period: Period; focus: StarCategory | null; children: React.ReactNode;
  onStart?: () => void; round?: boolean;
}) {
  const uri = useMemo(() => 'data:image/svg+xml;utf8,' +
    encodeURIComponent(skySVG(sky.stars, sky.elapsed, focus, period)), [sky, focus, period]);
  return <View style={{backgroundColor: colors.bg, borderRadius: round ? 999 : 18, overflow: 'hidden', position: 'relative', width: '100%', maxWidth: 400, alignSelf: 'center'}}>
    <View pointerEvents="none">
      <Image source={{uri}} style={{width: '100%', aspectRatio: 1}} contentFit="contain" accessible={false}/>
    </View>
    <View pointerEvents="none" style={{position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center', gap: 5}}>
      {children}
    </View>
    {onStart && <Pressable accessibilityRole="button" accessibilityLabel="Start activity" onPress={onStart}
      style={{position: 'absolute', top: '30%', bottom: '30%', left: '18%', right: '18%', zIndex: 10}}/>}
  </View>;
}

export default function DaySky({state, day, now, children, onStart}: {
  state: AppState; day: Date; now: number; children?: React.ReactNode; onStart?: () => void;
}) {
  const key = dateKey(day);
  const minute = Math.floor(now / MINUTE);
  const sky = useMemo(() => daySky(state, day, minute * MINUTE), [state, key, minute]);
  return <SkyChart sky={sky} period="Day" focus={null} onStart={onStart} round>
    <View pointerEvents="none" style={{width: '58%', alignItems: 'center', justifyContent: 'center', transform: [{translateY: 10}]}}>
      {children}
    </View>
  </SkyChart>;
}

export function SummarySky({state, from, to, now, period, coverage, focus, onFocusChange}: {
  state: AppState; from: number; to: number; now: number; period: Period;
  coverage: ReturnType<typeof elapsedCoverage>; focus: StarCategory | null;
  onFocusChange: (category: StarCategory | null) => void;
}) {
  const minute = Math.floor(now / MINUTE);
  const sky = useMemo(() => summarySky(state, from, to, minute * MINUTE), [state, from, to, minute]);
  const counts = useMemo(() => {
    const result = new Map<StarCategory, number>();
    for (const star of sky.stars) {
      if (star !== 'future') result.set(star, (result.get(star) ?? 0) + 1);
    }
    return result;
  }, [sky]);

  const categoryDuration = (category: StarCategory) => category === 'untracked' ? coverage.untracked
    : coverage.byCategory.find(c => c.name === category)?.duration ?? 0;
  const legend = [
    ...primaryCategories,
    ...(['Spirituality', 'Other'] as const).filter(c => focus === c || categoryDuration(c) > 0),
    'untracked' as const,
  ];
  const duration = focus === null ? coverage.elapsed : categoryDuration(focus);
  const count = focus === null ? sky.elapsed : counts.get(focus) ?? 0;
  const title = focus === null ? 'Your ' + period.toLowerCase() + ' in stars' : categoryLabels[focus] ?? focus;
  const minutesPerStar = (to - from) / (sky.total * MINUTE);
  const minuteLabel = Number.isInteger(minutesPerStar)
    ? String(minutesPerStar) : '≈' + minutesPerStar.toFixed(1).replace(/\.0$/, '');

  return <View style={{gap: 10}}>
    <SkyChart sky={sky} period={period} focus={focus}>
      <T accessibilityRole="header" style={{fontSize: 20, fontFamily: fonts.medium, textAlign: 'center', maxWidth: '55%'}}>
        {title}
      </T>
      <T accessibilityLiveRegion="polite" style={{fontSize: 13, color: focus === null ? colors.muted : palette[focus], textAlign: 'center', maxWidth: '55%', fontVariant: ['tabular-nums']}}>
        {shortDuration(duration) + ' · ' + starsLabel(count)}
      </T>
    </SkyChart>
    <View style={{paddingHorizontal: 24, gap: 10, marginTop: 24}}>
      <View style={styles.row}>
        <T style={{fontSize: 12, color: colors.muted}}>{sky.elapsed.toLocaleString() + ' / ' + sky.total.toLocaleString() + ' stars lit'}</T>
        <T style={{fontSize: 12, color: colors.muted}}>{shortDuration(coverage.total) + ' tracked'}</T>
      </View>
      <View style={{flexDirection: 'row', flexWrap: 'wrap', gap: 5}}>
        {legend.map(category => {
          const name = categoryLabels[category] ?? category;
          const selected = focus === category;
          return <Pressable key={category} accessibilityRole="button" accessibilityState={{selected}}
            accessibilityLabel={name + ', ' + shortDuration(categoryDuration(category)) + ', ' + starsLabel(counts.get(category) ?? 0) + '. ' + (selected ? 'Show all stars' : 'Isolate stars')}
            onPress={() => onFocusChange(selected ? null : category)}
            style={{minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 9, borderRadius: 10, borderWidth: 1, borderColor: selected ? palette[category] : 'transparent', backgroundColor: '#1E1E1E'}}>
            <View style={{width: 8, height: 8, borderRadius: 3, backgroundColor: palette[category]}}/>
            <T style={{fontSize: 12}}>{name}</T>
          </Pressable>;
        })}
      </View>
      <T style={{fontSize: 12, color: colors.muted, lineHeight: 16}}>
        {'1 star per ' + minuteLabel + ' min. Each star takes the category with the most time in its interval.'}
      </T>
    </View>
  </View>;
}
