import React from "react";
import { View, Text, TextInput, StyleSheet, TextInputProps } from "react-native";

interface InputFieldProps extends TextInputProps {
  label: string;
  error?: string;
}

export const InputField = ({ label, error, style, ...props }: InputFieldProps) => {
  return (
    <View style={styles.container}>
      <Text style={styles.label}>{label}</Text>
      <TextInput 
        style={[styles.input, props.multiline && styles.textArea, style]} 
        placeholderTextColor="#64748b"
        {...props}
      />
      {error && <Text style={styles.errorText}>{error}</Text>}
    </View>
  );
};

const styles = StyleSheet.create({
  container: { marginBottom: 20, width: "100%" },
  label: { fontSize: 14, fontWeight: "600", color: "#94a3b8", marginBottom: 8 },
  input: { 
    backgroundColor: "#1e293b", 
    borderWidth: 1, 
    borderColor: "#334155", 
    borderRadius: 12, 
    padding: 14, 
    fontSize: 16,
    color: "#f8fafc"
  },
  textArea: { height: 100, textAlignVertical: "top" },
  errorText: { color: "#f87171", fontSize: 12, marginTop: 4 },
});
