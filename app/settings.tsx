import React, { useState } from 'react';
import { View, Text, ScrollView, Pressable, TextInput, Alert } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import Svg, { Path } from 'react-native-svg';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Colors } from '@/constants/Colors';
import { Fonts } from '@/constants/Typography';
import { useAppStore } from '@/store/useAppStore';
import type { UserProfile } from '@/store/types';

const ACTIVITY_LEVELS: { value: UserProfile['activityLevel']; label: string; desc: string }[] = [
  { value: 'sedentary', label: 'Sedentary', desc: 'Office job, minimal exercise' },
  { value: 'lightly_active', label: 'Lightly Active', desc: 'Light exercise 1-3 days/week' },
  { value: 'moderately_active', label: 'Moderately Active', desc: 'Exercise 3-5 days/week' },
  { value: 'very_active', label: 'Very Active', desc: 'Intense exercise 6-7 days/week' },
];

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

  // Profile fields
  const [age, setAge] = useState(userProfile.age.toString());
  const [gender, setGender] = useState<'male' | 'female'>(userProfile.gender);
  const [heightCm, setHeightCm] = useState(userProfile.heightCm.toString());
  const [heightFt, setHeightFt] = useState(
    Math.floor(userProfile.heightCm / 2.54 / 12).toString()
  );
  const [heightIn, setHeightIn] = useState(
    Math.round((userProfile.heightCm / 2.54) % 12).toString()
  );
  const [heightUnit, setHeightUnit] = useState<'cm' | 'ft'>(userProfile.heightUnit || 'cm');
  const [startWeight, setStartWeight] = useState(preferences.startingWeight.toString());
  const [goalWeight, setGoalWeight] = useState(preferences.goalWeight.toString());
  const [unit, setUnit] = useState<'kg' | 'lbs'>(preferences.unit);
  const [deficit, setDeficit] = useState((preferences.deficit || 500).toString());
  const [activityLevel, setActivityLevel] = useState<UserProfile['activityLevel']>(
    userProfile.activityLevel
  );
  const [isNursing, setIsNursing] = useState(userProfile.isNursing || false);
  const [waterGoal, setWaterGoal] = useState((preferences.dailyWaterGoalMl || 2000).toString());
  const [proteinGoal, setProteinGoal] = useState((preferences.proteinGoalG || 0).toString());
  const [carbsGoal, setCarbsGoal] = useState((preferences.carbsGoalG || 0).toString());
  const [fatGoal, setFatGoal] = useState((preferences.fatGoalG || 0).toString());

  const handleSave = () => {
    // Validate
    const ageNum = parseInt(age) || 30;
    if (ageNum < 13 || ageNum > 120) {
      Alert.alert('Invalid Age', 'Please enter an age between 13 and 120.');
      return;
    }

    let finalHeightCm: number;
    if (heightUnit === 'ft') {
      const ft = parseInt(heightFt) || 5;
      const inc = parseInt(heightIn || '0') || 0;
      finalHeightCm = Math.round((ft * 12 + inc) * 2.54);
    } else {
      finalHeightCm = parseFloat(heightCm) || 170;
    }

    if (finalHeightCm < 100 || finalHeightCm > 250) {
      Alert.alert('Invalid Height', 'Please enter a valid height.');
      return;
    }

    const deficitVal = parseInt(deficit) || 500;
    const start = parseFloat(startWeight) || 80;
    const goalW = parseFloat(goalWeight) || 70;

    // Clear nursing if gender switched to male
    const nursingValue = gender === 'female' ? isNursing : false;

    // Update user profile — this triggers TDEE/BMI/calorie goal recalculation in the store
    updateUserProfile({
      age: ageNum,
      gender,
      heightCm: finalHeightCm,
      heightUnit,
      weight: start,
      goalWeight: goalW,
      activityLevel,
      unit,
      isNursing: nursingValue,
    });

    // Also update preferences that aren't auto-calculated
    updatePreferences({
      startingWeight: start,
      goalWeight: goalW,
      unit,
      deficit: deficitVal,
    });

    // Recalculate the calorie goal with the new deficit value
    // (updateUserProfile uses state.preferences.deficit which may not be updated yet)
    const weightKg = unit === 'lbs' ? start * 0.453592 : start;
    const tdee = calculateTDEELocal(weightKg, finalHeightCm, ageNum, gender, activityLevel);
    const nursingBonus = nursingValue ? 500 : 0;
    const newGoal = Math.max(1200, tdee - deficitVal + nursingBonus);

    updatePreferences({
      dailyCalorieGoal: newGoal,
      tdee,
      deficit: deficitVal,
      dailyWaterGoalMl: parseInt(waterGoal) || 2000,
      proteinGoalG: parseInt(proteinGoal) || 0,
      carbsGoalG: parseInt(carbsGoal) || 0,
      fatGoalG: parseInt(fatGoal) || 0,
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
      keyboardShouldPersistTaps="handled"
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

        {/* Section: Personal Info */}
        <View style={{ marginBottom: 24 }}>
          <Text style={{ fontFamily: Fonts.bold, fontSize: 16, color: Colors.text, marginBottom: 16 }}>
            Personal Info
          </Text>

          {/* Age */}
          <View style={{ marginBottom: 16 }}>
            <Text style={{ fontFamily: Fonts.semiBold, fontSize: 14, color: Colors.textSecondary, marginBottom: 8 }}>
              Age
            </Text>
            <View style={inputContainer}>
              <TextInput
                value={age}
                onChangeText={setAge}
                keyboardType="number-pad"
                placeholder="25"
                placeholderTextColor={Colors.textMuted}
                style={inputStyle}
              />
              <Text style={unitLabel}>years</Text>
            </View>
          </View>

          {/* Gender */}
          <View style={{ marginBottom: 16 }}>
            <Text style={{ fontFamily: Fonts.semiBold, fontSize: 14, color: Colors.textSecondary, marginBottom: 8 }}>
              Gender
            </Text>
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <Pressable
                onPress={() => {
                  setGender('male');
                  if (isNursing) setIsNursing(false);
                }}
                style={({ pressed }) => ({
                  flex: 1,
                  backgroundColor: gender === 'male' ? Colors.primary : Colors.surface,
                  borderRadius: 12,
                  paddingVertical: 14,
                  alignItems: 'center',
                  borderCurve: 'continuous',
                  opacity: pressed ? 0.85 : 1,
                  borderWidth: gender === 'male' ? 0 : 1,
                  borderColor: Colors.surfaceBorder,
                })}
              >
                <Text style={{ fontSize: 18, marginBottom: 4 }}>♂️</Text>
                <Text
                  style={{
                    fontFamily: Fonts.semiBold,
                    fontSize: 15,
                    color: gender === 'male' ? '#fff' : Colors.textSecondary,
                  }}
                >
                  Male
                </Text>
              </Pressable>
              <Pressable
                onPress={() => setGender('female')}
                style={({ pressed }) => ({
                  flex: 1,
                  backgroundColor: gender === 'female' ? Colors.primary : Colors.surface,
                  borderRadius: 12,
                  paddingVertical: 14,
                  alignItems: 'center',
                  borderCurve: 'continuous',
                  opacity: pressed ? 0.85 : 1,
                  borderWidth: gender === 'female' ? 0 : 1,
                  borderColor: Colors.surfaceBorder,
                })}
              >
                <Text style={{ fontSize: 18, marginBottom: 4 }}>♀️</Text>
                <Text
                  style={{
                    fontFamily: Fonts.semiBold,
                    fontSize: 15,
                    color: gender === 'female' ? '#fff' : Colors.textSecondary,
                  }}
                >
                  Female
                </Text>
              </Pressable>
            </View>
          </View>

          {/* Height */}
          <View style={{ marginBottom: 16 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
              <Text style={{ fontFamily: Fonts.semiBold, fontSize: 14, color: Colors.textSecondary }}>
                Height
              </Text>
              <View style={{ flexDirection: 'row', gap: 0, backgroundColor: Colors.surface, borderRadius: 8, overflow: 'hidden' }}>
                <Pressable
                  onPress={() => setHeightUnit('cm')}
                  style={{
                    paddingHorizontal: 12,
                    paddingVertical: 6,
                    backgroundColor: heightUnit === 'cm' ? Colors.primary : 'transparent',
                    borderRadius: 6,
                  }}
                >
                  <Text style={{ fontFamily: Fonts.medium, fontSize: 12, color: heightUnit === 'cm' ? '#fff' : Colors.textMuted }}>cm</Text>
                </Pressable>
                <Pressable
                  onPress={() => setHeightUnit('ft')}
                  style={{
                    paddingHorizontal: 12,
                    paddingVertical: 6,
                    backgroundColor: heightUnit === 'ft' ? Colors.primary : 'transparent',
                    borderRadius: 6,
                  }}
                >
                  <Text style={{ fontFamily: Fonts.medium, fontSize: 12, color: heightUnit === 'ft' ? '#fff' : Colors.textMuted }}>ft/in</Text>
                </Pressable>
              </View>
            </View>
            {heightUnit === 'cm' ? (
              <View style={inputContainer}>
                <TextInput
                  value={heightCm}
                  onChangeText={setHeightCm}
                  placeholder="170"
                  placeholderTextColor={Colors.textMuted}
                  keyboardType="number-pad"
                  style={inputStyle}
                />
                <Text style={unitLabel}>cm</Text>
              </View>
            ) : (
              <View style={{ flexDirection: 'row', gap: 10 }}>
                <View style={[inputContainer, { flex: 1 }]}>
                  <TextInput
                    value={heightFt}
                    onChangeText={setHeightFt}
                    placeholder="5"
                    placeholderTextColor={Colors.textMuted}
                    keyboardType="number-pad"
                    style={inputStyle}
                  />
                  <Text style={unitLabel}>ft</Text>
                </View>
                <View style={[inputContainer, { flex: 1 }]}>
                  <TextInput
                    value={heightIn}
                    onChangeText={setHeightIn}
                    placeholder="8"
                    placeholderTextColor={Colors.textMuted}
                    keyboardType="number-pad"
                    style={inputStyle}
                  />
                  <Text style={unitLabel}>in</Text>
                </View>
              </View>
            )}
          </View>
        </View>

        {/* Section: Weight & Goals */}
        <View style={{ marginBottom: 24 }}>
          <Text style={{ fontFamily: Fonts.bold, fontSize: 16, color: Colors.text, marginBottom: 16 }}>
            Weight & Goals
          </Text>

          {/* Current Weight */}
          <View style={{ marginBottom: 16 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
              <Text style={{ fontFamily: Fonts.semiBold, fontSize: 14, color: Colors.textSecondary }}>
                Current Weight
              </Text>
              <View style={{ flexDirection: 'row', gap: 0, backgroundColor: Colors.surface, borderRadius: 8, overflow: 'hidden' }}>
                <Pressable
                  onPress={() => setUnit('kg')}
                  style={{
                    paddingHorizontal: 12,
                    paddingVertical: 6,
                    backgroundColor: unit === 'kg' ? Colors.primary : 'transparent',
                    borderRadius: 6,
                  }}
                >
                  <Text style={{ fontFamily: Fonts.medium, fontSize: 12, color: unit === 'kg' ? '#fff' : Colors.textMuted }}>kg</Text>
                </Pressable>
                <Pressable
                  onPress={() => setUnit('lbs')}
                  style={{
                    paddingHorizontal: 12,
                    paddingVertical: 6,
                    backgroundColor: unit === 'lbs' ? Colors.primary : 'transparent',
                    borderRadius: 6,
                  }}
                >
                  <Text style={{ fontFamily: Fonts.medium, fontSize: 12, color: unit === 'lbs' ? '#fff' : Colors.textMuted }}>lbs</Text>
                </Pressable>
              </View>
            </View>
            <View style={inputContainer}>
              <TextInput
                value={startWeight}
                onChangeText={setStartWeight}
                keyboardType="decimal-pad"
                placeholder={unit === 'kg' ? '80' : '176'}
                placeholderTextColor={Colors.textMuted}
                style={inputStyle}
              />
              <Text style={unitLabel}>{unit}</Text>
            </View>
          </View>

          {/* Goal Weight */}
          <View style={{ marginBottom: 16 }}>
            <Text style={{ fontFamily: Fonts.semiBold, fontSize: 14, color: Colors.textSecondary, marginBottom: 8 }}>
              Goal Weight
            </Text>
            <View style={inputContainer}>
              <TextInput
                value={goalWeight}
                onChangeText={setGoalWeight}
                keyboardType="decimal-pad"
                placeholder={unit === 'kg' ? '70' : '154'}
                placeholderTextColor={Colors.textMuted}
                style={inputStyle}
              />
              <Text style={unitLabel}>{unit}</Text>
            </View>
          </View>

          {/* Calorie Deficit */}
          <View>
            <Text style={{ fontFamily: Fonts.semiBold, fontSize: 14, color: Colors.textSecondary, marginBottom: 8 }}>
              Daily Deficit
            </Text>
            <View style={inputContainer}>
              <TextInput
                value={deficit}
                onChangeText={setDeficit}
                keyboardType="number-pad"
                placeholder="500"
                placeholderTextColor={Colors.textMuted}
                style={inputStyle}
              />
              <Text style={unitLabel}>kcal/day</Text>
            </View>
            <Text style={{ fontFamily: Fonts.regular, fontSize: 11, color: Colors.textMuted, marginTop: 6 }}>
              250 = ~0.25 kg/week • 500 = ~0.5 kg/week • 750 = ~0.75 kg/week
            </Text>
          </View>
        </View>

        {/* Section: Activity Level */}
        <View style={{ marginBottom: 24 }}>
          <Text style={{ fontFamily: Fonts.bold, fontSize: 16, color: Colors.text, marginBottom: 16 }}>
            Activity Level
          </Text>

          <View style={{ gap: 8 }}>
            {ACTIVITY_LEVELS.map((level) => (
              <Pressable
                key={level.value}
                onPress={() => setActivityLevel(level.value)}
                style={({ pressed }) => ({
                  backgroundColor: activityLevel === level.value ? Colors.primary + '18' : Colors.surface,
                  borderRadius: 14,
                  padding: 16,
                  borderCurve: 'continuous',
                  borderWidth: activityLevel === level.value ? 2 : 1,
                  borderColor: activityLevel === level.value ? Colors.primary : Colors.surfaceBorder,
                  opacity: pressed ? 0.85 : 1,
                })}
              >
                <Text
                  style={{
                    fontFamily: Fonts.semiBold,
                    fontSize: 15,
                    color: activityLevel === level.value ? Colors.primary : Colors.text,
                    marginBottom: 2,
                  }}
                >
                  {level.label}
                </Text>
                <Text style={{ fontFamily: Fonts.regular, fontSize: 12, color: Colors.textSecondary }}>
                  {level.desc}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>

        {/* Section: Water Goal */}
        <View style={{ marginBottom: 24 }}>
          <Text style={{ fontFamily: Fonts.bold, fontSize: 16, color: Colors.text, marginBottom: 16 }}>
            Water Intake Goal
          </Text>
          <View style={inputContainer}>
            <Ionicons name="water" size={18} color="#38BDF8" style={{ marginRight: 10 }} />
            <TextInput
              value={waterGoal}
              onChangeText={setWaterGoal}
              keyboardType="number-pad"
              placeholder="2000"
              placeholderTextColor={Colors.textMuted}
              style={inputStyle}
            />
            <Text style={unitLabel}>ml/day</Text>
          </View>
          <Text style={{ fontFamily: Fonts.regular, fontSize: 11, color: Colors.textMuted, marginTop: 6 }}>
            Recommended: 2000 ml (8 glasses) per day
          </Text>
        </View>

        {/* Section: Macro Goals */}
        <View style={{ marginBottom: 24 }}>
          <Text style={{ fontFamily: Fonts.bold, fontSize: 16, color: Colors.text, marginBottom: 6 }}>
            Macro Goals
          </Text>
          <Text style={{ fontFamily: Fonts.regular, fontSize: 12, color: Colors.textMuted, marginBottom: 16 }}>
            Set to 0 for auto-calculation (30% protein, 40% carbs, 30% fat)
          </Text>

          <View style={{ gap: 12 }}>
            <View>
              <Text style={{ fontFamily: Fonts.semiBold, fontSize: 13, color: '#3B82F6', marginBottom: 6 }}>
                Protein
              </Text>
              <View style={inputContainer}>
                <TextInput
                  value={proteinGoal}
                  onChangeText={setProteinGoal}
                  keyboardType="number-pad"
                  placeholder="0 = auto"
                  placeholderTextColor={Colors.textMuted}
                  style={inputStyle}
                />
                <Text style={unitLabel}>g/day</Text>
              </View>
            </View>

            <View>
              <Text style={{ fontFamily: Fonts.semiBold, fontSize: 13, color: '#F59E0B', marginBottom: 6 }}>
                Carbohydrates
              </Text>
              <View style={inputContainer}>
                <TextInput
                  value={carbsGoal}
                  onChangeText={setCarbsGoal}
                  keyboardType="number-pad"
                  placeholder="0 = auto"
                  placeholderTextColor={Colors.textMuted}
                  style={inputStyle}
                />
                <Text style={unitLabel}>g/day</Text>
              </View>
            </View>

            <View>
              <Text style={{ fontFamily: Fonts.semiBold, fontSize: 13, color: '#EF4444', marginBottom: 6 }}>
                Fat
              </Text>
              <View style={inputContainer}>
                <TextInput
                  value={fatGoal}
                  onChangeText={setFatGoal}
                  keyboardType="number-pad"
                  placeholder="0 = auto"
                  placeholderTextColor={Colors.textMuted}
                  style={inputStyle}
                />
                <Text style={unitLabel}>g/day</Text>
              </View>
            </View>
          </View>
        </View>

        {/* Section: Special Conditions — only shown for female users */}
        {gender === 'female' && (
          <View style={{ marginBottom: 24 }}>
            <Text style={{ fontFamily: Fonts.bold, fontSize: 16, color: Colors.text, marginBottom: 16 }}>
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

// Local TDEE calculation for immediate preview (mirrors store logic)
function calculateTDEELocal(
  weightKg: number,
  heightCm: number,
  age: number,
  gender: 'male' | 'female',
  activityLevel: 'sedentary' | 'lightly_active' | 'moderately_active' | 'very_active'
): number {
  let bmr: number;
  if (gender === 'male') {
    bmr = 10 * weightKg + 6.25 * heightCm - 5 * age + 5;
  } else {
    bmr = 10 * weightKg + 6.25 * heightCm - 5 * age - 161;
  }
  const multipliers = {
    sedentary: 1.2,
    lightly_active: 1.375,
    moderately_active: 1.55,
    very_active: 1.725,
  };
  return Math.round(bmr * multipliers[activityLevel]);
}

const inputContainer = {
  backgroundColor: Colors.surface,
  borderRadius: 14,
  paddingHorizontal: 16,
  paddingVertical: 14,
  flexDirection: 'row' as const,
  alignItems: 'center' as const,
  borderCurve: 'continuous' as const,
  borderWidth: 1,
  borderColor: Colors.surfaceBorder,
};

const inputStyle = {
  flex: 1,
  fontFamily: Fonts.semiBold,
  fontSize: 18,
  color: Colors.text,
};

const unitLabel = {
  fontFamily: Fonts.regular,
  fontSize: 14,
  color: Colors.textSecondary,
};
