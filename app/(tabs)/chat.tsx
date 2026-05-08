import React, { useState, useRef, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  Pressable,
  TextInput,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Colors } from '@/constants/Colors';
import { Fonts } from '@/constants/Typography';
import { useAppStore } from '@/store/useAppStore';
import { useTextGeneration } from '@fastshot/ai';
import type { ChatMessage, MealParseData, ParsedMealItem } from '@/store/types';
import {
  resolveDate,
  buildMealParsePrompt,
  parseMealResponse,
  isFoodLogMessage,
  isConfirmation,
  isCancellation,
} from '@/utils/meal-parser';

const SUGGESTED_PROMPTS = [
  'Am I on track today?',
  'What should I eat for dinner?',
  'How much have I lost?',
  'Log: yesterday I had oatmeal and a sandwich',
];

export default function ChatScreen() {
  const insets = useSafeAreaInsets();
  const scrollRef = useRef<ScrollView>(null);
  const [inputText, setInputText] = useState('');

  const chatMessages = useAppStore((s) => s.chatMessages);
  const addChatMessage = useAppStore((s) => s.addChatMessage);
  const addMeal = useAppStore((s) => s.addMeal);
  const meals = useAppStore((s) => s.meals);
  const weights = useAppStore((s) => s.weights);
  const preferences = useAppStore((s) => s.preferences);

  const { generateText, isLoading } = useTextGeneration();

  // Find the most recent pending meal data in chat messages
  const pendingMealMessage = chatMessages.find(
    (msg) => msg.mealData && msg.mealData.status === 'pending'
  );

  const buildContext = () => {
    const today = new Date().toISOString().split('T')[0];
    const todayMeals = meals.filter((m) => m.date === today);
    const todayCalories = todayMeals.reduce((sum, m) => sum + m.calories, 0);
    const latestWeight = weights.length > 0 ? weights[0].weight : null;

    return `You are an AI nutrition and weight loss coach for the CalorieCam app. Be encouraging, concise, and helpful.

User profile:
- Daily calorie goal: ${preferences.dailyCalorieGoal} kcal
- Starting weight: ${preferences.startingWeight} ${preferences.unit}
- Goal weight: ${preferences.goalWeight} ${preferences.unit}
- Current weight: ${latestWeight ?? 'Not logged'} ${preferences.unit}

Today's intake: ${todayCalories} kcal out of ${preferences.dailyCalorieGoal} kcal goal
Today's meals: ${todayMeals.map((m) => `${m.foodName} (${m.calories} kcal)`).join(', ') || 'None logged yet'}

Recent weight entries: ${weights.slice(0, 5).map((w) => `${w.date}: ${w.weight} ${preferences.unit}`).join(', ') || 'None'}`;
  };

  const scrollToEnd = () => {
    setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 100);
  };

  const handleConfirmMeals = useCallback((mealData: MealParseData) => {
    // Save all meals to the store
    mealData.meals.forEach((item) => {
      addMeal({
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        date: mealData.date,
        mealType: item.mealType,
        foodName: item.foodName,
        calories: item.calories,
        protein: item.protein ?? 0,
        carbs: item.carbs ?? 0,
        fat: item.fat ?? 0,
        photoUri: '',
        timestamp: new Date().toISOString(),
      });
    });

    // Update the meal message status to confirmed
    const updatedMessages = chatMessages.map((msg) => {
      if (msg.mealData && msg.mealData.status === 'pending') {
        return { ...msg, mealData: { ...msg.mealData, status: 'confirmed' as const } };
      }
      return msg;
    });
    useAppStore.setState({ chatMessages: updatedMessages });

    // Add success message
    const successMessage: ChatMessage = {
      id: `${Date.now()}-success`,
      role: 'assistant',
      content: `Done! I've logged ${mealData.meals.length} meal${mealData.meals.length > 1 ? 's' : ''} for ${mealData.dateLabel} (${mealData.date}). That's ${mealData.totalCalories} calories total. Keep up the great tracking! 💪`,
      timestamp: new Date().toISOString(),
    };
    addChatMessage(successMessage);
    scrollToEnd();
  }, [chatMessages, addMeal, addChatMessage]);

  const handleCancelMeals = useCallback(() => {
    // Update the meal message status to cancelled
    const updatedMessages = chatMessages.map((msg) => {
      if (msg.mealData && msg.mealData.status === 'pending') {
        return { ...msg, mealData: { ...msg.mealData, status: 'cancelled' as const } };
      }
      return msg;
    });
    useAppStore.setState({ chatMessages: updatedMessages });

    const cancelMessage: ChatMessage = {
      id: `${Date.now()}-cancel`,
      role: 'assistant',
      content: "No problem! I've discarded those entries. Feel free to tell me what you ate again if you'd like to re-do it.",
      timestamp: new Date().toISOString(),
    };
    addChatMessage(cancelMessage);
    scrollToEnd();
  }, [chatMessages, addChatMessage]);

  const sendMessage = async (text: string) => {
    if (!text.trim() || isLoading) return;

    const userMessage: ChatMessage = {
      id: Date.now().toString(),
      role: 'user',
      content: text.trim(),
      timestamp: new Date().toISOString(),
    };
    addChatMessage(userMessage);
    setInputText('');
    scrollToEnd();

    // Check if there's a pending meal and user is confirming/cancelling
    if (pendingMealMessage) {
      if (isConfirmation(text.trim())) {
        handleConfirmMeals(pendingMealMessage.mealData!);
        return;
      }
      if (isCancellation(text.trim())) {
        handleCancelMeals();
        return;
      }
    }

    // Check if the message describes food the user ate
    if (isFoodLogMessage(text.trim())) {
      await handleFoodLogMessage(text.trim());
      return;
    }

    // Regular chat conversation
    try {
      const context = buildContext();
      const prompt = `${context}\n\nUser: ${text.trim()}\n\nAssistant:`;
      const response = await generateText(prompt);

      const assistantMessage: ChatMessage = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: response || "I'm sorry, I couldn't generate a response. Please try again.",
        timestamp: new Date().toISOString(),
      };
      addChatMessage(assistantMessage);
      scrollToEnd();
    } catch {
      const errorMessage: ChatMessage = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: "Sorry, I couldn't process that right now. Please try again in a moment.",
        timestamp: new Date().toISOString(),
      };
      addChatMessage(errorMessage);
    }
  };

  const handleFoodLogMessage = async (text: string) => {
    try {
      // Step 1: Resolve the date from the message
      const { date, label } = resolveDate(text);

      // Step 2: Use AI to parse the food items and estimate calories
      const parsePrompt = buildMealParsePrompt(text);
      const response = await generateText(parsePrompt);

      if (!response) {
        const errorMsg: ChatMessage = {
          id: (Date.now() + 1).toString(),
          role: 'assistant',
          content: "I couldn't parse your food items. Could you try describing what you ate again?",
          timestamp: new Date().toISOString(),
        };
        addChatMessage(errorMsg);
        scrollToEnd();
        return;
      }

      // Step 3: Parse the AI response
      const parsedMeals = parseMealResponse(response);

      if (!parsedMeals || parsedMeals.length === 0) {
        const errorMsg: ChatMessage = {
          id: (Date.now() + 1).toString(),
          role: 'assistant',
          content: "I had trouble identifying the food items. Could you describe what you ate in a bit more detail? For example: \"I had oatmeal for breakfast and a chicken sandwich for lunch.\"",
          timestamp: new Date().toISOString(),
        };
        addChatMessage(errorMsg);
        scrollToEnd();
        return;
      }

      // Step 4: Create a summary message with meal data
      const totalCalories = parsedMeals.reduce((sum, m) => sum + m.calories, 0);
      const mealData: MealParseData = {
        meals: parsedMeals,
        date,
        dateLabel: label,
        totalCalories,
        status: 'pending',
      };

      const summaryContent = buildMealSummaryText(parsedMeals, label, date, totalCalories);
      const summaryMessage: ChatMessage = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: summaryContent,
        timestamp: new Date().toISOString(),
        mealData,
      };
      addChatMessage(summaryMessage);
      scrollToEnd();
    } catch {
      const errorMsg: ChatMessage = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: "Sorry, I encountered an error while parsing your meals. Please try again.",
        timestamp: new Date().toISOString(),
      };
      addChatMessage(errorMsg);
      scrollToEnd();
    }
  };

  const buildMealSummaryText = (
    parsedMeals: ParsedMealItem[],
    dateLabel: string,
    _date: string,
    totalCalories: number
  ): string => {
    const lines = [`Here's what I found for ${dateLabel}:\n`];
    parsedMeals.forEach((meal) => {
      const portion = meal.portion ? ` (${meal.portion})` : '';
      const type = meal.mealType.charAt(0).toUpperCase() + meal.mealType.slice(1);
      const macros = (meal.protein || meal.carbs || meal.fat)
        ? ` | P: ${meal.protein ?? 0}g C: ${meal.carbs ?? 0}g F: ${meal.fat ?? 0}g`
        : '';
      lines.push(`• ${meal.foodName}${portion} — ${meal.calories} cal${macros} [${type}]`);
    });
    lines.push(`\nTotal: ${totalCalories} calories`);
    lines.push('\nShould I save these to your food diary? Tap Confirm or say "yes" to log them.');
    return lines.join('\n');
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: Colors.background }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={0}
    >
      {/* Header */}
      <View
        style={{
          paddingTop: insets.top + 8,
          paddingHorizontal: 20,
          paddingBottom: 12,
          borderBottomWidth: 1,
          borderBottomColor: Colors.surfaceBorder,
        }}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <View
            style={{
              width: 36,
              height: 36,
              borderRadius: 18,
              backgroundColor: Colors.primary,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Ionicons name="sparkles" size={18} color="#fff" />
          </View>
          <View>
            <Text style={{ fontFamily: Fonts.bold, fontSize: 17, color: Colors.text }}>
              AI Coach
            </Text>
            <Text style={{ fontFamily: Fonts.regular, fontSize: 12, color: Colors.textSecondary }}>
              Your nutrition assistant
            </Text>
          </View>
        </View>
      </View>

      {/* Messages */}
      <ScrollView
        ref={scrollRef}
        style={{ flex: 1 }}
        contentContainerStyle={{ padding: 20, gap: 12 }}
        onContentSizeChange={() => scrollRef.current?.scrollToEnd({ animated: false })}
      >
        {chatMessages.length === 0 && (
          <View style={{ alignItems: 'center', paddingVertical: 40 }}>
            <View
              style={{
                width: 64,
                height: 64,
                borderRadius: 32,
                backgroundColor: 'rgba(76,175,80,0.15)',
                alignItems: 'center',
                justifyContent: 'center',
                marginBottom: 16,
              }}
            >
              <Ionicons name="chatbubbles" size={30} color={Colors.primary} />
            </View>
            <Text style={{ fontFamily: Fonts.semiBold, fontSize: 18, color: Colors.text, marginBottom: 8 }}>
              Chat with your AI Coach
            </Text>
            <Text
              style={{
                fontFamily: Fonts.regular,
                fontSize: 14,
                color: Colors.textSecondary,
                textAlign: 'center',
                paddingHorizontal: 20,
              }}
            >
              {"Tell me what you ate and I'll log it for you! I can also answer questions about your progress."}
            </Text>

            {/* Suggested Prompts */}
            <View style={{ marginTop: 24, gap: 8, width: '100%' }}>
              {SUGGESTED_PROMPTS.map((prompt) => (
                <Pressable
                  key={prompt}
                  onPress={() => sendMessage(prompt)}
                  style={({ pressed }) => ({
                    backgroundColor: Colors.surface,
                    borderRadius: 12,
                    paddingHorizontal: 16,
                    paddingVertical: 12,
                    opacity: pressed ? 0.85 : 1,
                    borderCurve: 'continuous',
                  })}
                >
                  <Text style={{ fontFamily: Fonts.medium, fontSize: 14, color: Colors.text }}>
                    {prompt}
                  </Text>
                </Pressable>
              ))}
            </View>
          </View>
        )}

        {chatMessages.map((msg) => (
          <View key={msg.id}>
            {/* Regular message bubble */}
            <View
              style={{
                alignSelf: msg.role === 'user' ? 'flex-end' : 'flex-start',
                maxWidth: '85%',
              }}
            >
              <View
                style={{
                  backgroundColor: msg.role === 'user' ? Colors.primary : Colors.surface,
                  borderRadius: 16,
                  borderBottomRightRadius: msg.role === 'user' ? 4 : 16,
                  borderBottomLeftRadius: msg.role === 'assistant' ? 4 : 16,
                  paddingHorizontal: 14,
                  paddingVertical: 10,
                  borderCurve: 'continuous',
                }}
              >
                <Text
                  selectable
                  style={{
                    fontFamily: Fonts.regular,
                    fontSize: 15,
                    color: msg.role === 'user' ? '#fff' : Colors.text,
                    lineHeight: 22,
                  }}
                >
                  {msg.content}
                </Text>
              </View>
              <Text
                style={{
                  fontFamily: Fonts.regular,
                  fontSize: 11,
                  color: Colors.textMuted,
                  marginTop: 4,
                  alignSelf: msg.role === 'user' ? 'flex-end' : 'flex-start',
                }}
              >
                {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </Text>
            </View>

            {/* Meal summary card */}
            {msg.mealData && (
              <MealSummaryCard
                mealData={msg.mealData}
                onConfirm={() => handleConfirmMeals(msg.mealData!)}
                onCancel={handleCancelMeals}
              />
            )}
          </View>
        ))}

        {isLoading && (
          <View style={{ alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <View
              style={{
                backgroundColor: Colors.surface,
                borderRadius: 16,
                paddingHorizontal: 16,
                paddingVertical: 12,
                borderCurve: 'continuous',
              }}
            >
              <ActivityIndicator size="small" color={Colors.primary} />
            </View>
          </View>
        )}
      </ScrollView>

      {/* Input Bar */}
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: 10,
          paddingHorizontal: 16,
          paddingVertical: 12,
          paddingBottom: insets.bottom + 12,
          borderTopWidth: 1,
          borderTopColor: Colors.surfaceBorder,
          backgroundColor: Colors.background,
        }}
      >
        <TextInput
          value={inputText}
          onChangeText={setInputText}
          placeholder="Tell me what you ate..."
          placeholderTextColor={Colors.textMuted}
          multiline
          maxLength={500}
          onSubmitEditing={() => sendMessage(inputText)}
          style={{
            flex: 1,
            backgroundColor: Colors.surface,
            borderRadius: 20,
            paddingHorizontal: 16,
            paddingVertical: 10,
            fontFamily: Fonts.regular,
            fontSize: 15,
            color: Colors.text,
            maxHeight: 100,
          }}
        />
        <Pressable
          onPress={() => sendMessage(inputText)}
          disabled={!inputText.trim() || isLoading}
          style={({ pressed }) => ({
            width: 44,
            height: 44,
            borderRadius: 22,
            backgroundColor: inputText.trim() ? Colors.primary : Colors.surfaceLight,
            alignItems: 'center',
            justifyContent: 'center',
            opacity: pressed ? 0.85 : 1,
          })}
        >
          <Ionicons name="send" size={20} color={inputText.trim() ? '#fff' : Colors.textMuted} />
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}

// Meal summary card component with confirm/cancel actions
function MealSummaryCard({
  mealData,
  onConfirm,
  onCancel,
}: {
  mealData: MealParseData;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const getMealIcon = (type: string): keyof typeof Ionicons.glyphMap => {
    switch (type) {
      case 'breakfast': return 'sunny-outline';
      case 'lunch': return 'restaurant-outline';
      case 'dinner': return 'moon-outline';
      case 'snack': return 'cafe-outline';
      default: return 'nutrition-outline';
    }
  };

  const statusConfig = {
    pending: { borderColor: Colors.primary, badge: null },
    confirmed: { borderColor: Colors.success, badge: 'Saved ✓' },
    cancelled: { borderColor: Colors.textMuted, badge: 'Cancelled' },
  };

  const config = statusConfig[mealData.status];

  return (
    <View
      style={{
        alignSelf: 'flex-start',
        maxWidth: '90%',
        marginTop: 8,
      }}
    >
      <View
        style={{
          backgroundColor: Colors.surface,
          borderRadius: 16,
          borderWidth: 1.5,
          borderColor: config.borderColor,
          overflow: 'hidden',
          borderCurve: 'continuous',
        }}
      >
        {/* Card header */}
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            paddingHorizontal: 14,
            paddingVertical: 10,
            backgroundColor: 'rgba(76,175,80,0.08)',
            borderBottomWidth: 1,
            borderBottomColor: Colors.surfaceBorder,
          }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Ionicons name="nutrition" size={16} color={Colors.primary} />
            <Text style={{ fontFamily: Fonts.semiBold, fontSize: 13, color: Colors.primary }}>
              Meal Summary — {mealData.dateLabel}
            </Text>
          </View>
          {config.badge && (
            <View
              style={{
                backgroundColor: mealData.status === 'confirmed' ? 'rgba(76,175,80,0.15)' : 'rgba(107,111,126,0.15)',
                borderRadius: 8,
                paddingHorizontal: 8,
                paddingVertical: 3,
              }}
            >
              <Text
                style={{
                  fontFamily: Fonts.medium,
                  fontSize: 11,
                  color: mealData.status === 'confirmed' ? Colors.success : Colors.textMuted,
                }}
              >
                {config.badge}
              </Text>
            </View>
          )}
        </View>

        {/* Meal items */}
        <View style={{ paddingHorizontal: 14, paddingVertical: 10, gap: 8 }}>
          {mealData.meals.map((meal, index) => (
            <View
              key={`${meal.foodName}-${index}`}
              style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}
            >
              <View
                style={{
                  width: 28,
                  height: 28,
                  borderRadius: 14,
                  backgroundColor: Colors.surfaceLight,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Ionicons name={getMealIcon(meal.mealType)} size={14} color={Colors.textSecondary} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ fontFamily: Fonts.medium, fontSize: 14, color: Colors.text }}>
                  {meal.foodName}
                </Text>
                {meal.portion && (
                  <Text style={{ fontFamily: Fonts.regular, fontSize: 12, color: Colors.textMuted }}>
                    {meal.portion}
                  </Text>
                )}
              </View>
              <Text style={{ fontFamily: Fonts.semiBold, fontSize: 14, color: Colors.text, fontVariant: ['tabular-nums'] }}>
                {meal.calories}
              </Text>
              <Text style={{ fontFamily: Fonts.regular, fontSize: 12, color: Colors.textMuted }}>
                cal
              </Text>
            </View>
          ))}
        </View>

        {/* Total */}
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            paddingHorizontal: 14,
            paddingVertical: 10,
            borderTopWidth: 1,
            borderTopColor: Colors.surfaceBorder,
            backgroundColor: 'rgba(255,255,255,0.02)',
          }}
        >
          <Text style={{ fontFamily: Fonts.semiBold, fontSize: 14, color: Colors.textSecondary }}>
            Total
          </Text>
          <Text style={{ fontFamily: Fonts.bold, fontSize: 16, color: Colors.primary, fontVariant: ['tabular-nums'] }}>
            {mealData.totalCalories} cal
          </Text>
        </View>

        {/* Action buttons - only show when pending */}
        {mealData.status === 'pending' && (
          <View
            style={{
              flexDirection: 'row',
              gap: 8,
              paddingHorizontal: 14,
              paddingVertical: 12,
              borderTopWidth: 1,
              borderTopColor: Colors.surfaceBorder,
            }}
          >
            <Pressable
              onPress={onCancel}
              style={({ pressed }) => ({
                flex: 1,
                paddingVertical: 10,
                borderRadius: 10,
                backgroundColor: Colors.surfaceLight,
                alignItems: 'center',
                justifyContent: 'center',
                opacity: pressed ? 0.7 : 1,
                borderCurve: 'continuous',
              })}
            >
              <Text style={{ fontFamily: Fonts.medium, fontSize: 14, color: Colors.textSecondary }}>
                Cancel
              </Text>
            </Pressable>
            <Pressable
              onPress={onConfirm}
              style={({ pressed }) => ({
                flex: 2,
                paddingVertical: 10,
                borderRadius: 10,
                backgroundColor: Colors.primary,
                alignItems: 'center',
                justifyContent: 'center',
                flexDirection: 'row',
                gap: 6,
                opacity: pressed ? 0.85 : 1,
                borderCurve: 'continuous',
              })}
            >
              <Ionicons name="checkmark-circle" size={18} color="#fff" />
              <Text style={{ fontFamily: Fonts.semiBold, fontSize: 14, color: '#fff' }}>
                Confirm & Save
              </Text>
            </Pressable>
          </View>
        )}
      </View>
    </View>
  );
}
