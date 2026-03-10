import React from "react";
import { View, Text, StyleSheet, ViewStyle } from "react-native";

interface BadgeProps {
  label: string;
  icon?: React.ReactNode;
  variant?: "success" | "error" | "warning" | "default";
  style?: ViewStyle;
}

export const Badge = ({ label, icon, variant = "default", style }: BadgeProps) => {
  return (
    <View style={[styles.badge, styles[variant], style]}>
      {icon}
      <Text style={[styles.text, styles[`text_${variant}`]]}>{label}</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  badge: { 
    flexDirection: "row", 
    alignItems: "center", 
    paddingHorizontal: 12, 
    paddingVertical: 6, 
    borderRadius: 20,
    gap: 6
  },
  default: { backgroundColor: "#1e293b" },
  success: { backgroundColor: "#064e3b" },
  error: { backgroundColor: "#450a0a" },
  warning: { backgroundColor: "#451a03" },
  text: { fontSize: 13, fontWeight: "500" },
  text_default: { color: "#94a3b8" },
  text_success: { color: "#34d399" },
  text_error: { color: "#f87171" },
  text_warning: { color: "#fbbf24" },
});
