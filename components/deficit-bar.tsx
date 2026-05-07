import React from 'react';
import { View, Text } from 'react-native';
import { Colors } from '@/constants/Colors';
import { Fonts } from '@/constants/Typography';

interface DeficitBarProps {
  consumed: number;
  goal: number;
}

export function DeficitBar({ consumed, goal }: DeficitBarProps) {
  const progress = Math.min(consumed / goal, 1);
  const getBarColor = () => {
    if (progress < 0.7) return Colors.deficitGood;
    if (progress < 0.9) return Colors.deficitWarning;
    return Colors.deficitOver;
  };

  return (
    <View style={{ gap: 8 }}>
      <Text style={{ fontFamily: Fonts.semiBold, fontSize: 14, color: Colors.text }}>
        Calorie deficit progress
      </Text>
      <View
        style={{
          height: 8,
          backgroundColor: Colors.surfaceLight,
          borderRadius: 4,
          overflow: 'hidden',
        }}
      >
        <View
          style={{
            height: '100%',
            width: `${progress * 100}%`,
            backgroundColor: getBarColor(),
            borderRadius: 4,
          }}
        />
      </View>
    </View>
  );
}
