import React from "react";
import { View, Text, TouchableOpacity, StyleSheet, ViewStyle } from "react-native";

interface ListItemProps {
  title: string;
  subtitle?: string;
  onDelete?: () => void;
  rightElement?: React.ReactNode;
  style?: ViewStyle;
}

export const ListItem: React.FC<ListItemProps> = ({
  title,
  subtitle,
  onDelete,
  rightElement,
  style,
}) => (
  <View style={[styles.container, style]}>
    <View style={styles.info}>
      <Text style={styles.title}>{title}</Text>
      {subtitle && <Text style={styles.subtitle}>{subtitle}</Text>}
    </View>
    <View style={styles.rightSection}>
      {rightElement}
      {onDelete && (
        <TouchableOpacity onPress={onDelete} style={styles.deleteButton}>
          <Text style={styles.deleteText}>×</Text>
        </TouchableOpacity>
      )}
    </View>
  </View>
);

const styles = StyleSheet.create({
  container: {
    backgroundColor: "#0f172a",
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#1f2937",
    padding: 12,
    marginBottom: 8,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  info: {
    flex: 1,
  },
  title: {
    fontSize: 16,
    fontWeight: "600",
    color: "#e5e7eb",
  },
  subtitle: {
    fontSize: 12,
    color: "#94a3b8",
    marginTop: 4,
  },
  rightSection: {
    flexDirection: "row",
    alignItems: "center",
  },
  deleteButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: "#1f2937",
    justifyContent: "center",
    alignItems: "center",
    marginLeft: 8,
  },
  deleteText: {
    fontSize: 24,
    color: "#f87171",
    lineHeight: 28,
  },
});
