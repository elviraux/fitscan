import React, { useState, useRef } from 'react';
import {
  View,
  Text,
  ScrollView,
  Pressable,
  TextInput,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import Svg, { Path, Circle } from 'react-native-svg';
import { Colors } from '@/constants/Colors';
import { Fonts } from '@/constants/Typography';
import { useAppStore } from '@/store/useAppStore';
import type { UserProfile } from '@/store/types';

type Step = 'welcome' | 'basics' | 'body' | 'goals' | 'activity';

const ACTIVITY_LEVELS: { value: UserProfile['activityLevel']; label: string; desc: string }[] = [
  { value: 'sedentary', label: 'Sedentary', desc: 'Office job, minimal exercise' },
  { value: 'lightly_active', label: 'Lightly Active', desc: 'Light exercise 1-3 days/week' },
  { value: 'moderately_active', label: 'Moderately Active', desc: 'Exercise 3-5 days/week' },
  { value: 'very_active', label: 'Very Active', desc: 'Intense exercise 6-7 days/week' },
];

export default function OnboardingScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const completeOnboarding = useAppStore((s) => s.completeOnboarding);

  const [step, setStep] = useState<Step>('welcome');
  const [name, setName] = useState('');
  const [age, setAge] = useState('');
  const [gender, setGender] = useState<'male' | 'female'>('male');
  const [heightCm, setHeightCm] = useState('');
  const [heightFt, setHeightFt] = useState('');
  const [heightIn, setHeightIn] = useState('');
  const [heightUnit, setHeightUnit] = useState<'cm' | 'ft'>('cm');
  const [weight, setWeight] = useState('');
  const [goalWeight, setGoalWeight] = useState('');
  const [unit, setUnit] = useState<'kg' | 'lbs'>('kg');
  const [activityLevel, setActivityLevel] = useState<UserProfile['activityLevel']>('moderately_active');
  const [isNursing, setIsNursing] = useState(false);
  const [error, setError] = useState('');

  const scrollRef = useRef<ScrollView>(null);

  const steps: Step[] = ['welcome', 'basics', 'body', 'goals', 'activity'];
  const stepIndex = steps.indexOf(step);
  const progress = (stepIndex + 1) / steps.length;

  const handleNext = () => {
    setError('');
    const currentIndex = steps.indexOf(step);
    if (currentIndex < steps.length - 1) {
      // Validate current step
      if (step === 'basics') {
        const ageNum = parseInt(age);
        if (!age || isNaN(ageNum) || ageNum < 13 || ageNum > 120) {
          setError('Please enter a valid age (13-120)');
          return;
        }
      }
      if (step === 'body') {
        if (heightUnit === 'cm') {
          const h = parseFloat(heightCm);
          if (!heightCm || isNaN(h) || h < 100 || h > 250) {
            setError('Please enter a valid height (100-250 cm)');
            return;
          }
        } else {
          const ft = parseInt(heightFt);
          const inc = parseInt(heightIn || '0');
          if (!heightFt || isNaN(ft) || ft < 3 || ft > 8) {
            setError('Please enter a valid height');
            return;
          }
          if (isNaN(inc) || inc < 0 || inc > 11) {
            setError('Inches must be 0-11');
            return;
          }
        }
        const w = parseFloat(weight);
        if (!weight || isNaN(w) || w <= 0) {
          setError('Please enter a valid weight');
          return;
        }
      }
      if (step === 'goals') {
        const g = parseFloat(goalWeight);
        if (!goalWeight || isNaN(g) || g <= 0) {
          setError('Please enter a valid goal weight');
          return;
        }
      }
      setStep(steps[currentIndex + 1]);
      scrollRef.current?.scrollTo({ y: 0, animated: false });
    }
  };

  const handleBack = () => {
    setError('');
    const currentIndex = steps.indexOf(step);
    if (currentIndex > 0) {
      setStep(steps[currentIndex - 1]);
    }
  };

  const handleComplete = () => {
    // Calculate heightCm from ft/in if needed
    let finalHeightCm: number;
    if (heightUnit === 'ft') {
      const ft = parseInt(heightFt) || 0;
      const inc = parseInt(heightIn || '0') || 0;
      finalHeightCm = Math.round((ft * 12 + inc) * 2.54);
    } else {
      finalHeightCm = parseFloat(heightCm) || 170;
    }

    completeOnboarding({
      name: name.trim(),
      age: parseInt(age) || 30,
      gender,
      heightCm: finalHeightCm,
      weight: parseFloat(weight) || 80,
      goalWeight: parseFloat(goalWeight) || 70,
      activityLevel,
      unit,
      heightUnit,
      isNursing: gender === 'female' ? isNursing : false,
    });

    router.replace('/(tabs)');
  };

  const renderWelcome = () => (
    <View style={{ alignItems: 'center', paddingTop: 40, gap: 24 }}>
      {/* Logo / Icon */}
      <View
        style={{
          width: 100,
          height: 100,
          borderRadius: 50,
          backgroundColor: Colors.primary + '20',
          alignItems: 'center',
          justifyContent: 'center',
          marginBottom: 8,
        }}
      >
        <Svg width={56} height={56} viewBox="0 0 24 24" fill="none">
          <Path
            d="M3 9a2 2 0 012-2h1.5l1.2-1.8A1 1 0 018.5 4.5h7a1 1 0 01.8.4L17.5 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z"
            stroke={Colors.primary}
            strokeWidth={1.5}
            fill="none"
          />
          <Circle cx="12" cy="13" r="3.5" stroke={Colors.primary} strokeWidth={1.5} fill={Colors.primary + '30'} />
        </Svg>
      </View>

      <View style={{ alignItems: 'center', gap: 12 }}>
        <Text
          style={{
            fontFamily: Fonts.bold,
            fontSize: 32,
            color: Colors.text,
            textAlign: 'center',
          }}
        >
          Welcome to CalorieCam
        </Text>
        <Text
          style={{
            fontFamily: Fonts.regular,
            fontSize: 16,
            color: Colors.textSecondary,
            textAlign: 'center',
            lineHeight: 24,
            paddingHorizontal: 20,
          }}
        >
          {"Let's personalize your experience. We'll use your info to calculate the perfect daily calorie target for your goals."}
        </Text>
      </View>

      <View
        style={{
          backgroundColor: Colors.surface,
          borderRadius: 16,
          padding: 20,
          width: '100%',
          gap: 16,
          borderCurve: 'continuous',
          marginTop: 16,
        }}
      >
        <FeatureRow icon="🎯" text="Personalized calorie goals based on your body" />
        <FeatureRow icon="📸" text="AI-powered food recognition from photos" />
        <FeatureRow icon="📊" text="Track weight and see your progress" />
        <FeatureRow icon="🤖" text="AI nutrition coach to guide you" />
      </View>
    </View>
  );

  const renderBasics = () => (
    <View style={{ gap: 28 }}>
      <View style={{ gap: 4 }}>
        <Text style={{ fontFamily: Fonts.bold, fontSize: 26, color: Colors.text }}>
          About You
        </Text>
        <Text style={{ fontFamily: Fonts.regular, fontSize: 15, color: Colors.textSecondary }}>
          Tell us a bit about yourself
        </Text>
      </View>

      {/* Name (Optional) */}
      <View style={{ gap: 8 }}>
        <Text style={{ fontFamily: Fonts.semiBold, fontSize: 14, color: Colors.textSecondary }}>
          Name <Text style={{ color: Colors.textMuted }}>(optional)</Text>
        </Text>
        <View style={inputContainer}>
          <TextInput
            value={name}
            onChangeText={setName}
            placeholder="Your name"
            placeholderTextColor={Colors.textMuted}
            style={inputStyle}
            autoCapitalize="words"
          />
        </View>
      </View>

      {/* Age */}
      <View style={{ gap: 8 }}>
        <Text style={{ fontFamily: Fonts.semiBold, fontSize: 14, color: Colors.textSecondary }}>
          Age
        </Text>
        <View style={inputContainer}>
          <TextInput
            value={age}
            onChangeText={setAge}
            placeholder="25"
            placeholderTextColor={Colors.textMuted}
            keyboardType="number-pad"
            style={inputStyle}
          />
          <Text style={{ fontFamily: Fonts.regular, fontSize: 14, color: Colors.textMuted }}>years</Text>
        </View>
      </View>

      {/* Gender */}
      <View style={{ gap: 8 }}>
        <Text style={{ fontFamily: Fonts.semiBold, fontSize: 14, color: Colors.textSecondary }}>
          Gender
        </Text>
        <View style={{ flexDirection: 'row', gap: 12 }}>
          <Pressable
            onPress={() => setGender('male')}
            style={({ pressed }) => ({
              flex: 1,
              backgroundColor: gender === 'male' ? Colors.primary : Colors.surface,
              borderRadius: 14,
              paddingVertical: 16,
              alignItems: 'center',
              borderCurve: 'continuous',
              opacity: pressed ? 0.85 : 1,
              borderWidth: gender === 'male' ? 0 : 1,
              borderColor: Colors.surfaceBorder,
            })}
          >
            <Text style={{ fontSize: 22, marginBottom: 4 }}>♂️</Text>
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
              borderRadius: 14,
              paddingVertical: 16,
              alignItems: 'center',
              borderCurve: 'continuous',
              opacity: pressed ? 0.85 : 1,
              borderWidth: gender === 'female' ? 0 : 1,
              borderColor: Colors.surfaceBorder,
            })}
          >
            <Text style={{ fontSize: 22, marginBottom: 4 }}>♀️</Text>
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
    </View>
  );

  const renderBody = () => (
    <View style={{ gap: 28 }}>
      <View style={{ gap: 4 }}>
        <Text style={{ fontFamily: Fonts.bold, fontSize: 26, color: Colors.text }}>
          Your Body
        </Text>
        <Text style={{ fontFamily: Fonts.regular, fontSize: 15, color: Colors.textSecondary }}>
          Used to calculate your metabolic rate
        </Text>
      </View>

      {/* Height */}
      <View style={{ gap: 8 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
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
            <Text style={{ fontFamily: Fonts.regular, fontSize: 14, color: Colors.textMuted }}>cm</Text>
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
              <Text style={{ fontFamily: Fonts.regular, fontSize: 14, color: Colors.textMuted }}>ft</Text>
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
              <Text style={{ fontFamily: Fonts.regular, fontSize: 14, color: Colors.textMuted }}>in</Text>
            </View>
          </View>
        )}
      </View>

      {/* Weight */}
      <View style={{ gap: 8 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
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
            value={weight}
            onChangeText={setWeight}
            placeholder={unit === 'kg' ? '80' : '176'}
            placeholderTextColor={Colors.textMuted}
            keyboardType="decimal-pad"
            style={inputStyle}
          />
          <Text style={{ fontFamily: Fonts.regular, fontSize: 14, color: Colors.textMuted }}>{unit}</Text>
        </View>
      </View>
    </View>
  );

  const renderGoals = () => (
    <View style={{ gap: 28 }}>
      <View style={{ gap: 4 }}>
        <Text style={{ fontFamily: Fonts.bold, fontSize: 26, color: Colors.text }}>
          Your Goal
        </Text>
        <Text style={{ fontFamily: Fonts.regular, fontSize: 15, color: Colors.textSecondary }}>
          What weight are you aiming for?
        </Text>
      </View>

      {/* Goal Weight */}
      <View style={{ gap: 8 }}>
        <Text style={{ fontFamily: Fonts.semiBold, fontSize: 14, color: Colors.textSecondary }}>
          Goal Weight
        </Text>
        <View style={inputContainer}>
          <TextInput
            value={goalWeight}
            onChangeText={setGoalWeight}
            placeholder={unit === 'kg' ? '70' : '154'}
            placeholderTextColor={Colors.textMuted}
            keyboardType="decimal-pad"
            style={inputStyle}
          />
          <Text style={{ fontFamily: Fonts.regular, fontSize: 14, color: Colors.textMuted }}>{unit}</Text>
        </View>
      </View>

      {/* Info card */}
      <View
        style={{
          backgroundColor: Colors.primary + '15',
          borderRadius: 14,
          padding: 16,
          borderCurve: 'continuous',
          borderWidth: 1,
          borderColor: Colors.primary + '30',
        }}
      >
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <Text style={{ fontSize: 18 }}>💡</Text>
          <View style={{ flex: 1 }}>
            <Text style={{ fontFamily: Fonts.medium, fontSize: 14, color: Colors.text, marginBottom: 4 }}>
              Healthy weight loss
            </Text>
            <Text style={{ fontFamily: Fonts.regular, fontSize: 13, color: Colors.textSecondary, lineHeight: 20 }}>
              {"We'll set a ~500 kcal/day deficit below your TDEE for safe, sustainable weight loss of about 0.5 kg (1 lb) per week."}
            </Text>
          </View>
        </View>
      </View>
    </View>
  );

  const renderActivity = () => (
    <View style={{ gap: 28 }}>
      <View style={{ gap: 4 }}>
        <Text style={{ fontFamily: Fonts.bold, fontSize: 26, color: Colors.text }}>
          Activity Level
        </Text>
        <Text style={{ fontFamily: Fonts.regular, fontSize: 15, color: Colors.textSecondary }}>
          How active are you on a typical week?
        </Text>
      </View>

      <View style={{ gap: 10 }}>
        {ACTIVITY_LEVELS.map((level) => (
          <Pressable
            key={level.value}
            onPress={() => setActivityLevel(level.value)}
            style={({ pressed }) => ({
              backgroundColor: activityLevel === level.value ? Colors.primary + '18' : Colors.surface,
              borderRadius: 14,
              padding: 18,
              borderCurve: 'continuous',
              borderWidth: activityLevel === level.value ? 2 : 1,
              borderColor: activityLevel === level.value ? Colors.primary : Colors.surfaceBorder,
              opacity: pressed ? 0.85 : 1,
            })}
          >
            <Text
              style={{
                fontFamily: Fonts.semiBold,
                fontSize: 16,
                color: activityLevel === level.value ? Colors.primary : Colors.text,
                marginBottom: 4,
              }}
            >
              {level.label}
            </Text>
            <Text style={{ fontFamily: Fonts.regular, fontSize: 13, color: Colors.textSecondary }}>
              {level.desc}
            </Text>
          </Pressable>
        ))}
      </View>

      {/* Nursing / Breastfeeding option — only for female users */}
      {gender === 'female' && (
        <View style={{ gap: 10 }}>
          <Text style={{ fontFamily: Fonts.semiBold, fontSize: 16, color: Colors.text }}>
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
                Adds +500 kcal/day to support milk production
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
    </View>
  );

  const isLastStep = step === 'activity';

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: Colors.background }}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <View style={{ flex: 1, paddingTop: insets.top }}>
        {/* Progress Bar */}
        {step !== 'welcome' && (
          <View style={{ paddingHorizontal: 20, paddingTop: 12, paddingBottom: 8 }}>
            <View
              style={{
                height: 4,
                backgroundColor: Colors.surface,
                borderRadius: 2,
                overflow: 'hidden',
              }}
            >
              <View
                style={{
                  height: '100%',
                  width: `${progress * 100}%`,
                  backgroundColor: Colors.primary,
                  borderRadius: 2,
                }}
              />
            </View>
            <Text
              style={{
                fontFamily: Fonts.medium,
                fontSize: 12,
                color: Colors.textMuted,
                marginTop: 8,
                textAlign: 'right',
              }}
            >
              Step {stepIndex + 1} of {steps.length}
            </Text>
          </View>
        )}

        {/* Content */}
        <ScrollView
          ref={scrollRef}
          style={{ flex: 1 }}
          contentContainerStyle={{
            paddingHorizontal: 20,
            paddingBottom: 24,
            paddingTop: step === 'welcome' ? 20 : 16,
          }}
          keyboardShouldPersistTaps="handled"
        >
          {step === 'welcome' && renderWelcome()}
          {step === 'basics' && renderBasics()}
          {step === 'body' && renderBody()}
          {step === 'goals' && renderGoals()}
          {step === 'activity' && renderActivity()}
        </ScrollView>

        {/* Error */}
        {error ? (
          <View style={{ paddingHorizontal: 20, paddingBottom: 4 }}>
            <Text style={{ fontFamily: Fonts.medium, fontSize: 13, color: Colors.error, textAlign: 'center' }}>
              {error}
            </Text>
          </View>
        ) : null}

        {/* Bottom Actions */}
        <View
          style={{
            paddingHorizontal: 20,
            paddingBottom: insets.bottom + 16,
            paddingTop: 12,
            gap: 10,
            flexDirection: step === 'welcome' ? 'column' : 'row',
          }}
        >
          {step !== 'welcome' && (
            <Pressable
              onPress={handleBack}
              style={({ pressed }) => ({
                paddingVertical: 16,
                paddingHorizontal: 24,
                borderRadius: 14,
                backgroundColor: Colors.surface,
                alignItems: 'center',
                opacity: pressed ? 0.85 : 1,
                borderCurve: 'continuous',
              })}
            >
              <Text style={{ fontFamily: Fonts.semiBold, fontSize: 16, color: Colors.textSecondary }}>
                Back
              </Text>
            </Pressable>
          )}
          <Pressable
            onPress={isLastStep ? handleComplete : handleNext}
            style={({ pressed }) => ({
              flex: step === 'welcome' ? undefined : 1,
              paddingVertical: 16,
              borderRadius: 14,
              backgroundColor: Colors.primary,
              alignItems: 'center',
              opacity: pressed ? 0.85 : 1,
              borderCurve: 'continuous',
            })}
          >
            <Text style={{ fontFamily: Fonts.bold, fontSize: 16, color: '#fff' }}>
              {step === 'welcome' ? "Let's Get Started" : isLastStep ? 'Complete Setup' : 'Continue'}
            </Text>
          </Pressable>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

function FeatureRow({ icon, text }: { icon: string; text: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
      <Text style={{ fontSize: 20 }}>{icon}</Text>
      <Text style={{ fontFamily: Fonts.regular, fontSize: 15, color: Colors.textSecondary, flex: 1 }}>
        {text}
      </Text>
    </View>
  );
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
