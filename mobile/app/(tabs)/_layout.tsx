import { Tabs } from "expo-router";
import React from "react";
import { Platform, Image } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { HapticTab } from "@/components/HapticTab";
import { Colors } from "@/constants/Colors";
import { strings } from "@/constants/strings";
import { theme } from "@/constants/theme";

export default function TabLayout() {
  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: Colors["light"].tint,
        headerShown: false,
        tabBarButton: HapticTab,
        tabBarLabelStyle: { fontSize: theme.typography.small, fontWeight: "500" },
        tabBarIconStyle: { width: theme.sizes.tabIcon, height: theme.sizes.tabIcon },
        tabBarItemStyle: { flex: 1, minWidth: 0, paddingHorizontal: theme.spacing.xsmall },
        tabBarStyle: {
          minHeight: theme.sizes.touchTarget + theme.spacing.small,
          paddingTop: theme.spacing.xsmall,
          backgroundColor: theme.colors.surface,
          borderTopColor: theme.colors.border,
          ...Platform.select({ ios: { position: "absolute" as const } }),
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: strings.tabs.vocabulary,
          tabBarIcon: () => <Image source={require('@/assets/images/tabbar/vocab.png')} style={{ width: theme.sizes.tabIcon, height: theme.sizes.tabIcon }} />,
        }}
      />
      <Tabs.Screen
        name="review"
        options={{
          title: strings.tabs.review,
          tabBarIcon: ({ color }) => (
            <Ionicons name="albums-outline" size={theme.sizes.tabIcon} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="grammar"
        options={{
          title: strings.tabs.grammar,
          tabBarIcon: () => <Image source={require('@/assets/images/tabbar/grammar.png')} style={{ width: theme.sizes.tabIcon, height: theme.sizes.tabIcon }} />,
        }}
      />
      <Tabs.Screen
        name="timer"
        options={{
          title: strings.tabs.timer,
          tabBarIcon: () => <Image source={require('@/assets/images/tabbar/streak.png')} style={{ width: theme.sizes.tabIcon, height: theme.sizes.tabIcon }} />,
        }}
      />

      <Tabs.Screen
        name="chat"
        options={{
          title: strings.tabs.chat,
          tabBarIcon: () => <Image source={require('@/assets/images/tabbar/bot.png')} style={{ width: theme.sizes.tabIcon, height: theme.sizes.tabIcon }} />,
        }}
      />

      <Tabs.Screen
        name="profile"
        options={{
          title: strings.profile.title,
          tabBarIcon: ({ color }) => (
            <Ionicons name="person-circle-outline" size={theme.sizes.tabIcon} color={color} />
          ),
        }}
      />

    </Tabs>
  );
}
