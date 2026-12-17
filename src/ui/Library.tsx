import React, {useRef, useState} from 'react';
import {Pressable, StyleSheet, View} from 'react-native';
import {archiveActivity, categories, deleteCatalogActivity, mergeActivities, putActivity} from '../core/activities';
import type {Activity, AppState, Category} from '../core/activities';
import DeleteActivityConfirmation from './DeleteActivityConfirmation';
import SwipeActivityRow from './SwipeActivityRow';
import {Button, ErrorText, Field, T, colors, styles} from './components';

export type LibraryScreen = {kind: 'list' | 'create'} | {kind: 'edit' | 'delete'; id: string};
type Commit = (change: (state: AppState) => AppState) => Promise<unknown>;

export default function Library({state, commit, screen, onNavigate}: {
  state: AppState;
  commit: Commit;
  screen: LibraryScreen;
  onNavigate: (screen: LibraryScreen) => void;
}) {
  const [swiped, setSwiped] = useState<string | null>(null);
  const activity = 'id' in screen ? state.catalog.find(a => a.id === screen.id) : undefined;
  const back = () => onNavigate({kind: 'list'});
  async function remove(id: string) {
    await commit(s => deleteCatalogActivity(s, id));
    back();
  }

  if (screen.kind === 'delete' && activity) {
    return <DeleteActivityConfirmation name={activity.name} description="Previously logged entries will stay in your history."
      onCancel={back} onDelete={() => remove(activity.id)}/>;
  }
  if (screen.kind === 'create' || (screen.kind === 'edit' && activity)) {
    return <LibraryEditor state={state} activity={activity} commit={commit} onBack={back} onDelete={remove}/>;
  }
  return <>
    <T accessibilityRole="header" style={styles.title}>Manage activities</T>
    <Button secondary title="Create activity" onPress={() => onNavigate({kind: 'create'})}/>
    <View style={s.list}>
      {state.catalog.map(item => <SwipeActivityRow key={item.id} name={item.name} open={swiped === item.id}
        onOpenChange={open => setSwiped(current => open ? item.id : current === item.id ? null : current)}
        onEdit={() => onNavigate({kind: 'edit', id: item.id})}
        onDelete={() => onNavigate({kind: 'delete', id: item.id})}
        style={s.row}>
        <View style={{flex: 1, minWidth: 0, gap: 4}}>
          <T numberOfLines={2}>{item.name}</T>
          <T style={styles.muted}>{item.category}{item.archived ? ' · Archived' : ''}</T>
        </View>
        <T accessible={false} style={s.chevron}>›</T>
      </SwipeActivityRow>)}
    </View>
  </>;
}

function LibraryEditor({state, activity, commit, onBack, onDelete}: {
  state: AppState;
  activity?: Activity;
  commit: Commit;
  onBack: () => void;
  onDelete: (id: string) => Promise<void>;
}) {
  const [name, setName] = useState(activity?.name ?? '');
  const [category, setCategory] = useState<Category>(activity?.category ?? 'Productive');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [merging, setMerging] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const pending = useRef(false);
  const mergeTargets = state.catalog.filter(item => item.id !== activity?.id && !item.archived);

  async function save(change: (state: AppState) => AppState) {
    if (pending.current) return;
    pending.current = true;
    setBusy(true);
    setError('');
    try {
      await commit(change);
      onBack();
    } catch (error) {
      setError((error as Error).message);
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }

  if (confirmDelete && activity) {
    return <DeleteActivityConfirmation name={activity.name} description="Previously logged entries will stay in your history."
      onCancel={() => setConfirmDelete(false)} onDelete={() => onDelete(activity.id)}/>;
  }
  if (merging && activity) {
    return <>
      <T accessibilityRole="header" style={styles.title}>Merge activity</T>
      <T>{'Merge “' + activity.name + '” into another activity.'}</T>
      <T style={styles.muted}>Its entries keep their time, notes, and ratings under the destination name and category.</T>
      {mergeTargets.map(item => <Button key={item.id} secondary title={'Merge into ' + item.name} disabled={busy}
        onPress={() => save(s => mergeActivities(s, activity.id, item.id))}/>)}
      <Button secondary title="Cancel merge" disabled={busy} onPress={() => setMerging(false)}/>
      <ErrorText message={error}/>
    </>;
  }

  return <>
    <T accessibilityRole="header" style={styles.title}>{activity ? 'Activity details' : 'Create activity'}</T>
    <Field label="Activity name" value={name} onChangeText={setName} maxLength={120} placeholder="Activity name"/>
    <View style={{gap: 10}}>
      <T style={styles.label}>Category</T>
      <View style={{flexDirection: 'row', flexWrap: 'wrap', gap: 8}}>
        {categories.filter(item => item.name !== 'Other' || activity?.category === 'Other').map(item =>
          <Pressable key={item.name} accessibilityRole="button" accessibilityState={{selected: category === item.name}}
            onPress={() => setCategory(item.name)} style={[styles.chip, category === item.name && styles.chipSelected]}>
            <T style={{color: item.color, fontSize: 14}}>{item.name}</T>
          </Pressable>)}
      </View>
    </View>
    <ErrorText message={error}/>
    <Button title={activity ? 'Save changes' : 'Create activity'} disabled={busy}
      onPress={() => save(s => putActivity(s, activity?.id ?? 'activity-' + Date.now(), name, category))}/>
    {activity && <View style={s.actions}>
      <Button secondary title={activity.archived ? 'Restore activity' : 'Archive activity'} disabled={busy}
        onPress={() => save(s => archiveActivity(s, activity.id))}/>
      {mergeTargets.length > 0 &&
        <Button secondary title="Merge activity" disabled={busy} onPress={() => setMerging(true)}/>}
      <Button secondary danger title="Delete activity" disabled={busy} onPress={() => setConfirmDelete(true)}/>
    </View>}
    <Button secondary title="Back to activities" disabled={busy} onPress={onBack}/>
  </>;
}

const s = StyleSheet.create({
  list: {borderRadius: 10, overflow: 'hidden', gap: 1, backgroundColor: colors.line},
  row: {minHeight: 68, paddingHorizontal: 14, paddingVertical: 10, flexDirection: 'row', alignItems: 'center', gap: 12},
  chevron: {fontSize: 24, color: colors.muted, lineHeight: 27},
  actions: {alignItems: 'flex-start'},
});
