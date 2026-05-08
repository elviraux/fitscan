import React from 'react';
import { View, Text, Pressable } from 'react-native';
import { Image } from 'expo-image';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Colors } from '@/constants/Colors';
import { Fonts } from '@/constants/Typography';
import type { MealEntry } from '@/store/types';

interface MealCardProps {
  meal: MealEntry;
  onPress?: () => void;
  onDelete?: () => void;
  showTime?: boolean;
}

export function MealCard({ meal, onPress, onDelete, showTime }: MealCardProps) {
  const mealTypeLabel = meal.mealType.charAt(0).toUpperCase() + meal.mealType.slice(1);
  const time = showTime
    ? new Date(meal.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    : null;
  const hasMacros = meal.protein > 0 || meal.carbs > 0 || meal.fat > 0;

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => ({
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: Colors.surface,
        borderRadius: 14,
        padding: 12,
        gap: 12,
        opacity: pressed ? 0.85 : 1,
        borderCurve: 'continuous',
      })}
    >
      <View
        style={{
          width: 48,
          height: 48,
          borderRadius: 12,
          overflow: 'hidden',
          backgroundColor: Colors.surfaceLight,
          borderCurve: 'continuous',
        }}
      >
        {meal.photoUri ? (
          <Image source={{ uri: meal.photoUri }} style={{ width: 48, height: 48 }} />
        ) : (
          <View
            style={{
              width: 48,
              height: 48,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Ionicons name="fast-food" size={24} color={Colors.textMuted} />
          </View>
        )}
      </View>
      <View style={{ flex: 1 }}>
        <Text
          numberOfLines={1}
          style={{ fontFamily: Fonts.semiBold, fontSize: 15, color: Colors.text }}
        >
          {meal.foodName}
        </Text>
        <Text style={{ fontFamily: Fonts.regular, fontSize: 13, color: Colors.textSecondary }}>
          {meal.calories} kcal, {mealTypeLabel}
          {time ? ` • ${time}` : ''}
        </Text>
        {hasMacros && (
          <View style={{ flexDirection: 'row', gap: 8, marginTop: 3 }}>
            <Text style={{ fontFamily: Fonts.medium, fontSize: 11, color: '#3B82F6' }}>
              P: {meal.protein}g
            </Text>
            <Text style={{ fontFamily: Fonts.medium, fontSize: 11, color: '#F59E0B' }}>
              C: {meal.carbs}g
            </Text>
            <Text style={{ fontFamily: Fonts.medium, fontSize: 11, color: '#EF4444' }}>
              F: {meal.fat}g
            </Text>
          </View>
        )}
      </View>
      {onDelete ? (
        <Pressable
          onPress={onDelete}
          hitSlop={8}
          style={{
            backgroundColor: Colors.error,
            width: 36,
            height: 36,
            borderRadius: 10,
            alignItems: 'center',
            justifyContent: 'center',
            borderCurve: 'continuous',
          }}
        >
          <Ionicons name="trash" size={18} color="#fff" />
        </Pressable>
      ) : (
        <Ionicons name="chevron-forward" size={18} color={Colors.textMuted} />
      )}
    </Pressable>
  );
}
