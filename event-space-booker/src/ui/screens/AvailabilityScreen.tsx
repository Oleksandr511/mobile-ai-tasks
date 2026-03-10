import React, { useState, useEffect, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  FlatList,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { DateTime } from "luxon";
import { Participant, AvailabilityWindow } from "../../domain/models";
import { createId } from "../../utils/id";
import { Button } from "../components/Button";
import { ScreenHeader, SectionTitle } from "../components/Typography";
import { ErrorMessage } from "../components/Feedback";

interface AvailabilityScreenProps {
  coordinationId: string;
  onLoadParticipants: (coordinationId: string) => Promise<Participant[]>;
  onLoadAvailability: (coordinationId: string) => Promise<AvailabilityWindow[]>;
  onSaveAvailability: (window: AvailabilityWindow) => Promise<void>;
  onDeleteAvailability: (windowId: string) => Promise<void>;
  onNavigateToAgent: () => void;
}

export const AvailabilityScreen: React.FC<AvailabilityScreenProps> = ({
  coordinationId,
  onLoadParticipants,
  onLoadAvailability,
  onSaveAvailability,
  onDeleteAvailability,
  onNavigateToAgent,
}) => {
  const [participants, setParticipants] = useState<Participant[]>([]);
  const [availabilityWindows, setAvailabilityWindows] = useState<
    AvailabilityWindow[]
  >([]);
  const [selectedParticipant, setSelectedParticipant] =
    useState<Participant | null>(null);
  const [selectedDate, setSelectedDate] = useState<string>("");
  const [selectedStartTime, setSelectedStartTime] = useState<string>("09:00");
  const [selectedEndTime, setSelectedEndTime] = useState<string>("17:00");
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const loadData = useCallback(async () => {
    try {
      const [loadedParticipants, loadedAvailability] = await Promise.all([
        onLoadParticipants(coordinationId),
        onLoadAvailability(coordinationId),
      ]);
      setParticipants(loadedParticipants);
      setAvailabilityWindows(loadedAvailability);
    } catch {
      setError("Failed to load data");
    }
  }, [coordinationId, onLoadParticipants, onLoadAvailability]);

  useEffect(() => {
    loadData();
  }, [coordinationId, loadData]);

  useEffect(() => {
    // Auto-select first participant if none selected
    if (participants.length > 0 && !selectedParticipant) {
      setSelectedParticipant(participants[0]);
    }
  }, [participants, selectedParticipant]);

  // Generate next 7 days for date selection
  const getDateOptions = () => {
    const dates = [];
    for (let i = 0; i < 7; i++) {
      const date = DateTime.now().plus({ days: i });
      dates.push({
        value: date.toISODate(),
        label: date.toFormat("EEE, MMM d"),
        isToday: i === 0,
      });
    }
    return dates;
  };

  // Generate time options in 30-minute intervals
  const getTimeOptions = () => {
    const times = [];
    for (let hour = 8; hour < 20; hour++) {
      for (let minute = 0; minute < 60; minute += 30) {
        const time = `${hour.toString().padStart(2, "0")}:${minute.toString().padStart(2, "0")}`;
        times.push(time);
      }
    }
    return times;
  };

  const handleAddAvailability = async () => {
    if (!selectedParticipant) {
      setError("Please select a participant");
      return;
    }

    if (!selectedDate) {
      setError("Please select a date");
      return;
    }

    if (selectedStartTime >= selectedEndTime) {
      setError("End time must be after start time");
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const startDateTime = DateTime.fromISO(
        `${selectedDate}T${selectedStartTime}:00`,
      );
      const endDateTime = DateTime.fromISO(
        `${selectedDate}T${selectedEndTime}:00`,
      );

      const newWindow: AvailabilityWindow = {
        id: createId(),
        coordinationId,
        participantId: selectedParticipant.id,
        startUtc: startDateTime.toISO()!,
        endUtc: endDateTime.toISO()!,
        createdAt: new Date().toISOString(),
      };

      await onSaveAvailability(newWindow);
      await loadData();

      // Reset form
      setSelectedDate("");
      setSelectedStartTime("09:00");
      setSelectedEndTime("17:00");
    } catch {
      setError("Failed to add availability");
    } finally {
      setIsLoading(false);
    }
  };

  const handleDeleteAvailability = async (windowId: string) => {
    try {
      await onDeleteAvailability(windowId);
      await loadData();
    } catch {
      setError("Failed to delete availability");
    }
  };

  const getParticipantAvailability = (participantId: string) => {
    return availabilityWindows.filter((w) => w.participantId === participantId);
  };

  const getParticipantName = (participantId: string) => {
    return participants.find((p) => p.id === participantId)?.name || "Unknown";
  };

  const canProceed = participants.every(
    (p) => getParticipantAvailability(p.id).length > 0,
  );

  const renderAvailabilityWindow = ({ item }: { item: AvailabilityWindow }) => {
    const start = DateTime.fromISO(item.startUtc);
    const end = DateTime.fromISO(item.endUtc);

    return (
      <View style={styles.availabilityCard}>
        <View style={styles.availabilityInfo}>
          <Text style={styles.availabilityDate}>
            {start.toFormat("EEE, MMM d")}
          </Text>
          <Text style={styles.availabilityTime}>
            {start.toFormat("h:mm a")} - {end.toFormat("h:mm a")}
          </Text>
          <Text style={styles.availabilityParticipant}>
            {getParticipantName(item.participantId)}
          </Text>
        </View>
        <TouchableOpacity
          style={styles.deleteButton}
          onPress={() => handleDeleteAvailability(item.id)}
        >
          <Ionicons name="trash-outline" size={20} color="#ef4444" />
        </TouchableOpacity>
      </View>
    );
  };

  return (
    <ScrollView style={styles.container}>
      <View style={styles.content}>
        <ScreenHeader title="Collect Availability" />
        <Text style={styles.subtitle}>
          Each participant needs to submit their available time windows
        </Text>

        <View style={styles.addSection}>
          <SectionTitle title="Add Availability Window" />

          {/* Participant Selection */}
          <View style={styles.participantSection}>
            <Text style={styles.label}>For Participant</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              <View style={styles.participantChips}>
                {participants.map((participant) => (
                  <TouchableOpacity
                    key={participant.id}
                    style={[
                      styles.participantChip,
                      selectedParticipant?.id === participant.id &&
                        styles.selectedChip,
                    ]}
                    onPress={() => setSelectedParticipant(participant)}
                  >
                    <Text
                      style={[
                        styles.chipText,
                        selectedParticipant?.id === participant.id &&
                          styles.selectedChipText,
                      ]}
                    >
                      {participant.name}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </ScrollView>
          </View>

          {/* Date Selection */}
          <View style={styles.dateSection}>
            <Text style={styles.label}>Date</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              <View style={styles.dateChips}>
                {getDateOptions().map((date) => (
                  <TouchableOpacity
                    key={date.value}
                    style={[
                      styles.dateChip,
                      selectedDate === date.value && styles.selectedChip,
                      date.isToday && styles.todayChip,
                    ]}
                    onPress={() => setSelectedDate(date.value)}
                  >
                    <Text
                      style={[
                        styles.chipText,
                        selectedDate === date.value && styles.selectedChipText,
                        date.isToday && styles.todayText,
                      ]}
                    >
                      {date.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </ScrollView>
          </View>

          {/* Time Selection */}
          <View style={styles.timeSection}>
            <View style={styles.timeRow}>
              <View style={styles.timeColumn}>
                <Text style={styles.label}>Start Time</Text>
                <ScrollView
                  style={styles.timeScroll}
                  showsVerticalScrollIndicator={false}
                >
                  {getTimeOptions().map((time) => (
                    <TouchableOpacity
                      key={time}
                      style={[
                        styles.timeChip,
                        selectedStartTime === time && styles.selectedChip,
                      ]}
                      onPress={() => setSelectedStartTime(time)}
                    >
                      <Text
                        style={[
                          styles.chipText,
                          selectedStartTime === time && styles.selectedChipText,
                        ]}
                      >
                        {time}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </View>

              <View style={styles.timeColumn}>
                <Text style={styles.label}>End Time</Text>
                <ScrollView
                  style={styles.timeScroll}
                  showsVerticalScrollIndicator={false}
                >
                  {getTimeOptions().map((time) => (
                    <TouchableOpacity
                      key={time}
                      style={[
                        styles.timeChip,
                        selectedEndTime === time && styles.selectedChip,
                      ]}
                      onPress={() => setSelectedEndTime(time)}
                    >
                      <Text
                        style={[
                          styles.chipText,
                          selectedEndTime === time && styles.selectedChipText,
                        ]}
                      >
                        {time}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </View>
            </View>
          </View>

          <Button
            title="Add Availability Window"
            onPress={handleAddAvailability}
            loading={isLoading}
            disabled={isLoading || !selectedDate}
            style={styles.addButton}
          />
        </View>

        {error && <ErrorMessage message={error} />}

        <View style={styles.availabilitySection}>
          <SectionTitle
            title={`Submitted Availability (${availabilityWindows.length})`}
          />

          {availabilityWindows.length === 0 ? (
            <View style={styles.emptyState}>
              <Ionicons name="calendar-outline" size={48} color="#9ca3af" />
              <Text style={styles.emptyText}>
                No availability submitted yet
              </Text>
            </View>
          ) : (
            <FlatList
              data={availabilityWindows.sort((a, b) =>
                a.startUtc.localeCompare(b.startUtc),
              )}
              renderItem={renderAvailabilityWindow}
              keyExtractor={(item) => item.id}
              scrollEnabled={false}
              style={styles.availabilityList}
            />
          )}
        </View>

        <View style={styles.participantStatus}>
          <SectionTitle title="Participant Status" />
          {participants.map((participant) => {
            const windowCount = getParticipantAvailability(
              participant.id,
            ).length;
            return (
              <View key={participant.id} style={styles.statusRow}>
                <Text style={styles.statusName}>{participant.name}</Text>
                <View style={styles.statusBadge}>
                  <Ionicons
                    name={windowCount > 0 ? "checkmark-circle" : "time-outline"}
                    size={16}
                    color={windowCount > 0 ? "#10b981" : "#f59e0b"}
                  />
                  <Text
                    style={[
                      styles.statusText,
                      { color: windowCount > 0 ? "#10b981" : "#f59e0b" },
                    ]}
                  >
                    {windowCount > 0 ? `${windowCount} windows` : "Pending"}
                  </Text>
                </View>
              </View>
            );
          })}
        </View>

        <View style={styles.bottomSection}>
          {!canProceed && (
            <Text style={styles.requirement}>
              All participants need to submit availability to continue
            </Text>
          )}

          <Button
            title="Get AI Suggestions"
            onPress={onNavigateToAgent}
            disabled={!canProceed}
            style={
              canProceed
                ? styles.proceedButton
                : ([styles.proceedButton, styles.disabledButton] as any)
            }
          />
        </View>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f8fafc",
  },
  content: {
    padding: 16,
  },
  subtitle: {
    fontSize: 16,
    color: "#6b7280",
    marginBottom: 24,
    textAlign: "center",
  },
  addSection: {
    backgroundColor: "white",
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  label: {
    fontSize: 14,
    fontWeight: "600",
    color: "#374151",
    marginBottom: 8,
  },
  participantSection: {
    marginBottom: 16,
  },
  participantChips: {
    flexDirection: "row",
    gap: 8,
    paddingRight: 16,
  },
  participantChip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: "#f3f4f6",
    borderWidth: 1,
    borderColor: "#d1d5db",
  },
  dateSection: {
    marginBottom: 16,
  },
  dateChips: {
    flexDirection: "row",
    gap: 8,
    paddingRight: 16,
  },
  dateChip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: "#f3f4f6",
    borderWidth: 1,
    borderColor: "#d1d5db",
    minWidth: 80,
    alignItems: "center",
  },
  todayChip: {
    backgroundColor: "#fef3c7",
    borderColor: "#f59e0b",
  },
  selectedChip: {
    backgroundColor: "#3b82f6",
    borderColor: "#3b82f6",
  },
  chipText: {
    fontSize: 14,
    color: "#374151",
  },
  selectedChipText: {
    color: "white",
  },
  todayText: {
    color: "#f59e0b",
    fontWeight: "600",
  },
  timeSection: {
    marginBottom: 16,
  },
  timeRow: {
    flexDirection: "row",
    gap: 16,
  },
  timeColumn: {
    flex: 1,
  },
  timeScroll: {
    maxHeight: 120,
  },
  timeChip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: "#f3f4f6",
    borderWidth: 1,
    borderColor: "#d1d5db",
    marginBottom: 4,
    alignItems: "center",
  },
  addButton: {
    marginTop: 16,
  },
  availabilitySection: {
    marginBottom: 16,
  },
  availabilityList: {
    marginTop: 8,
  },
  availabilityCard: {
    backgroundColor: "white",
    borderRadius: 8,
    padding: 12,
    marginBottom: 8,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  availabilityInfo: {
    flex: 1,
  },
  availabilityDate: {
    fontSize: 16,
    fontWeight: "600",
    color: "#1f2937",
  },
  availabilityTime: {
    fontSize: 14,
    color: "#6b7280",
    marginTop: 2,
  },
  availabilityParticipant: {
    fontSize: 12,
    color: "#9ca3af",
    marginTop: 4,
  },
  deleteButton: {
    padding: 8,
  },
  emptyState: {
    alignItems: "center",
    padding: 24,
    marginTop: 8,
  },
  emptyText: {
    fontSize: 16,
    color: "#9ca3af",
    marginTop: 8,
  },
  participantStatus: {
    backgroundColor: "white",
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
  },
  statusRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: "#f3f4f6",
  },
  statusName: {
    fontSize: 16,
    fontWeight: "500",
    color: "#1f2937",
  },
  statusBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  statusText: {
    fontSize: 14,
    fontWeight: "500",
  },
  bottomSection: {
    marginTop: 24,
  },
  requirement: {
    fontSize: 14,
    color: "#f59e0b",
    textAlign: "center",
    marginBottom: 16,
  },
  proceedButton: {
    backgroundColor: "#8b5cf6",
  },
  disabledButton: {
    backgroundColor: "#9ca3af",
  },
});
