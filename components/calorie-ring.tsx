import React from 'react';
import { View, Text } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { Colors } from '@/constants/Colors';
import { Fonts } from '@/constants/Typography';

interface CalorieRingProps {
  consumed: number;
  goal: number;
  size?: number;
}

export function CalorieRing({ consumed, goal, size = 200 }: CalorieRingProps) {
  const strokeWidth = 14;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const progress = Math.min(consumed / goal, 1);
  const strokeDashoffset = circumference * (1 - progress);
  const remaining = Math.max(goal - consumed, 0);
  const isOver = consumed > goal;

  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} style={{ position: 'absolute' }}>
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={Colors.calorieRingBg}
          strokeWidth={strokeWidth}
          fill="none"
        />
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={isOver ? Colors.error : Colors.calorieRing}
          strokeWidth={strokeWidth}
          fill="none"
          strokeDasharray={`${circumference}`}
          strokeDashoffset={strokeDashoffset}
          strokeLinecap="round"
          rotation="-90"
          origin={`${size / 2}, ${size / 2}`}
        />
      </Svg>
      <View style={{ alignItems: 'center' }}>
        <Text style={{ fontFamily: Fonts.regular, fontSize: 13, color: Colors.textSecondary }}>
          Calories
        </Text>
        <Text
          selectable
          style={{
            fontFamily: Fonts.bold,
            fontSize: 42,
            color: Colors.text,
            fontVariant: ['tabular-nums'],
          }}
        >
          {consumed}
        </Text>
        <Text style={{ fontFamily: Fonts.regular, fontSize: 14, color: Colors.textSecondary }}>
          / {goal} kcal
        </Text>
        <View
          style={{
            marginTop: 6,
            backgroundColor: isOver ? 'rgba(239,68,68,0.15)' : 'rgba(76,175,80,0.15)',
            paddingHorizontal: 10,
            paddingVertical: 3,
            borderRadius: 12,
          }}
        >
          <Text
            style={{
              fontFamily: Fonts.medium,
              fontSize: 12,
              color: isOver ? Colors.error : Colors.primary,
            }}
          >
            {isOver ? `${consumed - goal} kcal over` : `${remaining} kcal remaining`}
          </Text>
        </View>
      </View>
    </View>
  );
}
