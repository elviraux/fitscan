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
import { useImageAnalysis, useTextGeneration, useAudioTranscription } from '@fastshot/ai';
import {
  useAudioRecorder,
  AudioModule,
  RecordingPresets,
} from 'expo-audio';

type MealType = 'breakfast' | 'lunch' | 'dinner' | 'snack';
type InputMode = 'choose' | 'camera' | 'manual' | 'voice';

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
  const [protein, setProtein] = useState('');
  const [carbs, setCarbs] = useState('');
  const [fat, setFat] = useState('');
  const userEditedMacrosRef = useRef(false);

  // Voice recording states
  const [isRecording, setIsRecording] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [isParsing, setIsParsing] = useState(false);
  const [transcriptionText, setTranscriptionText] = useState('');
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const [recordingDuration, setRecordingDuration] = useState(0);
  const durationTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const { analyzeImage, isLoading: isAnalyzing } = useImageAnalysis();
  const { generateText } = useTextGeneration();
  const { transcribeAudio } = useAudioTranscription();

  // Audio recorder setup
  const audioRecorder = useAudioRecorder(RecordingPresets.HIGH_QUALITY);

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
      const prompt = `Estimate the nutrition for this food: "${food.trim()}"${portionInfo}. Respond in this EXACT format (numbers only, no text):\nCALORIES: [number]\nPROTEIN: [grams]\nCARBS: [grams]\nFAT: [grams]\n\nFor example:\nCALORIES: 350\nPROTEIN: 25\nCARBS: 40\nFAT: 12`;

      const response = await generateText(prompt);

      if (response) {
        const calMatch = response.match(/CALORIES:\s*(\d+)/i);
        const proteinMatch = response.match(/PROTEIN:\s*(\d+)/i);
        const carbsMatch = response.match(/CARBS:\s*(\d+)/i);
        const fatMatch = response.match(/FAT:\s*(\d+)/i);

        if (calMatch) {
          const cal = parseInt(calMatch[1]);
          if (cal > 0 && cal < 10000 && !userEditedCaloriesRef.current) {
            setCalories(cal.toString());
            setBaseCalories(cal);
            setAiEstimated(true);
          }
        }
        if (!userEditedMacrosRef.current) {
          if (proteinMatch) setProtein(proteinMatch[1]);
          if (carbsMatch) setCarbs(carbsMatch[1]);
          if (fatMatch) setFat(fatMatch[1]);
        }
      }
    } catch (error) {
      console.error('Calorie estimation error:', error);
    } finally {
      setIsEstimating(false);
    }
  }, [generateText]);

  // Debounced trigger for calorie estimation when food name or portion changes
  useEffect(() => {
    if (inputMode !== 'manual' && inputMode !== 'voice') return;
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
          'Identify this food and estimate its nutrition for a standard single serving. Respond in this exact format:\nFOOD_NAME: [name of the food]\nCALORIES: [estimated calories as a number]\nPROTEIN: [grams as a number]\nCARBS: [grams as a number]\nFAT: [grams as a number]\nSERVING: [standard serving size e.g. "100g" or "1 plate"]\nBe concise with the food name (max 5 words).',
      });

      if (response) {
        const nameMatch = response.match(/FOOD_NAME:\s*(.+)/i);
        const calMatch = response.match(/CALORIES:\s*(\d+)/i);
        const proteinMatch = response.match(/PROTEIN:\s*(\d+)/i);
        const carbsMatch = response.match(/CARBS:\s*(\d+)/i);
        const fatMatch = response.match(/FAT:\s*(\d+)/i);

        if (nameMatch) setFoodName(nameMatch[1].trim());
        if (calMatch) {
          const cal = parseInt(calMatch[1].trim());
          setBaseCalories(cal);
          setCalories(cal.toString());
        }
        if (proteinMatch) setProtein(proteinMatch[1]);
        if (carbsMatch) setCarbs(carbsMatch[1]);
        if (fatMatch) setFat(fatMatch[1]);
        setAnalyzed(true);
      }
    } catch (error) {
      console.error('Analysis error:', error);
      Alert.alert('Analysis Failed', 'Could not analyze the food. Please enter details manually.');
      setAnalyzed(true);
    }
  };

  // Voice recording functions
  const startRecording = async () => {
    setVoiceError(null);
    setTranscriptionText('');

    try {
      const status = await AudioModule.requestRecordingPermissionsAsync();
      if (!status.granted) {
        Alert.alert('Permission needed', 'Microphone access is required for voice dictation.');
        return;
      }

      await audioRecorder.prepareToRecordAsync();
      audioRecorder.record();
      setIsRecording(true);
      setRecordingDuration(0);

      // Start duration counter
      durationTimerRef.current = setInterval(() => {
        setRecordingDuration((prev) => prev + 1);
      }, 1000);
    } catch (error) {
      console.error('Recording start error:', error);
      setVoiceError('Could not start recording. Please check microphone permissions.');
    }
  };

  const stopRecording = async () => {
    if (!isRecording) return;

    // Stop duration timer
    if (durationTimerRef.current) {
      clearInterval(durationTimerRef.current);
      durationTimerRef.current = null;
    }

    setIsRecording(false);
    setIsTranscribing(true);

    try {
      await audioRecorder.stop();
      const uri = audioRecorder.uri;

      if (!uri) {
        setVoiceError('Recording failed. Please try again.');
        setIsTranscribing(false);
        return;
      }

      // Transcribe the audio
      const transcription = await transcribeAudio({
        audioUri: uri,
        language: 'en',
      });

      if (!transcription || !transcription.trim()) {
        setVoiceError('Could not understand the audio. Please try speaking more clearly.');
        setIsTranscribing(false);
        return;
      }

      setTranscriptionText(transcription);
      setIsTranscribing(false);

      // Parse the transcription to extract food details
      await parseVoiceTranscription(transcription);
    } catch (error) {
      console.error('Recording/transcription error:', error);
      setVoiceError('Failed to process recording. Please try again.');
      setIsTranscribing(false);
    }
  };

  const parseVoiceTranscription = async (text: string) => {
    setIsParsing(true);

    try {
      const prompt = `Parse this food description and extract the food item details. The user said: "${text}"

Respond in this EXACT format (no extra text):
FOOD_NAME: [clean food name, max 5 words]
PORTION: [portion size if mentioned, or "standard serving" if not]
MEAL_TYPE: [one of: breakfast, lunch, dinner, snack - infer from context or food type]
CALORIES: [estimated calories as a number]
PROTEIN: [grams as a number]
CARBS: [grams as a number]
FAT: [grams as a number]

Be realistic with calorie and macro estimates. Use standard portion sizes unless the user specified one.`;

      const response = await generateText(prompt);

      if (response) {
        const nameMatch = response.match(/FOOD_NAME:\s*(.+)/i);
        const portionMatch = response.match(/PORTION:\s*(.+)/i);
        const mealTypeMatch = response.match(/MEAL_TYPE:\s*(.+)/i);
        const calMatch = response.match(/CALORIES:\s*(\d+)/i);
        const proteinMatch = response.match(/PROTEIN:\s*(\d+)/i);
        const carbsMatch = response.match(/CARBS:\s*(\d+)/i);
        const fatMatch = response.match(/FAT:\s*(\d+)/i);

        if (nameMatch) {
          setFoodName(nameMatch[1].trim());
        }
        if (portionMatch) {
          const portion = portionMatch[1].trim();
          if (portion.toLowerCase() !== 'standard serving') {
            setPortionText(portion);
          }
        }
        if (mealTypeMatch) {
          const type = mealTypeMatch[1].trim().toLowerCase();
          if (['breakfast', 'lunch', 'dinner', 'snack'].includes(type)) {
            setMealType(type as MealType);
          }
        }
        if (calMatch) {
          const cal = parseInt(calMatch[1].trim());
          if (cal > 0 && cal < 10000) {
            setCalories(cal.toString());
            setBaseCalories(cal);
            setAiEstimated(true);
          }
        }
        if (proteinMatch) setProtein(proteinMatch[1]);
        if (carbsMatch) setCarbs(carbsMatch[1]);
        if (fatMatch) setFat(fatMatch[1]);
      }
    } catch (error) {
      console.error('Voice parsing error:', error);
      setVoiceError('Could not identify food from your description. You can edit the fields below.');
    } finally {
      setIsParsing(false);
    }
  };

  // Cleanup timer on unmount
  useEffect(() => {
    return () => {
      if (durationTimerRef.current) {
        clearInterval(durationTimerRef.current);
      }
    };
  }, []);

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
      protein: parseInt(protein) || 0,
      carbs: parseInt(carbs) || 0,
      fat: parseInt(fat) || 0,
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

  const resetToChoose = () => {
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
    setTranscriptionText('');
    setVoiceError(null);
    setRecordingDuration(0);
    setProtein('');
    setCarbs('');
    setFat('');
    userEditedCaloriesRef.current = false;
    userEditedMacrosRef.current = false;
  };

  const formatDuration = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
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

          {/* Voice Dictation Option */}
          <Pressable
            onPress={() => setInputMode('voice')}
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
                backgroundColor: '#E91E63',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Ionicons name="mic" size={26} color="#fff" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ fontFamily: Fonts.semiBold, fontSize: 17, color: Colors.text }}>
                Voice Dictation
              </Text>
              <Text
                style={{
                  fontFamily: Fonts.regular,
                  fontSize: 14,
                  color: Colors.textSecondary,
                  marginTop: 4,
                }}
              >
                Say what you ate & AI fills in the rest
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

  // Voice dictation mode
  if (inputMode === 'voice' && !foodName && !isParsing) {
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
          <Pressable onPress={resetToChoose} hitSlop={12}>
            <Ionicons name="arrow-back" size={26} color={Colors.text} />
          </Pressable>
          <Text style={{ fontFamily: Fonts.bold, fontSize: 18, color: Colors.text }}>
            Voice Dictation
          </Text>
          <Pressable onPress={() => router.back()} hitSlop={12}>
            <Ionicons name="close" size={24} color={Colors.textSecondary} />
          </Pressable>
        </View>

        {/* Voice recording interface */}
        <View style={{ alignItems: 'center', paddingHorizontal: 20, paddingTop: 40 }}>
          {/* Microphone visual */}
          <View
            style={{
              width: 120,
              height: 120,
              borderRadius: 60,
              backgroundColor: isRecording ? 'rgba(233,30,99,0.15)' : Colors.surfaceLight,
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: 24,
              borderWidth: isRecording ? 3 : 0,
              borderColor: '#E91E63',
            }}
          >
            {isTranscribing || isParsing ? (
              <ActivityIndicator size="large" color="#E91E63" />
            ) : (
              <Ionicons
                name={isRecording ? 'radio' : 'mic'}
                size={48}
                color={isRecording ? '#E91E63' : Colors.textSecondary}
              />
            )}
          </View>

          {/* Status text */}
          {!isRecording && !isTranscribing && !isParsing && !voiceError && (
            <>
              <Text
                style={{
                  fontFamily: Fonts.semiBold,
                  fontSize: 18,
                  color: Colors.text,
                  textAlign: 'center',
                  marginBottom: 8,
                }}
              >
                Tap to start recording
              </Text>
              <Text
                style={{
                  fontFamily: Fonts.regular,
                  fontSize: 14,
                  color: Colors.textSecondary,
                  textAlign: 'center',
                  paddingHorizontal: 24,
                  marginBottom: 32,
                }}
              >
                {"Describe what you ate — e.g. \"I had a large bowl of oatmeal with berries for breakfast\""}
              </Text>
            </>
          )}

          {isRecording && (
            <>
              <Text
                style={{
                  fontFamily: Fonts.semiBold,
                  fontSize: 18,
                  color: '#E91E63',
                  textAlign: 'center',
                  marginBottom: 4,
                }}
              >
                Recording...
              </Text>
              <Text
                style={{
                  fontFamily: Fonts.medium,
                  fontSize: 24,
                  color: Colors.text,
                  fontVariant: ['tabular-nums'],
                  marginBottom: 32,
                }}
              >
                {formatDuration(recordingDuration)}
              </Text>
            </>
          )}

          {isTranscribing && (
            <Text
              style={{
                fontFamily: Fonts.semiBold,
                fontSize: 16,
                color: Colors.textSecondary,
                textAlign: 'center',
                marginBottom: 32,
              }}
            >
              Transcribing your voice...
            </Text>
          )}

          {isParsing && (
            <Text
              style={{
                fontFamily: Fonts.semiBold,
                fontSize: 16,
                color: Colors.textSecondary,
                textAlign: 'center',
                marginBottom: 32,
              }}
            >
              Identifying food & estimating calories...
            </Text>
          )}

          {/* Error state */}
          {voiceError && (
            <View
              style={{
                backgroundColor: 'rgba(239,68,68,0.1)',
                borderRadius: 12,
                paddingHorizontal: 16,
                paddingVertical: 12,
                marginBottom: 24,
                borderCurve: 'continuous',
              }}
            >
              <Text
                style={{
                  fontFamily: Fonts.medium,
                  fontSize: 14,
                  color: Colors.error,
                  textAlign: 'center',
                }}
              >
                {voiceError}
              </Text>
            </View>
          )}

          {/* Transcription preview */}
          {transcriptionText && !isParsing && (
            <View
              style={{
                backgroundColor: Colors.surface,
                borderRadius: 14,
                paddingHorizontal: 16,
                paddingVertical: 14,
                marginBottom: 24,
                width: '100%',
                borderCurve: 'continuous',
                borderWidth: 1,
                borderColor: Colors.surfaceBorder,
              }}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                <Ionicons name="document-text-outline" size={14} color={Colors.textMuted} />
                <Text style={{ fontFamily: Fonts.medium, fontSize: 12, color: Colors.textMuted, textTransform: 'uppercase', letterSpacing: 0.5 }}>
                  Transcription
                </Text>
              </View>
              <Text
                selectable
                style={{
                  fontFamily: Fonts.regular,
                  fontSize: 15,
                  color: Colors.text,
                  lineHeight: 22,
                }}
              >
                {transcriptionText}
              </Text>
            </View>
          )}

          {/* Record / Stop Button */}
          {!isTranscribing && !isParsing && (
            <Pressable
              onPress={isRecording ? stopRecording : startRecording}
              style={({ pressed }) => ({
                backgroundColor: isRecording ? Colors.error : '#E91E63',
                borderRadius: 16,
                paddingVertical: 16,
                paddingHorizontal: 32,
                alignItems: 'center',
                justifyContent: 'center',
                flexDirection: 'row',
                gap: 10,
                opacity: pressed ? 0.85 : 1,
                borderCurve: 'continuous',
                width: '100%',
              })}
            >
              <Ionicons
                name={isRecording ? 'stop' : 'mic'}
                size={22}
                color="#fff"
              />
              <Text style={{ fontFamily: Fonts.bold, fontSize: 17, color: '#fff' }}>
                {isRecording ? 'Stop Recording' : (voiceError || transcriptionText ? 'Try Again' : 'Start Recording')}
              </Text>
            </Pressable>
          )}

          {/* Switch to manual entry */}
          {!isRecording && !isTranscribing && !isParsing && (
            <Pressable
              onPress={() => setInputMode('manual')}
              style={{ marginTop: 20 }}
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

  // Camera, Manual, or Voice (after parsing) entry mode — full form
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
        <Pressable onPress={resetToChoose} hitSlop={12}>
          <Ionicons name="arrow-back" size={26} color={Colors.text} />
        </Pressable>
        <Text style={{ fontFamily: Fonts.bold, fontSize: 18, color: Colors.text }}>
          {inputMode === 'manual' ? 'Manual Entry' : inputMode === 'voice' ? 'Voice Entry' : 'Log Food'}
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

      {/* Voice entry header with transcription */}
      {inputMode === 'voice' && (
        <View style={{ paddingHorizontal: 20, marginBottom: 24 }}>
          <View
            style={{
              backgroundColor: 'rgba(233,30,99,0.08)',
              borderRadius: 14,
              paddingHorizontal: 16,
              paddingVertical: 14,
              flexDirection: 'row',
              alignItems: 'center',
              gap: 12,
              borderCurve: 'continuous',
              borderWidth: 1,
              borderColor: 'rgba(233,30,99,0.2)',
            }}
          >
            <View
              style={{
                width: 36,
                height: 36,
                borderRadius: 18,
                backgroundColor: 'rgba(233,30,99,0.15)',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Ionicons name="mic" size={18} color="#E91E63" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ fontFamily: Fonts.medium, fontSize: 12, color: '#E91E63', marginBottom: 2 }}>
                Voice detected
              </Text>
              <Text
                style={{
                  fontFamily: Fonts.regular,
                  fontSize: 14,
                  color: Colors.text,
                  lineHeight: 20,
                }}
                numberOfLines={2}
              >
                {transcriptionText || 'Processing...'}
              </Text>
            </View>
          </View>
          <Text
            style={{
              fontFamily: Fonts.regular,
              fontSize: 12,
              color: Colors.textMuted,
              marginTop: 8,
              textAlign: 'center',
            }}
          >
            Review and edit the details below before saving
          </Text>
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

        {/* Portion / Serving Description — in manual and voice mode */}
        {(inputMode === 'manual' || inputMode === 'voice') && (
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
          {(inputMode === 'manual' || inputMode === 'voice') && !aiEstimated && !isEstimating && !calories && foodName.length < 3 && (
            <Text style={{ fontFamily: Fonts.regular, fontSize: 11, color: Colors.textMuted, marginTop: 6, marginLeft: 4 }}>
              Type a food name above and calories will be estimated automatically
            </Text>
          )}
        </View>

        {/* Macros */}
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
            Macros (grams)
          </Text>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            {/* Protein */}
            <View style={{ flex: 1 }}>
              <Text
                style={{
                  fontFamily: Fonts.medium,
                  fontSize: 11,
                  color: Colors.textMuted,
                  marginBottom: 4,
                  textAlign: 'center',
                }}
              >
                P
              </Text>
              <View
                style={{
                  backgroundColor: Colors.surface,
                  borderRadius: 12,
                  paddingHorizontal: 10,
                  paddingVertical: 12,
                  alignItems: 'center',
                  borderCurve: 'continuous',
                }}
              >
                <TextInput
                  value={protein}
                  onChangeText={(text) => { setProtein(text); userEditedMacrosRef.current = true; }}
                  placeholder="0"
                  placeholderTextColor={Colors.textMuted}
                  keyboardType="number-pad"
                  style={{
                    fontFamily: Fonts.semiBold,
                    fontSize: 15,
                    color: Colors.text,
                    textAlign: 'center',
                    width: '100%',
                  }}
                />
              </View>
            </View>
            {/* Carbs */}
            <View style={{ flex: 1 }}>
              <Text
                style={{
                  fontFamily: Fonts.medium,
                  fontSize: 11,
                  color: Colors.textMuted,
                  marginBottom: 4,
                  textAlign: 'center',
                }}
              >
                C
              </Text>
              <View
                style={{
                  backgroundColor: Colors.surface,
                  borderRadius: 12,
                  paddingHorizontal: 10,
                  paddingVertical: 12,
                  alignItems: 'center',
                  borderCurve: 'continuous',
                }}
              >
                <TextInput
                  value={carbs}
                  onChangeText={(text) => { setCarbs(text); userEditedMacrosRef.current = true; }}
                  placeholder="0"
                  placeholderTextColor={Colors.textMuted}
                  keyboardType="number-pad"
                  style={{
                    fontFamily: Fonts.semiBold,
                    fontSize: 15,
                    color: Colors.text,
                    textAlign: 'center',
                    width: '100%',
                  }}
                />
              </View>
            </View>
            {/* Fat */}
            <View style={{ flex: 1 }}>
              <Text
                style={{
                  fontFamily: Fonts.medium,
                  fontSize: 11,
                  color: Colors.textMuted,
                  marginBottom: 4,
                  textAlign: 'center',
                }}
              >
                F
              </Text>
              <View
                style={{
                  backgroundColor: Colors.surface,
                  borderRadius: 12,
                  paddingHorizontal: 10,
                  paddingVertical: 12,
                  alignItems: 'center',
                  borderCurve: 'continuous',
                }}
              >
                <TextInput
                  value={fat}
                  onChangeText={(text) => { setFat(text); userEditedMacrosRef.current = true; }}
                  placeholder="0"
                  placeholderTextColor={Colors.textMuted}
                  keyboardType="number-pad"
                  style={{
                    fontFamily: Fonts.semiBold,
                    fontSize: 15,
                    color: Colors.text,
                    textAlign: 'center',
                    width: '100%',
                  }}
                />
              </View>
            </View>
          </View>
        </View>

        {/* Portion Adjustment — shown in camera mode or when base calories exist */}
        {(inputMode === 'camera' || ((inputMode === 'manual' || inputMode === 'voice') && baseCalories > 0)) && (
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
