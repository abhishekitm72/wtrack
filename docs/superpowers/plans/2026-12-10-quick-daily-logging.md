# Quick Daily Logging Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Log an exercise with one "Done" tap, using ± steppers and double-progression prefills. Tick all planned meals with one tap, and pick recent foods with their usual amount.

**Architecture:**
- **Pure logic** lives in feature services:
  - `features/today/services/quickLog.service.ts`
  - `features/meals/services/recentFoods.service.ts`
- **Writes** are new repository functions, each in one Dexie transaction.
- **UI** changes are four regions on existing pages, each built from its own one-region checklist.

**Tech Stack:** React 19, MUI 7, Dexie 4 (IndexedDB), TypeScript, Vite 6.

**Spec:** `docs/superpowers/specs/2026-12-10-quick-daily-logging-design.md`

All paths below are relative to `wtrack-frontend/src/` unless they start with `docs/` or `/`.

## Global Constraints

**Values and data:**
- **Weight steps:** 2.5 kg or 5 kg only. A missing `weightStepKg` means 2.5.
- **Default rep range:** 8–12 when `repRange` is empty or unparseable.
- **Recent foods:** up to 8, from the last 30 days, hand-added items only (`fromPlan: false`). Shown only in Today's food picker.
- **No ghost sets:** nothing is written to `workoutSets` until Done.
- **Writes:** every write sets `updatedAt`. Deletes go through the existing functions, which record sync deletions.
- **No new Dexie schema version:** `weightStepKg` is not indexed.

**Testing:**
- **No test framework in the repo** (removed in commit `5020f92`). Tests are scratch scripts in `/private/tmp/claude-501/s/127659418896/scratchpad/quicklog/`.
- **Scratch Vite servers use their own `cacheDir`**, so the user's running `npm run dev` is never disturbed.

**Copy:**
- **Button labels:** Title Case like the family's ("Add Extra Meal"), with "Done" as the user chose it. New labels are "Done", "Add Set" and "Ate as Planned".
- **Weight step field:** label "Weight Step", helper "Use 5 kg for barbell lifts".
- **First-time weight:** helper "Enter your starting weight".
- **Servings field:** helper "Recent foods use your usual amount until you change this."
- **Picker section labels:** "Recent", "All Foods", shown uppercase by CSS.

**Git:** do not commit unless the user asks. The "Commit" steps below are replaced by "leave uncommitted".

## Review Focus

1. **Typing a decimal weight on a saved set** ("22.5") must not jump or lose the ".". Saved rows keep local values and save after `SET_SAVE_DEBOUNCE_MS`. They never re-render from a lagging saved value.
2. **Odd rep ranges:** "10-8", "12", "8–12 reps", "AMRAP" and "" give `{8,12}`-style sane results. Reversed numbers swap, one number means low = high, and anything else means 8–12.
3. **Done tapped twice fast** must not double the sets. The button is disabled while saving.
4. **Last session's weights off the step** (for example 22 kg): ± moves from 22 (19.5, 24.5) and progression adds a step (24.5). There is no snapping.
5. **A recent food deleted from the library**, or a day with no hand-added food: the Recent section skips it or hides, and nothing crashes.

---

### Task 1: Pure workout logic (rep range, step, planned sets, next exercise)

**Files:**
- Create: `features/today/services/quickLog.service.ts`
- Modify: `constants/workout.constants.ts`. Add:
  - `DEFAULT_REP_RANGE = { low: 8, high: 12 } as const`
  - `WEIGHT_STEP_OPTIONS_KG = [2.5, 5] as const`
  - `DEFAULT_WEIGHT_STEP_KG = 2.5`
- Test: `/private/tmp/claude-501/s/127659418896/scratchpad/quicklog/logic.test.mjs`. It loads the module through `createServer({ root, configFile: false, cacheDir: <scratch>/vitecache, server: { middlewareMode: true, hmr: false }, appType: 'custom', optimizeDeps: { noDiscovery: true, include: [] } })` and `ssrLoadModule`, printing `N passed, 0 failed`.

**Interfaces (Produces):**
```ts
export interface RepRange { low: number; high: number }
export interface DraftSet { weightKg: number; reps: number; weightEdited: boolean }
export function parseRepRange(repRange?: string): RepRange
export function resolveWeightStepKg(exercise?: Pick<Exercise, 'weightStepKg'> | null): number   // 2.5 | 5
export function planDraftSets(input: {
  plannedCount: number;                 // exerciseSession.defaultSets
  loggedSets: readonly WorkoutSet[];    // today's sets, any order
  lastSession: ExerciseHistorySession | null;
  repRange?: string;
  weightStepKg: number;
}): { drafts: DraftSet[]; firstTime: boolean }
export function applyDraftWeight(drafts: readonly DraftSet[], index: number, weightKg: number, firstTime: boolean): DraftSet[]
export function pickExerciseToOpen(sessions: readonly Pick<ExerciseSession, 'id' | 'isCompleted'>[], afterId?: string | null): string | null
```

- [ ] **Step 1: Write the failing tests** (in `logic.test.mjs`)
  - **`parseRepRange`:**
    - `'8-12'`, `'8–12'`, `'8 to 12'` and `'8-12 reps'` each give `{8,12}`.
    - `'10-8'` gives `{8,10}`; `'12'` gives `{12,12}`; `''`, `undefined` and `'AMRAP'` give `{8,12}`.
  - **`resolveWeightStepKg`:** `{weightStepKg:5}` gives 5; `{}`, `null` and `{weightStepKg:3}` give 2.5.
  - **`planDraftSets`, progression:**
    - Last session 3×12 at 40 kg, range 8-12, step 2.5, planned 3: drafts are 3×{42.5, 8}; `firstTime` is false.
    - Not all sets at the top (12, 11, 10 at 40): drafts are {40,12}, {40,11}, {40,10}.
    - Planned 4, last session had 3 sets (12, 11, 10): the fourth draft copies the third, {40,10}.
    - Bodyweight: last session 3×12 at 0 kg gives 3×{0,12}, with no increase.
  - **`planDraftSets`, other cases:**
    - Partly logged: 1 logged set {45,9}, planned 3, any history: 2 drafts of {45,9}.
    - All planned sets logged: 0 drafts.
    - No history and no logged sets: 3×{0, low=8}, `firstTime` true.
  - **`applyDraftWeight`:**
    - With `firstTime` true, setting index 0 to 30 gives all three at 30. Index 0 gets `weightEdited` true.
    - After that, setting index 1 to 35 leaves index 0 at 30 (edited) and gives index 2 35.
    - With `firstTime` false, only that index changes.
  - **`pickExerciseToOpen`:**
    - `[a✓, b, c]` gives b on load (no `afterId`), and c after b.
    - `[a, b✓, c✓]` after c gives a.
    - All complete gives null.

- [ ] **Step 2: Run the tests, confirm they fail.** Run `node /private/tmp/claude-501/s/127659418896/scratchpad/quicklog/logic.test.mjs`. Expected: an error loading the missing module.

- [ ] **Step 3: Implement the functions in `quickLog.service.ts`.**
  - `parseRepRange`: take the first two integers in the string.
  - `planDraftSets`:
    - With logged sets, copy the highest-numbered one.
    - Otherwise, map row i to `lastSession.sets[min(i, len-1)]`, sorted by `setNumber`.
    - Progression: when every last-session set has `reps >= high` and that set's weight is > 0, the weight becomes weight + step and reps become low.

- [ ] **Step 4: Run the tests and confirm they pass.** Expected: `N passed, 0 failed`.

- [ ] **Step 5:** `cd wtrack-frontend && npm run typecheck`. Expected: no output after the two `tsc` lines.

### Task 2: Weight step on exercises (data and exercise form)

**Files:**
- Modify: `database/types.ts`. Add `weightStepKg?: number` to `Exercise`, `CreateExerciseInput` and `UpdateExerciseInput`.
- Modify: `database/repositories/exercise.repository.ts`. Add `validateWeightStepKg(value?: number): number`, which accepts only `WEIGHT_STEP_OPTIONS_KG` and defaults to 2.5. Use it in `createExercise` and in `updateExercise` (when present; otherwise keep `existing.weightStepKg ?? 2.5`). Any other value throws `"Weight step must be 2.5 or 5 kg."`.
- Modify: `features/exercises/services/exercise.service.ts`. Add `weightStepKg: number` to `ExerciseFormValues`. Its initial value is `exercise?.weightStepKg ?? DEFAULT_WEIGHT_STEP_KG`.
- Modify: `features/exercises/components/ExerciseFormDialog/ExerciseFormDialog.tsx`. Add the field and pass `weightStepKg` in `onSubmit`.
- Modify: `constants/workout.constants.ts`. Add `WEIGHT_STEP_SELECT_OPTIONS = [{ value: '2.5', label: '2.5 kg' }, { value: '5', label: '5 kg' }]`, shaped like `PROFILE_GENDER_OPTIONS`.
- Test: `/private/tmp/claude-501/s/127659418896/scratchpad/quicklog/data.test.mjs`. It uses Dexie on `fake-indexeddb` the way `/private/tmp/claude-501/s/127659418896/scratchpad/synctest/e2e.test.mjs` does (`import 'fake-indexeddb/auto'`, a fresh `WTrackDatabase` per test).

**One-region checklist B** (exercise form, "Weight Step" field):
- A form choice field is written as `AppTextField` with `select` and an `options` constant. That's 2 of 2 choice fields inside forms (AuthPage and ProfilePage gender), settled at level 6.
- Label "Weight Step", helper "Use 5 kg for barbell lifts". Label case follows the form's neighbours, "Default Sets" and "Rep Range".
- Placed in the `wtrack-exercise-form__prescription` group after Rep Range, before Notes. Disabled while submitting, like its neighbours.
- No new CSS values. If the group needs one, use theme variables only (`var(--spacing-*)`).

- [ ] **Step 1: Write the failing tests:**
  - `createExercise({…, weightStepKg: 5})` stores 5, and leaving it out stores 2.5.
  - `createExercise({…, weightStepKg: 3})` rejects with "Weight step must be 2.5 or 5 kg.".
  - `updateExercise(id, {name:'x'})` keeps the existing step.
- [ ] **Step 2: Run them and confirm they fail.** Run `node …/quicklog/data.test.mjs`.
- [ ] **Step 3: Implement the data part, then the form field** from checklist B.
- [ ] **Step 4: Run the tests and typecheck;** both pass.
- [ ] **Step 5: UI check:** a separate agent checks region B against checklist B (`ui-consistency:verifying`), with one calibration plant at that position. Fix and recheck at most twice.

### Task 3: Save an exercise with Done (repository and hook)

**Files:**
- Modify: `database/repositories/workoutSet.repository.ts`:
  - Add `completeExerciseWithSets`.
  - Remove `addSetToExerciseSession` and `logDefaultSetsForExerciseSession`; only the hook used them.
  - Remove `computeNextSetPrefill` from `exerciseHistory.service.ts` and `FALLBACK_SET_*` from the constants once nothing imports them.
- Modify: `features/today/hooks/useTodayWorkout.ts`. Add `completeExercise`; remove `logDefaultSets` and `addSet`.
- Test: `…/quicklog/data.test.mjs`.

**Interfaces (Produces):**
```ts
// workoutSet.repository.ts
export async function completeExerciseWithSets(
  exerciseSessionId: string,
  drafts: readonly { weightKg: number; reps: number }[],
  database?: WTrackDatabase,
): Promise<{ exerciseSession: ExerciseSession; sets: WorkoutSet[] }>
// useTodayWorkout.ts (result)
completeExercise: (exerciseSessionId: string, drafts: readonly { weightKg: number; reps: number }[]) => Promise<void>
```

- [ ] **Step 1: Write the failing tests:**
  - With 1 existing set and drafts `[{40,10},{40,9}]`, the result has setNumbers 1, 2, 3. The new sets carry those values, the session has `isCompleted` true, and `updatedAt` is set on both.
  - With an empty `drafts` array, nothing is added and the session is still marked complete.
  - A draft with weight −1 throws, nothing is written, and the session stays incomplete. That makes it one transaction.
- [ ] **Step 2: Run them and confirm they fail.**
- [ ] **Step 3: Implement it.**
  - One transaction over `exerciseSessions` and `workoutSets`.
  - Validate with the existing `validateWeightKg` and `validateReps`.
  - Number the new sets after the current maximum.
  - Wire `completeExercise` to the repository, then `loadSnapshot(false)`.
- [ ] **Step 4: Run the tests and typecheck;** both pass.

### Task 4: Exercise card with ± rows, Done, and auto-open (UI region A)

**Files:**
- Modify: `features/today/components/WorkoutSetRow/WorkoutSetRow.tsx`, `.ts`, `.css`
- Modify: `features/today/components/ExerciseSessionCard/ExerciseSessionCard.tsx`, `.ts`, `.css`
- Modify: `features/today/pages/TodayPage/TodayPage.tsx`

**Interfaces (Consumes):** Task 1's `planDraftSets`, `applyDraftWeight`, `pickExerciseToOpen`, `resolveWeightStepKg`. Task 3's `completeExercise`.

**Interfaces (Produces):**
```ts
// WorkoutSetRow.ts — a controlled row
export interface WorkoutSetRowProps {
  setNumber: number; weightKg: number; reps: number; weightStepKg: number;
  isPR?: boolean; positiveDelta?: string | null; weightHelperText?: string; disabled?: boolean;
  onChange: (patch: { weightKg?: number; reps?: number }) => void;
  onDelete: () => void;
}
// WorkoutSetRow.tsx also exports LoggedSetRow: same look, holds local values and saves after
// SET_SAVE_DEBOUNCE_MS through onSave(setId, patch); flushes on unmount (today's behaviour).
// ExerciseSessionCard.ts — props change
//   remove: onLogDefaultSets, onAddSet
//   add:    repRange?: string; weightStepKg: number;
//           onDone: (drafts: readonly { weightKg: number; reps: number }[]) => Promise<void>
```

**One-region checklist A** (Today exercise card: set rows and actions):

*Set rows*
1. Weight and reps go through the shared `AppNumberInput`; it reaches 6 files, settled at level 4. The current raw `TextField`s bypassed it.
   - `size="small"`.
   - Weight: `allowDecimal`, `unit="kg"`, `step={weightStepKg}`, `min={MIN_SET_WEIGHT_KG}`, `max={MAX_SET_WEIGHT_KG}`.
   - Reps: `step={1}`, `min={MIN_SET_REPS}`, `max={MAX_SET_REPS}`.
   - Keep the current `ariaLabel`s: "Set N weight in kg" and "Set N repetitions".
2. Draft and saved rows look the same: one row component, no second look.
   - The set number `Typography` is kept as it is.
   - Delete stays an `IconButton` with `size="small"`, `color="error"`, `DeleteOutlineIcon fontSize="small"` and the label "Delete set N".
   - PR and delta badges stay on saved rows.
3. On a first-time exercise, set 1's weight shows helper text "Enter your starting weight", through `AppNumberInput`'s `helperText`.

*Actions*
4. "Done" replaces "Log N sets" at the same position, written the same way:
   - MUI `Button` with `startIcon={<CheckIcon fontSize="small" />}`.
   - Its class takes over the `__log-btn` declarations unchanged: flex 1, `--touch-target-min`, `--radius-md`, `--color-primary-subtle`, `--color-primary`, semibold, and the hover rule.
   - Disabled while saving.
   - Shown when the exercise isn't complete, or when there are draft rows.
5. "Add Set" replaces "1 Set" at the same position, written the same way: `Button` with `AddIcon fontSize="small"` and the `__add-set-btn` class. It adds a draft row copying the row above.

*Unchanged, and the page*
6. Header (tick, title, badges, subtitle, chevron), notes and history: unchanged.
7. A failed Done shows through TodayPage's existing `AppToast` via `setActionError` ("Unable to save exercise."). That is the page's pattern for every action.
8. Set row width: it must fit 360 px with no horizontal scroll. Use theme spacing variables only; there are no literals (`ui-consistency:values`).

*Not changed:* the header tick only toggles completion, as now.

- [ ] **Step 1: Rework `WorkoutSetRow`** into the controlled row plus `LoggedSetRow`, per checklist A items 1–3.
- [ ] **Step 2: Rework `ExerciseSessionCard`:**
  - Hold `drafts` in state, initialised from `planDraftSets` and reset when `[exerciseSession.id, sets.length]` changes.
  - Render saved rows as `LoggedSetRow` and draft rows as `WorkoutSetRow`, through `applyDraftWeight`.
  - Done calls `onDone(drafts)`; Add Set appends a draft. Items 4–7.
- [ ] **Step 3: Update `TodayPage`:**
  - Pass `repRange` and `weightStepKg` from `exercisesById`.
  - `onDone` runs `completeExercise`, then `setExpandedIds(new Set([pickExerciseToOpen(next, id)].filter(Boolean)))`, using the updated sessions.
  - Replace the load effect's "first exercise" with `pickExerciseToOpen(sessions)`.
- [ ] **Step 4:** run `npm run typecheck` and `npm run build`; both are clean.
- [ ] **Step 5: Browser check** (Chrome via playwright-core on an isolated server, `cacheDir` in scratch), logged in as the dev user, at a 360 px viewport:
  - Create a split with one exercise of 3 sets and "8-12".
  - The first time: rows show 0 kg with the helper text. Typing 40 in set 1 fills all three.
  - Done logs 3 sets, the card collapses, and the next exercise opens.
  - Reload: next day's plan (simulated by putting the history date in the past) shows 42.5 × 8 when all sets were 12.
  - No horizontal scroll at 360 px.
- [ ] **Step 6: UI check:** a separate agent checks region A against checklist A, with one plant. Fix and recheck at most twice.

### Task 5: Meals data (tick planned meals, recent foods)

**Files:**
- Create: `features/meals/services/recentFoods.service.ts`
- Modify: `database/repositories/dailyMealLog.repository.ts`. Add `completePlannedMealSlots` and `getRecentFoods`.
- Modify: `features/meals/hooks/useTodayMeals.ts`. Add `recentFoods` and `ateAsPlanned`; load recent foods with the snapshot.
- Test: `…/quicklog/logic.test.mjs` (pure) and `…/quicklog/data.test.mjs`.

**Interfaces (Produces):**
```ts
// recentFoods.service.ts
export interface RecentFood { food: FoodItem; usualServings: number }
export function pickRecentFoods(
  days: readonly { date: string; slots: readonly DailyMealSlot[] }[],
  foodsById: ReadonlyMap<string, FoodItem>,
  limit?: number,                          // default 8
): RecentFood[]
// dailyMealLog.repository.ts
export async function completePlannedMealSlots(dailyMealLogId: string, database?: WTrackDatabase): Promise<DailyMealSlot[]>
export async function getRecentFoods(todayKey: string, database?: WTrackDatabase): Promise<RecentFood[]>  // last 30 days incl. today
// useTodayMeals result
recentFoods: RecentFood[];
ateAsPlanned: () => Promise<void>;
```

- [ ] **Step 1: Write the failing tests.**
  - **`pickRecentFoods`:**
    - Days are given unsorted. The result is ordered newest day first; within a day, later slots and later items come first.
    - Only `fromPlan: false` items count.
    - Each food appears once, with the servings from its newest entry.
    - Foods missing from `foodsById` are skipped, and the result is capped at the limit.
  - **`completePlannedMealSlots`:**
    - It ticks non-extra slots that have items and aren't ticked.
    - It leaves extra slots and empty slots alone.
    - It returns only the slots it changed, with `updatedAt` set.
  - **`getRecentFoods`:** an entry 31 days ago is excluded and one 30 days ago is included.
- [ ] **Step 2: Run them and confirm they fail.**
- [ ] **Step 3: Implement it.**
  - `getRecentFoods` reads `dailyMealLogs.where('date').between(from, todayKey, true, true)`, then the slots by `dailyMealLogId`, then `pickRecentFoods`.
  - `ateAsPlanned` calls `completePlannedMealSlots(snapshot.log.id)` and refreshes.
- [ ] **Step 4: Run the tests and typecheck;** both pass.

### Task 6: "Ate as Planned" button (UI region C)

**Files:** Modify `features/meals/components/TodayMealsSection/TodayMealsSection.tsx` and `.css`.

**One-region checklist C** (Today meals section bar):
1. Written like the family's 3 of 3 small inline actions (WorkoutHero ×2, MealSlotCard Add): `Button` with `size="small"`, `startIcon={<DoneAllIcon fontSize="small" />}` and the label "Ate as Planned". Settled at level 6.
2. Placed in `wtrack-today-meals__section-bar` on the right, before "N of M done". The progress text and button sit in one group, spaced with `var(--spacing-2)`. No section bar has a button yet; this is a new position.
3. Shown only while a planned slot (`!isExtra`) with items is unticked. Disabled while saving.
4. Failure: shown through the section's existing `AppToast`, via a local action-error state, matching TodayPage's `actionError` pattern.
5. Values through theme variables only.

- [ ] **Step 1: Implement checklist C**, wired to `ateAsPlanned`.
- [ ] **Step 2:** `npm run typecheck` and `npm run build` are clean.
- [ ] **Step 3: Browser check:**
  - Make a meal plan with two meals that have foods.
  - The button shows; tap it, and both meals are ticked and the button disappears.
  - Untick one, and the button returns.
- [ ] **Step 4: UI check:** a separate agent checks region C, with one plant. Fix and recheck at most twice.

### Task 7: Recent foods in the food picker (UI region D)

**Files:**
- Modify: `features/meals/components/FoodPickerDialog/FoodPickerDialog.tsx`, `.ts`, `.css`
- Modify: `TodayMealsSection.tsx`, to pass `recentFoods` and handle `onSelectFood(foodId, servings)` as now.

**Interfaces:** `FoodPickerDialogProps` gains `recentFoods?: readonly RecentFood[]`. Only TodayMealsSection passes it; the Meals plan editor is unchanged.

**One-region checklist D** (food picker list and servings field):
1. Section labels "Recent" and "All Foods" are spans with the family's eyebrow declarations: `--font-size-xs`, `--font-weight-semibold`, `letter-spacing: 0.08em`, `uppercase`, `--color-text-secondary`. That's 2 of 2 section labels (TodayPage and TodayMealsSection eyebrows). Defined in `FoodPickerDialog.css` under this component's own class.
2. Recent rows use the same `ListItemButton` markup and classes as the A–Z rows (`__item`, `__item-top`, `__item-name`, `__serving-label`, `__item-sub`).
   - The serving label and macros show the amount that row will add.
   - Search filters both lists, and the A–Z list leaves out foods shown under Recent.
   - Recent is hidden when empty.
3. Servings field: the shared `AppNumberInput` is kept as it is (value 1, the same steps).
   - Helper text "Recent foods use your usual amount until you change this."
   - Once the field is changed while the dialog is open, every row uses the field's amount. It resets on open, as now.
4. Without `recentFoods` (the Meals plan editor), the dialog renders exactly as today.

- [ ] **Step 1: Implement checklist D.**
- [ ] **Step 2:** `npm run typecheck` and `npm run build` are clean.
- [ ] **Step 3: Browser check:**
  - Add "Oats" with servings 2 to a meal by hand. Reopen the picker: Oats is under Recent with "2 × …", and tapping it adds 2 servings.
  - Change Servings to 3: Oats now adds 3.
  - The meal-plan editor's picker shows no Recent section.
- [ ] **Step 4: UI check:** a separate agent checks region D, with one plant. Fix and recheck at most twice.

### Task 8: Whole-change verification

- [ ] **Step 1: Run everything:**
  - `node …/quicklog/logic.test.mjs` and `node …/quicklog/data.test.mjs`: all pass.
  - The scratch sync suite `node /private/tmp/claude-501/s/127659418896/scratchpad/synctest/e2e.test.mjs`: `20 passed, 0 failed`.
  - `npm run typecheck` and `npm run build`: clean.
- [ ] **Step 2: Chrome walk-through** of a full day at 360 px: log 2 exercises with Done, use Ate as Planned, add a recent food. Check for no console errors and no horizontal scroll.
- [ ] **Step 3: Report to the user:** what changed, the calls made, what wasn't checked, and that nothing is committed.
