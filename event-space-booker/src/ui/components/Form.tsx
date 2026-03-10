import React from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ViewStyle,
  TextInputProps,
} from "react-native";

interface LabeledInputProps extends TextInputProps {
  label: string;
  containerStyle?: ViewStyle;
}

export const LabeledInput: React.FC<LabeledInputProps> = ({
  label,
  containerStyle,
  ...props
}) => (
  <View style={[styles.inputContainer, containerStyle]}>
    <Text style={styles.label}>{label}</Text>
    <TextInput
      style={styles.input}
      placeholderTextColor="#6b7280"
      {...props}
    />
  </View>
);

interface ChipProps {
  label: string;
  selected: boolean;
  onPress: () => void;
  style?: ViewStyle;
}

export const Chip: React.FC<ChipProps> = ({
  label,
  selected,
  onPress,
  style,
}) => (
  <TouchableOpacity
    style={[styles.chip, selected && styles.chipActive, style]}
    onPress={onPress}
  >
    <Text style={[styles.chipText, selected && styles.chipTextActive]}>
      {label}
    </Text>
  </TouchableOpacity>
);

const styles = StyleSheet.create({
  inputContainer: {
    marginBottom: 20,
  },
  label: {
    fontSize: 13,
    fontWeight: "600",
    marginBottom: 8,
    color: "#cbd5f5",
  },
  input: {
    backgroundColor: "#0f172a",
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#1f2937",
    padding: 12,
    fontSize: 15,
    color: "#e5e7eb",
  },
  chip: {
    backgroundColor: "#0f172a",
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "#1f2937",
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginRight: 8,
  },
  chipActive: {
    backgroundColor: "#2563eb",
    borderColor: "#2563eb",
  },
  chipText: {
    fontSize: 12,
    color: "#cbd5f5",
  },
  chipTextActive: {
    color: "#fff",
    fontWeight: "600",
  },
});
