import React from 'react';
import { Platform, Pressable, StyleSheet, View } from 'react-native';
import type { Feelings as Scores } from '../core/activities';
import Rating from '../platform/Rating';
import { colors, styles, T } from './components';

export const blankFeelings = (): Scores => ({ satisfaction: null, energy: null, engagement: null });

const energyChoices = ['−2', '−1', '0', '+1', '+2'];

export default function Feelings({ value, onChange }: { value: Scores; onChange: (value: Scores) => void }) {
  return <View style={{ gap: 26 }}>
    <View style={{ gap: 10 }}>
      <T style={[styles.label, { fontSize: 16, lineHeight: 23 }]}>Compared to before, how energized do you feel?</T>
      <View style={s.energyRow}>
        {energyChoices.map((label, index) => {
          const score = index + 1;
          const selected = value.energy === score;
          return <Pressable key={label} accessibilityRole="button" accessibilityLabel={`Energy ${label}`}
            accessibilityState={{ selected }} {...(Platform.OS === 'web' && { 'aria-pressed': selected })}
            onPress={() => onChange({ ...value, energy: selected ? null : score })}
            style={[styles.chip, s.energyChoice, selected && s.selected]}>
            <T style={selected && { color: colors.orange }}>{label}</T>
          </Pressable>;
        })}
      </View>
      <View style={styles.row}><T style={s.endpoint}>More drained</T><T style={s.endpoint}>More energized</T></View>
    </View>
    <Rating label="How satisfied are you with this activity" low="Very dissatisfied" high="Very satisfied"
      value={value.satisfaction} onChange={satisfaction => onChange({ ...value, satisfaction })}/>
    <Rating label="How engaged were you in this activity" low="Disengaged" high="Fully absorbed"
      value={value.engagement} onChange={engagement => onChange({ ...value, engagement })}/>
  </View>;
}

const s = StyleSheet.create({
  energyRow: { flexDirection: 'row', gap: 8 },
  energyChoice: { flex: 1, paddingHorizontal: 0, backgroundColor: '#302E2B' },
  selected: { backgroundColor: '#412D0E', borderColor: colors.orange },
  endpoint: { fontSize: 11, color: '#B4B0A8' },
});
