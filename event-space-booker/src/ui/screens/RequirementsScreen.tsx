import React, { useState, useEffect, useCallback } from "react";
import {
  View,
  StyleSheet,
  ScrollView,
  Alert,
  Modal,
  Pressable,
  Text,
  TouchableOpacity,
} from "react-native";
import { DateTime } from "luxon";
import { AvailabilityWindow, Participant } from "../../domain/models";
import { createId } from "../../utils/id";
import DateTimePicker from "@react-native-community/datetimepicker";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  Easing,
  runOnJS,
} from "react-native-reanimated";
import { Button } from "../components/Button";
import { ScreenHeader, SectionTitle } from "../components/Typography";
import { Chip } from "../components/Form";
import { ErrorMessage, LoadingState } from "../components/Feedback";
import { ListItem } from "../components/ListItem";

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
  const [selectedParticipant, setSelectedParticipant] = useState<Participant | null>(null);
  const [availability, setAvailability] = useState<AvailabilityWindow[]>([]);
  const [loading, setLoading] = useState(false);
  const [showTimeModal, setShowTimeModal] = useState(false);
  const [error, setError] = useState("");
  const [modalError, setModalError] = useState("");
  const [selectedDate, setSelectedDate] = useState<DateTime>(DateTime.now());
  const [startTime, setStartTime] = useState<DateTime>(
    DateTime.now().set({ hour: 9, minute: 0, second: 0, millisecond: 0 }),
  );
  const [endTime, setEndTime] = useState<DateTime>(
    DateTime.now().set({ hour: 17, minute: 0, second: 0, millisecond: 0 }),
  );
  const [activePicker, setActivePicker] = useState<"date" | "start" | "end" | null>(null);

  const modalY = useSharedValue(600);

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      const [loadedParticipants, loadedAvailability] = await Promise.all([
        onLoadParticipants(coordinationId),
        onLoadAvailability(coordinationId),
      ]);
      setParticipants(loadedParticipants);
      setAvailability(loadedAvailability);
      if (loadedParticipants.length > 0 && !selectedParticipant) {
        setSelectedParticipant(loadedParticipants[0]);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load data");
    } finally {
      setLoading(false);
    }
  }, [coordinationId, onLoadParticipants, onLoadAvailability, selectedParticipant]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    modalY.value = withTiming(showTimeModal ? 0 : 600, {
      duration: 300,
      easing: Easing.out(Easing.ease),
    });
  }, [showTimeModal, modalY]);

  const handleOpenModal = () => {
    setSelectedDate(DateTime.now());
    setStartTime(DateTime.now().set({ hour: 9, minute: 0, second: 0, millisecond: 0 }));
    setEndTime(DateTime.now().set({ hour: 17, minute: 0, second: 0, millisecond: 0 }));
    setModalError("");
    setActivePicker(null);
    setShowTimeModal(true);
  };

  const handleCloseModal = () => {
    modalY.value = withTiming(600, { duration: 250 }, () => {
      runOnJS(setShowTimeModal)(false);
      runOnJS(setModalError)("");
    });
  };

  const handleAddTimeWindow = async () => {
    if (!selectedParticipant) return;

    try {
      setModalError("");
      
      const startLocal = DateTime.fromObject({
        year: selectedDate.year,
        month: selectedDate.month,
        day: selectedDate.day,
        hour: startTime.hour,
        minute: startTime.minute,
        second: 0,
        millisecond: 0,
      }, { zone: selectedParticipant.timezone });

      const endLocal = DateTime.fromObject({
        year: selectedDate.year,
        month: selectedDate.month,
        day: selectedDate.day,
        hour: endTime.hour,
        minute: endTime.minute,
        second: 0,
        millisecond: 0,
      }, { zone: selectedParticipant.timezone });

      if (endLocal <= startLocal) throw new Error("End time must be after start time");

      const startUtc = startLocal.toUTC().toISO();
      const endUtc = endLocal.toUTC().toISO();

      if (!startUtc || !endUtc) throw new Error("Invalid time format");

      const window: AvailabilityWindow = {
        id: createId("avail"),
        participantId: selectedParticipant.id,
        startUtc,
        endUtc,
      };

      await onSaveAvailability(window);
      setAvailability(prev => [...prev, window]);
      handleCloseModal();
    } catch (err) {
      setModalError(err instanceof Error ? err.message : "Failed to add availability");
    }
  };

  const handleDeleteAvailability = (windowId: string) => {
    Alert.alert("Delete", "Remove this availability window?", [
      { text: "Cancel" },
      {
        text: "Delete",
        onPress: async () => {
          try {
            await onDeleteAvailability(windowId);
            setAvailability(prev => prev.filter(w => w.id !== windowId));
          } catch (err) {
            setError(err instanceof Error ? err.message : "Failed to delete availability");
          }
        },
        style: "destructive",
      },
    ]);
  };

  const modalAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: modalY.value }],
  }));

  if (loading && participants.length === 0) {
    return <LoadingState message="Loading availability..." />;
  }

  const participantAvailability = selectedParticipant
    ? availability.filter(w => w.participantId === selectedParticipant.id)
    : [];

  const participantIdsWithAvailability = new Set(availability.map(w => w.participantId));
  const canContinue = participants.length > 0 && participants.every(p => participantIdsWithAvailability.has(p.id));

  return (
    <ScrollView style={styles.container}>
      <View style={styles.content}>
        <ScreenHeader title="Availability" subtitle="Add time windows per participant" />

        {error ? <ErrorMessage message={error} /> : null}

        <View style={styles.section}>
          <SectionTitle title="Select Participant" />
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.participantScroll}>
            {participants.map(p => (
              <Chip
                key={p.id}
                label={p.name}
                selected={selectedParticipant?.id === p.id}
                onPress={() => setSelectedParticipant(p)}
              />
            ))}
          </ScrollView>
        </View>

        <View style={styles.section}>
          <View style={styles.sectionHeaderRow}>
            <SectionTitle title={`${selectedParticipant?.name}'s Availability`} style={{ marginBottom: 0 }} />
            {selectedParticipant && (
              <View style={styles.timezoneBadge}>
                <Text style={styles.timezoneBadgeText}>{selectedParticipant.timezone}</Text>
              </View>
            )}
          </View>

          {participantAvailability.length === 0 ? (
            <ErrorMessage message="No availability added yet" style={styles.emptyError} />
          ) : (
            participantAvailability.map(item => {
              const start = DateTime.fromISO(item.startUtc).setZone(selectedParticipant?.timezone);
              const end = DateTime.fromISO(item.endUtc).setZone(selectedParticipant?.timezone);
              return (
                <ListItem
                  key={item.id}
                  title={start.toLocaleString(DateTime.DATE_MED)}
                  subtitle={`${start.toLocaleString(DateTime.TIME_SIMPLE)} - ${end.toLocaleString(DateTime.TIME_SIMPLE)}`}
                  onDelete={() => handleDeleteAvailability(item.id)}
                />
              );
            })
          )}
        </View>

        <Button
          title="+ Add Time Window"
          variant="secondary"
          onPress={handleOpenModal}
          disabled={!selectedParticipant}
          style={styles.addButton}
        />

        <Button title="Continue to AI Agent" onPress={onNavigateToAgent} disabled={!canContinue} />
      </View>

      <Modal visible={showTimeModal} transparent animationType="fade">
        <Pressable style={styles.modalContainer} onPress={handleCloseModal}>
          <Pressable style={{ width: "100%" }}>
            <Animated.View style={[styles.modalContent, modalAnimatedStyle]}>
              <SectionTitle title="Add Availability Window" />
              {modalError ? <ErrorMessage message={modalError} /> : null}

              <View style={styles.timeInputGroup}>
                <Text style={styles.inputLabel}>Date</Text>
                <TouchableOpacity
                  style={[styles.pickerButton, activePicker === "date" && styles.pickerButtonActive]}
                  onPress={() => setActivePicker(activePicker === "date" ? null : "date")}
                >
                  <Text style={styles.pickerButtonText}>{selectedDate.toLocaleString(DateTime.DATE_MED)}</Text>
                </TouchableOpacity>
                <InlinePicker visible={activePicker === "date"}>
                  <DateTimePicker
                    value={selectedDate.toJSDate()}
                    mode="date"
                    display="spinner"
                    themeVariant="dark"
                    minimumDate={new Date()}
                    onChange={(_, date) => date && setSelectedDate(DateTime.fromJSDate(date))}
                  />
                </InlinePicker>
              </View>

              <View style={styles.timeInputGroup}>
                <Text style={styles.inputLabel}>Start Time</Text>
                <TouchableOpacity
                  style={[styles.pickerButton, activePicker === "start" && styles.pickerButtonActive]}
                  onPress={() => setActivePicker(activePicker === "start" ? null : "start")}
                >
                  <Text style={styles.pickerButtonText}>{startTime.toLocaleString(DateTime.TIME_SIMPLE)}</Text>
                </TouchableOpacity>
                <InlinePicker visible={activePicker === "start"}>
                  <DateTimePicker
                    value={startTime.toJSDate()}
                    mode="time"
                    is24Hour
                    display="spinner"
                    themeVariant="dark"
                    onChange={(_, date) => date && setStartTime(DateTime.fromJSDate(date))}
                  />
                </InlinePicker>
              </View>

              <View style={styles.timeInputGroup}>
                <Text style={styles.inputLabel}>End Time</Text>
                <TouchableOpacity
                  style={[styles.pickerButton, activePicker === "end" && styles.pickerButtonActive]}
                  onPress={() => setActivePicker(activePicker === "end" ? null : "end")}
                >
                  <Text style={styles.pickerButtonText}>{endTime.toLocaleString(DateTime.TIME_SIMPLE)}</Text>
                </TouchableOpacity>
                <InlinePicker visible={activePicker === "end"}>
                  <DateTimePicker
                    value={endTime.toJSDate()}
                    mode="time"
                    is24Hour
                    display="spinner"
                    themeVariant="dark"
                    onChange={(_, date) => date && setEndTime(DateTime.fromJSDate(date))}
                  />
                </InlinePicker>
              </View>

              <View style={styles.modalButtonGroup}>
                <Button title="Add" onPress={handleAddTimeWindow} style={{ flex: 1 }} />
                <Button title="Cancel" onPress={handleCloseModal} variant="action" style={{ flex: 1 }} />
              </View>
            </Animated.View>
          </Pressable>
        </Pressable>
      </Modal>
    </ScrollView>
  );
};

const PICKER_HEIGHT = 216;

const InlinePicker = ({ visible, children }: { visible: boolean; children: React.ReactNode }) => {
  const height = useSharedValue(0);
  const opacity = useSharedValue(0);
  
  useEffect(() => {
    height.value = withTiming(visible ? PICKER_HEIGHT : 0);
    opacity.value = withTiming(visible ? 1 : 0);
  }, [visible, height, opacity]);

  const style = useAnimatedStyle(() => ({
    height: height.value,
    opacity: opacity.value,
    overflow: "hidden",
  }));

  return <Animated.View style={style}>{children}</Animated.View>;
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#0b0f14" },
  content: { padding: 20 },
  section: { marginBottom: 24 },
  emptyError: { backgroundColor: "transparent", borderWidth: 0 },
  participantScroll: { marginHorizontal: -20, paddingHorizontal: 20 },
  sectionHeaderRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  timezoneBadge: {
    backgroundColor: "#1f2937",
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
  },
  timezoneBadgeText: { fontSize: 10, color: "#94a3b8", fontWeight: "500" },
  addButton: { marginBottom: 12 },
  modalContainer: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    justifyContent: "flex-end",
  },
  modalContent: {
    backgroundColor: "#0f172a",
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 20,
    paddingBottom: 40,
  },
  timeInputGroup: { marginBottom: 16 },
  inputLabel: {
    fontSize: 14,
    fontWeight: "600",
    marginBottom: 8,
    color: "#cbd5f5",
  },
  pickerButton: {
    backgroundColor: "#0b1220",
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#1f2937",
    padding: 12,
  },
  pickerButtonText: { fontSize: 14, color: "#e5e7eb" },
  pickerButtonActive: { borderColor: "#2563eb", backgroundColor: "#0f1d38" },
  modalButtonGroup: { flexDirection: "row", gap: 12, marginTop: 20 },
});
