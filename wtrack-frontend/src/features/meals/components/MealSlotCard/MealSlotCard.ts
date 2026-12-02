import type { DailyMealSlot } from '../../../../database/index.ts';

export interface MealSlotCardProps {
  slot: DailyMealSlot;
  onToggleComplete: (slotId: string, isCompleted: boolean) => Promise<void>;
  onRequestAddFood: (slot: DailyMealSlot) => void;
  onRemoveItem: (slotId: string, itemId: string) => Promise<void>;
  onDeleteExtraSlot?: (slotId: string) => Promise<void>;
}
