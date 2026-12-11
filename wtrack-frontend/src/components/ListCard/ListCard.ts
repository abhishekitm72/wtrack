import type { ReactNode } from 'react';

/** The tile's colours: neutral grey, a soft accent, the full accent, or a faint tile for quiet cards. */
export type ListCardTileTone = 'neutral' | 'primary-subtle' | 'primary' | 'muted';

/** The number at the top right, drawn as a bold amount and a small unit ("360 kcal"). */
export interface ListCardValue {
  amount: number;
  unit: string;
}

export interface ListCardProps {
  /** The card's name, shown as its heading. */
  title: string;
  /** Accessible name of the whole-card button, e.g. "Edit Breakfast". */
  openLabel: string;
  onOpen: () => void;
  /** Names the item in the move buttons' labels: "Move {moveLabel} up". */
  moveLabel: string;
  canMoveUp: boolean;
  canMoveDown: boolean;
  onMoveUp: () => void;
  onMoveDown: () => void;
  /** What the square tile on the left holds: an icon or a short code. */
  tile: ReactNode;
  tileTone?: ListCardTileTone;
  value?: ListCardValue | null;
  /** Line 2, beside the move buttons: a pill, a badge or a short label. */
  meta?: ReactNode;
  /** Line 3. When absent, emptyText is shown there; when both are absent the card has two lines. */
  chips?: ReactNode;
  emptyText?: string;
  selected?: boolean;
  /** A grey, flat card for an item that needs less attention, such as a rest day. */
  quiet?: boolean;
  className?: string;
}

export function getListCardClassName(quiet: boolean, className?: string): string {
  return ['wtrack-list-card', quiet ? 'wtrack-list-card--quiet' : '', className ?? '']
    .filter(Boolean)
    .join(' ');
}

export function getListCardTileClassName(tone: ListCardTileTone): string {
  return `wtrack-list-card__tile wtrack-list-card__tile--${tone}`;
}
