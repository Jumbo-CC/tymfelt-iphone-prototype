import React from 'react';
import { View, Pressable } from 'react-native';
import Slider from '@react-native-community/slider';
import { T, styles, colors } from '../ui/components';
export type RatingProps = { label: string; low: string; high: string; value: number | null; onChange: (value: number | null) => void };

export default function Rating({ label, low, high, value, onChange }: RatingProps) {
  return <View style={{ gap: 4 }}>
    <T style={[styles.label, { fontSize: 16, lineHeight: 23 }]}>{label}</T>
    <Slider accessibilityLabel={label} minimumValue={1} maximumValue={5} step={1} value={value ?? 3}
      onSlidingComplete={onChange} tapToSeek minimumTrackTintColor={colors.orange} maximumTrackTintColor="#777"
      thumbTintColor={colors.orange} style={{ height: 44 }}/>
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
