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
  const deleteMeal = useAppStore((s) => s.deleteMeal);

  const [selectedDate, setSelectedDate] = useState(new Date());

  const dateStr = selectedDate.toISOString().split('T')[0];
  const isToday = dateStr === new Date().toISOString().split('T')[0];

  const dayMeals = useMemo(() => {
    return meals.filter((m) => m.date === dateStr);
  }, [meals, dateStr]);

  const totalCalories = dayMeals.reduce((sum, m) => sum + m.calories, 0);

  const mealsByType = useMemo(() => {
    const grouped: Record<string, MealEntry[]> = {};
    MEAL_TYPES.forEach((type) => {
      grouped[type] = dayMeals.filter((m) => m.mealType === type);
    });
    return grouped;
  }, [dayMeals]);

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
            Total Today:{' '}
            <Text style={{ color: Colors.primary, fontFamily: Fonts.bold }}>
              {totalCalories} kcal
            </Text>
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
          marginBottom: 24,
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

      {/* Meals by Type */}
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
    </ScrollView>
  );
}
