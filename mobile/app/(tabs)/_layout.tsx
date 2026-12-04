import { Tabs } from "expo-router";
import React from "react";
import { Platform, Image } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { HapticTab } from "@/components/HapticTab";
import { Colors } from "@/constants/Colors";

export default function TabLayout() {
  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: Colors["light"].tint,
        headerShown: false,
        tabBarButton: HapticTab,
        tabBarStyle: Platform.select({
          ios: {
            // Use a transparent background on iOS to show the blur effect
            position: "absolute",
          },
          default: {},
        }),
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: "Từ vựng",
          tabBarIcon: () => <Image source={require('@/assets/images/tabbar/vocab.png')} style={{ width: 28, height: 28 }} />,
        }}
      />
      <Tabs.Screen
        name="review"
        options={{
          title: "Ôn tập",
          tabBarIcon: ({ color }) => (
            <Ionicons name="albums-outline" size={28} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="grammar"
        options={{
          title: "Ngữ pháp",
          tabBarIcon: () => <Image source={require('@/assets/images/tabbar/grammar.png')} style={{ width: 28, height: 28 }} />,
        }}
      />
      <Tabs.Screen
        name="timer"
        options={{
          title: "Hẹn giờ",
          tabBarIcon: () => <Image source={require('@/assets/images/tabbar/streak.png')} style={{ width: 28, height: 28 }} />,
        }}
      />

      <Tabs.Screen
        name="chat"
        options={{
          title: "Lixi AI",
          tabBarIcon: () => <Image source={require('@/assets/images/tabbar/bot.png')} style={{ width: 28, height: 28 }} />,
        }}
      />

    </Tabs>
  );
}
