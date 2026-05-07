import React from 'react';
import { Tabs, useRouter } from 'expo-router';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path, Circle, Rect } from 'react-native-svg';
import { Colors } from '@/constants/Colors';
import { Fonts } from '@/constants/Typography';

function HomeIcon({ color, focused, size = 22 }: { color: string; focused: boolean; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      {focused ? (
        <>
          <Path d="M3 10.5L12 3l9 7.5" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
          <Path d="M5 10v9a1 1 0 001 1h4v-5a2 2 0 014 0v5h4a1 1 0 001-1v-9" fill={color} stroke={color} strokeWidth={2} strokeLinejoin="round" />
        </>
      ) : (
        <>
          <Path d="M3 10.5L12 3l9 7.5" stroke={color} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" />
          <Path d="M5 10v9a1 1 0 001 1h4v-5a2 2 0 014 0v5h4a1 1 0 001-1v-9" stroke={color} strokeWidth={1.8} strokeLinejoin="round" fill="none" />
        </>
      )}
    </Svg>
  );
}

function DiaryIcon({ color, focused, size = 22 }: { color: string; focused: boolean; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      {focused ? (
        <>
          <Rect x="5" y="3" width="14" height="18" rx="2" fill={color} stroke={color} strokeWidth={2} />
          <Path d="M9 8h6M9 12h6M9 16h3" stroke="#0F1117" strokeWidth={1.8} strokeLinecap="round" />
        </>
      ) : (
        <>
          <Rect x="5" y="3" width="14" height="18" rx="2" stroke={color} strokeWidth={1.8} fill="none" />
          <Path d="M9 8h6M9 12h6M9 16h3" stroke={color} strokeWidth={1.8} strokeLinecap="round" />
        </>
      )}
    </Svg>
  );
}

function CameraIcon({ color, size = 26 }: { color: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path d="M3 9a2 2 0 012-2h1.5l1.2-1.8A1 1 0 018.5 4.5h7a1 1 0 01.8.4L17.5 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" stroke={color} strokeWidth={2} fill="none" />
      <Circle cx="12" cy="13" r="3.5" stroke={color} strokeWidth={2} fill="none" />
    </Svg>
  );
}

function WeightIcon({ color, focused, size = 22 }: { color: string; focused: boolean; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      {focused ? (
        <>
          <Circle cx="12" cy="5" r="2" fill={color} />
          <Path d="M5 21h14l-2-10a2 2 0 00-2-2H9a2 2 0 00-2 2L5 21z" fill={color} stroke={color} strokeWidth={2} strokeLinejoin="round" />
          <Path d="M9 15h6M12 13v4" stroke="#0F1117" strokeWidth={1.5} strokeLinecap="round" />
        </>
      ) : (
        <>
          <Circle cx="12" cy="5" r="2" stroke={color} strokeWidth={1.8} fill="none" />
          <Path d="M5 21h14l-2-10a2 2 0 00-2-2H9a2 2 0 00-2 2L5 21z" stroke={color} strokeWidth={1.8} strokeLinejoin="round" fill="none" />
          <Path d="M9 15h6M12 13v4" stroke={color} strokeWidth={1.5} strokeLinecap="round" />
        </>
      )}
    </Svg>
  );
}

function ChatIcon({ color, focused, size = 22 }: { color: string; focused: boolean; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      {focused ? (
        <>
          <Path d="M21 12c0 4.418-4.03 8-9 8a9.86 9.86 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" fill={color} stroke={color} strokeWidth={2} />
          <Circle cx="8" cy="12" r="1" fill="#0F1117" />
          <Circle cx="12" cy="12" r="1" fill="#0F1117" />
          <Circle cx="16" cy="12" r="1" fill="#0F1117" />
        </>
      ) : (
        <>
          <Path d="M21 12c0 4.418-4.03 8-9 8a9.86 9.86 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" stroke={color} strokeWidth={1.8} fill="none" />
          <Circle cx="8" cy="12" r="1" fill={color} />
          <Circle cx="12" cy="12" r="1" fill={color} />
          <Circle cx="16" cy="12" r="1" fill={color} />
        </>
      )}
    </Svg>
  );
}

export default function TabLayout() {
  const insets = useSafeAreaInsets();
  const router = useRouter();

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarStyle: {
          backgroundColor: Colors.tabBar,
          borderTopColor: Colors.tabBarBorder,
          borderTopWidth: 1,
          paddingBottom: insets.bottom,
          height: 70 + insets.bottom,
          paddingTop: 8,
        },
        tabBarActiveTintColor: Colors.primary,
        tabBarInactiveTintColor: Colors.textMuted,
        tabBarLabelStyle: {
          fontFamily: Fonts.medium,
          fontSize: 10,
          marginTop: 2,
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Home',
          tabBarIcon: ({ color, focused }) => (
            <HomeIcon color={color} focused={focused} />
          ),
        }}
      />
      <Tabs.Screen
        name="diary"
        options={{
          title: 'Diary',
          tabBarIcon: ({ color, focused }) => (
            <DiaryIcon color={color} focused={focused} />
          ),
        }}
      />
      <Tabs.Screen
        name="camera-tab"
        options={{
          title: 'Log Food',
          tabBarIcon: () => (
            <View
              style={{
                width: 52,
                height: 52,
                borderRadius: 26,
                backgroundColor: Colors.primary,
                alignItems: 'center',
                justifyContent: 'center',
                marginTop: -16,
                boxShadow: '0 4px 12px rgba(76, 175, 80, 0.4)',
              }}
            >
              <CameraIcon color="#fff" />
            </View>
          ),
          tabBarLabel: () => null,
        }}
        listeners={() => ({
          tabPress: (e) => {
            e.preventDefault();
            router.push('/log-food');
          },
        })}
      />
      <Tabs.Screen
        name="weight"
        options={{
          title: 'Weight',
          tabBarIcon: ({ color, focused }) => (
            <WeightIcon color={color} focused={focused} />
          ),
        }}
      />
      <Tabs.Screen
        name="chat"
        options={{
          title: 'Chat',
          tabBarIcon: ({ color, focused }) => (
            <ChatIcon color={color} focused={focused} />
          ),
        }}
      />
    </Tabs>
  );
}
