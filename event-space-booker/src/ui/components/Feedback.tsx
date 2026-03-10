import React from "react";
import { View, Text, ActivityIndicator, StyleSheet, ViewStyle } from "react-native";

interface ErrorMessageProps {
  message: string;
  style?: ViewStyle;
}

export const ErrorMessage: React.FC<ErrorMessageProps> = ({ message, style }) => (
  <View style={[styles.errorContainer, style]}>
    <Text style={styles.errorText}>{message}</Text>
  </View>
);

interface LoadingStateProps {
  message?: string;
  style?: ViewStyle;
}

export const LoadingState: React.FC<LoadingStateProps> = ({ message, style }) => (
  <View style={[styles.loaderContainer, style]}>
    <ActivityIndicator size="large" color="#2563eb" />
    {message && <Text style={styles.loaderText}>{message}</Text>}
  </View>
);

const styles = StyleSheet.create({
  errorContainer: {
    backgroundColor: "#1f2937",
    padding: 12,
    borderRadius: 8,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: "rgba(239, 68, 68, 0.2)",
  },
  errorText: {
    color: "#fca5a5",
    fontSize: 14,
    textAlign: "center",
  },
  loaderContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingVertical: 40,
  },
  loaderText: {
    marginTop: 12,
    fontSize: 14,
    color: "#94a3b8",
  },
});
