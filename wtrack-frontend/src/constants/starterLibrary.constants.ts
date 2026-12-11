import type { CreateFoodInput } from '../database/types.ts';

/*
 * The starter library every account gets once (see starterLibrary.repository.ts).
 * Exercises carry their body part in their notes; foods are one part of a plate each, with
 * typical home-style values that people can edit. A katori of a cooked dish is 150 g.
 */

export interface StarterExercise {
  name: string;
  bodyPart: string;
  defaultSets: number;
  repRange: string;
  /** 5 kg for big barbell lifts and machines; 2.5 kg for dumbbells, cables, curls and bodyweight */
  weightStepKg: number;
}

const exercise = (
  bodyPart: string,
  name: string,
  defaultSets: number,
  repRange: string,
  weightStepKg: number,
): StarterExercise => ({ name, bodyPart, defaultSets, repRange, weightStepKg });

export const STARTER_EXERCISES: readonly StarterExercise[] = [
  exercise('Chest', 'Barbell Bench Press', 4, '6-10', 5),
  exercise('Chest', 'Incline Dumbbell Press', 3, '8-12', 2.5),
  exercise('Chest', 'Flat Dumbbell Press', 3, '8-12', 2.5),
  exercise('Chest', 'Cable Fly', 3, '12-15', 2.5),
  exercise('Chest', 'Pec Deck Machine', 3, '12-15', 5),
  exercise('Chest', 'Push-Up', 3, '10-20', 2.5),
  exercise('Chest', 'Chest Dip', 3, '8-12', 2.5),
  exercise('Back', 'Deadlift', 3, '4-6', 5),
  exercise('Back', 'Lat Pulldown', 3, '8-12', 5),
  exercise('Back', 'Pull-Up', 3, '6-10', 2.5),
  exercise('Back', 'Barbell Row', 3, '6-10', 5),
  exercise('Back', 'Seated Cable Row', 3, '8-12', 5),
  exercise('Back', 'One-Arm Dumbbell Row', 3, '8-12', 2.5),
  exercise('Shoulders', 'Barbell Overhead Press', 4, '6-10', 5),
  exercise('Shoulders', 'Seated Dumbbell Shoulder Press', 3, '8-12', 2.5),
  exercise('Shoulders', 'Dumbbell Lateral Raise', 3, '12-15', 2.5),
  exercise('Shoulders', 'Cable Lateral Raise', 3, '12-15', 2.5),
  exercise('Shoulders', 'Reverse Pec Deck', 3, '12-15', 5),
  exercise('Shoulders', 'Face Pull', 3, '12-15', 2.5),
  exercise('Traps', 'Barbell Shrug', 3, '10-15', 5),
  exercise('Biceps', 'Barbell Curl', 3, '8-12', 2.5),
  exercise('Biceps', 'Dumbbell Curl', 3, '10-12', 2.5),
  exercise('Biceps', 'Hammer Curl', 3, '10-12', 2.5),
  exercise('Biceps', 'Preacher Curl', 3, '10-12', 2.5),
  exercise('Biceps', 'Cable Curl', 3, '12-15', 2.5),
  exercise('Triceps', 'Triceps Pushdown', 3, '10-15', 2.5),
  exercise('Triceps', 'Overhead Cable Triceps Extension', 3, '10-15', 2.5),
  exercise('Triceps', 'Skull Crusher', 3, '8-12', 2.5),
  exercise('Triceps', 'Close-Grip Bench Press', 3, '6-10', 5),
  exercise('Triceps', 'Bench Dip', 3, '10-15', 2.5),
  exercise('Quads', 'Barbell Back Squat', 4, '5-8', 5),
  exercise('Quads', 'Leg Press', 3, '8-12', 5),
  exercise('Quads', 'Leg Extension', 3, '12-15', 5),
  exercise('Quads', 'Dumbbell Walking Lunge', 3, '10-12', 2.5),
  exercise('Quads', 'Bulgarian Split Squat', 3, '8-12', 2.5),
  exercise('Quads', 'Goblet Squat', 3, '10-12', 2.5),
  exercise('Hamstrings', 'Romanian Deadlift', 3, '8-10', 5),
  exercise('Hamstrings', 'Lying Leg Curl', 3, '10-12', 5),
  exercise('Hamstrings', 'Seated Leg Curl', 3, '10-12', 5),
  exercise('Glutes', 'Barbell Hip Thrust', 3, '8-12', 5),
  exercise('Glutes', 'Cable Glute Kickback', 3, '12-15', 2.5),
  exercise('Glutes', 'Hip Abduction Machine', 3, '12-15', 5),
  exercise('Calves', 'Standing Calf Raise', 4, '10-15', 5),
  exercise('Calves', 'Seated Calf Raise', 3, '12-15', 5),
  exercise('Core', 'Hanging Leg Raise', 3, '10-15', 2.5),
  exercise('Core', 'Cable Crunch', 3, '12-15', 2.5),
  exercise('Core', 'Ab Wheel Rollout', 3, '8-12', 2.5),
  exercise('Core', 'Russian Twist', 3, '15-20', 2.5),
  exercise('Core', 'Crunch', 3, '15-20', 2.5),
  exercise('Forearms', 'Wrist Curl', 3, '12-15', 2.5),
  exercise('Forearms', 'Reverse Curl', 3, '10-15', 2.5),
];

const food = (
  name: string,
  servingSize: string,
  calories: number,
  proteinGrams: number,
  carbsGrams: number,
  fatGrams: number,
): CreateFoodInput => ({ name, servingSize, calories, proteinGrams, carbsGrams, fatGrams });

export const STARTER_FOODS: readonly CreateFoodInput[] = [
  food('Phulka / Roti (no ghee)', '1 medium', 100, 3.5, 21, 0.5),
  food('Steamed Rice', '1 katori (150 g)', 195, 4, 42, 0.4),
  food('Toor Dal Tadka', '1 katori (150 g)', 150, 7, 17, 5.5),
  food('Moong Dal (light tadka)', '1 katori (150 g)', 120, 7, 18, 2),
  food('Chole', '1 katori (150 g)', 220, 9, 28, 8),
  food('Rajma', '1 katori (150 g)', 190, 9, 27, 5),
  food('Dal Makhani', '1 katori (150 g)', 280, 9, 22, 17),
  food('Moong Sprouts', '1 katori (100 g)', 30, 3, 6, 0.2),
  food('Paneer', '100 g', 265, 18, 1.2, 21),
  food('Curd (Dahi)', '1 katori (150 g)', 92, 5, 7, 5),
  food('Toned Milk', '1 glass (250 ml)', 145, 8, 12, 7.5),
  food('Boiled Egg', '1 large', 78, 6.3, 0.6, 5.3),
  food('Egg Bhurji', '2 eggs', 215, 13, 4, 16),
  food('Chicken Curry', '1 katori (150 g)', 250, 22, 6, 15),
  food('Tandoori Chicken', '100 g', 160, 25, 3, 5),
  food('Chicken Breast (cooked)', '100 g', 165, 31, 0, 3.6),
  food('Fish Curry', '1 katori (150 g)', 200, 20, 5, 11),
  food('Soya Chunks (dry)', '30 g', 105, 16, 10, 0.2),
  food('Mixed Veg Sabzi', '1 katori (150 g)', 130, 3, 12, 8),
  food('Aloo Sabzi', '1 katori (150 g)', 180, 3, 25, 8),
  food('Bhindi Masala', '1 katori (150 g)', 140, 3, 12, 9),
  food('Palak Paneer', '1 katori (150 g)', 260, 12, 8, 20),
  food('Paneer Butter Masala', '1 katori (150 g)', 350, 13, 12, 28),
  food('Roasted Chana', '30 g', 110, 7, 17, 1.5),
  food('Roasted Peanuts', '30 g', 175, 7.5, 5, 14.5),
  food('Banana', '1 medium', 105, 1.3, 27, 0.4),
  food('Apple', '1 medium', 95, 0.5, 25, 0.3),
  food('Masala Chai (milk, 2 tsp sugar)', '1 cup (150 ml)', 90, 2.5, 13, 3),
  food('Chaas (Buttermilk)', '1 glass (250 ml)', 45, 2.5, 3.5, 2),
  food('Ghee', '1 tsp (5 g)', 45, 0, 0, 5),
  food('Cooking Oil', '1 tsp (5 ml)', 40, 0, 0, 4.5),
];
