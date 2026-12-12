import { Tabs } from "expo-router";
import React from "react";
import { Platform, Image } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { HapticTab } from "@/components/HapticTab";
import { Colors } from "@/constants/Colors";
import { strings } from "@/constants/strings";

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
          title: strings.tabs.vocabulary,
          tabBarIcon: () => <Image source={require('@/assets/images/tabbar/vocab.png')} style={{ width: 28, height: 28 }} />,
        }}
      />
      <Tabs.Screen
        name="review"
        options={{
          title: strings.tabs.review,
          tabBarIcon: ({ color }) => (
            <Ionicons name="albums-outline" size={28} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="grammar"
        options={{
          title: strings.tabs.grammar,
          tabBarIcon: () => <Image source={require('@/assets/images/tabbar/grammar.png')} style={{ width: 28, height: 28 }} />,
        }}
      />
      <Tabs.Screen
        name="timer"
        options={{
          title: strings.tabs.timer,
          tabBarIcon: () => <Image source={require('@/assets/images/tabbar/streak.png')} style={{ width: 28, height: 28 }} />,
        }}
      />

      <Tabs.Screen
        name="chat"
        options={{
          title: strings.tabs.chat,
          tabBarIcon: () => <Image source={require('@/assets/images/tabbar/bot.png')} style={{ width: 28, height: 28 }} />,
        }}
      />

      <Tabs.Screen
        name="profile"
        options={{
          title: strings.profile.title,
          tabBarIcon: ({ color }) => (
            <Ionicons name="person-circle-outline" size={28} color={color} />
          ),
        }}
      />

    </Tabs>
  );
}
