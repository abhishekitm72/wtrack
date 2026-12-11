# Quick daily logging: design

Date: 2026-12-10
Status: approved in conversation ("yes write it up and build it"). The calls marked *(builder's call)* were settled while writing this.

## Why

Logging a workout and the day's meals feels like work, so it gets skipped. The aim is that a normal day takes a few taps: one per exercise and one for meals. Typing should only happen when something actually differs from the plan.

How the user trains: they finish all the sets of one exercise (for example, 4 sets of lat pulldown), log that exercise, then move to the next one. They don't log set by set between sets.

Their gym's smallest plate is 2.5 kg, so weights move in steps of 2.5 kg. Their usual rep range is 8–12.

## Goals

- **Workout:** one tap ("Done") logs an exercise's sets at the planned numbers and ticks it complete.
- **Numbers that differ:** changed with ± buttons, not the keyboard.
- **Planned numbers** follow from last session (double progression), so they're usually right without editing.
- **After Done:** the next unfinished exercise opens by itself.
- **Meals:** one tap ticks every planned meal as eaten.
- **Adding food:** the foods you actually eat are at the top, with your usual amount filled in.

## Non-goals

- Logging set by set as you go: no rest timer, no per-set tick.
- Changing what the planned meals contain or how nutrition is counted. Calories count every item in today's meals whether ticked or not, exactly as now.
- Visual clean-up of the Today, Split, Meals and Trends screens. That is the next piece of work, designed separately.
- Plates or barbell maths, kg/lb switching, deload logic.

## Anti-goals (a failure even if it "works")

- **No ghost sets:** an exercise that was opened but skipped must not get logged sets. History, PRs and volume must only contain what was done.
- **No silent overwrites:** the planned numbers never overwrite sets that are already logged.
- **No weights off the plates:** the ± buttons never produce a weight the gym can't load. Steps are 2.5 kg or 5 kg only.
- **No sync breakage:** everything still syncs record by record (see README, "How sync resolves changes").

## Constraints

- Offline-first: all data goes through the Dexie repositories in `wtrack-frontend/src/database/repositories/`. Every write sets `updatedAt`, and every delete records a sync deletion, as the repositories already do.
- **Exercise records:** a new field on `Exercise` needs no Dexie schema version, because only indexed fields are declared. It syncs because the server stores any field the client sends (within `sanitizeRecord`'s limits).
- **Tests:** the project removed its test setup on purpose (commit `5020f92`). Do not add a test framework to the repo. Check logic with scratch scripts outside the repo, plus `npm run typecheck`, `npm run build` and a real-browser run.
- **UI conventions:** built on the shared components, especially `AppNumberInput` (it already has ± buttons), `AppCard`, `AppButton` and `AppBadge`, following the `ui-consistency` process.

## Approaches considered

1. **Draft rows, saved on Done (chosen).** An unfinished exercise shows its planned sets as editable rows held on screen only. Done saves them all as sets and ticks the exercise complete, in one database transaction. A skipped exercise leaves no trace.
2. **Save the planned sets as soon as the exercise opens.** This is what the current "Log N sets" button does. Fewer moving parts, but opening an exercise logs it, and auto-opening the next one would log sets you never did. Rejected for the "no ghost sets" anti-goal.
3. **A separate "quick log" screen or mode.** It would leave the existing card alone, but it adds a second way to do the same thing and a screen to navigate to. Rejected: the point is fewer steps, not another place.

## The design

### Workout: exercise card

**Before Done** (the exercise isn't complete):
- **Rows shown:** sets already logged (if any) come first. Below them come **draft rows** for the rest of the plan, up to the exercise's planned set count.
- **Each row:** the set number, then weight and reps as `AppNumberInput`s with ± buttons. Weight moves by the exercise's step; reps by 1, never below 0. Tapping the number still allows typing.
- **Draft rows** live on screen only. Each can be removed; *(builder's call)* the delete button is kept and removes it from the screen.
- **"Add set"** adds one more draft row, copying the row above.
- **"Done"** is the card's main action. It saves every draft row as a set and marks the exercise complete, in one transaction.

**After Done:**
- The card collapses and the next unfinished exercise opens.
- The saved sets stay editable with the same ± fields. Changes save as they do today: debounced updates to the set.
- Removing a saved set deletes it and renumbers the rest, as today.

**Card details:**
- **Header tick:** stays, and still only toggles complete or not complete. It does not log sets.
- **Done reappears** whenever there are draft rows. For example, Add set on a completed exercise shows Done again, to save that row.
- **Replaced:** the "Log N sets" and "1 Set" buttons go. Done and Add set replace them.

### Workout: planned numbers (double progression)

**Rep range:**
- Comes from the exercise's existing free-text `repRange`.
- Parse two numbers ("8-12", "8–12", "8 to 12") as low–high, and one number ("10") as low = high = 10.
- Anything else, or empty, means 8–12.

**Last session:** the newest earlier session of this exercise that has sets. The Today snapshot already provides it as `historyByExerciseId[exerciseId][0]`.

**If there is a last session,** each draft row copies the matching set by set number from last session. Rows past last session's set count copy its last set. Then:
- **If every set last session reached the top of the range** (reps ≥ high), every row's weight goes up one step and its reps reset to the bottom (low).
- **Otherwise**, rows keep last session's weight and reps exactly. No assumed progress.
- **Bodyweight exception** *(builder's call)*: when the copied weight is 0, the weight is not raised. It's treated as a bodyweight movement, and the reps carry over unchanged.

**Partly logged exercise:** when some sets are already logged today, the remaining draft rows copy the last logged set instead.

**First time doing an exercise** (no last session):
- Reps start at the bottom of the range.
- The weight starts at 0, with "Enter your starting weight" under set 1.
- Typing a weight into any row fills every other row still at its starting value. 0 stays valid, for bodyweight movements.
- *(builder's call)* Not a blank field that blocks Done: the shared number field (`AppNumberInput`, used by 6 screens) only holds numbers, and changing it would reach those screens.

### Workout: weight step

- **New optional field on `Exercise`:** `weightStepKg`, either 2.5 or 5. Missing means 2.5.
- **Where it's set:** the exercise form (Exercise Library and the quick-create from Today) gets a "Weight step" choice of 2.5 kg or 5 kg. The helper text says to use 5 kg for barbell lifts, where a plate goes on each side.
- **Validation:** the repository rejects any other value.

### Workout: which exercise is open

- **When Today's workout loads,** the first exercise that isn't complete opens. If all are complete, none opens.
- **After Done on an exercise:** that card closes and the next exercise after it that isn't complete opens. If there's none after it, the first incomplete one from the top opens; if there's none at all, nothing opens.
- **Manual open and close** stay as they are.

### Meals: "Ate as planned"

- **Where:** a button in the bar above the meal cards, next to "N of M done".
- **What it does:** ticks every planned meal (not extra meals) for today that has food and isn't ticked yet. One tap, one transaction.
- **When it shows:** only while at least one planned meal is unticked.
- Meals can still be unticked one by one, as now.

### Meals: recent foods first

**"Recent" section:** the food picker on Today shows it above the full A–Z list. *(builder's call)* The meal-plan editor on the Meals page, which uses the same picker, stays as it is: Recent is for daily logging.
- **What counts:** foods you added to a meal by hand on Today in the last 30 days (`fromPlan: false`).
- **What doesn't:** planned foods. They are copied into every day automatically, eaten or not, so they would crowd out the foods you actually add by hand.
- **Order:** newest day first, up to 8 foods. Logged items carry no timestamp, and the day is precise enough, so no new field is needed.
- Foods that no longer exist are skipped.
- **Search** filters both sections. The A–Z list doesn't repeat foods already shown under Recent.

**Usual amount:** the servings from the newest hand-added entry of that food.
- **Tapping a recent food** adds it with that amount.
- **Tapping a food you've never logged** adds 1 serving.
- **Each row's label** shows the amount it will add ("2 × 1 scoop").
- **The Servings field:** it stays at 1, as now, with helper text "Recent foods use your usual amount until you change this." *(builder's call)*
- **Once changed:** that amount applies to whichever food you tap next.
- *(builder's call)* Not an empty field: the shared number field only holds numbers.

## Left to the builder

- The exact layout of a set row on narrow phones (360 px wide). The set number, two ± fields and a delete button must fit without horizontal scrolling. Smaller ± buttons or hiding delete behind a menu are both acceptable, if they follow the project's patterns.
- Function names and where the pure logic lives. The current split is pure helpers in the feature's `services/`, and data access in `database/repositories/`.
- How the Today page passes "Done" through to the hook and repository.
