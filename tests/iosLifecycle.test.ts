import test from 'node:test';
import assert from 'node:assert/strict';
import { Repository } from '../src/core/repository.ts';
import { csvExport, defaultDetails, saveTracked, decodeApp, initialState } from '../src/core/activities.ts';
import { startTimer, pauseTimer, resumeTimer, elapsedMilliseconds } from '../src/core/timer.ts';

test('relaunch running, paused and stopped with a persisted reminder deadline', async () => {
  let raw: string | null = null;
  const storage = {
    async getItem() { return raw; },
    async setItem(_key: string, value: string) { raw = value; }
  };
  const repository = new Repository(storage);
  await repository.load();
  await repository.commit(s => ({
    ...s, reminder: true, reminderAt: 1_500_000,
    timer: startTimer(s.timer, 'test', 'Read', 1000)
  }));
  const reopened = new Repository(storage);
  const running = await reopened.load();
  assert.ok(running.timer.active);
  assert.equal(elapsedMilliseconds(running.timer.active, 91_123), 90_123);
  await reopened.commit(s => ({...s, timer: pauseTimer(s.timer, 91_123)}));
  const resumed = new Repository(storage);
  const paused = await resumed.load();
  assert.ok(paused.timer.active);
  assert.equal(elapsedMilliseconds(paused.timer.active, 691_123), 90_123);
  assert.equal(paused.reminderAt, 1_500_000);
  await resumed.commit(s => ({...s, timer: resumeTimer(s.timer, 691_123)}));
  await resumed.commit(s => saveTracked(s, 'Read', defaultDetails(), 721_000));
  const saved = await new Repository(storage).load();
  assert.equal(saved.timer.active, null);
  assert.equal(saved.timer.entries.length, 1);
  assert.equal(elapsedMilliseconds(saved.timer.entries[0], 900_000), 120_000);
  assert.match(csvExport(saved), /"120"/);
});

test('previous saves and invalid reminder deadlines retain activity data', () => {
  const original = initialState();
  for (const reminderAt of [undefined, -1, 'soon', 0]) {
    assert.deepEqual(decodeApp(JSON.stringify({...original, reminderAt})), original);
  }
});
