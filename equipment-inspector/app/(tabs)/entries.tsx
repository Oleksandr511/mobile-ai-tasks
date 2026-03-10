import React, { useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  Image,
  RefreshControl,
  Alert,
  TouchableOpacity,
} from "react-native";
import { InspectionReport } from "../../src/domain/models";
import {
  Clock,
  CheckCircle,
  AlertCircle,
  MapPin,
  RefreshCw,
  Trash2,
  Camera,
  Mic,
} from "lucide-react-native";
import { useJobsite } from "../../src/context/JobsiteContext";
import { useFocusEffect } from "expo-router";
import { Card } from "../../src/components/Card";
import { Badge } from "../../src/components/Badge";
import { Button } from "../../src/components/Button";

export default function InspectionReportsScreen() {
  const { entries, isLoading, isSyncing, refreshEntries, sync, deleteEntry } =
    useJobsite();

  useFocusEffect(
    useCallback(() => {
      refreshEntries();
    }, [refreshEntries]),
  );

  const handleDelete = (id: string) => {
    Alert.alert(
      "Delete Inspection Report",
      "Are you sure you want to delete this inspection report? This action cannot be undone.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: () =>
            deleteEntry(id).catch(() =>
              Alert.alert("Error", "Failed to delete inspection report"),
            ),
        },
      ],
    );
  };

  const handleSync = async () => {
    try {
      await sync();
      Alert.alert(
        "Sync Complete",
        "All pending inspection reports have been uploaded",
      );
    } catch (error) {
      Alert.alert(
        "Sync Failed",
        "Failed to sync inspection reports. Please check your connection",
      );
    }
  };

  const getConditionColor = (condition: string) => {
    switch (condition) {
      case "Excellent":
        return "#10b981";
      case "Good":
        return "#3b82f6";
      case "Needs Attention":
        return "#f59e0b";
      case "Critical":
        return "#ef4444";
      default:
        return "#6b7280";
    }
  };

  const getConditionIcon = (condition: string) => {
    switch (condition) {
      case "Excellent":
        return "check-circle";
      case "Good":
        return "check-circle";
      case "Needs Attention":
        return "alert-circle";
      case "Critical":
        return "x-circle";
      default:
        return "help-circle";
    }
  };

  const getSyncStatusColor = (status: string) => {
    switch (status) {
      case "Uploaded":
        return "#10b981";
      case "Pending":
        return "#f59e0b";
      case "Failed":
        return "#ef4444";
      default:
        return "#6b7280";
    }
  };

  const renderInspectionReport = ({ item }: { item: InspectionReport }) => {
    const timestamp = new Date(item.timestamp);
    const hasLocation = item.latitude && item.longitude;
    const hasAudio = !!item.audioUri;

    return (
      <Card style={styles.reportCard}>
        <View style={styles.reportHeader}>
          <View style={styles.reportTitleRow}>
            <Text style={styles.reportTitle}>
              {item.inspectionData.serial_number ||
                `${item.inspectionData.equipment_category} Inspection`}
            </Text>
            <Badge
              text={item.inspectionData.equipment_category}
              color="#3b82f6"
            />
          </View>

          <View style={styles.reportMetadata}>
            <View style={styles.timestampContainer}>
              <Clock size={12} color="#6b7280" />
              <Text style={styles.timestamp}>
                {timestamp.toLocaleDateString()}{" "}
                {timestamp.toLocaleTimeString()}
              </Text>
            </View>

            <View style={styles.syncStatus}>
              <View
                style={[
                  styles.syncIndicator,
                  { backgroundColor: getSyncStatusColor(item.syncStatus) },
                ]}
              />
              <Text
                style={[
                  styles.syncText,
                  { color: getSyncStatusColor(item.syncStatus) },
                ]}
              >
                {item.syncStatus}
              </Text>
            </View>
          </View>
        </View>

        <View style={styles.reportContent}>
          {/* Photo Preview */}
          <View style={styles.photoPreview}>
            <Image source={{ uri: item.photoUri }} style={styles.thumbnail} />
            <View style={styles.photoMetadata}>
              <View style={styles.metadataRow}>
                <Camera size={14} color="#6b7280" />
                <Text style={styles.metadataText}>Photo captured</Text>
              </View>

              {hasAudio && (
                <View style={styles.metadataRow}>
                  <Mic size={14} color="#6b7280" />
                  <Text style={styles.metadataText}>Voice note</Text>
                </View>
              )}

              {hasLocation && (
                <View style={styles.metadataRow}>
                  <MapPin size={14} color="#6b7280" />
                  <Text style={styles.metadataText}>
                    {item.latitude?.toFixed(4)}, {item.longitude?.toFixed(4)}
                  </Text>
                </View>
              )}
            </View>
          </View>

          {/* Inspection Data Summary */}
          <View style={styles.inspectionSummary}>
            <View style={styles.conditionRow}>
              <Text style={styles.conditionLabel}>Condition:</Text>
              <View
                style={[
                  styles.conditionBadge,
                  {
                    backgroundColor:
                      getConditionColor(item.inspectionData.condition) + "20",
                  },
                ]}
              >
                <Text
                  style={[
                    styles.conditionText,
                    { color: getConditionColor(item.inspectionData.condition) },
                  ]}
                >
                  {item.inspectionData.condition}
                </Text>
              </View>
            </View>

            <View style={styles.complianceRow}>
              <Text style={styles.complianceLabel}>Compliance:</Text>
              <Text
                style={[
                  styles.complianceText,
                  {
                    color:
                      item.inspectionData.compliance_status === "Compliant"
                        ? "#10b981"
                        : "#ef4444",
                  },
                ]}
              >
                {item.inspectionData.compliance_status}
              </Text>
            </View>

            <View style={styles.functionalityRow}>
              <Text style={styles.functionalityLabel}>Functionality:</Text>
              <Text style={styles.functionalityText}>
                {item.inspectionData.percent_functional}% operational
              </Text>
            </View>

            {item.inspectionData.condition_summary && (
              <Text style={styles.summary} numberOfLines={2}>
                {item.inspectionData.condition_summary}
              </Text>
            )}
          </View>

          {/* Safety Concerns & Actions */}
          {(item.inspectionData.safety_concerns.length > 0 ||
            item.inspectionData.maintenance_actions.length > 0) && (
            <View style={styles.alertsContainer}>
              {item.inspectionData.safety_concerns.length > 0 && (
                <View style={styles.alertRow}>
                  <AlertCircle size={16} color="#ef4444" />
                  <Text style={styles.alertText}>
                    {item.inspectionData.safety_concerns.length} safety
                    concern(s)
                  </Text>
                </View>
              )}

              {item.inspectionData.maintenance_actions.length > 0 && (
                <View style={styles.alertRow}>
                  <RefreshCw size={16} color="#f59e0b" />
                  <Text style={styles.alertText}>
                    {item.inspectionData.maintenance_actions.length} maintenance
                    action(s)
                  </Text>
                </View>
              )}
            </View>
          )}
        </View>

        <View style={styles.reportActions}>
          <Button
            title="View Details"
            variant="outline"
            size="small"
            onPress={() => console.log("View details for", item.id)}
          />

          <TouchableOpacity
            style={styles.deleteButton}
            onPress={() => handleDelete(item.id)}
          >
            <Trash2 size={18} color="#ef4444" />
          </TouchableOpacity>
        </View>
      </Card>
    );
  };

  const pendingCount = entries.filter((e) => e.syncStatus === "Pending").length;

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Inspection Reports</Text>
        <Text style={styles.subtitle}>{entries.length} total reports</Text>

        {pendingCount > 0 && (
          <Button
            title={`Sync ${pendingCount} Reports`}
            onPress={handleSync}
            loading={isSyncing}
            style={styles.syncButton}
          />
        )}
      </View>

      <FlatList
        data={entries}
        renderItem={renderInspectionReport}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContainer}
        refreshControl={
          <RefreshControl
            refreshing={isLoading}
            onRefresh={refreshEntries}
            colors={["#3b82f6"]}
            tintColor="#3b82f6"
          />
        }
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Camera size={64} color="#9ca3af" />
            <Text style={styles.emptyTitle}>No Inspection Reports</Text>
            <Text style={styles.emptySubtitle}>
              Capture your first equipment inspection using the camera tab
            </Text>
          </View>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f8fafc",
  },
  header: {
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 16,
    backgroundColor: "white",
    borderBottomWidth: 1,
    borderBottomColor: "#e2e8f0",
  },
  title: {
    fontSize: 28,
    fontWeight: "700",
    color: "#1f2937",
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 16,
    color: "#6b7280",
    marginBottom: 16,
  },
  syncButton: {
    alignSelf: "flex-start",
  },
  listContainer: {
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  reportCard: {
    marginBottom: 16,
    backgroundColor: "white",
    borderRadius: 12,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  reportHeader: {
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#f3f4f6",
  },
  reportTitleRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 12,
  },
  reportTitle: {
    fontSize: 18,
    fontWeight: "600",
    color: "#1f2937",
    flex: 1,
    marginRight: 12,
  },
  reportMetadata: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  timestampContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  timestamp: {
    fontSize: 14,
    color: "#6b7280",
  },
  syncStatus: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  syncIndicator: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  syncText: {
    fontSize: 12,
    fontWeight: "500",
  },
  reportContent: {
    padding: 16,
  },
  photoPreview: {
    flexDirection: "row",
    marginBottom: 16,
    gap: 12,
  },
  thumbnail: {
    width: 80,
    height: 80,
    borderRadius: 8,
    backgroundColor: "#f3f4f6",
  },
  photoMetadata: {
    flex: 1,
    justifyContent: "space-around",
  },
  metadataRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  metadataText: {
    fontSize: 14,
    color: "#6b7280",
  },
  inspectionSummary: {
    marginBottom: 16,
  },
  conditionRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 8,
    gap: 12,
  },
  conditionLabel: {
    fontSize: 14,
    fontWeight: "500",
    color: "#374151",
    width: 80,
  },
  conditionBadge: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 16,
  },
  conditionText: {
    fontSize: 12,
    fontWeight: "600",
  },
  complianceRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 8,
    gap: 12,
  },
  complianceLabel: {
    fontSize: 14,
    fontWeight: "500",
    color: "#374151",
    width: 80,
  },
  complianceText: {
    fontSize: 14,
    fontWeight: "600",
  },
  functionalityRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 12,
    gap: 12,
  },
  functionalityLabel: {
    fontSize: 14,
    fontWeight: "500",
    color: "#374151",
    width: 80,
  },
  functionalityText: {
    fontSize: 14,
    color: "#6b7280",
  },
  summary: {
    fontSize: 14,
    color: "#374151",
    lineHeight: 20,
    fontStyle: "italic",
  },
  alertsContainer: {
    backgroundColor: "#fef3c7",
    borderRadius: 8,
    padding: 12,
    gap: 8,
  },
  alertRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  alertText: {
    fontSize: 14,
    color: "#92400e",
    fontWeight: "500",
  },
  reportActions: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 16,
    borderTopWidth: 1,
    borderTopColor: "#f3f4f6",
  },
  deleteButton: {
    padding: 8,
    borderRadius: 8,
    backgroundColor: "#fef2f2",
  },
  emptyState: {
    alignItems: "center",
    padding: 48,
    marginTop: 64,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: "600",
    color: "#374151",
    marginTop: 16,
    marginBottom: 8,
  },
  emptySubtitle: {
    fontSize: 16,
    color: "#6b7280",
    textAlign: "center",
    lineHeight: 22,
  },
});
