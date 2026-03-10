import { Stack } from "expo-router";
import { useEffect } from "react";
import { initDatabase } from "../src/services/database";
import { JobsiteProvider } from "../src/context/JobsiteContext";
import { StatusBar } from "expo-status-bar";

export default function RootLayout() {
  useEffect(() => {
    initDatabase().catch(console.error);
  }, []);

  return (
    <JobsiteProvider>
      <StatusBar style="light" />
      <Stack
        screenOptions={{
          headerStyle: {
            backgroundColor: "#1e293b",
          },
          headerTitleStyle: {
            color: "#f8fafc",
            fontWeight: "bold",
          },
          headerTintColor: "#60a5fa",
        }}
      >
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen 
          name="modals/review" 
          options={{ 
            presentation: "modal", 
            title: "Review Progress",
          }} 
        />
      </Stack>
    </JobsiteProvider>
  );
}
