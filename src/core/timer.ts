/** Platform-independent timer; timestamps keep time correct while the app sleeps. */
export type Segment = { start: number; end: number };
export type Timer = {
  id: string;
  title: string;
  projectId: string | null;
  createdAt: number;
  segments: Segment[];
  runningSince: number | null;
};
export type Entry = Omit<Timer, 'runningSince'> & { savedAt: number };
export type TimerState = { version: 1; active: Timer | null; entries: Entry[] };

export const emptyState = (): TimerState => ({ version: 1, active: null, entries: [] });

function timestamp(value: number) {
  if (!Number.isFinite(value) || value < 0) throw new Error('Invalid time.');
}

function titleText(value: string) {
  const title = value.trim() || 'Unknown';
  if (title.length > 120) throw new Error('Keep the activity name within 120 characters.');
  return title;
}

function requireActive(state: TimerState): Timer {
  if (!state.active) throw new Error('No active timer.');
  return state.active;
}

export function startTimer(state: TimerState, id: string, title: string, now: number, projectId: string | null = null): TimerState {
  timestamp(now);
  if (state.active) throw new Error('Save or discard the current timer first.');
  if (!id || state.entries.some(entry => entry.id === id)) throw new Error('Timer ID must be unique.');
  return { ...state, active: { id, title: titleText(title), projectId, createdAt: now, segments: [], runningSince: now } };
}

export function elapsedMilliseconds(timer: Timer | Entry, now: number): number {
  timestamp(now);
  const completed = timer.segments.reduce((sum, segment) => sum + segment.end - segment.start, 0);
  return completed + ('runningSince' in timer && timer.runningSince !== null ? Math.max(0, now - timer.runningSince) : 0);
}

export function pauseTimer(state: TimerState, now: number): TimerState {
  timestamp(now);
  const active = requireActive(state);
  if (active.runningSince === null) return state;
  // A backwards system-clock jump never subtracts previously tracked time.
  const segment = { start: active.runningSince, end: Math.max(now, active.runningSince) };
  return { ...state, active: { ...active, segments: [...active.segments, segment], runningSince: null } };
}

export function resumeTimer(state: TimerState, now: number): TimerState {
  timestamp(now);
  const active = requireActive(state);
  if (active.runningSince !== null) return state;
  const last = active.segments.at(-1)?.end ?? active.createdAt;
  return { ...state, active: { ...active, runningSince: Math.max(last, now) } };
}

export function saveTimer(state: TimerState, now: number): TimerState {
  const active = requireActive(pauseTimer(state, now));
  const { runningSince: _, ...entry } = active;
  return { ...state, active: null, entries: [{ ...entry, savedAt: Math.max(now, entry.segments.at(-1)?.end ?? now) }, ...state.entries] };
}

export function discardTimer(state: TimerState): TimerState {
  return { ...state, active: null };
}

export function renameEntry(state: TimerState, id: string, title: string): TimerState {
  const name = titleText(title);
  if (!state.entries.some(entry => entry.id === id)) throw new Error('Entry not found.');
  return { ...state, entries: state.entries.map(entry => entry.id === id ? { ...entry, title: name } : entry) };
}

export function removeEntry(state: TimerState, id: string): TimerState {
  return { ...state, entries: state.entries.filter(entry => entry.id !== id) };
}

/** Allocate time across local-day boundaries rather than assigning all time to the start day. */
export function durationInRange(timer: Timer | Entry, from: number, to: number, now: number): number {
  [from, to, now].forEach(timestamp);
  if (to < from) throw new Error('Invalid date range.');
  const segments = 'runningSince' in timer && timer.runningSince !== null
    ? [...timer.segments, { start: timer.runningSince, end: Math.max(timer.runningSince, now) }]
    : timer.segments;
  return segments.reduce((sum, segment) => sum + Math.max(0, Math.min(segment.end, to) - Math.max(segment.start, from)), 0);
}

export function formatDuration(milliseconds: number): string {
  const seconds = Math.floor(Math.max(0, milliseconds) / 1000);
  return [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, seconds % 60].map(part => String(part).padStart(2, '0')).join(':');
}

/** Stopwatch notation: total minutes, seconds, and hundredths; minutes never wrap. */
export function formatStopwatch(milliseconds: number): string {
  const hundredths = Math.floor(Math.max(0, milliseconds) / 10);
  const minutes = String(Math.floor(hundredths / 6000)).padStart(2, '0');
  const seconds = String(Math.floor(hundredths / 100) % 60).padStart(2, '0');
  const fraction = String(hundredths % 100).padStart(2, '0');
  return `${minutes}:${seconds}.${fraction}`;
}

/** Reject corrupt/future-version data instead of silently losing the user's history. */
export function decodeState(raw: string): TimerState {
  const state = JSON.parse(raw);
  if (!state || state.version !== 1 || !Array.isArray(state.entries)) throw new Error('Unsupported saved data.');
  const ids = new Set<string>();
  const validate = (timer: any, active: boolean) => {
    if (!timer || typeof timer.id !== 'string' || !timer.id || ids.has(timer.id)) throw new Error('Invalid saved timer.');
    ids.add(timer.id);
    if (typeof timer.title !== 'string' || titleText(timer.title) !== timer.title) throw new Error('Invalid saved title.');
    if (timer.projectId !== null && typeof timer.projectId !== 'string') throw new Error('Invalid project.');
    timestamp(timer.createdAt);
    if (!Array.isArray(timer.segments)) throw new Error('Invalid saved segments.');
    let previousEnd = timer.createdAt;
    for (const segment of timer.segments) {
      if (!segment) throw new Error('Invalid saved segment.');
      timestamp(segment.start); timestamp(segment.end);
      if (segment.start < previousEnd || segment.end < segment.start) throw new Error('Invalid saved segment order.');
      previousEnd = segment.end;
    }
    if (active) {
      if (timer.runningSince !== null) {
        timestamp(timer.runningSince);
        if (timer.runningSince < previousEnd) throw new Error('Invalid active timer.');
      }
    } else {
      timestamp(timer.savedAt);
      if (timer.savedAt < previousEnd) throw new Error('Invalid saved time.');
    }
  };
  state.entries.forEach((entry: unknown) => validate(entry, false));
  if (state.active !== null) validate(state.active, true);
  return state;
}
