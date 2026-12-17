import React, { useState } from 'react';
import { Platform, Pressable, StyleSheet, View } from 'react-native';
import { colors, Field, styles, T } from './components';

const presets = ['For fun', 'Couch potato', 'Active', 'Strength training', 'Social media', 'Boring', 'Cooking', 'Laundry'];

export function addActivityTag(tags: string[], draft: string) {
  const tag = draft.trim();
  return tag && !tags.includes(tag) ? [...tags, tag] : tags;
}

type Props = {
  value: string[];
  draft: string;
  onChange: (tags: string[]) => void;
  onDraftChange: (draft: string) => void;
};

export default function ActivityTags({ value, draft, onChange, onDraftChange }: Props) {
  const [creating, setCreating] = useState(() => !!draft);
  const [custom, setCustom] = useState(() => value.filter(tag => !presets.includes(tag)));

  function closeDraft() {
    onDraftChange('');
    setCreating(false);
  }

  function addTag() {
    const tag = draft.trim();
    if (!tag) return;
    if (!presets.includes(tag)) setCustom(previous => addActivityTag(previous, tag));
    onChange(addActivityTag(value, tag));
    closeDraft();
  }

  return <View style={{ gap: 10 }}>
    <T style={styles.label}>Add tag(s)</T>
    <View style={s.tags}>
      {[...presets, ...custom].map(tag => {
        const selected = value.includes(tag);
        return <Pressable key={tag} accessibilityRole="button" accessibilityState={{ selected }}
          {...(Platform.OS === 'web' && { 'aria-pressed': selected })}
          onPress={() => onChange(selected ? value.filter(current => current !== tag) : [...value, tag])}
          style={[s.chip, selected && s.selected]}>
          <T style={[s.label, selected && { color: colors.orange }]}>{tag}</T>
        </Pressable>;
      })}
      <Pressable accessibilityRole="button" aria-expanded={creating}
        onPress={() => creating ? closeDraft() : setCreating(true)} style={s.action}>
        <T style={s.actionLabel}>create my own</T>
      </Pressable>
    </View>
    {creating && <View style={{ gap: 8 }}>
      <Field label="New tag" value={draft} onChangeText={onDraftChange} onSubmitEditing={addTag}
        placeholder="Tag name" maxLength={40} returnKeyType="done" autoFocus/>
      <View style={{ flexDirection: 'row', gap: 20 }}>
        <Pressable accessibilityRole="button" accessibilityState={{ disabled: !draft.trim() }} disabled={!draft.trim()}
          onPress={addTag} style={s.action}>
          <T style={[s.actionLabel, !draft.trim() && { color: colors.muted }]}>Add tag</T>
        </Pressable>
        <Pressable accessibilityRole="button" onPress={closeDraft} style={s.action}>
          <T style={s.label}>Cancel</T>
        </Pressable>
      </View>
    </View>}
  </View>;
}

const s = StyleSheet.create({
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, alignItems: 'center' },
  chip: { minHeight: 34, borderRadius: 20, paddingHorizontal: 14, paddingVertical: 7, maxWidth: '100%', backgroundColor: '#302E2B', borderWidth: 1, borderColor: 'transparent', justifyContent: 'center' },
  selected: { backgroundColor: '#412D0E', borderColor: colors.orange },
  label: { fontSize: 13, color: '#B4B0A8' },
  action: { minHeight: 34, justifyContent: 'center' },
  actionLabel: { fontSize: 14, color: colors.orange },
});
