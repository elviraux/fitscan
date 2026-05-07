import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Preferences, MealEntry, WeightEntry, ChatMessage } from './types';

interface AppState {
  preferences: Preferences;
  meals: MealEntry[];
  weights: WeightEntry[];
  chatMessages: ChatMessage[];

  // Preferences actions
  updatePreferences: (prefs: Partial<Preferences>) => void;

  // Meal actions
  addMeal: (meal: MealEntry) => void;
  deleteMeal: (id: string) => void;
  getMealsForDate: (date: string) => MealEntry[];

  // Weight actions
  addWeight: (entry: WeightEntry) => void;
  deleteWeight: (id: string) => void;

  // Chat actions
  addChatMessage: (message: ChatMessage) => void;
  clearChat: () => void;
}

const defaultPreferences: Preferences = {
  dailyCalorieGoal: 1800,
  startingWeight: 80,
  goalWeight: 70,
  unit: 'kg',
  startDate: new Date().toISOString().split('T')[0],
  theme: 'dark',
};

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      preferences: defaultPreferences,
      meals: [],
      weights: [],
      chatMessages: [],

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
