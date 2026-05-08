import React, { useState, useMemo } from 'react';
import { View, Text, ScrollView, Pressable } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Colors } from '@/constants/Colors';
import { Fonts } from '@/constants/Typography';
import { useAppStore } from '@/store/useAppStore';
import { MealCard } from '@/components/meal-card';
import type { MealEntry } from '@/store/types';

const MEAL_TYPES = ['breakfast', 'lunch', 'dinner', 'snack'] as const;

export default function DiaryScreen() {
  const insets = useSafeAreaInsets();
  const meals = useAppStore((s) => s.meals);
  const preferences = useAppStore((s) => s.preferences);
  const deleteMeal = useAppStore((s) => s.deleteMeal);

  const [selectedDate, setSelectedDate] = useState(new Date());
  const [viewMode, setViewMode] = useState<'meals' | 'nutrition'>('meals');

  const dateStr = selectedDate.toISOString().split('T')[0];
  const isToday = dateStr === new Date().toISOString().split('T')[0];

  const dayMeals = useMemo(() => {
    return meals.filter((m) => m.date === dateStr);
  }, [meals, dateStr]);

  const totalCalories = dayMeals.reduce((sum, m) => sum + m.calories, 0);
  const totalMacros = useMemo(() => {
    return dayMeals.reduce(
      (acc, m) => ({
        protein: acc.protein + m.protein,
        carbs: acc.carbs + m.carbs,
        fat: acc.fat + m.fat,
      }),
      { protein: 0, carbs: 0, fat: 0 }
    );
  }, [dayMeals]);

  const mealsByType = useMemo(() => {
    const grouped: Record<string, MealEntry[]> = {};
    MEAL_TYPES.forEach((type) => {
      grouped[type] = dayMeals.filter((m) => m.mealType === type);
    });
    return grouped;
  }, [dayMeals]);

  // Calculate macro goals (auto-calculate if 0)
  const proteinGoal = preferences.proteinGoalG > 0
    ? preferences.proteinGoalG
    : Math.round((preferences.dailyCalorieGoal * 0.3) / 4);
  const carbsGoal = preferences.carbsGoalG > 0
    ? preferences.carbsGoalG
    : Math.round((preferences.dailyCalorieGoal * 0.4) / 4);
  const fatGoal = preferences.fatGoalG > 0
    ? preferences.fatGoalG
    : Math.round((preferences.dailyCalorieGoal * 0.3) / 9);

  const goToPreviousDay = () => {
    const prev = new Date(selectedDate);
    prev.setDate(prev.getDate() - 1);
    setSelectedDate(prev);
  };

  const goToNextDay = () => {
    const next = new Date(selectedDate);
    next.setDate(next.getDate() + 1);
    setSelectedDate(next);
  };

  const formatDate = (date: Date) => {
    if (isToday) return 'Today';
    return date.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
  };

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: Colors.background }}
      contentContainerStyle={{ paddingTop: insets.top + 8, paddingBottom: 24, paddingHorizontal: 20 }}
    >
      {/* Header */}
      <View style={{ marginBottom: 20 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <Text style={{ fontFamily: Fonts.bold, fontSize: 14, color: Colors.textSecondary }}>
            Total:{' '}
            <Text style={{ color: Colors.primary, fontFamily: Fonts.bold }}>
              {totalCalories} kcal
            </Text>
          </Text>
          <Text style={{ fontFamily: Fonts.regular, fontSize: 12, color: Colors.textMuted }}>
            P: {totalMacros.protein}g • C: {totalMacros.carbs}g • F: {totalMacros.fat}g
          </Text>
        </View>
      </View>

      {/* Date Navigation */}
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 16,
          marginBottom: 16,
        }}
      >
        <Pressable
          onPress={goToPreviousDay}
          hitSlop={12}
          style={{
            width: 36,
            height: 36,
            borderRadius: 10,
            backgroundColor: Colors.surface,
            alignItems: 'center',
            justifyContent: 'center',
            borderCurve: 'continuous',
          }}
        >
          <Ionicons name="chevron-back" size={18} color={Colors.text} />
        </Pressable>

        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 8,
            backgroundColor: Colors.surface,
            paddingHorizontal: 16,
            paddingVertical: 10,
            borderRadius: 12,
            borderCurve: 'continuous',
          }}
        >
          <Ionicons name="calendar" size={16} color={Colors.textSecondary} />
          <Text style={{ fontFamily: Fonts.semiBold, fontSize: 15, color: Colors.text }}>
            {formatDate(selectedDate)}
          </Text>
        </View>

        <Pressable
          onPress={goToNextDay}
          hitSlop={12}
          style={{
            width: 36,
            height: 36,
            borderRadius: 10,
            backgroundColor: Colors.surface,
            alignItems: 'center',
            justifyContent: 'center',
            borderCurve: 'continuous',
          }}
        >
          <Ionicons name="chevron-forward" size={18} color={Colors.text} />
        </Pressable>
      </View>

      {/* View Mode Toggle */}
      <View
        style={{
          flexDirection: 'row',
          backgroundColor: Colors.surface,
          borderRadius: 10,
          padding: 3,
          marginBottom: 20,
          borderCurve: 'continuous',
        }}
      >
        <Pressable
          onPress={() => setViewMode('meals')}
          style={{
            flex: 1,
            paddingVertical: 10,
            borderRadius: 8,
            alignItems: 'center',
            backgroundColor: viewMode === 'meals' ? Colors.surfaceLight : 'transparent',
            borderCurve: 'continuous',
          }}
        >
          <Text
            style={{
              fontFamily: Fonts.semiBold,
              fontSize: 13,
              color: viewMode === 'meals' ? Colors.text : Colors.textMuted,
            }}
          >
            Meals
          </Text>
        </Pressable>
        <Pressable
          onPress={() => setViewMode('nutrition')}
          style={{
            flex: 1,
            paddingVertical: 10,
            borderRadius: 8,
            alignItems: 'center',
            backgroundColor: viewMode === 'nutrition' ? Colors.surfaceLight : 'transparent',
            borderCurve: 'continuous',
          }}
        >
          <Text
            style={{
              fontFamily: Fonts.semiBold,
              fontSize: 13,
              color: viewMode === 'nutrition' ? Colors.text : Colors.textMuted,
            }}
          >
            Nutrition
          </Text>
        </Pressable>
      </View>

      {/* Meals View */}
      {viewMode === 'meals' && (
        <>
          {dayMeals.length === 0 ? (
            <View
              style={{
                backgroundColor: Colors.surface,
                borderRadius: 16,
                padding: 40,
                alignItems: 'center',
                borderCurve: 'continuous',
              }}
            >
              <Ionicons name="restaurant-outline" size={40} color={Colors.textMuted} />
              <Text style={{ fontFamily: Fonts.semiBold, fontSize: 16, color: Colors.text, marginTop: 12 }}>
                No meals logged
              </Text>
              <Text style={{ fontFamily: Fonts.regular, fontSize: 14, color: Colors.textSecondary, marginTop: 4 }}>
                {isToday ? 'Tap the camera to log your first meal' : 'No meals were logged this day'}
              </Text>
            </View>
          ) : (
            <View style={{ gap: 20 }}>
              {MEAL_TYPES.map((type) => {
                const typeMeals = mealsByType[type];
                const typeCalories = typeMeals.reduce((sum, m) => sum + m.calories, 0);
                const label = type.charAt(0).toUpperCase() + type.slice(1);

                return (
                  <View key={type}>
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 10 }}>
                      <Text style={{ fontFamily: Fonts.bold, fontSize: 17, color: Colors.text }}>
                        {label}
                      </Text>
                      <Text style={{ fontFamily: Fonts.semiBold, fontSize: 15, color: Colors.textSecondary }}>
                        {typeCalories} kcal
                      </Text>
                    </View>
                    {typeMeals.length === 0 ? (
                      <View
                        style={{
                          backgroundColor: Colors.surface,
                          borderRadius: 12,
                          padding: 16,
                          alignItems: 'center',
                          borderCurve: 'continuous',
                        }}
                      >
                        <Text style={{ fontFamily: Fonts.regular, fontSize: 13, color: Colors.textMuted }}>
                          No {type} logged
                        </Text>
                      </View>
                    ) : (
                      <View style={{ gap: 8 }}>
                        {typeMeals.map((meal) => (
                          <MealCard
                            key={meal.id}
                            meal={meal}
                            showTime
                            onDelete={() => deleteMeal(meal.id)}
                          />
                        ))}
                      </View>
                    )}
                  </View>
                );
              })}
            </View>
          )}
        </>
      )}

      {/* Nutrition View */}
      {viewMode === 'nutrition' && (
        <View style={{ gap: 16 }}>
          {/* Daily Macro Goals Overview */}
          <View
            style={{
              backgroundColor: Colors.surface,
              borderRadius: 16,
              padding: 20,
              borderCurve: 'continuous',
            }}
          >
            <Text style={{ fontFamily: Fonts.bold, fontSize: 16, color: Colors.text, marginBottom: 16 }}>
              Daily Macro Goals
            </Text>

            <View style={{ gap: 14 }}>
              <NutritionGoalRow label="Protein" current={totalMacros.protein} goal={proteinGoal} color="#3B82F6" unit="g" />
              <NutritionGoalRow label="Carbs" current={totalMacros.carbs} goal={carbsGoal} color="#F59E0B" unit="g" />
              <NutritionGoalRow label="Fat" current={totalMacros.fat} goal={fatGoal} color="#EF4444" unit="g" />
            </View>

            {/* Calorie breakdown from macros */}
            <View
              style={{
                marginTop: 16,
                paddingTop: 14,
                borderTopWidth: 1,
                borderTopColor: Colors.surfaceBorder,
              }}
            >
              <Text style={{ fontFamily: Fonts.medium, fontSize: 12, color: Colors.textMuted, marginBottom: 8 }}>
                Calories from macros
              </Text>
              <View style={{ flexDirection: 'row', gap: 10 }}>
                <View style={{ flex: 1, alignItems: 'center' }}>
                  <Text style={{ fontFamily: Fonts.bold, fontSize: 16, color: '#3B82F6', fontVariant: ['tabular-nums'] }}>
                    {totalMacros.protein * 4}
                  </Text>
                  <Text style={{ fontFamily: Fonts.regular, fontSize: 11, color: Colors.textMuted }}>
                    Protein
                  </Text>
                </View>
                <View style={{ flex: 1, alignItems: 'center' }}>
                  <Text style={{ fontFamily: Fonts.bold, fontSize: 16, color: '#F59E0B', fontVariant: ['tabular-nums'] }}>
                    {totalMacros.carbs * 4}
                  </Text>
                  <Text style={{ fontFamily: Fonts.regular, fontSize: 11, color: Colors.textMuted }}>
                    Carbs
                  </Text>
                </View>
                <View style={{ flex: 1, alignItems: 'center' }}>
                  <Text style={{ fontFamily: Fonts.bold, fontSize: 16, color: '#EF4444', fontVariant: ['tabular-nums'] }}>
                    {totalMacros.fat * 9}
                  </Text>
                  <Text style={{ fontFamily: Fonts.regular, fontSize: 11, color: Colors.textMuted }}>
                    Fat
                  </Text>
                </View>
                <View style={{ flex: 1, alignItems: 'center' }}>
                  <Text style={{ fontFamily: Fonts.bold, fontSize: 16, color: Colors.primary, fontVariant: ['tabular-nums'] }}>
                    {totalCalories}
                  </Text>
                  <Text style={{ fontFamily: Fonts.regular, fontSize: 11, color: Colors.textMuted }}>
                    Total
                  </Text>
                </View>
              </View>
            </View>
          </View>

          {/* Per-meal macro breakdown */}
          {dayMeals.length === 0 ? (
            <View
              style={{
                backgroundColor: Colors.surface,
                borderRadius: 16,
                padding: 40,
                alignItems: 'center',
                borderCurve: 'continuous',
              }}
            >
              <Ionicons name="nutrition-outline" size={40} color={Colors.textMuted} />
              <Text style={{ fontFamily: Fonts.semiBold, fontSize: 16, color: Colors.text, marginTop: 12 }}>
                No nutrition data
              </Text>
              <Text style={{ fontFamily: Fonts.regular, fontSize: 14, color: Colors.textSecondary, marginTop: 4 }}>
                Log meals to see macro breakdown
              </Text>
            </View>
          ) : (
            <View style={{ gap: 16 }}>
              {MEAL_TYPES.map((type) => {
                const typeMeals = mealsByType[type];
                if (typeMeals.length === 0) return null;

                const typeMacros = typeMeals.reduce(
                  (acc, m) => ({
                    protein: acc.protein + m.protein,
                    carbs: acc.carbs + m.carbs,
                    fat: acc.fat + m.fat,
                    calories: acc.calories + m.calories,
                  }),
                  { protein: 0, carbs: 0, fat: 0, calories: 0 }
                );

                const label = type.charAt(0).toUpperCase() + type.slice(1);
                const mealIcons: Record<string, string> = {
                  breakfast: '☀️',
                  lunch: '🍽️',
                  dinner: '🌙',
                  snack: '🍎',
                };

                return (
                  <View
                    key={type}
                    style={{
                      backgroundColor: Colors.surface,
                      borderRadius: 14,
                      padding: 16,
                      borderCurve: 'continuous',
                    }}
                  >
                    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                        <Text style={{ fontSize: 14 }}>{mealIcons[type]}</Text>
                        <Text style={{ fontFamily: Fonts.bold, fontSize: 15, color: Colors.text }}>
                          {label}
                        </Text>
                      </View>
                      <Text style={{ fontFamily: Fonts.semiBold, fontSize: 13, color: Colors.textSecondary, fontVariant: ['tabular-nums'] }}>
                        {typeMacros.calories} kcal
                      </Text>
                    </View>

                    {/* Per-food macro details */}
                    <View style={{ gap: 8 }}>
                      {typeMeals.map((meal) => (
                        <View
                          key={meal.id}
                          style={{
                            flexDirection: 'row',
                            alignItems: 'center',
                            paddingVertical: 6,
                            borderTopWidth: 1,
                            borderTopColor: Colors.surfaceBorder,
                          }}
                        >
                          <View style={{ flex: 1 }}>
                            <Text
                              numberOfLines={1}
                              style={{ fontFamily: Fonts.medium, fontSize: 13, color: Colors.text }}
                            >
                              {meal.foodName}
                            </Text>
                            <Text style={{ fontFamily: Fonts.regular, fontSize: 11, color: Colors.textMuted }}>
                              {meal.calories} kcal
                            </Text>
                          </View>
                          <View style={{ flexDirection: 'row', gap: 8 }}>
                            <View style={{ alignItems: 'center', width: 36 }}>
                              <Text style={{ fontFamily: Fonts.semiBold, fontSize: 12, color: '#3B82F6', fontVariant: ['tabular-nums'] }}>
                                {meal.protein}
                              </Text>
                              <Text style={{ fontFamily: Fonts.regular, fontSize: 9, color: Colors.textMuted }}>P</Text>
                            </View>
                            <View style={{ alignItems: 'center', width: 36 }}>
                              <Text style={{ fontFamily: Fonts.semiBold, fontSize: 12, color: '#F59E0B', fontVariant: ['tabular-nums'] }}>
                                {meal.carbs}
                              </Text>
                              <Text style={{ fontFamily: Fonts.regular, fontSize: 9, color: Colors.textMuted }}>C</Text>
                            </View>
                            <View style={{ alignItems: 'center', width: 36 }}>
                              <Text style={{ fontFamily: Fonts.semiBold, fontSize: 12, color: '#EF4444', fontVariant: ['tabular-nums'] }}>
                                {meal.fat}
                              </Text>
                              <Text style={{ fontFamily: Fonts.regular, fontSize: 9, color: Colors.textMuted }}>F</Text>
                            </View>
                          </View>
                        </View>
                      ))}
                    </View>

                    {/* Meal type totals */}
                    <View
                      style={{
                        flexDirection: 'row',
                        alignItems: 'center',
                        paddingTop: 8,
                        marginTop: 4,
                        borderTopWidth: 1,
                        borderTopColor: Colors.surfaceBorder,
                      }}
                    >
                      <Text style={{ flex: 1, fontFamily: Fonts.semiBold, fontSize: 12, color: Colors.textSecondary }}>
                        Subtotal
                      </Text>
                      <View style={{ flexDirection: 'row', gap: 8 }}>
                        <View style={{ alignItems: 'center', width: 36 }}>
                          <Text style={{ fontFamily: Fonts.bold, fontSize: 12, color: '#3B82F6', fontVariant: ['tabular-nums'] }}>
                            {typeMacros.protein}g
                          </Text>
                        </View>
                        <View style={{ alignItems: 'center', width: 36 }}>
                          <Text style={{ fontFamily: Fonts.bold, fontSize: 12, color: '#F59E0B', fontVariant: ['tabular-nums'] }}>
                            {typeMacros.carbs}g
                          </Text>
                        </View>
                        <View style={{ alignItems: 'center', width: 36 }}>
                          <Text style={{ fontFamily: Fonts.bold, fontSize: 12, color: '#EF4444', fontVariant: ['tabular-nums'] }}>
                            {typeMacros.fat}g
                          </Text>
                        </View>
                      </View>
                    </View>
                  </View>
                );
              })}
            </View>
          )}
        </View>
      )}
    </ScrollView>
  );
}

// Nutrition goal progress row
function NutritionGoalRow({ label, current, goal, color, unit }: { label: string; current: number; goal: number; color: string; unit: string }) {
  const progress = goal > 0 ? Math.min(current / goal, 1) : 0;
  const percentage = goal > 0 ? Math.round((current / goal) * 100) : 0;

  return (
    <View>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: color }} />
          <Text style={{ fontFamily: Fonts.medium, fontSize: 14, color: Colors.text }}>
            {label}
          </Text>
        </View>
        <Text style={{ fontFamily: Fonts.semiBold, fontSize: 14, color: Colors.text, fontVariant: ['tabular-nums'] }}>
          {current}{unit} <Text style={{ fontFamily: Fonts.regular, fontSize: 12, color: Colors.textMuted }}>/ {goal}{unit}</Text>
        </Text>
      </View>
      <View style={{ height: 8, borderRadius: 4, backgroundColor: Colors.surfaceLight, overflow: 'hidden' }}>
        <View style={{ height: '100%', width: `${progress * 100}%`, backgroundColor: color, borderRadius: 4 }} />
      </View>
      <Text style={{ fontFamily: Fonts.regular, fontSize: 11, color: Colors.textMuted, marginTop: 4, textAlign: 'right' }}>
        {percentage}%
      </Text>
    </View>
  );
}
