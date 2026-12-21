import React from "react";
import { Stack } from "expo-router";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { StoreProvider } from "../data/store";
import { useColors } from "../components/ui";
import { NotificationBridge } from "../components/NotificationBridge";
function Navigation() {
  const c = useColors();
  return (
    <>
      <StatusBar style={c.bg === "#111C18" ? "light" : "dark"} />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: c.bg },
        }}
      />
      <NotificationBridge />
    </>
  );
}
export default function Layout() {
  return (
    <SafeAreaProvider>
      <StoreProvider>
        <Navigation />
      </StoreProvider>
    </SafeAreaProvider>
  );
}
