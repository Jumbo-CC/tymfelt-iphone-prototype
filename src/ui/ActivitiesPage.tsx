import React, { useMemo } from 'react';
import { View, Pressable, TextInput, StyleSheet } from 'react-native';
import { activityGroups, categories, dateKey, defaultDetails, shortDuration } from '../core/activities';
import type { AppState } from '../core/activities';
import { elapsedMilliseconds } from '../core/timer';
import { Art, Button, ErrorText, T, colors, fonts } from './components';

type Props = {
  state: AppState;
  today: Date;
  query: string;
  onQueryChange: (value: string) => void;
  onEdit: (id: string) => void;
  onExport: () => void;
  onOptions: () => void;
  onAdd: () => void;
  busy: boolean;
  error: string;
};

function dateHeading(day: Date, today: Date) {
  const weekday = dateKey(day) === dateKey(today) ? 'Today' : day.toLocaleDateString(undefined, { weekday: 'long' });
  const month = day.toLocaleDateString(undefined, { month: 'short' }).toLocaleUpperCase();
  return `${weekday}, ${month} ${day.getDate()}, ${day.getFullYear()}`;
}

export default function ActivitiesPage({ state, today, query, onQueryChange, onEdit, onExport, onOptions, onAdd, busy, error }: Props) {
  const groups = useMemo(() => activityGroups(state, query), [state, query]);
  return <View>
    <View style={s.optionsRow}>
      <Pressable accessibilityRole="button" accessibilityLabel="Prototype options" onPress={onOptions} style={s.options}><Art name="more"/></Pressable>
    </View>
    <View style={s.headingRow}>
      <T accessibilityRole="header" style={s.title}>Activities</T>
      <Pressable accessibilityRole="button" accessibilityLabel="Export" disabled={busy} onPress={onExport} style={({pressed}) => [s.export, (pressed || busy) && {opacity: .55}]}><T style={s.exportText}>Export</T></Pressable>
    </View>
    <T style={s.subtitle}>The moments that make up your day.</T>
    <View style={s.search}>
      <Art name="search"/>
      <TextInput accessibilityLabel="Search activities" placeholder="Search activities" placeholderTextColor="#98989F" selectionColor={colors.orange} value={query} onChangeText={onQueryChange} style={s.searchInput}/>
      {!!query && <Pressable accessibilityRole="button" accessibilityLabel="Clear search" onPress={() => onQueryChange('')} style={s.clear}><T style={s.clearText}>×</T></Pressable>}
    </View>
    <View style={{marginTop:8,alignItems:'flex-start'}}><Button secondary title="Add past activity" onPress={onAdd}/></View>
    {!!error && <View style={{marginTop:16}}><ErrorText message={error}/></View>}
    <View style={s.groups}>
      {groups.map(group => <View key={group.key}>
        <T accessibilityRole="header" style={s.date}>{dateHeading(group.day, today)}</T>
        <View style={s.card}>
          {group.entries.map((entry, index) => {
            const details = state.details[entry.id] ?? defaultDetails();
            const time = new Date(entry.createdAt).toLocaleTimeString(undefined, {hour:'numeric', minute:'2-digit'});
            return <React.Fragment key={entry.id}>
              {index > 0 && <View style={s.divider}/>}
              <Pressable accessibilityRole="button" accessibilityLabel={`Edit ${entry.title}`} onPress={() => onEdit(entry.id)} style={({pressed}) => [s.row, pressed && {backgroundColor:'#292929'}]}>
                <View style={[s.marker, {backgroundColor:categories.find(c => c.name === details.category)?.color}]}/>
                <View style={s.details}>
                  <T numberOfLines={2} style={s.activityTitle}>{entry.title}</T>
                  <T style={s.metadata}>{details.category} · {time}</T>
                </View>
                <T style={s.duration}>{shortDuration(elapsedMilliseconds(entry, entry.savedAt))}</T>
              </Pressable>
            </React.Fragment>;
          })}
        </View>
      </View>)}
      {groups.length === 0 && <T style={s.empty}>{query.trim() ? 'No activities match your search.' : 'No activities logged yet. Start tracking or add a past activity.'}</T>}
    </View>
    
  </View>;
}

const s = StyleSheet.create({
  optionsRow:{alignItems:'flex-end',paddingTop:4},
  options:{width:44,height:44,alignItems:'center',justifyContent:'center'},
  headingRow:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',marginTop:0},
  title:{fontSize:32,lineHeight:40,fontFamily:fonts.bold,color:'#F5F5F7'},
  export:{minHeight:44,minWidth:60,alignItems:'flex-end',justifyContent:'center'},
  exportText:{fontSize:15,color:colors.orange},
  subtitle:{fontSize:14,lineHeight:21,color:'#98989F',marginTop:8},
  search:{marginTop:20,minHeight:48,borderRadius:12,backgroundColor:'#1E1E1E',paddingLeft:14,paddingRight:8,flexDirection:'row',alignItems:'center',gap:8},
  searchInput:{flex:1,minWidth:0,minHeight:48,paddingVertical:12,fontSize:16,fontFamily:fonts.regular,color:colors.text},
  clear:{width:36,minHeight:44,alignItems:'center',justifyContent:'center'},
  clearText:{fontSize:22,color:'#98989F'},
  groups:{marginTop:12,gap:24},
  date:{fontSize:15,lineHeight:20,color:'#A09F9C',marginLeft:6,marginBottom:10},
  card:{backgroundColor:'#1E1E1E',borderRadius:12,overflow:'hidden'},
  row:{minHeight:69,paddingVertical:13,paddingLeft:8,paddingRight:12,flexDirection:'row',alignItems:'center',gap:14},
  marker:{width:4,height:40,borderRadius:2},
  details:{flex:1,gap:5},
  activityTitle:{fontSize:15,lineHeight:20,color:'#E6E6E6'},
  metadata:{fontSize:12,lineHeight:17,color:'#98989F'},
  duration:{fontSize:15,color:'#A09F9C',fontVariant:['tabular-nums']},
  divider:{height:1,marginLeft:28,backgroundColor:'#383838'},
  empty:{color:colors.muted,fontSize:15,lineHeight:23,paddingVertical:12},
});
