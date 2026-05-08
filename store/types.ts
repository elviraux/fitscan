export interface UserProfile {
  name: string;
  age: number;
  gender: 'male' | 'female';
  heightCm: number;
  weight: number;
  goalWeight: number;
  activityLevel: 'sedentary' | 'lightly_active' | 'moderately_active' | 'very_active';
  unit: 'kg' | 'lbs';
  heightUnit: 'cm' | 'ft';
  isNursing: boolean;
  onboardingCompleted: boolean;
}

export interface Preferences {
  dailyCalorieGoal: number;
  dailyWaterGoalMl: number;
  proteinGoalG: number;
  carbsGoalG: number;
  fatGoalG: number;
  startingWeight: number;
  goalWeight: number;
  unit: 'kg' | 'lbs';
  startDate: string;
  theme: 'dark' | 'light';
  tdee: number;
  deficit: number;
  bmi: number;
  bmiCategory: 'Underweight' | 'Normal' | 'Overweight' | 'Obese';
}

export interface MealEntry {
  id: string;
  date: string;
  mealType: 'breakfast' | 'lunch' | 'dinner' | 'snack';
  foodName: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  photoUri: string;
  timestamp: string;
}

export interface WeightEntry {
  id: string;
  date: string;
  weight: number;
  timestamp: string;
}

export interface WaterEntry {
  id: string;
  date: string;
  amount: number;
  timestamp: string;
}

export interface ParsedMealItem {
  foodName: string;
  calories: number;
  mealType: 'breakfast' | 'lunch' | 'dinner' | 'snack';
  portion?: string;
  protein?: number;
  carbs?: number;
  fat?: number;
}

export interface MealParseData {
  meals: ParsedMealItem[];
  date: string; // YYYY-MM-DD
  dateLabel: string; // e.g. "yesterday", "Monday", "today"
  totalCalories: number;
  status: 'pending' | 'confirmed' | 'cancelled';
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  mealData?: MealParseData;
}
