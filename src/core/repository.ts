import { decodeApp, initialState } from './activities.ts';
import type { AppState } from './activities.ts';
export interface Storage { getItem(key: string): Promise<string | null>; setItem(key: string, value: string): Promise<void>; }
export const STORAGE_KEY = 'tymfelt.preview.v2';

/** Commits are serialized; failed writes never appear as successfully saved in the UI. */
export class Repository {
  private state = initialState();
  private ready = false;
  private queue: Promise<unknown> = Promise.resolve();
  private storage: Storage;
  constructor(storage: Storage) { this.storage = storage; }
  async load() {
    const raw = await this.storage.getItem(STORAGE_KEY);
    this.state = raw === null ? initialState() : decodeApp(raw);
    this.ready = true;
    return this.state;
  }
  commit(change: (state: AppState) => AppState): Promise<AppState> {
    const operation = this.queue.then(async () => {
      if (!this.ready) throw new Error('Saved data is not loaded.');
      const next = change(this.state);
      await this.storage.setItem(STORAGE_KEY, JSON.stringify(next));
      this.state = next;
      return next;
    });
    this.queue = operation.catch(() => undefined);
    return operation;
  }
}
