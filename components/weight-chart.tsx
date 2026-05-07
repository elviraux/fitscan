import React from 'react';
import { View, Text, useWindowDimensions } from 'react-native';
import Svg, { Path, Circle, Line, Text as SvgText } from 'react-native-svg';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Colors } from '@/constants/Colors';
import { Fonts } from '@/constants/Typography';
import type { WeightEntry } from '@/store/types';

interface WeightChartProps {
  entries: WeightEntry[];
  unit: 'kg' | 'lbs';
}

export function WeightChart({ entries, unit }: WeightChartProps) {
  const { width: screenWidth } = useWindowDimensions();
  const chartWidth = screenWidth - 64;
  const chartHeight = 180;
  const paddingLeft = 40;
  const paddingTop = 10;
  const paddingBottom = 30;
  const paddingRight = 10;

  // Sort entries by date and take last 30
  const sortedEntries = [...entries]
    .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
    .slice(-30);

  if (sortedEntries.length < 2) {
    return (
      <View
        style={{
          height: chartHeight + paddingTop + paddingBottom,
          backgroundColor: Colors.surface,
          borderRadius: 16,
          alignItems: 'center',
          justifyContent: 'center',
          borderCurve: 'continuous',
        }}
      >
        <Ionicons name="analytics-outline" size={32} color={Colors.textMuted} />
        <Text style={{ fontFamily: Fonts.regular, fontSize: 14, color: Colors.textSecondary, marginTop: 8 }}>
          Log at least 2 entries to see your trend
        </Text>
      </View>
    );
  }

  const weights = sortedEntries.map((e) => e.weight);
  const minWeight = Math.min(...weights) - 1;
  const maxWeight = Math.max(...weights) + 1;
  const weightRange = maxWeight - minWeight || 1;

  const drawWidth = chartWidth - paddingLeft - paddingRight;
  const drawHeight = chartHeight - paddingTop - paddingBottom;

  const points = sortedEntries.map((entry, i) => ({
    x: paddingLeft + (i / (sortedEntries.length - 1)) * drawWidth,
    y: paddingTop + drawHeight - ((entry.weight - minWeight) / weightRange) * drawHeight,
  }));

  // Build smooth path
  let pathD = `M ${points[0].x} ${points[0].y}`;
  for (let i = 1; i < points.length; i++) {
    const prev = points[i - 1];
    const curr = points[i];
    const cpx = (prev.x + curr.x) / 2;
    pathD += ` C ${cpx} ${prev.y}, ${cpx} ${curr.y}, ${curr.x} ${curr.y}`;
  }

  // Y-axis labels
  const yLabels = Array.from({ length: 5 }, (_, i) => {
    const val = minWeight + (weightRange * i) / 4;
    return { value: val.toFixed(1), y: paddingTop + drawHeight - (i / 4) * drawHeight };
  });

  return (
    <View style={{ backgroundColor: Colors.surface, borderRadius: 16, padding: 16, borderCurve: 'continuous' }}>
      <Svg width={chartWidth} height={chartHeight}>
        {/* Grid lines */}
        {yLabels.map((label, i) => (
          <Line
            key={i}
            x1={paddingLeft}
            y1={label.y}
            x2={chartWidth - paddingRight}
            y2={label.y}
            stroke={Colors.surfaceBorder}
            strokeWidth={1}
            strokeDasharray="4,4"
          />
        ))}
        {/* Y-axis labels */}
        {yLabels.map((label, i) => (
          <SvgText
            key={`label-${i}`}
            x={paddingLeft - 8}
            y={label.y + 4}
            textAnchor="end"
            fontSize={11}
            fill={Colors.textMuted}
          >
            {label.value}
          </SvgText>
        ))}
        {/* Line */}
        <Path d={pathD} stroke={Colors.primary} strokeWidth={2.5} fill="none" />
        {/* Points */}
        {points.map((p, i) => (
          <Circle key={i} cx={p.x} cy={p.y} r={4} fill={Colors.primary} stroke={Colors.surface} strokeWidth={2} />
        ))}
      </Svg>
      <Text
        style={{
          fontFamily: Fonts.regular,
          fontSize: 12,
          color: Colors.textSecondary,
          textAlign: 'center',
          marginTop: 8,
        }}
      >
        30-Day Weight Trend
      </Text>
    </View>
  );
}

