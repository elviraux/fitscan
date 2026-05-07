import React from 'react';
import { View, Text, ScrollView, Pressable, TextInput } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Colors } from '@/constants/Colors';
import { Fonts } from '@/constants/Typography';
import { useAppStore, useTodaysMeals, useTodaysCalories, useStreak } from '@/store/useAppStore';
import { CalorieRing } from '@/components/calorie-ring';
import { DeficitBar } from '@/components/deficit-bar';
import { MealCard } from '@/components/meal-card';

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const preferences = useAppStore((s) => s.preferences);
  const todaysMeals = useTodaysMeals();
  const todaysCalories = useTodaysCalories();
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

  const latestWeight = weights.length > 0 ? weights[0].weight : null;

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
            <Ionicons name="person" size={20} color={Colors.textSecondary} />
          </View>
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
          <Ionicons name="settings-outline" size={22} color={Colors.textSecondary} />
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
            <Ionicons name="restaurant-outline" size={32} color={Colors.textMuted} />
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
          <Ionicons name="camera" size={22} color="#fff" />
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
          <Ionicons name="scale-outline" size={22} color={Colors.text} />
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
          <Ionicons name="chatbubbles-outline" size={22} color={Colors.text} />
          <Text style={{ fontFamily: Fonts.semiBold, fontSize: 13, color: Colors.text }}>AI Chat</Text>
        </Pressable>
      </View>
    </ScrollView>
  );
}
