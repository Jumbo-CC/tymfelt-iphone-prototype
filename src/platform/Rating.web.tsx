import React from 'react';
import { View, Pressable } from 'react-native';
import { T, styles, colors } from '../ui/components';
import type { RatingProps } from './Rating';

const rangeStyles = `
  .tymfelt-rating { appearance: none; -webkit-appearance: none; box-sizing: border-box; width: 100%; height: 38px; margin: 0; background: none; cursor: pointer; }
  .tymfelt-rating:focus-visible { outline: 2px solid ${colors.orange}; outline-offset: 2px; border-radius: 6px; }
  .tymfelt-rating::-webkit-slider-runnable-track { height: 6px; border-radius: 3px; background: var(--rating-track); }
  .tymfelt-rating::-moz-range-track { height: 6px; border-radius: 3px; background: var(--rating-track); }
  .tymfelt-rating::-webkit-slider-thumb { appearance: none; -webkit-appearance: none; width: 20px; height: 20px; margin-top: -7px; border: 0; border-radius: 50%; background: ${colors.orange}; }
  .tymfelt-rating::-moz-range-thumb { width: 20px; height: 20px; border: 0; border-radius: 50%; background: ${colors.orange}; }
`;

export default function Rating({ label, low, high, value, onChange }: RatingProps) {
  const position = (value ?? 3) - 1;
  const progress = `calc(${position * 25}% + ${10 - position * 5}px)`;
  const track = `linear-gradient(to right, ${colors.orange} ${progress}, #777 ${progress})`;

  return <View style={{ gap: 4 }}>
    <T style={[styles.label, { fontSize: 16, lineHeight: 23 }]}>{label}</T>
    <style href="tymfelt-rating" precedence="default">{rangeStyles}</style>
    <input className="tymfelt-rating" aria-label={label} aria-valuetext={value === null ? 'Not rated' : `${value} of 5`}
      type="range" min={1} max={5} step={1} value={value ?? 3}
      style={{ '--rating-track': track } as React.CSSProperties}
      onChange={event => onChange(event.currentTarget.valueAsNumber)}
      onPointerUp={event => { if (value === null) onChange(event.currentTarget.valueAsNumber); }}
      onKeyDown={event => {
        if (value === null && (event.key === 'Enter' || event.key === ' ')) {
          event.preventDefault();
          onChange(event.currentTarget.valueAsNumber);
        }
      }}/>
    <View style={styles.row}>
      <T style={{ fontSize: 11, color: '#B4B0A8' }}>{low}</T>
      {value !== null && <Pressable accessibilityRole="button" accessibilityLabel={`Clear rating: ${label}`}
        onPress={() => onChange(null)} hitSlop={8}>
        <T style={{ fontSize: 11, color: colors.orange }}>Clear</T>
      </Pressable>}
      <T style={{ fontSize: 11, color: '#B4B0A8' }}>{high}</T>
    </View>
  </View>;
}
