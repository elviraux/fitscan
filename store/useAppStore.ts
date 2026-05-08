import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Preferences, MealEntry, WeightEntry, WaterEntry, ChatMessage, UserProfile } from './types';

interface AppState {
  preferences: Preferences;
  userProfile: UserProfile;
  meals: MealEntry[];
  weights: WeightEntry[];
  waterEntries: WaterEntry[];
  chatMessages: ChatMessage[];

  // Profile actions
  completeOnboarding: (profile: Omit<UserProfile, 'onboardingCompleted'>) => void;
  updateUserProfile: (profile: Partial<UserProfile>) => void;

  // Preferences actions
  updatePreferences: (prefs: Partial<Preferences>) => void;

  // Meal actions
  addMeal: (meal: MealEntry) => void;
  deleteMeal: (id: string) => void;
  getMealsForDate: (date: string) => MealEntry[];

  // Weight actions
  addWeight: (entry: WeightEntry) => void;
  deleteWeight: (id: string) => void;

  // Water actions
  addWater: (entry: WaterEntry) => void;
  deleteWater: (id: string) => void;

  // Chat actions
  addChatMessage: (message: ChatMessage) => void;
  clearChat: () => void;
}

const defaultUserProfile: UserProfile = {
  name: '',
  age: 30,
  gender: 'male',
  heightCm: 170,
  weight: 80,
  goalWeight: 70,
  activityLevel: 'moderately_active',
  unit: 'kg',
  heightUnit: 'cm',
  isNursing: false,
  onboardingCompleted: false,
};

const defaultPreferences: Preferences = {
  dailyCalorieGoal: 1800,
  dailyWaterGoalMl: 2000,
  proteinGoalG: 0,
  carbsGoalG: 0,
  fatGoalG: 0,
  startingWeight: 80,
  goalWeight: 70,
  unit: 'kg',
  startDate: new Date().toISOString().split('T')[0],
  theme: 'dark',
  tdee: 2300,
  deficit: 500,
  bmi: 0,
  bmiCategory: 'Normal',
};

// Calculate BMI from height (cm) and weight (kg)
function calculateBMI(heightCm: number, weightKg: number): { bmi: number; category: 'Underweight' | 'Normal' | 'Overweight' | 'Obese' } {
  const heightM = heightCm / 100;
  const bmi = weightKg / (heightM * heightM);
  let category: 'Underweight' | 'Normal' | 'Overweight' | 'Obese';
  if (bmi < 18.5) category = 'Underweight';
  else if (bmi < 25) category = 'Normal';
  else if (bmi < 30) category = 'Overweight';
  else category = 'Obese';
  return { bmi: Math.round(bmi * 10) / 10, category };
}

// Calculate TDEE using Mifflin-St Jeor equation
function calculateTDEE(
  weightKg: number,
  heightCm: number,
  age: number,
  gender: 'male' | 'female',
  activityLevel: 'sedentary' | 'lightly_active' | 'moderately_active' | 'very_active'
): number {
  // BMR (Mifflin-St Jeor)
  let bmr: number;
  if (gender === 'male') {
    bmr = 10 * weightKg + 6.25 * heightCm - 5 * age + 5;
  } else {
    bmr = 10 * weightKg + 6.25 * heightCm - 5 * age - 161;
  }

  // Activity multipliers
  const multipliers = {
    sedentary: 1.2,
    lightly_active: 1.375,
    moderately_active: 1.55,
    very_active: 1.725,
  };

  return Math.round(bmr * multipliers[activityLevel]);
}

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      preferences: defaultPreferences,
      userProfile: defaultUserProfile,
      meals: [],
      weights: [],
      waterEntries: [],
      chatMessages: [],

      completeOnboarding: (profile) => {
        const weightKg = profile.unit === 'lbs' ? profile.weight * 0.453592 : profile.weight;
        const { bmi, category } = calculateBMI(profile.heightCm, weightKg);
        const tdee = calculateTDEE(weightKg, profile.heightCm, profile.age, profile.gender, profile.activityLevel);
        const deficit = 500;
        const nursingBonus = profile.isNursing ? 500 : 0;
        const dailyCalorieGoal = Math.max(1200, tdee - deficit + nursingBonus);

        set({
          userProfile: { ...profile, onboardingCompleted: true },
          preferences: {
            ...get().preferences,
            dailyCalorieGoal,
            startingWeight: profile.weight,
            goalWeight: profile.goalWeight,
            unit: profile.unit,
            startDate: new Date().toISOString().split('T')[0],
            tdee,
            deficit,
            bmi,
            bmiCategory: category,
          },
        });
      },

      updateUserProfile: (profile) =>
        set((state) => {
          const newProfile = { ...state.userProfile, ...profile };
          const weightKg = newProfile.unit === 'lbs' ? newProfile.weight * 0.453592 : newProfile.weight;
          const { bmi, category } = calculateBMI(newProfile.heightCm, weightKg);
          const tdee = calculateTDEE(weightKg, newProfile.heightCm, newProfile.age, newProfile.gender, newProfile.activityLevel);
          const deficit = state.preferences.deficit || 500;
          const nursingBonus = newProfile.isNursing ? 500 : 0;
          const dailyCalorieGoal = Math.max(1200, tdee - deficit + nursingBonus);
          return {
            userProfile: newProfile,
            preferences: {
              ...state.preferences,
              dailyCalorieGoal,
              startingWeight: newProfile.weight,
              goalWeight: newProfile.goalWeight,
              unit: newProfile.unit,
              tdee,
              bmi,
              bmiCategory: category,
            },
          };
        }),

      updatePreferences: (prefs) =>
        set((state) => ({
          preferences: { ...state.preferences, ...prefs },
        })),

      addMeal: (meal) =>
        set((state) => ({
          meals: [meal, ...state.meals],
        })),

      deleteMeal: (id) =>
        set((state) => ({
          meals: state.meals.filter((m) => m.id !== id),
        })),

      getMealsForDate: (date) => {
        return get().meals.filter((m) => m.date === date);
      },

      addWeight: (entry) =>
        set((state) => ({
          weights: [entry, ...state.weights],
        })),

      deleteWeight: (id) =>
        set((state) => ({
          weights: state.weights.filter((w) => w.id !== id),
        })),

      addWater: (entry) =>
        set((state) => ({
          waterEntries: [entry, ...state.waterEntries],
        })),

      deleteWater: (id) =>
        set((state) => ({
          waterEntries: state.waterEntries.filter((w) => w.id !== id),
        })),

      addChatMessage: (message) =>
        set((state) => ({
          chatMessages: [...state.chatMessages, message],
        })),

      clearChat: () => set({ chatMessages: [] }),
    }),
    {
      name: 'caloriecam-storage',
      storage: createJSONStorage(() => AsyncStorage),
    }
  )
);

// Utility selectors
export const useTodaysMeals = () => {
  const meals = useAppStore((s) => s.meals);
  const today = new Date().toISOString().split('T')[0];
  return meals.filter((m) => m.date === today);
};

export const useTodaysCalories = () => {
  const meals = useTodaysMeals();
  return meals.reduce((sum, m) => sum + m.calories, 0);
};

export const useTodaysWater = () => {
  const waterEntries = useAppStore((s) => s.waterEntries);
  const today = new Date().toISOString().split('T')[0];
  return waterEntries
    .filter((w) => w.date === today)
    .reduce((sum, w) => sum + w.amount, 0);
};

export const useTodaysMacros = () => {
  const meals = useTodaysMeals();
  return meals.reduce(
    (acc, m) => ({
      protein: acc.protein + m.protein,
      carbs: acc.carbs + m.carbs,
      fat: acc.fat + m.fat,
    }),
    { protein: 0, carbs: 0, fat: 0 }
  );
};

export const useStreak = () => {
  const meals = useAppStore((s) => s.meals);
  const goal = useAppStore((s) => s.preferences.dailyCalorieGoal);

  let streak = 0;
  const today = new Date();

  for (let i = 0; i < 365; i++) {
    const date = new Date(today);
    date.setDate(date.getDate() - i);
    const dateStr = date.toISOString().split('T')[0];
    const dayMeals = meals.filter((m) => m.date === dateStr);

    if (dayMeals.length === 0 && i > 0) break;
    if (dayMeals.length === 0 && i === 0) continue;

    const dayCalories = dayMeals.reduce((sum, m) => sum + m.calories, 0);
    if (dayCalories <= goal) {
      streak++;
    } else {
      break;
    }
  }

  return streak;
};
