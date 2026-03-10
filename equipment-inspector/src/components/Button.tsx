import React from "react";
import { TouchableOpacity, Text, StyleSheet, ActivityIndicator, ViewStyle } from "react-native";

interface ButtonProps {
  onPress: () => void;
  title?: string;
  icon?: React.ReactNode;
  variant?: "primary" | "secondary" | "danger" | "ghost";
  isLoading?: boolean;
  disabled?: boolean;
  style?: ViewStyle;
}

export const Button = ({ 
  onPress, 
  title, 
  icon, 
  variant = "primary", 
  isLoading, 
  disabled, 
  style 
}: ButtonProps) => {
  const isSecondary = variant === "secondary";
  const isGhost = variant === "ghost";
  const isDanger = variant === "danger";

  return (
    <TouchableOpacity 
      style={[
        styles.button, 
        styles[variant], 
        (disabled || isLoading) && styles.disabled,
        !title && styles.iconOnly,
        style
      ]} 
      onPress={onPress}
      disabled={disabled || isLoading}
    >
      {isLoading ? (
        <ActivityIndicator color={isSecondary || isGhost ? "#60a5fa" : "#fff"} />
      ) : (
        <>
          {title ? (
            <Text style={[
              styles.text, 
              (isSecondary || isGhost) && styles.textSecondary,
              isDanger && styles.textDanger
            ]}>
              {title}
            </Text>
          ) : null}
          {icon}
        </>
      )}
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  button: {
    padding: 16,
    borderRadius: 12,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 8,
  },
  iconOnly: {
    width: 56,
    height: 56,
    padding: 0,
    gap: 0,
  },
  primary: { backgroundColor: "#2563eb" },
  secondary: { backgroundColor: "#334155" },
  danger: { backgroundColor: "#450a0a" },
  ghost: { backgroundColor: "transparent" },
  disabled: { opacity: 0.5 },
  text: { color: "#fff", fontSize: 16, fontWeight: "bold" },
  textSecondary: { color: "#60a5fa" },
  textDanger: { color: "#f87171" },
});
