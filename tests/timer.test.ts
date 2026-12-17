import test from 'node:test';
import assert from 'node:assert/strict';
import { emptyState, startTimer, pauseTimer, resumeTimer, saveTimer, discardTimer, elapsedMilliseconds, durationInRange, decodeState, formatDuration, formatStopwatch, renameEntry, removeEntry } from '../src/core/timer.ts';

const started = () => startTimer(emptyState(), 'one', '  Deep work  ', 1000);

test('running timer catches up after backgrounding without interval ticks', () => {
  assert.equal(elapsedMilliseconds(started().active!, 3_601_000), 3_600_000);
});
test('pause excludes idle time and resume accumulates only working intervals', () => {
  let state = pauseTimer(started(), 61_000);
  assert.equal(elapsedMilliseconds(state.active!, 121_000), 60_000);
  state = resumeTimer(state, 121_000);
  state = saveTimer(state, 181_000);
  assert.equal(state.active, null);
  assert.equal(elapsedMilliseconds(state.entries[0], 999_999), 120_000);
});
test('repeated pause and resume taps do not double count', () => {
  const running = started();
  assert.equal(resumeTimer(running, 2000), running);
  const paused = pauseTimer(running, 5000);
  assert.equal(pauseTimer(paused, 6000), paused);
});
test('a second active timer is rejected, including while paused', () => {
  for (const state of [started(), pauseTimer(started(), 3000)]) {
    assert.throws(() => startTimer(state, 'two', 'Task', 4000));
  }
});
test('save and rename normalize titles; remove preserves active timer', () => {
  const saved = saveTimer(started(), 5000);
  assert.equal(saved.entries[0].title, 'Deep work');
  const renamed = renameEntry(saved, 'one', '  Reading  ');
  assert.equal(renamed.entries[0].title, 'Reading');
  const running = startTimer(renamed, 'two', 'Writing', 6000);
  assert.equal(removeEntry(running, 'one').entries.length, 0);
  assert.deepEqual(removeEntry(running, 'one').active, running.active);
});
test('discard leaves completed history intact', () => {
  const saved = saveTimer(started(), 5000);
  const state = discardTimer(startTimer(saved, 'two', 'Next', 6000));
  assert.equal(state.active, null);
  assert.deepEqual(state.entries, saved.entries);
});
test('an immediately stopped session can be saved without losing its identity', () => {
  const saved = saveTimer(started(), 1000);
  assert.equal(saved.active, null);
  assert.equal(saved.entries.length, 1);
  assert.equal(elapsedMilliseconds(saved.entries[0], 1000), 0);
  assert.deepEqual(decodeState(JSON.stringify(saved)), saved);
});
test('backwards clock movement never creates negative or overlapping time', () => {
  let state = pauseTimer(started(), 5000);
  state = resumeTimer(state, 2000);
  assert.equal(state.active!.runningSince, 5000);
  state = saveTimer(state, 3000);
  assert.equal(elapsedMilliseconds(state.entries[0], 3000), 4000);
  assert.deepEqual(decodeState(JSON.stringify(state)), state);
});
test('date range clips intervals at midnight and excludes pauses', () => {
  let state = startTimer(emptyState(), 'one', 'Late work', 90_000);
  state = pauseTimer(state, 110_000);
  state = resumeTimer(state, 120_000);
  const entry = saveTimer(state, 140_000).entries[0];
  assert.equal(durationInRange(entry, 0, 100_000, 140_000), 10_000);
  assert.equal(durationInRange(entry, 100_000, 200_000, 140_000), 30_000);
});
test('serialized running timer restores correctly after restart', () => {
  const restored = decodeState(JSON.stringify(started()));
  assert.equal(elapsedMilliseconds(restored.active!, 10_000), 9000);
});
test('invalid, unsupported, duplicate or overlapping saved data is rejected', () => {
  assert.throws(() => decodeState('{broken'));
  assert.throws(() => decodeState('{"version":2,"entries":[],"active":null}'));
  const state = saveTimer(started(), 5000);
  assert.throws(() => decodeState(JSON.stringify({ ...state, entries: [state.entries[0], state.entries[0]] })));
  state.entries[0].segments.push({ start: 4000, end: 6000 });
  assert.throws(() => decodeState(JSON.stringify(state)));
});
test('input validation protects titles, IDs and timestamps', () => {
  assert.equal(startTimer(emptyState(), 'id', '   ', 0).active?.title, 'Unknown');
  assert.throws(() => startTimer(emptyState(), 'id', 'x'.repeat(121), 0));
  assert.throws(() => startTimer(emptyState(), '', 'Task', 0));
  assert.throws(() => startTimer(emptyState(), 'id', 'Task', NaN));
  assert.throws(() => pauseTimer(emptyState(), 1000));
  const saved = saveTimer(started(), 5000);
  assert.throws(() => startTimer(saved, 'one', 'Task', 6000));
});
test('duration display supports long sessions', () => {
  assert.equal(formatDuration(3_661_999), '01:01:01');
  assert.equal(formatStopwatch(0), '00:00.00');
  assert.equal(formatStopwatch(9_510), '00:09.51');
  assert.equal(formatStopwatch(59_999), '00:59.99');
  assert.equal(formatStopwatch(60_000), '01:00.00');
  assert.equal(formatStopwatch(3_600_000), '60:00.00');
  assert.equal(formatDuration(100 * 3_600_000), '100:00:00');
});
