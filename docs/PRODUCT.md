# TYMFELT master product reference

Consolidated December 10, 2026 from “Time Tracking App Recap” (conversation `6b1ac952-6490-83e8-9450-b59518b700f9`), the user's current implementation brief, the existing local prototype, and the Figma source. The earlier recap included illustrative reconstructions, not finished assets or verified research. No trademark or domain-clearance claim is made.

## Purpose

Understand where your time goes and how that time feels. “Tracking life shouldn't become another chore in life.” Favor curiosity, low effort, optional reflection and honest untracked time. No productivity score or good/bad-day judgment.

## Tracking

Start a recent or frequent activity in one tap. Only one timer may exist, including while paused. Stop saves the entry before reflection. Timer timestamps survive reload and backgrounding; paused intervals do not add tracked duration. Optional 25-minute check-in offers pause, stop or continue.

First activity automatically starts the day. Adding/editing/deleting an earlier manual entry recalculates its start. Gaps remain untracked. The activity form supports optional preset and custom tags. Search history by title, category, notes or tags. Manual entries have editable start/end times with validation.

Reflection stores three independent optional 1–5 ratings. The activity form displays Energy as a change from −2 to +2 and uses sliders for Satisfaction and Engagement. Engagement supersedes Meaning. Skipped values stay blank in storage and reports, including when a slider is untouched at its midpoint. Week/month means exclude skipped values separately, with equal weight per rated entry rather than duration-weighting.

## Categories

| Category | Color | Decision |
| --- | --- | --- |
| Productive | #8ACBFA | Combines Work and Learning |
| Daily living | #96969F | Toothbrush cue |
| Leisure | #FFDB4D | Includes Social media, replacing Break |
| Health & fitness | #55C99A | Movement and exercise |
| Relationships | #F29CB7 | Time with people |
| Rest & sleep | #B1A0E5 | Rest and sleep |
| Spirituality | #B76C50 | Optional, no default shortcut |

Hobbies is not a separate category. Other is a technical fallback for unnamed records, not a promoted default shortcut. Create/rename/archive/restore/merge activities. Renaming updates linked historical labels; merging retains entries, segments, notes and ratings under the destination activity/category.

## Reports

- **Life shape — where your time goes:** category time bars with visible untracked gaps.
- **Life rhythm — how your time unfolds:** time-of-day position, duration width, category color, selected rating height. Switch Satisfaction/Energy/Engagement. Missing rating is a faint baseline bar. Daily and weekly views; provisional month shows days with entries.
- **Life experience — how your time feels:** “How your time felt.” Day = each activity entry; Week/Month = per-activity averages. Blank dimensions stay blank. Mobile heatmap was rejected.
- **Life is changing:** neutral period radar; selected day/week/month vs previous period. Provisional axes are category duration, identical scale for both polygons, with textual values. No improvement language.
- **Emotional Orbit:** exploratory, not implemented as a validated chart. Encoding and interactions remain undecided.

## Design baseline and reconciliation

[Figma baseline](https://www.figma.com/design/xoxQKjH4Uieg3OiPmVJ9FC/Time-tracking-app?node-id=105-7053): section is sparse; individual screens retrieved: `105:6632` idle, `105:6410` running, `105:6261` logging, `105:6312` detailed logging, `136:8314` history, `136:8493` summary. Screenshots and high-fidelity frame context guided implementation.

Background #121110, sheets/nav #211F1C, fields #302E2B, orange #FF9F0A, text #F5F1E9, local Inter, large timer, rounded sheets, Track/Activities/Summary. Report cards #1C1C1E with restrained gridlines. User requirements take precedence over old Figma copy: TYMFELT replaces Timefelt, Productive replaces Work & Study, Engagement replaces Meaning, all ratings use 1–5, named one-tap start replaces the unnamed start flow, and there is no End My Day control.

Selected brand direction is a warm cream tile with a terracotta smiling clock. The small preview icon uses the supplied prior-chat reconstruction; the final wordmark and exact production artwork need confirmation.

## Separate creative explorations

Ink Bloom and “Create your artwork with time — 01: Becoming” remain separate. Original direction: an empty canvas, droplet in minute one, petals through minute 15, texture through minute 45, full composition by minute 60, continuing afterward; pause freezes, resume continues, stop preserves. Forest after rain, Wildflower season and Ocean dreams were explored. No “Time leaves an impression” copy.

Y-shaped hourglass/sand filling timer digits, Midnight/Daylight concepts, celestial sun/moon clocks, weather-responsive atmosphere and color-shifting mood interactions remain separate creative work. They are not silently folded into the core preview.

## Open and deferred

Open: day-end rules, overnight behavior, overlap resolution, countdown/reminder customization, reflection frequency/controls, final wordmark, weekly/monthly layouts and radar axes. Temporary choices are in DECISIONS.md.

Deferred: preference settings, optional daily summary/journal, Emotional Calendar. Native iOS device notification behavior, signing, TestFlight and App Store release are future work. This is a browser prototype, not an App Store submission.
