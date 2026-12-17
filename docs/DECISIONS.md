# Preview assumptions and limits

- Calendar days use the device timezone. Overnight segments are split in reports at local midnight; history shows an entry on its starting day. Monday starts a week; months are calendar months.
- No explicit day-end action. Day span is the first through last saved segment; time before/after is outside the span. Running time is shown in the timer and enters reports when saved.
- Overlapping manual entries are rejected. Paused gaps can hold manual entries. Editing a one-segment entry can change timestamps; multi-segment paused sessions retain timing while their details remain editable.
- Reminder counts tracked time, not wall-clock pause time. Continue postpones it for another 25 tracked minutes. Browser reminder is in-app only; background tabs may delay it. Reload resets the next threshold to 25 minutes, so an overdue session may prompt again. No countdown or custom interval.
- Ratings are five explicit buttons, independently clearable by tapping the chosen value. Closing/skipping the post-save sheet leaves ratings blank; editing an existing record saves on Save or Close. Closing an unsaved manual form cancels its draft.
- Period averages are per recorded activity, not duration-weighted. Monthly rhythm is a provisional day-row list. Radar axes are category time on one shared scale; current incomplete periods compare with the complete previous period.
- The icon is the preceding chat's selected-direction reconstruction; typography and the final wordmark are provisional. Native phone status bars are omitted from the browser UI.
- Local persistence uses an isolated v2 key. No old-data migration, account sync, cloud activity storage, analytics, background push or concurrent-tab editing protocol. Use a single editing tab; export before clearing storage.
- Preferences, journal, Emotional Calendar and all artistic timer explorations remain separate/deferred. Emotional Orbit is documented only.
