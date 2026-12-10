import {
  MAX_BODY_FAT_PERCENT,
  MAX_BODY_STAT_NOTE_LENGTH,
  MAX_BODY_WEIGHT_KG,
  MAX_MEASUREMENT_CM,
  MIN_BODY_FAT_PERCENT,
  MIN_BODY_WEIGHT_KG,
  MIN_MEASUREMENT_CM,
} from '../../constants/bodyStats.constants.ts';
import { parseLocalDateKey } from '../../utils/date.ts';
import { generateId } from '../../utils/id.ts';
import { db, type WTrackDatabase } from '../db.ts';
import { recordSyncDeletion } from './syncDeletion.repository.ts';
import type { BodyStatCheckIn, CreateBodyStatInput, UpdateBodyStatInput } from '../types.ts';

function roundTo1(value: number): number {
  return Math.round(value * 10) / 10;
}

function validateRequiredWeight(value: number, label: string): number {
  if (!Number.isFinite(value) || value < MIN_BODY_WEIGHT_KG || value > MAX_BODY_WEIGHT_KG) {
    throw new Error(`${label} must be between ${MIN_BODY_WEIGHT_KG} and ${MAX_BODY_WEIGHT_KG} kg.`);
  }
  return roundTo1(value);
}

function validateOptionalRange(
  value: number | null | undefined,
  min: number,
  max: number,
  label: string,
  unit: string,
): number | null {
  if (value === null || value === undefined) {
    return null;
  }
  if (!Number.isFinite(value) || value < min || value > max) {
    throw new Error(`${label} must be between ${min} and ${max} ${unit}.`);
  }
  return roundTo1(value);
}

function validateNote(note: string | undefined): string {
  const trimmed = (note ?? '').trim();
  if (trimmed.length > MAX_BODY_STAT_NOTE_LENGTH) {
    throw new Error(`Note must be at most ${MAX_BODY_STAT_NOTE_LENGTH} characters.`);
  }
  return trimmed;
}

export async function getAllBodyStats(
  database: WTrackDatabase = db,
): Promise<BodyStatCheckIn[]> {
  const items = await database.bodyStats.toArray();
  return items.sort((a, b) => {
    if (a.date !== b.date) {
      return b.date.localeCompare(a.date);
    }
    return b.createdAt.localeCompare(a.createdAt);
  });
}

export async function createBodyStat(
  input: CreateBodyStatInput,
  database: WTrackDatabase = db,
): Promise<BodyStatCheckIn> {
  parseLocalDateKey(input.date);

  const now = new Date().toISOString();
  const entry: BodyStatCheckIn = {
    id: generateId(),
    date: input.date,
    bodyWeightKg: validateRequiredWeight(input.bodyWeightKg, 'Body weight'),
    bodyFatPercent: validateOptionalRange(
      input.bodyFatPercent,
      MIN_BODY_FAT_PERCENT,
      MAX_BODY_FAT_PERCENT,
      'Body fat',
      '%',
    ),
    neckCm: validateOptionalRange(input.neckCm, MIN_MEASUREMENT_CM, MAX_MEASUREMENT_CM, 'Neck', 'cm'),
    chestCm: validateOptionalRange(input.chestCm, MIN_MEASUREMENT_CM, MAX_MEASUREMENT_CM, 'Chest', 'cm'),
    bellyCm: validateOptionalRange(input.bellyCm, MIN_MEASUREMENT_CM, MAX_MEASUREMENT_CM, 'Belly', 'cm'),
    waistCm: validateOptionalRange(input.waistCm, MIN_MEASUREMENT_CM, MAX_MEASUREMENT_CM, 'Waist', 'cm'),
    hipCm: validateOptionalRange(input.hipCm, MIN_MEASUREMENT_CM, MAX_MEASUREMENT_CM, 'Hip', 'cm'),
    leftArmCm: validateOptionalRange(
      input.leftArmCm,
      MIN_MEASUREMENT_CM,
      MAX_MEASUREMENT_CM,
      'Left arm',
      'cm',
    ),
    rightArmCm: validateOptionalRange(
      input.rightArmCm,
      MIN_MEASUREMENT_CM,
      MAX_MEASUREMENT_CM,
      'Right arm',
      'cm',
    ),
    leftThighCm: validateOptionalRange(
      input.leftThighCm,
      MIN_MEASUREMENT_CM,
      MAX_MEASUREMENT_CM,
      'Left thigh',
      'cm',
    ),
    rightThighCm: validateOptionalRange(
      input.rightThighCm,
      MIN_MEASUREMENT_CM,
      MAX_MEASUREMENT_CM,
      'Right thigh',
      'cm',
    ),
    targetWeightKg: validateOptionalRange(
      input.targetWeightKg,
      MIN_BODY_WEIGHT_KG,
      MAX_BODY_WEIGHT_KG,
      'Target weight',
      'kg',
    ),
    note: validateNote(input.note),
    createdAt: now,
    updatedAt: now,
  };

  await database.bodyStats.add(entry);
  return entry;
}

export async function updateBodyStat(
  id: string,
  input: UpdateBodyStatInput,
  database: WTrackDatabase = db,
): Promise<BodyStatCheckIn> {
  return database.transaction('rw', database.bodyStats, async () => {
    const existing = await database.bodyStats.get(id);
    if (!existing) {
      throw new Error('Body stats check-in not found.');
    }

    const nextDate = input.date ?? existing.date;
    parseLocalDateKey(nextDate);

    const updated: BodyStatCheckIn = {
      ...existing,
      date: nextDate,
      bodyWeightKg:
        input.bodyWeightKg !== undefined
          ? validateRequiredWeight(input.bodyWeightKg, 'Body weight')
          : existing.bodyWeightKg,
      bodyFatPercent:
        input.bodyFatPercent !== undefined
          ? validateOptionalRange(
              input.bodyFatPercent,
              MIN_BODY_FAT_PERCENT,
              MAX_BODY_FAT_PERCENT,
              'Body fat',
              '%',
            )
          : existing.bodyFatPercent,
      neckCm:
        input.neckCm !== undefined
          ? validateOptionalRange(input.neckCm, MIN_MEASUREMENT_CM, MAX_MEASUREMENT_CM, 'Neck', 'cm')
          : existing.neckCm,
      chestCm:
        input.chestCm !== undefined
          ? validateOptionalRange(input.chestCm, MIN_MEASUREMENT_CM, MAX_MEASUREMENT_CM, 'Chest', 'cm')
          : existing.chestCm,
      bellyCm:
        input.bellyCm !== undefined
          ? validateOptionalRange(input.bellyCm, MIN_MEASUREMENT_CM, MAX_MEASUREMENT_CM, 'Belly', 'cm')
          : existing.bellyCm,
      waistCm:
        input.waistCm !== undefined
          ? validateOptionalRange(input.waistCm, MIN_MEASUREMENT_CM, MAX_MEASUREMENT_CM, 'Waist', 'cm')
          : existing.waistCm,
      hipCm:
        input.hipCm !== undefined
          ? validateOptionalRange(input.hipCm, MIN_MEASUREMENT_CM, MAX_MEASUREMENT_CM, 'Hip', 'cm')
          : existing.hipCm,
      leftArmCm:
        input.leftArmCm !== undefined
          ? validateOptionalRange(
              input.leftArmCm,
              MIN_MEASUREMENT_CM,
              MAX_MEASUREMENT_CM,
              'Left arm',
              'cm',
            )
          : existing.leftArmCm,
      rightArmCm:
        input.rightArmCm !== undefined
          ? validateOptionalRange(
              input.rightArmCm,
              MIN_MEASUREMENT_CM,
              MAX_MEASUREMENT_CM,
              'Right arm',
              'cm',
            )
          : existing.rightArmCm,
      leftThighCm:
        input.leftThighCm !== undefined
          ? validateOptionalRange(
              input.leftThighCm,
              MIN_MEASUREMENT_CM,
              MAX_MEASUREMENT_CM,
              'Left thigh',
              'cm',
            )
          : existing.leftThighCm,
      rightThighCm:
        input.rightThighCm !== undefined
          ? validateOptionalRange(
              input.rightThighCm,
              MIN_MEASUREMENT_CM,
              MAX_MEASUREMENT_CM,
              'Right thigh',
              'cm',
            )
          : existing.rightThighCm,
      targetWeightKg:
        input.targetWeightKg !== undefined
          ? validateOptionalRange(
              input.targetWeightKg,
              MIN_BODY_WEIGHT_KG,
              MAX_BODY_WEIGHT_KG,
              'Target weight',
              'kg',
            )
          : existing.targetWeightKg,
      note: input.note !== undefined ? validateNote(input.note) : existing.note,
      updatedAt: new Date().toISOString(),
    };

    await database.bodyStats.put(updated);
    return updated;
  });
}

export async function deleteBodyStat(
  id: string,
  database: WTrackDatabase = db,
): Promise<void> {
  await database.transaction('rw', database.bodyStats, database.syncDeletions, async () => {
    await database.bodyStats.delete(id);
    await recordSyncDeletion('bodyStats', id, database);
  });
}
