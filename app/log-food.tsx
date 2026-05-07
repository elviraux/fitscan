import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  Pressable,
  TextInput,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { Colors } from '@/constants/Colors';
import { Fonts } from '@/constants/Typography';
import { useAppStore } from '@/store/useAppStore';
import { useImageAnalysis } from '@fastshot/ai';

type MealType = 'breakfast' | 'lunch' | 'dinner' | 'snack';

export default function LogFoodScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const addMeal = useAppStore((s) => s.addMeal);

  const [photoUri, setPhotoUri] = useState<string | null>(null);
  const [foodName, setFoodName] = useState('');
  const [calories, setCalories] = useState('');
  const [mealType, setMealType] = useState<MealType>('lunch');
  const [, setAnalyzed] = useState(false);

  const { analyzeImage, isLoading: isAnalyzing } = useImageAnalysis();

  const takePhoto = async () => {
    try {
      const permission = await ImagePicker.requestCameraPermissionsAsync();
      if (!permission.granted) {
        Alert.alert('Permission needed', 'Camera access is required to take food photos.');
        return;
      }

      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.8,
      });

      if (!result.canceled && result.assets[0]) {
        setPhotoUri(result.assets[0].uri);
        analyzeFood(result.assets[0].uri);
      }
    } catch (error) {
      console.error('Camera error:', error);
      Alert.alert('Error', 'Could not open camera. Please try again.');
    }
  };

  const pickFromGallery = async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.8,
      });

      if (!result.canceled && result.assets[0]) {
        setPhotoUri(result.assets[0].uri);
        analyzeFood(result.assets[0].uri);
      }
    } catch (error) {
      console.error('Gallery error:', error);
      Alert.alert('Error', 'Could not open gallery. Please try again.');
    }
  };

  const analyzeFood = async (imageUri: string) => {
    try {
      const response = await analyzeImage({
        imageUrl: imageUri,
        prompt:
          'Identify this food and estimate its calorie count. Respond in this exact format: FOOD_NAME: [name of the food]\nCALORIES: [estimated calories as a number]. Be concise with the food name (max 5 words).',
      });

      if (response) {
        // Parse the response
        const nameMatch = response.match(/FOOD_NAME:\s*(.+)/i);
        const calMatch = response.match(/CALORIES:\s*(\d+)/i);

        if (nameMatch) setFoodName(nameMatch[1].trim());
        if (calMatch) setCalories(calMatch[1].trim());
        setAnalyzed(true);
      }
    } catch (error) {
      console.error('Analysis error:', error);
      Alert.alert('Analysis Failed', 'Could not analyze the food. Please enter details manually.');
      setAnalyzed(true);
    }
  };

  const handleSave = () => {
    if (!foodName.trim()) {
      Alert.alert('Missing info', 'Please enter a food name.');
      return;
    }
    const calValue = parseInt(calories) || 0;

    addMeal({
      id: Date.now().toString(),
      date: new Date().toISOString().split('T')[0],
      mealType,
      foodName: foodName.trim(),
      calories: calValue,
      photoUri: photoUri || '',
      timestamp: new Date().toISOString(),
    });

    router.back();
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
          marginBottom: 20,
        }}
      >
        <Pressable onPress={() => router.back()} hitSlop={12}>
          <Ionicons name="close" size={28} color={Colors.text} />
        </Pressable>
        <Text style={{ fontFamily: Fonts.bold, fontSize: 18, color: Colors.text }}>Log Food</Text>
        <Pressable onPress={() => router.push('/settings')} hitSlop={12}>
          <Ionicons name="settings-outline" size={22} color={Colors.textSecondary} />
        </Pressable>
      </View>

      {/* Photo Area */}
      {!photoUri ? (
        <View style={{ paddingHorizontal: 20, marginBottom: 24 }}>
          <Pressable
            onPress={takePhoto}
            style={({ pressed }) => ({
              backgroundColor: Colors.surface,
              borderRadius: 20,
              height: 260,
              alignItems: 'center',
              justifyContent: 'center',
              borderWidth: 2,
              borderStyle: 'dashed',
              borderColor: Colors.surfaceBorder,
              opacity: pressed ? 0.85 : 1,
              borderCurve: 'continuous',
            })}
          >
            <View
              style={{
                width: 64,
                height: 64,
                borderRadius: 32,
                backgroundColor: Colors.accent,
                alignItems: 'center',
                justifyContent: 'center',
                marginBottom: 16,
              }}
            >
              <Ionicons name="camera" size={30} color="#fff" />
            </View>
            <Text style={{ fontFamily: Fonts.semiBold, fontSize: 16, color: Colors.text }}>
              Snap to log calories.
            </Text>
            <Text style={{ fontFamily: Fonts.regular, fontSize: 14, color: Colors.textSecondary, marginTop: 4 }}>
              AI analysis in progress...
            </Text>
          </Pressable>
          <Pressable
            onPress={pickFromGallery}
            style={({ pressed }) => ({
              marginTop: 12,
              backgroundColor: Colors.surfaceLight,
              borderRadius: 12,
              paddingVertical: 12,
              alignItems: 'center',
              opacity: pressed ? 0.85 : 1,
              borderCurve: 'continuous',
            })}
          >
            <Text style={{ fontFamily: Fonts.medium, fontSize: 14, color: Colors.textSecondary }}>
              Or pick from gallery
            </Text>
          </Pressable>
        </View>
      ) : (
        <View style={{ paddingHorizontal: 20, marginBottom: 24 }}>
          <View style={{ borderRadius: 20, overflow: 'hidden', borderCurve: 'continuous' }}>
            <Image source={{ uri: photoUri }} style={{ width: '100%', height: 240 }} contentFit="cover" />
            {isAnalyzing && (
              <View
                style={{
                  position: 'absolute',
                  bottom: 12,
                  left: 12,
                  right: 12,
                  backgroundColor: 'rgba(15,17,23,0.85)',
                  borderRadius: 12,
                  paddingHorizontal: 16,
                  paddingVertical: 10,
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 10,
                  borderCurve: 'continuous',
                }}
              >
                <ActivityIndicator size="small" color={Colors.primary} />
                <Text style={{ fontFamily: Fonts.medium, fontSize: 14, color: Colors.text }}>
                  AI analysis in progress...
                </Text>
              </View>
            )}
          </View>
          <Pressable
            onPress={takePhoto}
            style={{
              marginTop: 10,
              alignSelf: 'center',
            }}
          >
            <Text style={{ fontFamily: Fonts.medium, fontSize: 14, color: Colors.primary }}>
              Retake photo
            </Text>
          </Pressable>
        </View>
      )}

      {/* Food Details */}
      <View style={{ paddingHorizontal: 20 }}>
        {/* Food Name */}
        <View style={{ marginBottom: 16 }}>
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
            <Ionicons name="restaurant" size={18} color={Colors.textMuted} style={{ marginRight: 10 }} />
            <TextInput
              value={foodName}
              onChangeText={setFoodName}
              placeholder="Food name"
              placeholderTextColor={Colors.textMuted}
              style={{
                flex: 1,
                fontFamily: Fonts.semiBold,
                fontSize: 16,
                color: Colors.text,
              }}
            />
          </View>
        </View>

        {/* Calories */}
        <View style={{ marginBottom: 20 }}>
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
            <Ionicons name="flame" size={18} color={Colors.accent} style={{ marginRight: 10 }} />
            <TextInput
              value={calories}
              onChangeText={setCalories}
              placeholder="Estimated calories"
              placeholderTextColor={Colors.textMuted}
              keyboardType="number-pad"
              style={{
                flex: 1,
                fontFamily: Fonts.semiBold,
                fontSize: 16,
                color: Colors.text,
              }}
            />
            <Text style={{ fontFamily: Fonts.regular, fontSize: 14, color: Colors.textSecondary }}>
              kcal
            </Text>
            <Pressable hitSlop={8} style={{ marginLeft: 8 }}>
              <Ionicons name="pencil" size={16} color={Colors.textMuted} />
            </Pressable>
          </View>
        </View>

        {/* Meal Type Selector */}
        <View style={{ marginBottom: 24 }}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={{ flexGrow: 0 }}
            contentContainerStyle={{ gap: 8 }}
          >
            {(['breakfast', 'lunch', 'dinner', 'snack'] as MealType[]).map((type) => (
              <Pressable
                key={type}
                onPress={() => setMealType(type)}
                style={{
                  backgroundColor: mealType === type ? Colors.primary : Colors.surface,
                  paddingHorizontal: 18,
                  paddingVertical: 10,
                  borderRadius: 20,
                  borderCurve: 'continuous',
                }}
              >
                <Text
                  style={{
                    fontFamily: Fonts.medium,
                    fontSize: 14,
                    color: mealType === type ? '#fff' : Colors.textSecondary,
                  }}
                >
                  {type.charAt(0).toUpperCase() + type.slice(1)}
                </Text>
              </Pressable>
            ))}
          </ScrollView>
        </View>

        {/* Save Button */}
        <Pressable
          onPress={handleSave}
          disabled={isAnalyzing}
          style={({ pressed }) => ({
            backgroundColor: Colors.accent,
            borderRadius: 16,
            paddingVertical: 16,
            alignItems: 'center',
            opacity: pressed ? 0.85 : isAnalyzing ? 0.5 : 1,
            borderCurve: 'continuous',
          })}
        >
          <Text style={{ fontFamily: Fonts.bold, fontSize: 17, color: '#fff' }}>Save to Diary</Text>
        </Pressable>
      </View>
    </ScrollView>
  );
}
