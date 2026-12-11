# Meals and Split Cards Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Turn the meal rows on the Meals page and the day rows on the Split page into separate cards in the style of Today's meal cards. Each card has:
- calories or the exercise count at the top right;
- coloured macro chips or exercise-name chips;
- quieter reorder buttons;
- a highlight on wide screens only.

**Architecture:**
- **Card frame:** each row component (`MealRow`, `SplitDayCard`) renders a shared `AppCard`, with a CSS grid inside it (tile | title + value | meta + actions | chips).
- **Tapping:** a transparent `<button>` stretched over the whole card opens the editor. The reorder buttons sit above it.
- **List containers:** they lose their panel styling and become a column of cards with a gap.
- **Macro chips:** `MacroSummary` gets an optional `showCalories` switch.

**Tech Stack:** React 19, MUI 7, plain CSS with theme custom properties, Vite 6.

**Spec:** `docs/superpowers/specs/2026-12-10-meals-split-cards-design.md`

## Global Constraints

- Values only through the theme: `var(--spacing-*)`, `var(--font-size-*)`, `var(--font-weight-*)`, `var(--radius-*)`, `var(--color-*)`, `var(--shadow-*)`. The tile size `2.25rem` and the icon-button size `2rem` are the existing rules' sizes, kept as they are.
- No horizontal scroll at 360 px.
- The editors, reordering and what tapping opens stay unchanged. The Today page looks exactly as before.
- Copy:
  - "No foods yet" (existing);
  - "No exercises yet" (new);
  - "Rest" (existing);
  - "Today" (existing);
  - "{n} kcal";
  - "{n} exercise(s)".
- No test framework in the repo. Verify with a scratch Chrome script (`/private/tmp/claude-501/s/127659418896/scratchpad/browser/cards.mjs`, isolated Vite server with its own cacheDir), `npm run typecheck` and `npm run build`.
- Don't commit unless the user asks.

## Review Focus

1. **Long names** (a 30-character meal or day name, or a long exercise name) are cut off with "…" and never push the value or the buttons off the card.
2. **Tapping a move button** reorders without also opening the editor (the stretched trigger sits underneath).
3. **Keyboard:** Tab reaches "Edit {name}" and then each move button, and the focus ring is visible around the card.
4. **A meal with 0-kcal foods** (water) shows "0 kcal" and the chips, not "No foods yet".
5. **Dark theme:** the tile, pills and chips use theme colours that exist in both themes.

## One-region checklists (ui-consistency; reference Today's `MealSlotCard`, named in the approved design, level 3)

**Bound:**
- **Family:** the list-item cards on the Today, Meals and Split pages.
- **Theme:** `src/styles/variables.css`, `themes.css` and `mui-theme.ts`, used by the single app. There is no DESIGN.md.

**Checklist E — meal card (Meals page list):**
1. **Card holder:** the shared `AppCard` with `clickable` and `selected`, and `className="wtrack-meal-card"` adding `position: relative`. `AppCard` reaches 15 files, settled at level 4. The page passes `selected` only when `isDesktop` (design, level 1).
2. **Open the editor:** a native `<button>` named "Edit {title}" (the existing aria-label), stretched with `position: absolute; inset: 0` and transparent. It comes right after the title in DOM order and is the first thing a keyboard reaches. It has a focus-visible outline: `2px solid var(--color-primary)`, `outline-offset: -2px`, `border-radius: var(--radius-card)`. The actions sit above it (`position: relative; z-index: 1`), with `pointer-events: none` except on the buttons' spans, so the › opens the editor. *(Updated in the final fix pass.)*
3. **Tile:** a 2.25rem square, `--radius-sm`, holding `RestaurantIcon fontSize="small"`.
   - Colour pair: `--color-primary` on `--color-primary-subtle`. That is the family's accent pairing (the Add and Ate as Planned pills).
   - Size and radius come from the existing split tile rule.
4. **Title:** `Typography variant="h4" component="h3"`, the reference's title bundle (1 of 1), one line with "…".
5. **Value:** the number in `--font-size-md`, `--font-weight-bold`, `--color-primary`, then "kcal" in `--font-size-xs`, `--font-weight-semibold`, `--color-text-secondary`. It is on the scale and new here, since no list card shows a value yet. Shown only when the meal has foods.
6. **Time pill:** the reference's `__time-pill` declarations (`--radius-full`, `--color-bg-subtle`, `--color-border`, `--color-text-secondary`, `--font-size-2xs`, semibold, with `AccessTimeIcon fontSize="inherit"`). Written in `MealRow.css`, copied from the reference.
7. **Actions:** the existing `IconButton`s (size small, `__icon-btn` rule: 2rem; `--color-text-muted` only when not disabled, so a dead arrow keeps MUI's disabled grey) and the chevron. *(Updated in the final fix pass.)*
8. **Chips:** the shared `MacroSummary` with `showCalories={false}` (level 4: shared piece, extended with a default-on prop). Empty meal: "No foods yet" in `--font-size-xs`, `--color-text-secondary`.
9. **Removed:** the "N foods" count and the old one-line summary.
10. **Spacing:**
    - inside the card, column gap `--spacing-3` (tile to text, as the split trigger has) and row gap `--spacing-2` (as the reference header has);
    - card padding from `AppCard` (`--card-padding`);
    - list gap between cards `--spacing-3` (2 of 2: Today's `exercises-col` and `slots-col`).
11. **Container:** `.wtrack-meals-hub__list` loses its border, background, radius, overflow and divider rule, and becomes a flex column with `gap: var(--spacing-3)`.

**Checklist F — split day card (Split page list):** written the same as E items 1–2, 4, 7 and 10–11 (with `.wtrack-split-page__list`), and:
1. **Tile:** the existing split tile rules, kept: D-code on `--color-bg-subtle` / `--color-text-secondary`; today on `--color-primary` / `--color-on-primary`; rest uses `HotelIcon` with `--color-text-muted`.
2. **Value:** the exercise count, written like E5: the number plus "exercise" or "exercises" (the singular for 1). Shown only on workout days that have exercises.
3. **Meta:** the shared `AppBadge label="Today" tone="primary"` on today's day *(updated in the final fix pass; it was a hand-written pill)*. On rest days, the text "Rest" (`--font-size-xs`, `--color-text-secondary`).
4. **Chips:**
   - the first two exercise names as neutral pills: `MacroSummary`'s pill box (`--spacing-1` / `--spacing-2` padding, `--radius-full`, `--font-size-xs`) with the time pill's neutral pairing (`--color-bg-subtle`, `--color-border`, `--color-text-secondary`);
   - `max-width: 100%` with "…";
   - then a "+N" pill when there are more.
   - A workout day with none shows "No exercises yet".
5. **Rest card:** `AppCard` `className` modifier `wtrack-split-card--rest` with `background-color: var(--color-bg-subtle)`, and `box-shadow: none` only when not selected. Its working arrows and chevron use `--color-text-secondary` *(updated in the final fix pass)*. It has no chips and no value.
6. **Exercise names:** the page passes `exerciseNames: string[]`, built with `resolveDayExercises` in the day's order, one per assignment. An exercise missing from the library is shown as `REMOVED_EXERCISE_LABEL` ("Removed exercise", shared with the editor) *(updated in the final fix pass)*.

**Not read (cost kept low):** the other pages' cards beyond Today's `MealSlotCard`, contrast values, and the dark theme's colour values (left to the Chrome check and the UI checker).

---

### Task 1: Failing Chrome check for both pages

**Files:** Create `/private/tmp/claude-501/s/127659418896/scratchpad/browser/cards.mjs`.

- [ ] **Step 1: Write the check.** It seeds:
  - foods: Oats, Eggs, Rice and Chicken Breast;
  - meals: Breakfast (Oats + 3 Eggs, 360 kcal), Lunch (2 Rice + 1.5 Chicken Breast) and Dinner (empty);
  - a 5+2 split: Push (3 exercises), Pull (3), Legs (3), Upper (5), day 5 with no exercises, and 2 rest days.

  At 360 px it asserts:
  - **Meals:**
    - 3 `.wtrack-app-card` in `.wtrack-meals-hub__list`;
    - none `--selected`;
    - Breakfast `.wtrack-meal-card__value` reads "360 kcal", on the title's line and to its right;
    - no text matching `/\d+ foods?/`;
    - 0 calorie pills and 2 protein pills in the list;
    - Dinner shows "No foods yet" and has no value;
    - tapping Breakfast's chips opens a dialog;
    - tapping "Move Lunch up" reorders (Lunch first) and no dialog opens;
    - no horizontal scroll.
  - **Today:** at least 1 calorie pill in `.wtrack-meal-slot`.
  - **Split:**
    - 7 cards, none selected;
    - Push value "3 exercises" with chips ["Bench Press", "Incline Dumbbell Press", "+1"];
    - Upper chips end with "+3";
    - exactly 1 "Today" pill;
    - day 5 shows "No exercises yet" and no value;
    - 2 cards with `wtrack-split-card--rest` and no chips;
    - tapping Push's chips opens a dialog;
    - no horizontal scroll.

  At 1100 px it asserts exactly 1 selected card on each page.
- [ ] **Step 2: Run it.** Expected: FAIL on the card counts and values (the current rows).

### Task 2: `MacroSummary` calories switch and the meal card

**Files:** Modify:
- `src/components/MacroSummary/MacroSummary.ts` and `.tsx`;
- `src/features/meals/components/MealRow/MealRow.tsx` and `.css`;
- `src/features/meals/pages/MealsHubPage/MealsHubPage.tsx` and `.css`.

**Interfaces:** `MacroSummaryProps.showCalories?: boolean` (default `true`). `MealRowProps` is unchanged.

- [ ] **Step 1:** Add `showCalories`. Rebuild `MealRow` per checklist E. In `MealsHubPage`, pass `selected={isDesktop && selectedMeal?.id === meal.id}` and restyle `__list`.
- [ ] **Step 2:** Run `cards.mjs`. Expected: the Meals and Today lines PASS.

### Task 3: Split day card

**Files:** Modify:
- `src/features/split/components/SplitDayCard/SplitDayCard.ts`, `.tsx` and `.css`;
- `src/features/split/pages/SplitPage/SplitPage.tsx` and `.css`.

**Interfaces:**
- `SplitDayCardProps.exerciseNames: string[]`.
- `formatDayExerciseCount(day): string | null` replaces `formatDaySubtitle`. It returns "1 exercise" or "N exercises" for workout days with exercises, and null otherwise.

- [ ] **Step 1:** Rebuild per checklist F. `SplitPage` builds the names from its `exercises` by id in `day.exercises` order, and passes `selected={isDesktop && …}`.
- [ ] **Step 2:** Run `cards.mjs`. Expected: every line PASS, no page errors.

### Task 4: Verify

- [ ] **Step 1:** Run `npm run typecheck` and `npm run build` (clean), plus the earlier browser scripts (`fullday`, `task67`, `drafts`, `uifixes`): no failures.
- [ ] **Step 2:** Look at screenshots at 360 px and 1100 px, including a 30-character name.
- [ ] **Step 3:** A separate checker checks regions E and F (`ui-consistency:verifying`), with one calibration plant at E. Fix, and recheck at most twice.
- [ ] **Step 4:** One fresh reviewer reviews the change. Fix Critical and Important findings with a failing check first.

## Follow-up: one shared card (done after the build, on the user's yes)

The card frame that E and F each wrote is now the shared `ListCard` in `wtrack-frontend/src/components/ListCard/`, exported from `components/index.ts`. It holds the AppCard frame, the stretched trigger, tile tones (`neutral`, `primary-subtle`, `primary`, `muted`), the value, the meta slot, the move buttons and ›, the chips row with `emptyText`, and the `quiet` variant for rest days. `MealRow` keeps only its time pill; `SplitDayCard` keeps the rest label and exercise-name chips. Nothing the user sees changes, except that the meal card's empty text sits about 4 px higher, the way the split card's already did.
