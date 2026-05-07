export interface Preferences {
  dailyCalorieGoal: number;
  startingWeight: number;
  goalWeight: number;
  unit: 'kg' | 'lbs';
  startDate: string;
  theme: 'dark' | 'light';
}

export interface MealEntry {
  id: string;
  date: string;
  mealType: 'breakfast' | 'lunch' | 'dinner' | 'snack';
  foodName: string;
  calories: number;
  photoUri: string;
  timestamp: string;
}

export interface WeightEntry {
  id: string;
  date: string;
  weight: number;
  timestamp: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
}
