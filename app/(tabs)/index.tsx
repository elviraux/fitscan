import React from 'react';
import { View, Text, ScrollView, Pressable, TextInput } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import Svg, { Path, Circle } from 'react-native-svg';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Colors } from '@/constants/Colors';
import { Fonts } from '@/constants/Typography';
import { useAppStore, useTodaysMeals, useTodaysCalories, useTodaysWater, useTodaysMacros, useStreak } from '@/store/useAppStore';
import { CalorieRing } from '@/components/calorie-ring';
import { DeficitBar } from '@/components/deficit-bar';
import { MealCard } from '@/components/meal-card';

function getBmiColor(category: string): string {
  switch (category) {
    case 'Underweight': return '#3B82F6';
    case 'Normal': return Colors.success;
    case 'Overweight': return Colors.warning;
    case 'Obese': return Colors.error;
    default: return Colors.textSecondary;
  }
}

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const preferences = useAppStore((s) => s.preferences);
  const userProfile = useAppStore((s) => s.userProfile);
  const addWater = useAppStore((s) => s.addWater);
  const todaysMeals = useTodaysMeals();
  const todaysCalories = useTodaysCalories();
  const todaysWater = useTodaysWater();
  const todaysMacros = useTodaysMacros();
  const streak = useStreak();
  const addWeight = useAppStore((s) => s.addWeight);
  const weights = useAppStore((s) => s.weights);

  const [weightInput, setWeightInput] = React.useState('');

  const handleSaveWeight = () => {
    const value = parseFloat(weightInput);
    if (isNaN(value) || value <= 0) return;

    addWeight({
      id: Date.now().toString(),
      date: new Date().toISOString().split('T')[0],
      weight: value,
      timestamp: new Date().toISOString(),
    });
    setWeightInput('');
  };

  const handleAddWater = (amountMl: number) => {
    addWater({
      id: Date.now().toString(),
      date: new Date().toISOString().split('T')[0],
      amount: amountMl,
      timestamp: new Date().toISOString(),
    });
  };

  const latestWeight = weights.length > 0 ? weights[0].weight : null;

  // Calculate macro goals (auto-calculate if 0)
  const proteinGoal = preferences.proteinGoalG > 0
    ? preferences.proteinGoalG
    : Math.round((preferences.dailyCalorieGoal * 0.3) / 4); // 30% protein, 4cal/g
  const carbsGoal = preferences.carbsGoalG > 0
    ? preferences.carbsGoalG
    : Math.round((preferences.dailyCalorieGoal * 0.4) / 4); // 40% carbs, 4cal/g
  const fatGoal = preferences.fatGoalG > 0
    ? preferences.fatGoalG
    : Math.round((preferences.dailyCalorieGoal * 0.3) / 9); // 30% fat, 9cal/g

  const waterGoal = preferences.dailyWaterGoalMl || 2000;
  const waterGlasses = Math.round(todaysWater / 250);
  const waterGoalGlasses = Math.round(waterGoal / 250);
  const waterProgress = Math.min(todaysWater / waterGoal, 1);

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: Colors.background }}
      contentContainerStyle={{ paddingTop: insets.top + 8, paddingBottom: 24, paddingHorizontal: 20 }}
    >
      {/* Header */}
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <View
            style={{
              width: 40,
              height: 40,
              borderRadius: 20,
              backgroundColor: Colors.surfaceLight,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
              <Circle cx="12" cy="8" r="4" stroke={Colors.textSecondary} strokeWidth={1.8} />
              <Path d="M4 21c0-4 3.5-7 8-7s8 3 8 7" stroke={Colors.textSecondary} strokeWidth={1.8} strokeLinecap="round" />
            </Svg>
          </View>
          {userProfile.name ? (
            <Text style={{ fontFamily: Fonts.semiBold, fontSize: 15, color: Colors.text }}>
              Hi, {userProfile.name}
            </Text>
          ) : null}
          {streak > 0 && (
            <View
              style={{
                backgroundColor: Colors.surfaceLight,
                paddingHorizontal: 12,
                paddingVertical: 6,
                borderRadius: 16,
                flexDirection: 'row',
                alignItems: 'center',
                gap: 4,
              }}
            >
              <Text style={{ fontSize: 14 }}>🔥</Text>
              <Text style={{ fontFamily: Fonts.semiBold, fontSize: 13, color: Colors.accent }}>
                {streak}-Day Streak
              </Text>
            </View>
          )}
        </View>
        <Pressable
          onPress={() => router.push('/settings')}
          hitSlop={8}
          style={{ width: 40, height: 40, alignItems: 'center', justifyContent: 'center' }}
        >
          <Svg width={22} height={22} viewBox="0 0 24 24" fill="none">
            <Path d="M12 15a3 3 0 100-6 3 3 0 000 6z" stroke={Colors.textSecondary} strokeWidth={1.8} />
            <Path d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 01-2.83 2.83l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 01-4 0v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 01-2.83-2.83l.06-.06A1.65 1.65 0 004.68 15a1.65 1.65 0 00-1.51-1H3a2 2 0 010-4h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 012.83-2.83l.06.06A1.65 1.65 0 009 4.68a1.65 1.65 0 001-1.51V3a2 2 0 014 0v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 012.83 2.83l-.06.06A1.65 1.65 0 0019.4 9a1.65 1.65 0 001.51 1H21a2 2 0 010 4h-.09a1.65 1.65 0 00-1.51 1z" stroke={Colors.textSecondary} strokeWidth={1.8} />
          </Svg>
        </Pressable>
      </View>

      {/* Calorie Ring Card */}
      <View
        style={{
          backgroundColor: Colors.surface,
          borderRadius: 24,
          padding: 24,
          alignItems: 'center',
          marginBottom: 16,
          borderCurve: 'continuous',
        }}
      >
        <CalorieRing consumed={todaysCalories} goal={preferences.dailyCalorieGoal} />
        <View style={{ width: '100%', marginTop: 20 }}>
          <DeficitBar consumed={todaysCalories} goal={preferences.dailyCalorieGoal} />
        </View>
      </View>

      {/* Macros Summary Card */}
      <View
        style={{
          backgroundColor: Colors.surface,
          borderRadius: 16,
          padding: 16,
          marginBottom: 16,
          borderCurve: 'continuous',
        }}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
          <Text style={{ fontFamily: Fonts.bold, fontSize: 15, color: Colors.text }}>
            Macros
          </Text>
          <Text style={{ fontFamily: Fonts.regular, fontSize: 12, color: Colors.textMuted }}>
            {todaysMacros.protein + todaysMacros.carbs + todaysMacros.fat}g total
          </Text>
        </View>

        {/* Macro progress bars */}
        <View style={{ gap: 12 }}>
          <MacroRow
            label="Protein"
            current={todaysMacros.protein}
            goal={proteinGoal}
            color="#3B82F6"
          />
          <MacroRow
            label="Carbs"
            current={todaysMacros.carbs}
            goal={carbsGoal}
            color="#F59E0B"
          />
          <MacroRow
            label="Fat"
            current={todaysMacros.fat}
            goal={fatGoal}
            color="#EF4444"
          />
        </View>

        {/* Stacked bar visualization */}
        <View style={{ marginTop: 14 }}>
          <View style={{ flexDirection: 'row', height: 8, borderRadius: 4, overflow: 'hidden', backgroundColor: Colors.surfaceLight }}>
            {(todaysMacros.protein + todaysMacros.carbs + todaysMacros.fat) > 0 ? (
              <>
                <View style={{ flex: todaysMacros.protein || 0.01, backgroundColor: '#3B82F6' }} />
                <View style={{ flex: todaysMacros.carbs || 0.01, backgroundColor: '#F59E0B' }} />
                <View style={{ flex: todaysMacros.fat || 0.01, backgroundColor: '#EF4444' }} />
              </>
            ) : (
              <View style={{ flex: 1, backgroundColor: Colors.surfaceLight }} />
            )}
          </View>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 6 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
              <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: '#3B82F6' }} />
              <Text style={{ fontFamily: Fonts.regular, fontSize: 10, color: Colors.textMuted }}>Protein</Text>
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
              <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: '#F59E0B' }} />
              <Text style={{ fontFamily: Fonts.regular, fontSize: 10, color: Colors.textMuted }}>Carbs</Text>
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
              <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: '#EF4444' }} />
              <Text style={{ fontFamily: Fonts.regular, fontSize: 10, color: Colors.textMuted }}>Fat</Text>
            </View>
          </View>
        </View>
      </View>

      {/* Water Intake Card */}
      <View
        style={{
          backgroundColor: Colors.surface,
          borderRadius: 16,
          padding: 16,
          marginBottom: 16,
          borderCurve: 'continuous',
        }}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Ionicons name="water" size={18} color="#38BDF8" />
            <Text style={{ fontFamily: Fonts.bold, fontSize: 15, color: Colors.text }}>
              Water
            </Text>
          </View>
          <Text style={{ fontFamily: Fonts.semiBold, fontSize: 14, color: '#38BDF8', fontVariant: ['tabular-nums'] }}>
            {waterGlasses} / {waterGoalGlasses} glasses
          </Text>
        </View>

        {/* Water progress bar */}
        <View style={{ marginBottom: 14 }}>
          <View style={{ height: 12, borderRadius: 6, backgroundColor: Colors.surfaceLight, overflow: 'hidden' }}>
            <View
              style={{
                height: '100%',
                width: `${waterProgress * 100}%`,
                backgroundColor: '#38BDF8',
                borderRadius: 6,
              }}
            />
          </View>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 6 }}>
            <Text style={{ fontFamily: Fonts.regular, fontSize: 11, color: Colors.textMuted }}>
              {todaysWater} ml
            </Text>
            <Text style={{ fontFamily: Fonts.regular, fontSize: 11, color: Colors.textMuted }}>
              {waterGoal} ml
            </Text>
          </View>
        </View>

        {/* Quick-add buttons */}
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Pressable
            onPress={() => handleAddWater(250)}
            style={({ pressed }) => ({
              flex: 1,
              backgroundColor: '#38BDF8' + '18',
              borderRadius: 10,
              paddingVertical: 10,
              alignItems: 'center',
              borderCurve: 'continuous',
              opacity: pressed ? 0.7 : 1,
              borderWidth: 1,
              borderColor: '#38BDF8' + '30',
            })}
          >
            <Text style={{ fontFamily: Fonts.semiBold, fontSize: 13, color: '#38BDF8' }}>
              +1 Glass
            </Text>
            <Text style={{ fontFamily: Fonts.regular, fontSize: 10, color: Colors.textMuted }}>
              250 ml
            </Text>
          </Pressable>
          <Pressable
            onPress={() => handleAddWater(500)}
            style={({ pressed }) => ({
              flex: 1,
              backgroundColor: '#38BDF8' + '18',
              borderRadius: 10,
              paddingVertical: 10,
              alignItems: 'center',
              borderCurve: 'continuous',
              opacity: pressed ? 0.7 : 1,
              borderWidth: 1,
              borderColor: '#38BDF8' + '30',
            })}
          >
            <Text style={{ fontFamily: Fonts.semiBold, fontSize: 13, color: '#38BDF8' }}>
              +500 ml
            </Text>
            <Text style={{ fontFamily: Fonts.regular, fontSize: 10, color: Colors.textMuted }}>
              Bottle
            </Text>
          </Pressable>
          <Pressable
            onPress={() => handleAddWater(750)}
            style={({ pressed }) => ({
              flex: 1,
              backgroundColor: '#38BDF8' + '18',
              borderRadius: 10,
              paddingVertical: 10,
              alignItems: 'center',
              borderCurve: 'continuous',
              opacity: pressed ? 0.7 : 1,
              borderWidth: 1,
              borderColor: '#38BDF8' + '30',
            })}
          >
            <Text style={{ fontFamily: Fonts.semiBold, fontSize: 13, color: '#38BDF8' }}>
              +750 ml
            </Text>
            <Text style={{ fontFamily: Fonts.regular, fontSize: 10, color: Colors.textMuted }}>
              Large
            </Text>
          </Pressable>
        </View>
      </View>

      {/* BMI & Goal Badge */}
      {preferences.bmi > 0 && (
        <View
          style={{
            backgroundColor: Colors.surface,
            borderRadius: 14,
            padding: 14,
            marginBottom: 16,
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            borderCurve: 'continuous',
          }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <View
              style={{
                width: 36,
                height: 36,
                borderRadius: 10,
                backgroundColor: getBmiColor(preferences.bmiCategory || 'Normal') + '20',
                alignItems: 'center',
                justifyContent: 'center',
                borderCurve: 'continuous',
              }}
            >
              <Text style={{ fontFamily: Fonts.bold, fontSize: 10, color: getBmiColor(preferences.bmiCategory || 'Normal') }}>BMI</Text>
            </View>
            <View>
              <Text selectable style={{ fontFamily: Fonts.bold, fontSize: 16, color: Colors.text, fontVariant: ['tabular-nums'] }}>
                {preferences.bmi?.toFixed(1)}
              </Text>
              <Text style={{ fontFamily: Fonts.medium, fontSize: 11, color: getBmiColor(preferences.bmiCategory || 'Normal') }}>
                {preferences.bmiCategory}
              </Text>
            </View>
          </View>
          <View style={{ alignItems: 'flex-end' }}>
            <Text style={{ fontFamily: Fonts.regular, fontSize: 11, color: Colors.textMuted }}>Daily Goal</Text>
            <Text selectable style={{ fontFamily: Fonts.bold, fontSize: 15, color: Colors.primary, fontVariant: ['tabular-nums'] }}>
              {preferences.dailyCalorieGoal} kcal
            </Text>
          </View>
        </View>
      )}

      {/* Nursing note */}
      {userProfile.isNursing && (
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 8,
            backgroundColor: '#E91E63' + '12',
            borderRadius: 12,
            paddingHorizontal: 14,
            paddingVertical: 10,
            marginBottom: 16,
            borderCurve: 'continuous',
            borderWidth: 1,
            borderColor: '#E91E63' + '25',
          }}
        >
          <Text style={{ fontSize: 14 }}>🤱</Text>
          <Text style={{ fontFamily: Fonts.medium, fontSize: 12, color: '#E91E63' }}>
            +500 kcal for nursing included in your daily goal
          </Text>
        </View>
      )}

      {/* Today's Meals */}
      <View style={{ marginBottom: 16 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
          <Text style={{ fontFamily: Fonts.bold, fontSize: 18, color: Colors.text }}>
            {"Today's Meals"}
          </Text>
          <Pressable onPress={() => router.push('/diary' as any)}>
            <Text style={{ fontFamily: Fonts.medium, fontSize: 14, color: Colors.primary }}>
              See all
            </Text>
          </Pressable>
        </View>

        {todaysMeals.length === 0 ? (
          <View
            style={{
              backgroundColor: Colors.surface,
              borderRadius: 14,
              padding: 24,
              alignItems: 'center',
              borderCurve: 'continuous',
            }}
          >
            <Svg width={32} height={32} viewBox="0 0 24 24" fill="none">
              <Path d="M3 11h18M5 11V6a1 1 0 011-1h12a1 1 0 011 1v5M7 11v7a2 2 0 002 2h6a2 2 0 002-2v-7" stroke={Colors.textMuted} strokeWidth={1.5} strokeLinecap="round" />
              <Path d="M12 5V3M8 5V4M16 5V4" stroke={Colors.textMuted} strokeWidth={1.5} strokeLinecap="round" />
            </Svg>
            <Text style={{ fontFamily: Fonts.regular, fontSize: 14, color: Colors.textSecondary, marginTop: 8 }}>
              No meals logged today. Tap the camera to start.
            </Text>
          </View>
        ) : (
          <View style={{ gap: 8 }}>
            {todaysMeals.slice(0, 3).map((meal) => (
              <MealCard key={meal.id} meal={meal} />
            ))}
          </View>
        )}
      </View>

      {/* Log Weight Quick Input */}
      <View style={{ marginBottom: 16 }}>
        <Text style={{ fontFamily: Fonts.bold, fontSize: 18, color: Colors.text, marginBottom: 12 }}>
          Log Weight
        </Text>
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 10,
          }}
        >
          <View
            style={{
              flex: 1,
              backgroundColor: Colors.surface,
              borderRadius: 12,
              paddingHorizontal: 16,
              paddingVertical: 12,
              flexDirection: 'row',
              alignItems: 'center',
              borderCurve: 'continuous',
            }}
          >
            <TextInput
              value={weightInput}
              onChangeText={setWeightInput}
              placeholder={latestWeight ? `${latestWeight} ${preferences.unit}` : `0.0 ${preferences.unit}`}
              placeholderTextColor={Colors.textMuted}
              keyboardType="decimal-pad"
              style={{
                flex: 1,
                fontFamily: Fonts.medium,
                fontSize: 16,
                color: Colors.text,
              }}
            />
            <Text style={{ fontFamily: Fonts.regular, fontSize: 14, color: Colors.textSecondary }}>
              {preferences.unit}
            </Text>
          </View>
          <Pressable
            onPress={handleSaveWeight}
            style={({ pressed }) => ({
              backgroundColor: Colors.accent,
              paddingHorizontal: 20,
              paddingVertical: 14,
              borderRadius: 12,
              opacity: pressed ? 0.85 : 1,
              borderCurve: 'continuous',
            })}
          >
            <Text style={{ fontFamily: Fonts.semiBold, fontSize: 15, color: '#fff' }}>Save</Text>
          </Pressable>
        </View>
      </View>

      {/* Quick Actions */}
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <Pressable
          onPress={() => router.push('/log-food')}
          style={({ pressed }) => ({
            flex: 1,
            backgroundColor: Colors.primary,
            borderRadius: 14,
            padding: 16,
            alignItems: 'center',
            gap: 6,
            opacity: pressed ? 0.85 : 1,
            borderCurve: 'continuous',
          })}
        >
          <Svg width={22} height={22} viewBox="0 0 24 24" fill="none">
            <Path d="M3 9a2 2 0 012-2h1.5l1.2-1.8A1 1 0 018.5 4.5h7a1 1 0 01.8.4L17.5 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" stroke="#fff" strokeWidth={1.8} />
            <Circle cx={12} cy={13} r={3} stroke="#fff" strokeWidth={1.8} />
          </Svg>
          <Text style={{ fontFamily: Fonts.semiBold, fontSize: 13, color: '#fff' }}>Log Food</Text>
        </Pressable>
        <Pressable
          onPress={() => router.push('/weight' as any)}
          style={({ pressed }) => ({
            flex: 1,
            backgroundColor: Colors.surfaceLight,
            borderRadius: 14,
            padding: 16,
            alignItems: 'center',
            gap: 6,
            opacity: pressed ? 0.85 : 1,
            borderCurve: 'continuous',
          })}
        >
          <Svg width={22} height={22} viewBox="0 0 24 24" fill="none">
            <Circle cx={12} cy={5} r={2} stroke={Colors.text} strokeWidth={1.8} />
            <Path d="M5 21h14l-2-10a2 2 0 00-2-2H9a2 2 0 00-2 2L5 21z" stroke={Colors.text} strokeWidth={1.8} strokeLinejoin="round" />
          </Svg>
          <Text style={{ fontFamily: Fonts.semiBold, fontSize: 13, color: Colors.text }}>Weight</Text>
        </Pressable>
        <Pressable
          onPress={() => router.push('/chat' as any)}
          style={({ pressed }) => ({
            flex: 1,
            backgroundColor: Colors.surfaceLight,
            borderRadius: 14,
            padding: 16,
            alignItems: 'center',
            gap: 6,
            opacity: pressed ? 0.85 : 1,
            borderCurve: 'continuous',
          })}
        >
          <Svg width={22} height={22} viewBox="0 0 24 24" fill="none">
            <Path d="M21 12c0 4.418-4.03 8-9 8a9.86 9.86 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" stroke={Colors.text} strokeWidth={1.8} />
            <Circle cx={8} cy={12} r={1} fill={Colors.text} />
            <Circle cx={12} cy={12} r={1} fill={Colors.text} />
            <Circle cx={16} cy={12} r={1} fill={Colors.text} />
          </Svg>
          <Text style={{ fontFamily: Fonts.semiBold, fontSize: 13, color: Colors.text }}>AI Chat</Text>
        </Pressable>
      </View>
    </ScrollView>
  );
}

// Macro progress row component
function MacroRow({ label, current, goal, color }: { label: string; current: number; goal: number; color: string }) {
  const progress = goal > 0 ? Math.min(current / goal, 1) : 0;

  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
      <Text style={{ fontFamily: Fonts.medium, fontSize: 13, color: Colors.textSecondary, width: 56 }}>
        {label}
      </Text>
      <View style={{ flex: 1, height: 6, borderRadius: 3, backgroundColor: Colors.surfaceLight, overflow: 'hidden' }}>
        <View style={{ height: '100%', width: `${progress * 100}%`, backgroundColor: color, borderRadius: 3 }} />
      </View>
      <Text style={{ fontFamily: Fonts.semiBold, fontSize: 12, color: Colors.text, fontVariant: ['tabular-nums'], width: 70, textAlign: 'right' }}>
        {current}g / {goal}g
      </Text>
    </View>
  );
}
