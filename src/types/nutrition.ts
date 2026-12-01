export type Gender = 'female' | 'male';
export type ActivityLevel = 'sedentary' | 'light' | 'moderate' | 'active' | 'very_active';
export type GoalType = 'lose' | 'maintain' | 'gain';
export type DietPreset = 'balanced' | 'high_protein' | 'eat_clean' | 'low_carb' | 'keto';
export type MealType = 'breakfast' | 'lunch' | 'dinner' | 'snack';

export type FoodCategory =
  | 'Món Việt'
  | 'Hàn · Nhật · Thái'
  | 'Âu & Healthy'
  | 'Thịt, Cá & Trứng'
  | 'Rau & Trái cây'
  | 'Đồ uống'
  | 'Ăn vặt & Bánh'
  | 'Món của tôi';

export interface UserProfile {
  name: string;
  gender: Gender;
  age: number;
  heightCm: number;
  weightKg: number;
  targetWeightKg: number;
  activityLevel: ActivityLevel;
  goal: GoalType;
  weeklyRateKg: number;
  dietPreset: DietPreset;
  waterGoalMl: number;
  eatBackExerciseCalories: boolean;
  fastingEnabled: boolean;
  fastingTargetHours: number;
  onboarded: boolean;
}

export interface FoodItem {
  id: string;
  name: string;
  category: FoodCategory;
  servingLabel: string;
  servingGrams: number;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  fiber: number;
  sugar: number;
  sodium: number;
  isCustom?: boolean;
  recipeIngredients?: { name: string; calories: number; protein: number; carbs: number; fat: number }[];
  recipeServings?: number;
}

export interface FoodLogEntry {
  id: string;
  date: string; // YYYY-MM-DD
  mealType: MealType;
  foodId?: string;
  name: string;
  servings: number;
  servingLabel: string;
  grams: number;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  fiber: number;
  sugar: number;
  sodium: number;
  source: 'db' | 'ai-photo' | 'ai-text' | 'barcode' | 'custom';
  createdAt: number;
}

export interface WaterLog {
  date: string;
  ml: number;
}

export interface WeightLog {
  date: string;
  weightKg: number;
  note?: string;
}

export interface ExercisePreset {
  id: string;
  name: string;
  met: number;
  emoji: string;
}

export interface ExerciseLog {
  id: string;
  date: string;
  name: string;
  minutes: number;
  caloriesBurned: number;
  createdAt: number;
}

export interface FastingSession {
  isActive: boolean;
  startTime: number | null;
  targetHours: number;
}

export interface ApiSettings {
  geminiKey1: string;
  geminiKey2: string;
  groqKey: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: number;
  suggestedItems?: DetectedFoodItem[];
}

export interface DetectedFoodItem {
  name: string;
  servingLabel: string;
  grams: number;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  fiber: number;
  sugar?: number;
  sodium?: number;
}

export interface MacroTargets {
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  fiberG: number;
}

export interface HealthScoreResult {
  total: number;
  calorieScore: number;
  proteinScore: number;
  fiberScore: number;
  waterScore: number;
  label: string;
}
