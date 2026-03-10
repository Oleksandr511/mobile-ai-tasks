import React from "react";
import { TouchableOpacity, Text, StyleSheet } from "react-native";

interface ChipProps {
  label: string;
  isActive: boolean;
  onPress: () => void;
}

export const Chip = ({ label, isActive, onPress }: ChipProps) => {
  return (
    <TouchableOpacity 
      style={[styles.chip, isActive ? styles.chipActive : null]}
      onPress={onPress}
    >
      <Text style={[styles.chipText, isActive ? styles.chipTextActive : null]}>
        {label}
      </Text>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  chip: { 
    paddingHorizontal: 16, 
    paddingVertical: 8, 
    borderRadius: 20, 
    backgroundColor: "#1e293b", 
    borderWidth: 1, 
    borderColor: "#334155" 
  },
  chipActive: { backgroundColor: "#2563eb", borderColor: "#2563eb" },
  chipText: { color: "#94a3b8", fontWeight: "600" },
  chipTextActive: { color: "#fff" },
});
