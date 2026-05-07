import React, { useState } from 'react';
import { View, Text, ScrollView, Pressable, TextInput, Alert } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Colors } from '@/constants/Colors';
import { Fonts } from '@/constants/Typography';
import { useAppStore } from '@/store/useAppStore';

export default function SettingsScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const preferences = useAppStore((s) => s.preferences);
  const updatePreferences = useAppStore((s) => s.updatePreferences);
  const clearChat = useAppStore((s) => s.clearChat);

  const [calorieGoal, setCalorieGoal] = useState(preferences.dailyCalorieGoal.toString());
  const [startWeight, setStartWeight] = useState(preferences.startingWeight.toString());
  const [goalWeight, setGoalWeight] = useState(preferences.goalWeight.toString());
  const [unit, setUnit] = useState<'kg' | 'lbs'>(preferences.unit);

  const handleSave = () => {
    const goal = parseInt(calorieGoal) || 1800;
    const start = parseFloat(startWeight) || 80;
    const goalW = parseFloat(goalWeight) || 70;

    updatePreferences({
      dailyCalorieGoal: goal,
      startingWeight: start,
      goalWeight: goalW,
      unit,
    });

    Alert.alert('Saved', 'Your settings have been updated.');
  };

  const handleClearChat = () => {
    Alert.alert('Clear Chat', 'Are you sure you want to delete all chat messages?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Clear', style: 'destructive', onPress: clearChat },
    ]);
  };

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
          marginBottom: 32,
        }}
      >
        <Pressable onPress={() => router.back()} hitSlop={12}>
          <Ionicons name="close" size={28} color={Colors.text} />
        </Pressable>
        <Text style={{ fontFamily: Fonts.bold, fontSize: 18, color: Colors.text }}>Settings</Text>
        <View style={{ width: 28 }} />
      </View>

      <View style={{ paddingHorizontal: 20 }}>
        {/* Calorie Goal */}
        <View style={{ marginBottom: 24 }}>
          <Text style={{ fontFamily: Fonts.semiBold, fontSize: 14, color: Colors.textSecondary, marginBottom: 8 }}>
            Daily Calorie Goal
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
              value={calorieGoal}
              onChangeText={setCalorieGoal}
              keyboardType="number-pad"
              style={{
                flex: 1,
                fontFamily: Fonts.semiBold,
                fontSize: 18,
                color: Colors.text,
              }}
            />
            <Text style={{ fontFamily: Fonts.regular, fontSize: 14, color: Colors.textSecondary }}>kcal</Text>
          </View>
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
