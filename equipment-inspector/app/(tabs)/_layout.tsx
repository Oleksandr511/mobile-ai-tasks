import { Tabs } from "expo-router";
import { Camera, List } from "lucide-react-native";

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: "#60a5fa",
        tabBarInactiveTintColor: "#94a3b8",
        tabBarStyle: {
          backgroundColor: "#1e293b",
          borderTopColor: "#334155",
          elevation: 0,
          shadowOpacity: 0,
        },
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
      <Tabs.Screen
        name="index"
        options={{
          title: "Capture",
          headerShown: false, // Hiding because screens have custom headers
          tabBarIcon: ({ color }) => <Camera size={24} color={color} />,
        }}
      />
      <Tabs.Screen
        name="entries"
        options={{
          title: "Entries",
          headerShown: false, // Hiding because screens have custom headers
          tabBarIcon: ({ color }) => <List size={24} color={color} />,
        }}
      />
    </Tabs>
  );
}
