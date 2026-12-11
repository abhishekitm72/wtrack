# Meals and Split lists as cards — short design

**Date:** 2026-12-10
**Status:** awaiting approval

## Why

The meal list (Meals page) and the day list (Split page) look flat. Each is one white panel of thin rows with grey text. The user wants both redesigned from scratch:
- the Split page "same like meal's one";
- on the meal row, the food count removed and the total calories moved to the top right.

The user's standing direction for the UI is simple, normal and easy to read, and not messy.

## Approaches

- **Each item its own card, in the style of Today's meal cards** (picked). The cards have:
  - an icon tile;
  - the key number at the top right;
  - coloured chips.

  The style already exists in the app, so the two lists come to match Today. The user agreed to this direction for meals and asked for the same on Split.
- **Keep one panel and add colour and spacing:** rejected. The rows would stay thin and flat, which is the complaint.
- **A grid of day tiles (a week view):** rejected. Names and chips don't fit at phone width, and it changes how reordering works.

## Design

**Both lists**
- **Cards:** each meal or day is its own card, with the same surface, border, corner radius and soft shadow as Today's cards. Cards are spaced apart with the gap Today uses between cards.
- **Left:** a rounded tile.
- **Line 1:** the name in bold, with the key number at the far right in the accent colour.
- **Line 2:** a small grey pill on the left, with move up, move down and › at the right, in a quieter style than now.
- **Line 3:** chips.
- **Highlight:** an accent outline marks the item open in the side editor. It shows only on wide screens, where the editor sits beside the list. Phones show no highlight; today they show a pink fill that means nothing.
- **Unchanged:** reorder behaviour, the editors, and what tapping opens.

**Meal card**
- **Tile:** fork-and-knife icon on the accent-tinted tile, as on Today.
- **Line 1:** meal name, plus total calories ("360 kcal") at the top right.
- **Line 2:** the time pill (clock + "8:00 AM").
- **Line 3:** protein, carbs and fat chips in the colours Today uses (P blue, C amber, F purple). There is no calories chip, because calories are on line 1.
- **Removed:** the food count ("2 foods").
- **No foods:** "No foods yet" in place of the chips, and no calorie number.

**Split day card**
- **Tile:** "D1"-style day code, filled with the accent colour when it is today.
- **Line 1:** day name, plus the exercise count ("3 exercises") at the top right.
- **Line 2:** a "Today" pill when it is today.
- **Line 3:** exercise names as neutral chips: the first two, then "+N". Long names are cut off with "…".
- **Workout day with no exercises:** "No exercises yet" in place of the chips, and no count.
- **Rest day:** bed icon on a grey tile, the name, and "Rest". There are no chips and no count, and the card is a little quieter than workout days.

## Non-goals and anti-goals
- **Non-goals:** the Today page, the meal editor and the split day editor stay as they are. No new data, and no change to reordering.
- **Anti-goals:**
  - Busier or messier than now.
  - Any sideways scrolling at 360 px.
  - Values written by hand where the theme has them.

## Left to the builder
- Exact sizes, all through the theme.
- Whether the chips and pills reuse Today's existing markup and classes. This is settled by how the project already writes them (ui-consistency counts).
