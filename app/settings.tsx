import React, { useState } from 'react';
import { View, Text, ScrollView, Pressable, TextInput, Alert } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import Svg, { Path } from 'react-native-svg';
import { Colors } from '@/constants/Colors';
import { Fonts } from '@/constants/Typography';
import { useAppStore } from '@/store/useAppStore';

function getBmiColor(category: string): string {
  switch (category) {
    case 'Underweight': return '#3B82F6';
    case 'Normal': return Colors.success;
    case 'Overweight': return Colors.warning;
    case 'Obese': return Colors.error;
    default: return Colors.textSecondary;
  }
}

export default function SettingsScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const preferences = useAppStore((s) => s.preferences);
  const userProfile = useAppStore((s) => s.userProfile);
  const updatePreferences = useAppStore((s) => s.updatePreferences);
  const updateUserProfile = useAppStore((s) => s.updateUserProfile);
  const clearChat = useAppStore((s) => s.clearChat);

  const [startWeight, setStartWeight] = useState(preferences.startingWeight.toString());
  const [goalWeight, setGoalWeight] = useState(preferences.goalWeight.toString());
  const [unit, setUnit] = useState<'kg' | 'lbs'>(preferences.unit);
  const [deficit, setDeficit] = useState((preferences.deficit || 500).toString());
  const [isNursing, setIsNursing] = useState(userProfile.isNursing || false);

  const handleSave = () => {
    const deficitVal = parseInt(deficit) || 500;
    const start = parseFloat(startWeight) || 80;
    const goalW = parseFloat(goalWeight) || 70;

    // Recalculate with new deficit and nursing adjustment
    const tdee = preferences.tdee || 2300;
    const nursingBonus = isNursing ? 500 : 0;
    const newGoal = Math.max(1200, tdee - deficitVal + nursingBonus);

    updatePreferences({
      dailyCalorieGoal: newGoal,
      startingWeight: start,
      goalWeight: goalW,
      unit,
      deficit: deficitVal,
    });

    updateUserProfile({
      weight: start,
      goalWeight: goalW,
      unit,
      isNursing,
    });

    Alert.alert('Saved', 'Your settings have been updated.');
  };

  const handleClearChat = () => {
    Alert.alert('Clear Chat', 'Are you sure you want to delete all chat messages?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Clear', style: 'destructive', onPress: clearChat },
    ]);
  };

  const handleResetOnboarding = () => {
    Alert.alert('Reset Profile', 'This will take you through the setup again.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Reset',
        style: 'destructive',
        onPress: () => {
          updateUserProfile({ onboardingCompleted: false } as any);
          router.replace('/onboarding');
        },
      },
    ]);
  };

  const bmiColor = getBmiColor(preferences.bmiCategory || 'Normal');

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: Colors.background }}
      contentContainerStyle={{ paddingTop: insets.top + 8, paddingBottom: insets.bottom + 24 }}
    >
      {/* Header */}
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          paddingHorizontal: 20,
          marginBottom: 24,
        }}
      >
        <Pressable onPress={() => router.back()} hitSlop={12}>
          <Svg width={28} height={28} viewBox="0 0 24 24" fill="none">
            <Path d="M18 6L6 18M6 6l12 12" stroke={Colors.text} strokeWidth={2} strokeLinecap="round" />
          </Svg>
        </Pressable>
        <Text style={{ fontFamily: Fonts.bold, fontSize: 18, color: Colors.text }}>Settings</Text>
        <View style={{ width: 28 }} />
      </View>

      <View style={{ paddingHorizontal: 20 }}>
        {/* BMI & TDEE Card */}
        <View
          style={{
            backgroundColor: Colors.surface,
            borderRadius: 18,
            padding: 20,
            marginBottom: 24,
            borderCurve: 'continuous',
          }}
        >
          <Text style={{ fontFamily: Fonts.bold, fontSize: 16, color: Colors.text, marginBottom: 16 }}>
            Your Metrics
          </Text>

          {/* BMI */}
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <View
                style={{
                  width: 32,
                  height: 32,
                  borderRadius: 8,
                  backgroundColor: bmiColor + '20',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Text style={{ fontFamily: Fonts.bold, fontSize: 11, color: bmiColor }}>BMI</Text>
              </View>
              <Text style={{ fontFamily: Fonts.medium, fontSize: 14, color: Colors.textSecondary }}>
                Body Mass Index
              </Text>
            </View>
            <View style={{ alignItems: 'flex-end' }}>
              <Text selectable style={{ fontFamily: Fonts.bold, fontSize: 20, color: Colors.text, fontVariant: ['tabular-nums'] }}>
                {preferences.bmi?.toFixed(1) || '—'}
              </Text>
              <Text style={{ fontFamily: Fonts.medium, fontSize: 12, color: bmiColor }}>
                {preferences.bmiCategory || 'Unknown'}
              </Text>
            </View>
          </View>

          {/* BMI Scale Bar */}
          <View style={{ marginBottom: 18 }}>
            <View style={{ flexDirection: 'row', height: 6, borderRadius: 3, overflow: 'hidden' }}>
              <View style={{ flex: 18.5, backgroundColor: '#3B82F6' }} />
              <View style={{ flex: 6.5, backgroundColor: Colors.success }} />
              <View style={{ flex: 5, backgroundColor: Colors.warning }} />
              <View style={{ flex: 10, backgroundColor: Colors.error }} />
            </View>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 4 }}>
              <Text style={{ fontFamily: Fonts.regular, fontSize: 10, color: Colors.textMuted }}>18.5</Text>
              <Text style={{ fontFamily: Fonts.regular, fontSize: 10, color: Colors.textMuted }}>25</Text>
              <Text style={{ fontFamily: Fonts.regular, fontSize: 10, color: Colors.textMuted }}>30</Text>
              <Text style={{ fontFamily: Fonts.regular, fontSize: 10, color: Colors.textMuted }}>40+</Text>
            </View>
          </View>

          {/* Divider */}
          <View style={{ height: 1, backgroundColor: Colors.surfaceBorder, marginBottom: 14 }} />

          {/* TDEE */}
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <View
                style={{
                  width: 32,
                  height: 32,
                  borderRadius: 8,
                  backgroundColor: Colors.accent + '20',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Text style={{ fontSize: 14 }}>🔥</Text>
              </View>
              <View>
                <Text style={{ fontFamily: Fonts.medium, fontSize: 14, color: Colors.textSecondary }}>
                  TDEE
                </Text>
                <Text style={{ fontFamily: Fonts.regular, fontSize: 11, color: Colors.textMuted }}>
                  Total Daily Energy
                </Text>
              </View>
            </View>
            <Text selectable style={{ fontFamily: Fonts.bold, fontSize: 20, color: Colors.text, fontVariant: ['tabular-nums'] }}>
              {preferences.tdee || '—'} <Text style={{ fontFamily: Fonts.regular, fontSize: 13, color: Colors.textMuted }}>kcal</Text>
            </Text>
          </View>

          {/* Deficit */}
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <View
                style={{
                  width: 32,
                  height: 32,
                  borderRadius: 8,
                  backgroundColor: Colors.primary + '20',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Text style={{ fontSize: 14 }}>📉</Text>
              </View>
              <View>
                <Text style={{ fontFamily: Fonts.medium, fontSize: 14, color: Colors.textSecondary }}>
                  Deficit
                </Text>
                <Text style={{ fontFamily: Fonts.regular, fontSize: 11, color: Colors.textMuted }}>
                  ~0.5 kg/week loss
                </Text>
              </View>
            </View>
            <Text selectable style={{ fontFamily: Fonts.bold, fontSize: 20, color: Colors.accent, fontVariant: ['tabular-nums'] }}>
              -{preferences.deficit || 500} <Text style={{ fontFamily: Fonts.regular, fontSize: 13, color: Colors.textMuted }}>kcal</Text>
            </Text>
          </View>

          {/* Divider */}
          <View style={{ height: 1, backgroundColor: Colors.surfaceBorder, marginBottom: 14 }} />

          {/* Daily Goal (Result) */}
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <View
                style={{
                  width: 32,
                  height: 32,
                  borderRadius: 8,
                  backgroundColor: Colors.primary + '20',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Text style={{ fontSize: 14 }}>🎯</Text>
              </View>
              <Text style={{ fontFamily: Fonts.semiBold, fontSize: 14, color: Colors.text }}>
                Daily Goal
              </Text>
            </View>
            <Text selectable style={{ fontFamily: Fonts.bold, fontSize: 22, color: Colors.primary, fontVariant: ['tabular-nums'] }}>
              {preferences.dailyCalorieGoal} <Text style={{ fontFamily: Fonts.regular, fontSize: 13, color: Colors.textMuted }}>kcal</Text>
            </Text>
          </View>

          {/* Explanation */}
          <View
            style={{
              backgroundColor: Colors.surfaceLight,
              borderRadius: 10,
              padding: 12,
              marginTop: 14,
              borderCurve: 'continuous',
            }}
          >
            <Text style={{ fontFamily: Fonts.regular, fontSize: 12, color: Colors.textSecondary, lineHeight: 18 }}>
              Your goal is calculated as TDEE ({preferences.tdee} kcal) minus a {preferences.deficit || 500} kcal deficit{userProfile.isNursing ? ' plus 500 kcal for nursing' : ''} = {preferences.dailyCalorieGoal} kcal/day.
            </Text>
          </View>

          {/* Nursing indicator */}
          {userProfile.isNursing && (
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 8,
                backgroundColor: '#E91E63' + '15',
                borderRadius: 10,
                padding: 12,
                marginTop: 10,
                borderCurve: 'continuous',
                borderWidth: 1,
                borderColor: '#E91E63' + '30',
              }}
            >
              <Text style={{ fontSize: 16 }}>🤱</Text>
              <Text style={{ fontFamily: Fonts.medium, fontSize: 12, color: '#E91E63', flex: 1 }}>
                +500 kcal/day for nursing included in your goal
              </Text>
            </View>
          )}
        </View>

        {/* Calorie Deficit Adjustment */}
        <View style={{ marginBottom: 24 }}>
          <Text style={{ fontFamily: Fonts.semiBold, fontSize: 14, color: Colors.textSecondary, marginBottom: 8 }}>
            Daily Deficit (adjust your rate of loss)
          </Text>
          <View
            style={{
              backgroundColor: Colors.surface,
              borderRadius: 14,
              paddingHorizontal: 16,
              paddingVertical: 14,
              flexDirection: 'row',
              alignItems: 'center',
              borderCurve: 'continuous',
            }}
          >
            <TextInput
              value={deficit}
              onChangeText={setDeficit}
              keyboardType="number-pad"
              style={{
                flex: 1,
                fontFamily: Fonts.semiBold,
                fontSize: 18,
                color: Colors.text,
              }}
            />
            <Text style={{ fontFamily: Fonts.regular, fontSize: 14, color: Colors.textSecondary }}>kcal/day deficit</Text>
          </View>
          <Text style={{ fontFamily: Fonts.regular, fontSize: 11, color: Colors.textMuted, marginTop: 6 }}>
            250 = ~0.25 kg/week • 500 = ~0.5 kg/week • 750 = ~0.75 kg/week
          </Text>
        </View>

        {/* Starting Weight */}
        <View style={{ marginBottom: 24 }}>
          <Text style={{ fontFamily: Fonts.semiBold, fontSize: 14, color: Colors.textSecondary, marginBottom: 8 }}>
            Starting Weight
          </Text>
          <View
            style={{
              backgroundColor: Colors.surface,
              borderRadius: 14,
              paddingHorizontal: 16,
              paddingVertical: 14,
              flexDirection: 'row',
              alignItems: 'center',
              borderCurve: 'continuous',
            }}
          >
            <TextInput
              value={startWeight}
              onChangeText={setStartWeight}
              keyboardType="decimal-pad"
              style={{
                flex: 1,
                fontFamily: Fonts.semiBold,
                fontSize: 18,
                color: Colors.text,
              }}
            />
            <Text style={{ fontFamily: Fonts.regular, fontSize: 14, color: Colors.textSecondary }}>{unit}</Text>
          </View>
        </View>

        {/* Goal Weight */}
        <View style={{ marginBottom: 24 }}>
          <Text style={{ fontFamily: Fonts.semiBold, fontSize: 14, color: Colors.textSecondary, marginBottom: 8 }}>
            Goal Weight
          </Text>
          <View
            style={{
              backgroundColor: Colors.surface,
              borderRadius: 14,
              paddingHorizontal: 16,
              paddingVertical: 14,
              flexDirection: 'row',
              alignItems: 'center',
              borderCurve: 'continuous',
            }}
          >
            <TextInput
              value={goalWeight}
              onChangeText={setGoalWeight}
              keyboardType="decimal-pad"
              style={{
                flex: 1,
                fontFamily: Fonts.semiBold,
                fontSize: 18,
                color: Colors.text,
              }}
            />
            <Text style={{ fontFamily: Fonts.regular, fontSize: 14, color: Colors.textSecondary }}>{unit}</Text>
          </View>
        </View>

        {/* Unit Toggle */}
        <View style={{ marginBottom: 32 }}>
          <Text style={{ fontFamily: Fonts.semiBold, fontSize: 14, color: Colors.textSecondary, marginBottom: 8 }}>
            Unit Preference
          </Text>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <Pressable
              onPress={() => setUnit('kg')}
              style={{
                flex: 1,
                backgroundColor: unit === 'kg' ? Colors.primary : Colors.surface,
                borderRadius: 12,
                paddingVertical: 14,
                alignItems: 'center',
                borderCurve: 'continuous',
              }}
            >
              <Text
                style={{
                  fontFamily: Fonts.semiBold,
                  fontSize: 16,
                  color: unit === 'kg' ? '#fff' : Colors.textSecondary,
                }}
              >
                Kilograms (kg)
              </Text>
            </Pressable>
            <Pressable
              onPress={() => setUnit('lbs')}
              style={{
                flex: 1,
                backgroundColor: unit === 'lbs' ? Colors.primary : Colors.surface,
                borderRadius: 12,
                paddingVertical: 14,
                alignItems: 'center',
                borderCurve: 'continuous',
              }}
            >
              <Text
                style={{
                  fontFamily: Fonts.semiBold,
                  fontSize: 16,
                  color: unit === 'lbs' ? '#fff' : Colors.textSecondary,
                }}
              >
                Pounds (lbs)
              </Text>
            </Pressable>
          </View>
        </View>

        {/* Nursing / Breastfeeding — only shown for female users */}
        {userProfile.gender === 'female' && (
          <View style={{ marginBottom: 32 }}>
            <Text style={{ fontFamily: Fonts.semiBold, fontSize: 14, color: Colors.textSecondary, marginBottom: 8 }}>
              Special Conditions
            </Text>
            <Pressable
              onPress={() => setIsNursing(!isNursing)}
              style={({ pressed }) => ({
                backgroundColor: isNursing ? '#E91E63' + '18' : Colors.surface,
                borderRadius: 14,
                padding: 18,
                borderCurve: 'continuous',
                borderWidth: isNursing ? 2 : 1,
                borderColor: isNursing ? '#E91E63' : Colors.surfaceBorder,
                opacity: pressed ? 0.85 : 1,
                flexDirection: 'row',
                alignItems: 'center',
                gap: 14,
              })}
            >
              <View
                style={{
                  width: 40,
                  height: 40,
                  borderRadius: 20,
                  backgroundColor: isNursing ? '#E91E63' + '25' : Colors.surfaceLight,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Text style={{ fontSize: 20 }}>🤱</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text
                  style={{
                    fontFamily: Fonts.semiBold,
                    fontSize: 16,
                    color: isNursing ? '#E91E63' : Colors.text,
                    marginBottom: 4,
                  }}
                >
                  Nursing / Breastfeeding
                </Text>
                <Text style={{ fontFamily: Fonts.regular, fontSize: 13, color: Colors.textSecondary }}>
                  Adds +500 kcal/day to your calorie goal
                </Text>
              </View>
              <View
                style={{
                  width: 24,
                  height: 24,
                  borderRadius: 12,
                  borderWidth: 2,
                  borderColor: isNursing ? '#E91E63' : Colors.surfaceBorder,
                  backgroundColor: isNursing ? '#E91E63' : 'transparent',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                {isNursing && (
                  <Text style={{ color: '#fff', fontSize: 14, fontWeight: '700' }}>✓</Text>
                )}
              </View>
            </Pressable>
          </View>
        )}

        {/* Save Button */}
        <Pressable
          onPress={handleSave}
          style={({ pressed }) => ({
            backgroundColor: Colors.primary,
            borderRadius: 14,
            paddingVertical: 16,
            alignItems: 'center',
            marginBottom: 16,
            opacity: pressed ? 0.85 : 1,
            borderCurve: 'continuous',
          })}
        >
          <Text style={{ fontFamily: Fonts.bold, fontSize: 17, color: '#fff' }}>Save Settings</Text>
        </Pressable>

        {/* Reset Profile */}
        <Pressable
          onPress={handleResetOnboarding}
          style={({ pressed }) => ({
            backgroundColor: Colors.surface,
            borderRadius: 14,
            paddingVertical: 16,
            alignItems: 'center',
            opacity: pressed ? 0.85 : 1,
            borderCurve: 'continuous',
            marginBottom: 12,
          })}
        >
          <Text style={{ fontFamily: Fonts.semiBold, fontSize: 15, color: Colors.textSecondary }}>
            Re-do Profile Setup
          </Text>
        </Pressable>

        {/* Clear Chat */}
        <Pressable
          onPress={handleClearChat}
          style={({ pressed }) => ({
            backgroundColor: Colors.surface,
            borderRadius: 14,
            paddingVertical: 16,
            alignItems: 'center',
            opacity: pressed ? 0.85 : 1,
            borderCurve: 'continuous',
            borderWidth: 1,
            borderColor: Colors.error,
          })}
        >
          <Text style={{ fontFamily: Fonts.semiBold, fontSize: 15, color: Colors.error }}>
            Clear Chat History
          </Text>
        </Pressable>
      </View>
    </ScrollView>
  );
}
