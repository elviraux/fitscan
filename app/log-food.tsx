import React, { useState, useCallback, useRef, useEffect } from 'react';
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
import Ionicons from '@expo/vector-icons/Ionicons';
import * as ImagePicker from 'expo-image-picker';
import { Colors } from '@/constants/Colors';
import { Fonts } from '@/constants/Typography';
import { useAppStore } from '@/store/useAppStore';
import { useImageAnalysis, useTextGeneration } from '@fastshot/ai';

type MealType = 'breakfast' | 'lunch' | 'dinner' | 'snack';
type InputMode = 'choose' | 'camera' | 'manual';

const PORTION_PRESETS = [
  { label: '0.5x', value: 0.5 },
  { label: '1x', value: 1 },
  { label: '1.5x', value: 1.5 },
  { label: '2x', value: 2 },
];

export default function LogFoodScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const addMeal = useAppStore((s) => s.addMeal);

  const [inputMode, setInputMode] = useState<InputMode>('choose');
  const [photoUri, setPhotoUri] = useState<string | null>(null);
  const [foodName, setFoodName] = useState('');
  const [portionText, setPortionText] = useState('');
  const [calories, setCalories] = useState('');
  const [baseCalories, setBaseCalories] = useState<number>(0);
  const [mealType, setMealType] = useState<MealType>('lunch');
  const [portionMultiplier, setPortionMultiplier] = useState(1);
  const [customWeight, setCustomWeight] = useState('');
  const [portionMode, setPortionMode] = useState<'multiplier' | 'weight'>('multiplier');
  const [analyzed, setAnalyzed] = useState(false);
  const [aiEstimated, setAiEstimated] = useState(false);
  const [isEstimating, setIsEstimating] = useState(false);

  const { analyzeImage, isLoading: isAnalyzing } = useImageAnalysis();
  const { generateText } = useTextGeneration();

  // Debounce timer ref for AI calorie estimation
  const estimateTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  // Track whether user has manually edited calories (to avoid overwriting)
  const userEditedCaloriesRef = useRef(false);

  const updateCaloriesFromPortion = useCallback((base: number, multiplier: number) => {
    const adjusted = Math.round(base * multiplier);
    setCalories(adjusted.toString());
  }, []);

  const handlePortionChange = (multiplier: number) => {
    setPortionMultiplier(multiplier);
    if (baseCalories > 0) {
      updateCaloriesFromPortion(baseCalories, multiplier);
    }
  };

  const handleWeightChange = (weight: string) => {
    setCustomWeight(weight);
    const grams = parseInt(weight) || 0;
    if (baseCalories > 0 && grams > 0) {
      const adjusted = Math.round((baseCalories / 100) * grams);
      setCalories(adjusted.toString());
    }
  };

  // AI Calorie Estimation for manual entry
  const estimateCalories = useCallback(async (food: string, portion: string) => {
    if (!food.trim() || food.trim().length < 3) return;

    setIsEstimating(true);
    setAiEstimated(false);

    try {
      const portionInfo = portion.trim() ? `, portion: ${portion.trim()}` : ', standard serving size';
      const prompt = `Estimate the calories for this food: "${food.trim()}"${portionInfo}. Respond with ONLY a single number representing the estimated calories (kcal). No text, no units, just the number. For example: 350`;

      const response = await generateText(prompt);

      if (response) {
        const cleaned = response.trim().replace(/[^0-9]/g, '');
        const cal = parseInt(cleaned);
        if (cal > 0 && cal < 10000 && !userEditedCaloriesRef.current) {
          setCalories(cal.toString());
          setBaseCalories(cal);
          setAiEstimated(true);
        }
      }
    } catch (error) {
      console.error('Calorie estimation error:', error);
      // Silent fail — don't interrupt the user
    } finally {
      setIsEstimating(false);
    }
  }, [generateText]);

  // Debounced trigger for calorie estimation when food name or portion changes
  useEffect(() => {
    if (inputMode !== 'manual') return;
    if (userEditedCaloriesRef.current) return;

    if (estimateTimerRef.current) {
      clearTimeout(estimateTimerRef.current);
    }

    if (foodName.trim().length >= 3) {
      estimateTimerRef.current = setTimeout(() => {
        estimateCalories(foodName, portionText);
      }, 900);
    }

    return () => {
      if (estimateTimerRef.current) {
        clearTimeout(estimateTimerRef.current);
      }
    };
  }, [foodName, portionText, inputMode, estimateCalories]);

  const handleFoodNameChange = (text: string) => {
    setFoodName(text);
    // Reset AI estimation flag when food name changes
    userEditedCaloriesRef.current = false;
    setAiEstimated(false);
  };

  const handlePortionTextChange = (text: string) => {
    setPortionText(text);
    userEditedCaloriesRef.current = false;
    setAiEstimated(false);
  };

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
        setInputMode('camera');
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
        setInputMode('camera');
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
          'Identify this food and estimate its calorie count for a standard single serving. Respond in this exact format: FOOD_NAME: [name of the food]\nCALORIES: [estimated calories as a number]\nSERVING: [standard serving size e.g. "100g" or "1 plate"]. Be concise with the food name (max 5 words).',
      });

      if (response) {
        const nameMatch = response.match(/FOOD_NAME:\s*(.+)/i);
        const calMatch = response.match(/CALORIES:\s*(\d+)/i);

        if (nameMatch) setFoodName(nameMatch[1].trim());
        if (calMatch) {
          const cal = parseInt(calMatch[1].trim());
          setBaseCalories(cal);
          setCalories(cal.toString());
        }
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

  const handleManualCaloriesChange = (text: string) => {
    setCalories(text);
    userEditedCaloriesRef.current = true;
    setAiEstimated(false);
    const val = parseInt(text) || 0;
    setBaseCalories(val);
    setPortionMultiplier(1);
    setCustomWeight('');
  };

  // Choose input mode screen
  if (inputMode === 'choose') {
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
          <Text style={{ fontFamily: Fonts.bold, fontSize: 18, color: Colors.text }}>Log Food</Text>
          <View style={{ width: 28 }} />
        </View>

        {/* Options */}
        <View style={{ paddingHorizontal: 20, gap: 16 }}>
          {/* Camera Option */}
          <Pressable
            onPress={takePhoto}
            style={({ pressed }) => ({
              backgroundColor: Colors.surface,
              borderRadius: 20,
              padding: 24,
              flexDirection: 'row',
              alignItems: 'center',
              gap: 16,
              opacity: pressed ? 0.85 : 1,
              borderCurve: 'continuous',
            })}
          >
            <View
              style={{
                width: 56,
                height: 56,
                borderRadius: 28,
                backgroundColor: Colors.primary,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Ionicons name="camera" size={26} color="#fff" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ fontFamily: Fonts.semiBold, fontSize: 17, color: Colors.text }}>
                Take a Photo
              </Text>
              <Text
                style={{
                  fontFamily: Fonts.regular,
                  fontSize: 14,
                  color: Colors.textSecondary,
                  marginTop: 4,
                }}
              >
                AI identifies food & estimates calories
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color={Colors.textMuted} />
          </Pressable>

          {/* Gallery Option */}
          <Pressable
            onPress={pickFromGallery}
            style={({ pressed }) => ({
              backgroundColor: Colors.surface,
              borderRadius: 20,
              padding: 24,
              flexDirection: 'row',
              alignItems: 'center',
              gap: 16,
              opacity: pressed ? 0.85 : 1,
              borderCurve: 'continuous',
            })}
          >
            <View
              style={{
                width: 56,
                height: 56,
                borderRadius: 28,
                backgroundColor: '#7C3AED',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Ionicons name="images" size={26} color="#fff" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ fontFamily: Fonts.semiBold, fontSize: 17, color: Colors.text }}>
                Pick from Gallery
              </Text>
              <Text
                style={{
                  fontFamily: Fonts.regular,
                  fontSize: 14,
                  color: Colors.textSecondary,
                  marginTop: 4,
                }}
              >
                Use an existing food photo
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color={Colors.textMuted} />
          </Pressable>

          {/* Manual Entry Option */}
          <Pressable
            onPress={() => setInputMode('manual')}
            style={({ pressed }) => ({
              backgroundColor: Colors.surface,
              borderRadius: 20,
              padding: 24,
              flexDirection: 'row',
              alignItems: 'center',
              gap: 16,
              opacity: pressed ? 0.85 : 1,
              borderCurve: 'continuous',
            })}
          >
            <View
              style={{
                width: 56,
                height: 56,
                borderRadius: 28,
                backgroundColor: Colors.accent,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Ionicons name="create" size={26} color="#fff" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ fontFamily: Fonts.semiBold, fontSize: 17, color: Colors.text }}>
                Enter Manually
              </Text>
              <Text
                style={{
                  fontFamily: Fonts.regular,
                  fontSize: 14,
                  color: Colors.textSecondary,
                  marginTop: 4,
                }}
              >
                Type food name & AI estimates calories
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color={Colors.textMuted} />
          </Pressable>
        </View>

        {/* Divider hint */}
        <View style={{ paddingHorizontal: 20, marginTop: 32, alignItems: 'center' }}>
          <Text
            style={{
              fontFamily: Fonts.regular,
              fontSize: 13,
              color: Colors.textMuted,
              textAlign: 'center',
            }}
          >
            Tip: All modes use AI to auto-estimate calories for you
          </Text>
        </View>
      </ScrollView>
    );
  }

  // Camera or Manual entry mode — full form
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
          marginBottom: 20,
        }}
      >
        <Pressable
          onPress={() => {
            setInputMode('choose');
            setPhotoUri(null);
            setFoodName('');
            setPortionText('');
            setCalories('');
            setBaseCalories(0);
            setPortionMultiplier(1);
            setCustomWeight('');
            setAnalyzed(false);
            setAiEstimated(false);
            userEditedCaloriesRef.current = false;
          }}
          hitSlop={12}
        >
          <Ionicons name="arrow-back" size={26} color={Colors.text} />
        </Pressable>
        <Text style={{ fontFamily: Fonts.bold, fontSize: 18, color: Colors.text }}>
          {inputMode === 'manual' ? 'Manual Entry' : 'Log Food'}
        </Text>
        <Pressable onPress={() => router.back()} hitSlop={12}>
          <Ionicons name="close" size={24} color={Colors.textSecondary} />
        </Pressable>
      </View>

      {/* Photo Area — only for camera mode */}
      {inputMode === 'camera' && photoUri && (
        <View style={{ paddingHorizontal: 20, marginBottom: 24 }}>
          <View style={{ borderRadius: 20, overflow: 'hidden', borderCurve: 'continuous' }}>
            <Image source={{ uri: photoUri }} style={{ width: '100%', height: 220 }} contentFit="cover" />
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
                  AI analyzing your food...
                </Text>
              </View>
            )}
          </View>
          <Pressable
            onPress={takePhoto}
            style={{ marginTop: 10, alignSelf: 'center' }}
          >
            <Text style={{ fontFamily: Fonts.medium, fontSize: 14, color: Colors.primary }}>
              Retake photo
            </Text>
          </Pressable>
        </View>
      )}

      {/* Manual entry header */}
      {inputMode === 'manual' && (
        <View style={{ alignItems: 'center', marginBottom: 24 }}>
          <View
            style={{
              width: 72,
              height: 72,
              borderRadius: 36,
              backgroundColor: Colors.surfaceLight,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Ionicons name="nutrition" size={34} color={Colors.accent} />
          </View>
          <Text
            style={{
              fontFamily: Fonts.medium,
              fontSize: 14,
              color: Colors.textSecondary,
              marginTop: 10,
            }}
          >
            Type food name and AI estimates calories
          </Text>
        </View>
      )}

      {/* Food Details Form */}
      <View style={{ paddingHorizontal: 20 }}>
        {/* Food Name */}
        <View style={{ marginBottom: 16 }}>
          <Text
            style={{
              fontFamily: Fonts.medium,
              fontSize: 12,
              color: Colors.textMuted,
              marginBottom: 6,
              marginLeft: 4,
              textTransform: 'uppercase',
              letterSpacing: 0.5,
            }}
          >
            Food Name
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
            <Ionicons name="restaurant" size={18} color={Colors.textMuted} style={{ marginRight: 10 }} />
            <TextInput
              value={foodName}
              onChangeText={handleFoodNameChange}
              placeholder="e.g. Grilled chicken salad"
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

        {/* Portion / Serving Description — only in manual mode */}
        {inputMode === 'manual' && (
          <View style={{ marginBottom: 16 }}>
            <Text
              style={{
                fontFamily: Fonts.medium,
                fontSize: 12,
                color: Colors.textMuted,
                marginBottom: 6,
                marginLeft: 4,
                textTransform: 'uppercase',
                letterSpacing: 0.5,
              }}
            >
              Portion <Text style={{ textTransform: 'none', fontSize: 11 }}>(optional, helps AI estimate)</Text>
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
              <Ionicons name="resize" size={18} color={Colors.textMuted} style={{ marginRight: 10 }} />
              <TextInput
                value={portionText}
                onChangeText={handlePortionTextChange}
                placeholder="e.g. 1 large bowl, 200g, 2 slices"
                placeholderTextColor={Colors.textMuted}
                style={{
                  flex: 1,
                  fontFamily: Fonts.medium,
                  fontSize: 15,
                  color: Colors.text,
                }}
              />
            </View>
          </View>
        )}

        {/* Calories */}
        <View style={{ marginBottom: 16 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
            <Text
              style={{
                fontFamily: Fonts.medium,
                fontSize: 12,
                color: Colors.textMuted,
                marginLeft: 4,
                textTransform: 'uppercase',
                letterSpacing: 0.5,
              }}
            >
              Calories
            </Text>
            {isEstimating && (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <ActivityIndicator size="small" color={Colors.primary} />
                <Text style={{ fontFamily: Fonts.medium, fontSize: 11, color: Colors.primary }}>
                  Estimating...
                </Text>
              </View>
            )}
            {aiEstimated && !isEstimating && (
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 4,
                  backgroundColor: Colors.primary + '18',
                  paddingHorizontal: 8,
                  paddingVertical: 3,
                  borderRadius: 6,
                }}
              >
                <Ionicons name="sparkles" size={12} color={Colors.primary} />
                <Text style={{ fontFamily: Fonts.medium, fontSize: 11, color: Colors.primary }}>
                  AI estimate
                </Text>
              </View>
            )}
          </View>
          <View
            style={{
              backgroundColor: Colors.surface,
              borderRadius: 14,
              paddingHorizontal: 16,
              paddingVertical: 14,
              flexDirection: 'row',
              alignItems: 'center',
              borderCurve: 'continuous',
              borderWidth: aiEstimated ? 1 : 0,
              borderColor: aiEstimated ? Colors.primary + '40' : 'transparent',
            }}
          >
            <Ionicons name="flame" size={18} color={Colors.accent} style={{ marginRight: 10 }} />
            <TextInput
              value={calories}
              onChangeText={handleManualCaloriesChange}
              placeholder="0"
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
          </View>
          {inputMode === 'manual' && !aiEstimated && !isEstimating && !calories && foodName.length < 3 && (
            <Text style={{ fontFamily: Fonts.regular, fontSize: 11, color: Colors.textMuted, marginTop: 6, marginLeft: 4 }}>
              Type a food name above and calories will be estimated automatically
            </Text>
          )}
        </View>

        {/* Portion Adjustment — shown in camera mode or when base calories exist */}
        {(inputMode === 'camera' || (inputMode === 'manual' && baseCalories > 0)) && (
          <View style={{ marginBottom: 20 }}>
            <Text
              style={{
                fontFamily: Fonts.medium,
                fontSize: 12,
                color: Colors.textMuted,
                marginBottom: 6,
                marginLeft: 4,
                textTransform: 'uppercase',
                letterSpacing: 0.5,
              }}
            >
              Adjust Portion
            </Text>

            {/* Portion mode toggle */}
            <View
              style={{
                flexDirection: 'row',
                backgroundColor: Colors.surface,
                borderRadius: 10,
                padding: 3,
                marginBottom: 12,
                borderCurve: 'continuous',
              }}
            >
              <Pressable
                onPress={() => {
                  setPortionMode('multiplier');
                  if (baseCalories > 0) {
                    updateCaloriesFromPortion(baseCalories, portionMultiplier);
                  }
                }}
                style={{
                  flex: 1,
                  paddingVertical: 10,
                  borderRadius: 8,
                  alignItems: 'center',
                  backgroundColor: portionMode === 'multiplier' ? Colors.surfaceLight : 'transparent',
                  borderCurve: 'continuous',
                }}
              >
                <Text
                  style={{
                    fontFamily: Fonts.medium,
                    fontSize: 13,
                    color: portionMode === 'multiplier' ? Colors.text : Colors.textMuted,
                  }}
                >
                  Servings
                </Text>
              </Pressable>
              <Pressable
                onPress={() => {
                  setPortionMode('weight');
                  if (customWeight && baseCalories > 0) {
                    handleWeightChange(customWeight);
                  }
                }}
                style={{
                  flex: 1,
                  paddingVertical: 10,
                  borderRadius: 8,
                  alignItems: 'center',
                  backgroundColor: portionMode === 'weight' ? Colors.surfaceLight : 'transparent',
                  borderCurve: 'continuous',
                }}
              >
                <Text
                  style={{
                    fontFamily: Fonts.medium,
                    fontSize: 13,
                    color: portionMode === 'weight' ? Colors.text : Colors.textMuted,
                  }}
                >
                  Weight (g)
                </Text>
              </Pressable>
            </View>

            {/* Serving multiplier presets */}
            {portionMode === 'multiplier' && (
              <View>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  style={{ flexGrow: 0 }}
                  contentContainerStyle={{ gap: 8 }}
                >
                  {PORTION_PRESETS.map((preset) => (
                    <Pressable
                      key={preset.value}
                      onPress={() => handlePortionChange(preset.value)}
                      style={{
                        backgroundColor:
                          portionMultiplier === preset.value ? Colors.primary : Colors.surface,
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
                          color: portionMultiplier === preset.value ? '#fff' : Colors.textSecondary,
                        }}
                      >
                        {preset.label}
                      </Text>
                    </Pressable>
                  ))}
                </ScrollView>

                {/* Custom serving input */}
                <View
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    marginTop: 10,
                    gap: 10,
                  }}
                >
                  <View
                    style={{
                      flex: 1,
                      backgroundColor: Colors.surface,
                      borderRadius: 12,
                      paddingHorizontal: 14,
                      paddingVertical: 10,
                      flexDirection: 'row',
                      alignItems: 'center',
                      borderCurve: 'continuous',
                    }}
                  >
                    <Ionicons name="resize" size={16} color={Colors.textMuted} style={{ marginRight: 8 }} />
                    <TextInput
                      value={portionMultiplier !== 1 ? portionMultiplier.toString() : ''}
                      onChangeText={(text) => {
                        const val = parseFloat(text) || 0;
                        setPortionMultiplier(val);
                        if (baseCalories > 0 && val > 0) {
                          updateCaloriesFromPortion(baseCalories, val);
                        }
                      }}
                      placeholder="Custom (e.g. 1.5)"
                      placeholderTextColor={Colors.textMuted}
                      keyboardType="decimal-pad"
                      style={{
                        flex: 1,
                        fontFamily: Fonts.medium,
                        fontSize: 14,
                        color: Colors.text,
                      }}
                    />
                    <Text style={{ fontFamily: Fonts.regular, fontSize: 13, color: Colors.textSecondary }}>
                      servings
                    </Text>
                  </View>
                </View>
              </View>
            )}

            {/* Weight input */}
            {portionMode === 'weight' && (
              <View
                style={{
                  backgroundColor: Colors.surface,
                  borderRadius: 12,
                  paddingHorizontal: 14,
                  paddingVertical: 10,
                  flexDirection: 'row',
                  alignItems: 'center',
                  borderCurve: 'continuous',
                }}
              >
                <Ionicons name="scale-outline" size={16} color={Colors.textMuted} style={{ marginRight: 8 }} />
                <TextInput
                  value={customWeight}
                  onChangeText={handleWeightChange}
                  placeholder="Enter weight in grams"
                  placeholderTextColor={Colors.textMuted}
                  keyboardType="number-pad"
                  style={{
                    flex: 1,
                    fontFamily: Fonts.medium,
                    fontSize: 14,
                    color: Colors.text,
                  }}
                />
                <Text style={{ fontFamily: Fonts.regular, fontSize: 13, color: Colors.textSecondary }}>
                  g
                </Text>
              </View>
            )}

            {/* Calorie summary */}
            {baseCalories > 0 && (portionMultiplier !== 1 || (portionMode === 'weight' && customWeight)) && (
              <View
                style={{
                  marginTop: 12,
                  backgroundColor: Colors.calorieRingBg,
                  borderRadius: 12,
                  paddingHorizontal: 14,
                  paddingVertical: 10,
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 8,
                  borderCurve: 'continuous',
                }}
              >
                <Ionicons name="calculator" size={16} color={Colors.primary} />
                <Text style={{ fontFamily: Fonts.medium, fontSize: 13, color: Colors.primary }}>
                  {baseCalories} kcal base ×{' '}
                  {portionMode === 'multiplier'
                    ? `${portionMultiplier} servings`
                    : `${customWeight}g / 100g`}{' '}
                  = <Text style={{ fontFamily: Fonts.bold }}>{calories} kcal</Text>
                </Text>
              </View>
            )}
          </View>
        )}

        {/* Meal Type Selector */}
        <View style={{ marginBottom: 24 }}>
          <Text
            style={{
              fontFamily: Fonts.medium,
              fontSize: 12,
              color: Colors.textMuted,
              marginBottom: 6,
              marginLeft: 4,
              textTransform: 'uppercase',
              letterSpacing: 0.5,
            }}
          >
            Meal Type
          </Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={{ flexGrow: 0 }}
            contentContainerStyle={{ gap: 8 }}
          >
            {(['breakfast', 'lunch', 'dinner', 'snack'] as MealType[]).map((type) => {
              const icons: Record<MealType, string> = {
                breakfast: '☀️',
                lunch: '🍽️',
                dinner: '🌙',
                snack: '🍎',
              };
              return (
                <Pressable
                  key={type}
                  onPress={() => setMealType(type)}
                  style={{
                    backgroundColor: mealType === type ? Colors.primary : Colors.surface,
                    paddingHorizontal: 16,
                    paddingVertical: 10,
                    borderRadius: 20,
                    borderCurve: 'continuous',
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 6,
                  }}
                >
                  <Text style={{ fontSize: 14 }}>{icons[type]}</Text>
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
              );
            })}
          </ScrollView>
        </View>

        {/* Save Button */}
        <Pressable
          onPress={handleSave}
          disabled={isAnalyzing || !foodName.trim()}
          style={({ pressed }) => ({
            backgroundColor: Colors.primary,
            borderRadius: 16,
            paddingVertical: 16,
            alignItems: 'center',
            opacity: pressed ? 0.85 : isAnalyzing || !foodName.trim() ? 0.5 : 1,
            borderCurve: 'continuous',
            flexDirection: 'row',
            justifyContent: 'center',
            gap: 8,
          })}
        >
          <Ionicons name="checkmark-circle" size={20} color="#fff" />
          <Text style={{ fontFamily: Fonts.bold, fontSize: 17, color: '#fff' }}>Save to Diary</Text>
        </Pressable>

        {/* Quick shortcut to manual from camera mode */}
        {inputMode === 'camera' && !analyzed && !isAnalyzing && (
          <Pressable
            onPress={() => setInputMode('manual')}
            style={{ marginTop: 14, alignSelf: 'center' }}
          >
            <Text style={{ fontFamily: Fonts.medium, fontSize: 14, color: Colors.textSecondary }}>
              Or enter details manually
            </Text>
          </Pressable>
        )}
      </View>
    </ScrollView>
  );
}
