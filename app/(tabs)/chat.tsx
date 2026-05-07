import React, { useState, useRef } from 'react';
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

const SUGGESTED_PROMPTS = [
  'Am I on track today?',
  'What should I eat for dinner?',
  'How much have I lost?',
  'Give me a healthy snack idea',
];

export default function ChatScreen() {
  const insets = useSafeAreaInsets();
  const scrollRef = useRef<ScrollView>(null);
  const [inputText, setInputText] = useState('');

  const chatMessages = useAppStore((s) => s.chatMessages);
  const addChatMessage = useAppStore((s) => s.addChatMessage);
  const meals = useAppStore((s) => s.meals);
  const weights = useAppStore((s) => s.weights);
  const preferences = useAppStore((s) => s.preferences);

  const { generateText, isLoading } = useTextGeneration();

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

  const sendMessage = async (text: string) => {
    if (!text.trim() || isLoading) return;

    const userMessage = {
      id: Date.now().toString(),
      role: 'user' as const,
      content: text.trim(),
      timestamp: new Date().toISOString(),
    };
    addChatMessage(userMessage);
    setInputText('');

    setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 100);

    try {
      const context = buildContext();
      const prompt = `${context}\n\nUser: ${text.trim()}\n\nAssistant:`;
      const response = await generateText(prompt);

      const assistantMessage = {
        id: (Date.now() + 1).toString(),
        role: 'assistant' as const,
        content: response || "I'm sorry, I couldn't generate a response. Please try again.",
        timestamp: new Date().toISOString(),
      };
      addChatMessage(assistantMessage);
      setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 100);
    } catch {
      const errorMessage = {
        id: (Date.now() + 1).toString(),
        role: 'assistant' as const,
        content: "Sorry, I couldn't process that right now. Please try again in a moment.",
        timestamp: new Date().toISOString(),
      };
      addChatMessage(errorMessage);
    }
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
              I have access to your calorie logs and weight history. Ask me anything about your progress!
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
          <View
            key={msg.id}
            style={{
              alignSelf: msg.role === 'user' ? 'flex-end' : 'flex-start',
              maxWidth: '80%',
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
          placeholder="Ask your AI coach..."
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
