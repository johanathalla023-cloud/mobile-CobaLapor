import React from 'react';
import { Tabs } from 'expo-router';
import { View, StyleSheet, Platform } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';

const ACTIVE_COLOR = '#0A0E1A'; // Dark navy for icon when active inside the light capsule
const INACTIVE_COLOR = '#8F9CAE'; // Sleek grey-blue for inactive items
const ACTIVE_LABEL_COLOR = '#C7D2FE'; // Lavender for active label text
const ACTIVE_BG_COLOR = '#C7D2FE'; // Lavender pill background for active icon
const BG_COLOR = '#0A0E1A'; // Deep dark navy background for tab bar

function TabIcon({
  name,
  focused,
  activeName,
}: {
  name: any;
  focused: boolean;
  activeName: any;
}) {
  return (
    <View style={[tabIconStyles.wrap, focused && tabIconStyles.wrapActive]}>
      <Ionicons
        name={focused ? activeName : name}
        size={20}
        color={focused ? ACTIVE_COLOR : INACTIVE_COLOR}
      />
    </View>
  );
}

const tabIconStyles = StyleSheet.create({
  wrap: {
    width: 54,
    height: 30,
    borderRadius: 15,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 4,
  },
  wrapActive: {
    backgroundColor: ACTIVE_BG_COLOR,
  },
});

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: ACTIVE_LABEL_COLOR,
        tabBarInactiveTintColor: INACTIVE_COLOR,
        tabBarStyle: {
          backgroundColor: BG_COLOR,
          borderTopWidth: 1,
          borderTopColor: '#1A2035',
          elevation: 10,
          shadowColor: '#000',
          shadowOffset: { width: 0, height: -4 },
          shadowOpacity: 0.3,
          shadowRadius: 12,
          height: Platform.OS === 'ios' ? 88 : 70,
          paddingBottom: Platform.OS === 'ios' ? 28 : 12,
          paddingTop: 10,
        },
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '600',
        },
      }}
    >
      <Tabs.Screen
        name="home"
        options={{
          title: 'Home',
          tabBarIcon: ({ focused }) => (
            <TabIcon name="grid-outline" activeName="grid" focused={focused} />
          ),
        }}
      />
      <Tabs.Screen
        name="reports"
        options={{
          title: 'Reports',
          tabBarIcon: ({ focused }) => (
            <TabIcon name="document-text-outline" activeName="document-text" focused={focused} />
          ),
        }}
      />
      <Tabs.Screen
        name="activity"
        options={{
          title: 'Activity',
          tabBarIcon: ({ focused }) => (
            <TabIcon name="time-outline" activeName="time" focused={focused} />
          ),
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: 'Profile',
          tabBarIcon: ({ focused }) => (
            <TabIcon name="person-outline" activeName="person" focused={focused} />
          ),
        }}
      />
      <Tabs.Screen
        name="create"
        options={{
          href: null,
          title: 'Buat Laporan',
        }}
      />
      <Tabs.Screen
        name="laporan"
        options={{
          href: null,
          title: 'Laporan',
        }}
      />
    </Tabs>
  );
}

