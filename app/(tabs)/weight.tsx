import React, { useState } from 'react';
import { View, Text, ScrollView, Pressable, TextInput } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Colors } from '@/constants/Colors';
import { Fonts } from '@/constants/Typography';
import { useAppStore } from '@/store/useAppStore';
import { WeightChart } from '@/components/weight-chart';

export default function WeightScreen() {
  const insets = useSafeAreaInsets();
  const preferences = useAppStore((s) => s.preferences);
  const weights = useAppStore((s) => s.weights);
  const addWeight = useAppStore((s) => s.addWeight);

  const [weightInput, setWeightInput] = useState('');
  const [selectedUnit, setSelectedUnit] = useState<'kg' | 'lbs'>(preferences.unit);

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

  const currentWeight = weights.length > 0 ? weights[0].weight : null;
  const totalLost = currentWeight ? preferences.startingWeight - currentWeight : 0;

  // Sort weights for the list display (most recent first)
  const sortedWeights = [...weights].sort(
    (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
  );

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: Colors.background }}
      contentContainerStyle={{ paddingTop: insets.top + 8, paddingBottom: 24, paddingHorizontal: 20 }}
    >
      {/* Weight Input */}
      <View style={{ marginBottom: 24 }}>
        <Text style={{ fontFamily: Fonts.semiBold, fontSize: 14, color: Colors.textSecondary, marginBottom: 8 }}>
          Current Weight
        </Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <View
            style={{
              flex: 1,
              backgroundColor: Colors.surface,
              borderRadius: 14,
              paddingHorizontal: 16,
              paddingVertical: 14,
              borderCurve: 'continuous',
            }}
          >
            <TextInput
              value={weightInput}
              onChangeText={setWeightInput}
              placeholder={currentWeight ? `${currentWeight}` : '0.0'}
              placeholderTextColor={Colors.textMuted}
              keyboardType="decimal-pad"
              onSubmitEditing={handleSaveWeight}
              style={{
                fontFamily: Fonts.bold,
                fontSize: 24,
                color: Colors.text,
              }}
            />
          </View>
          <View style={{ flexDirection: 'row', backgroundColor: Colors.surface, borderRadius: 10, overflow: 'hidden', borderCurve: 'continuous' }}>
            <Pressable
              onPress={() => setSelectedUnit('kg')}
              style={{
                paddingHorizontal: 16,
                paddingVertical: 12,
                backgroundColor: selectedUnit === 'kg' ? Colors.surfaceLight : 'transparent',
              }}
            >
              <Text
                style={{
                  fontFamily: Fonts.semiBold,
                  fontSize: 14,
                  color: selectedUnit === 'kg' ? Colors.text : Colors.textMuted,
                }}
              >
                kg
              </Text>
            </Pressable>
            <Pressable
              onPress={() => setSelectedUnit('lbs')}
              style={{
                paddingHorizontal: 16,
                paddingVertical: 12,
                backgroundColor: selectedUnit === 'lbs' ? Colors.surfaceLight : 'transparent',
              }}
            >
              <Text
                style={{
                  fontFamily: Fonts.semiBold,
                  fontSize: 14,
                  color: selectedUnit === 'lbs' ? Colors.text : Colors.textMuted,
                }}
              >
                lbs
              </Text>
            </Pressable>
          </View>
        </View>
        <Pressable
          onPress={handleSaveWeight}
          style={({ pressed }) => ({
            backgroundColor: Colors.primary,
            borderRadius: 12,
            paddingVertical: 14,
            alignItems: 'center',
            marginTop: 12,
            opacity: pressed ? 0.85 : 1,
            borderCurve: 'continuous',
          })}
        >
          <Text style={{ fontFamily: Fonts.semiBold, fontSize: 16, color: '#fff' }}>
            Save Weight
          </Text>
        </Pressable>
      </View>

      {/* Chart */}
      <View style={{ marginBottom: 24 }}>
        <WeightChart entries={weights} unit={selectedUnit} />
      </View>

      {/* Stats Row */}
      <View style={{ flexDirection: 'row', gap: 10, marginBottom: 24 }}>
        <View
          style={{
            flex: 1,
            backgroundColor: Colors.surface,
            borderRadius: 14,
            padding: 16,
            alignItems: 'center',
            borderCurve: 'continuous',
          }}
        >
          <Text style={{ fontFamily: Fonts.regular, fontSize: 12, color: Colors.textSecondary }}>
            Starting Weight
          </Text>
          <Text selectable style={{ fontFamily: Fonts.bold, fontSize: 18, color: Colors.text, marginTop: 4 }}>
            {preferences.startingWeight} {selectedUnit}
          </Text>
        </View>
        <View
          style={{
            flex: 1,
            backgroundColor: Colors.surface,
            borderRadius: 14,
            padding: 16,
            alignItems: 'center',
            borderCurve: 'continuous',
          }}
        >
          <Text style={{ fontFamily: Fonts.regular, fontSize: 12, color: Colors.textSecondary }}>
            Current Weight
          </Text>
          <Text selectable style={{ fontFamily: Fonts.bold, fontSize: 18, color: Colors.text, marginTop: 4 }}>
            {currentWeight ?? '--'} {selectedUnit}
          </Text>
        </View>
        <View
          style={{
            flex: 1,
            backgroundColor: Colors.surface,
            borderRadius: 14,
            padding: 16,
            alignItems: 'center',
            borderCurve: 'continuous',
          }}
        >
          <Text style={{ fontFamily: Fonts.regular, fontSize: 12, color: Colors.textSecondary }}>
            Total Lost
          </Text>
          <Text
            selectable
            style={{
              fontFamily: Fonts.bold,
              fontSize: 18,
              color: totalLost > 0 ? Colors.primary : Colors.text,
              marginTop: 4,
            }}
          >
            {totalLost > 0 ? `↓ ${totalLost.toFixed(1)}` : '--'} {totalLost > 0 ? selectedUnit : ''}
          </Text>
        </View>
      </View>

      {/* Weight History */}
      <Text style={{ fontFamily: Fonts.bold, fontSize: 18, color: Colors.text, marginBottom: 12 }}>
        History
      </Text>
      {sortedWeights.length === 0 ? (
        <View
          style={{
            backgroundColor: Colors.surface,
            borderRadius: 14,
            padding: 32,
            alignItems: 'center',
            borderCurve: 'continuous',
          }}
        >
          <Ionicons name="scale-outline" size={32} color={Colors.textMuted} />
          <Text style={{ fontFamily: Fonts.regular, fontSize: 14, color: Colors.textSecondary, marginTop: 8 }}>
            No weight entries yet
          </Text>
        </View>
      ) : (
        <View style={{ gap: 6 }}>
          {sortedWeights.slice(0, 20).map((entry) => (
            <View
              key={entry.id}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                backgroundColor: Colors.surface,
                borderRadius: 12,
                paddingHorizontal: 16,
                paddingVertical: 14,
                borderCurve: 'continuous',
              }}
            >
              <Text style={{ fontFamily: Fonts.regular, fontSize: 14, color: Colors.textSecondary }}>
                {new Date(entry.date).toLocaleDateString('en-US', {
                  month: 'short',
                  day: 'numeric',
                  year: 'numeric',
                })}
              </Text>
              <Text selectable style={{ fontFamily: Fonts.semiBold, fontSize: 16, color: Colors.text }}>
                {entry.weight} {selectedUnit}
              </Text>
            </View>
          ))}
        </View>
      )}
    </ScrollView>
  );
}
