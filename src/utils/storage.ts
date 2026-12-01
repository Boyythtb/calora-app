import {
  ApiSettings,
  ChatMessage,
  ExerciseLog,
  FastingSession,
  FoodItem,
  FoodLogEntry,
  UserProfile,
  WaterLog,
  WeightLog,
} from '../types/nutrition';
import { getTodayStr } from './nutrition';

const KEYS = {
  PROFILE: 'calora_profile_v1',
  FOOD_LOGS: 'calora_food_logs_v1',
  WATER_LOGS: 'calora_water_logs_v1',
  WEIGHT_LOGS: 'calora_weight_logs_v1',
  EXERCISE_LOGS: 'calora_exercise_logs_v1',
  CUSTOM_FOODS: 'calora_custom_foods_v1',
  FAVORITE_IDS: 'calora_favorite_ids_v1',
  FASTING: 'calora_fasting_v1',
  API_OVERRIDES: 'calora_admin_keys_v1',
  CHAT_HISTORY: 'calora_chat_v1',
};

export const DEFAULT_PROFILE: UserProfile = {
  name: 'Bạn',
  gender: 'female',
  age: 25,
  heightCm: 162,
  weightKg: 55,
  targetWeightKg: 51,
  activityLevel: 'light',
  goal: 'lose',
  weeklyRateKg: 0.4,
  dietPreset: 'balanced',
  waterGoalMl: 2000,
  eatBackExerciseCalories: false,
  fastingEnabled: false,
  fastingTargetHours: 16,
  onboarded: false,
};

function readJSON<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJSON<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (err) {
    console.error('Storage error:', err);
  }
}

export const storage = {
  getProfile: (): UserProfile => ({ ...DEFAULT_PROFILE, ...readJSON<Partial<UserProfile>>(KEYS.PROFILE, {}) }),
  saveProfile: (p: UserProfile) => writeJSON(KEYS.PROFILE, p),

  getFoodLogs: (): FoodLogEntry[] => readJSON<FoodLogEntry[]>(KEYS.FOOD_LOGS, []),
  saveFoodLogs: (logs: FoodLogEntry[]) => writeJSON(KEYS.FOOD_LOGS, logs),

  getWaterLogs: (): WaterLog[] => readJSON<WaterLog[]>(KEYS.WATER_LOGS, []),
  saveWaterLogs: (logs: WaterLog[]) => writeJSON(KEYS.WATER_LOGS, logs),

  getWeightLogs: (): WeightLog[] => {
    const logs = readJSON<WeightLog[]>(KEYS.WEIGHT_LOGS, []);
    if (logs.length === 0) {
      const p = storage.getProfile();
      return [{ date: getTodayStr(), weightKg: p.weightKg }];
    }
    return logs;
  },
  saveWeightLogs: (logs: WeightLog[]) => writeJSON(KEYS.WEIGHT_LOGS, logs),

  getExerciseLogs: (): ExerciseLog[] => readJSON<ExerciseLog[]>(KEYS.EXERCISE_LOGS, []),
  saveExerciseLogs: (logs: ExerciseLog[]) => writeJSON(KEYS.EXERCISE_LOGS, logs),

  getCustomFoods: (): FoodItem[] => readJSON<FoodItem[]>(KEYS.CUSTOM_FOODS, []),
  saveCustomFoods: (foods: FoodItem[]) => writeJSON(KEYS.CUSTOM_FOODS, foods),

  getFavoriteIds: (): string[] =>
    readJSON<string[]>(KEYS.FAVORITE_IDS, ['vn-pho-bo', 'pro-uc-ga', 'pro-trung-luoc', 'drk-matcha']),
  saveFavoriteIds: (ids: string[]) => writeJSON(KEYS.FAVORITE_IDS, ids),

  getFasting: (): FastingSession =>
    readJSON<FastingSession>(KEYS.FASTING, { isActive: false, startTime: null, targetHours: 16 }),
  saveFasting: (f: FastingSession) => writeJSON(KEYS.FASTING, f),

  getApiSettings: (): ApiSettings => {
    const saved = readJSON<Partial<ApiSettings>>(KEYS.API_OVERRIDES, {});
    return {
      geminiKey1: saved.geminiKey1 || import.meta.env.VITE_GEMINI_API_KEY_1 || '',
      geminiKey2: saved.geminiKey2 || import.meta.env.VITE_GEMINI_API_KEY_2 || '',
      groqKey: saved.groqKey || import.meta.env.VITE_GROQ_API_KEY || '',
    };
  },
  saveApiSettings: (s: ApiSettings) => writeJSON(KEYS.API_OVERRIDES, s),

  getChatHistory: (): ChatMessage[] => readJSON<ChatMessage[]>(KEYS.CHAT_HISTORY, []),
  saveChatHistory: (msgs: ChatMessage[]) => writeJSON(KEYS.CHAT_HISTORY, msgs.slice(-40)),

  exportAllData: (): string => {
    const payload = {
      version: '1.0.0',
      exportedAt: new Date().toISOString(),
      profile: storage.getProfile(),
      foodLogs: storage.getFoodLogs(),
      waterLogs: storage.getWaterLogs(),
      weightLogs: storage.getWeightLogs(),
      exerciseLogs: storage.getExerciseLogs(),
      customFoods: storage.getCustomFoods(),
      favoriteIds: storage.getFavoriteIds(),
      fasting: storage.getFasting(),
    };
    return JSON.stringify(payload, null, 2);
  },

  importAllData: (jsonStr: string): boolean => {
    try {
      const data = JSON.parse(jsonStr);
      if (data.profile) storage.saveProfile(data.profile);
      if (Array.isArray(data.foodLogs)) storage.saveFoodLogs(data.foodLogs);
      if (Array.isArray(data.waterLogs)) storage.saveWaterLogs(data.waterLogs);
      if (Array.isArray(data.weightLogs)) storage.saveWeightLogs(data.weightLogs);
      if (Array.isArray(data.exerciseLogs)) storage.saveExerciseLogs(data.exerciseLogs);
      if (Array.isArray(data.customFoods)) storage.saveCustomFoods(data.customFoods);
      if (Array.isArray(data.favoriteIds)) storage.saveFavoriteIds(data.favoriteIds);
      if (data.fasting) storage.saveFasting(data.fasting);
      return true;
    } catch {
      return false;
    }
  },
};
