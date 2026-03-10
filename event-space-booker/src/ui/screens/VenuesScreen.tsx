import React, { useState, useEffect, useCallback } from "react";
import { View, StyleSheet, ScrollView, Alert, Text } from "react-native";
import { Participant } from "../../domain/models";
import { createId } from "../../utils/id";
import { Button } from "../components/Button";
import { ScreenHeader, SectionTitle } from "../components/Typography";
import { LabeledInput, Chip } from "../components/Form";
import { ErrorMessage, LoadingState } from "../components/Feedback";
import { ListItem } from "../components/ListItem";

const COMMON_TIMEZONES = [
  "UTC",
  "America/New_York",
  "America/Chicago",
  "America/Denver",
  "America/Los_Angeles",
  "Europe/London",
  "Europe/Paris",
  "Asia/Tokyo",
  "Asia/Dubai",
  "Australia/Sydney",
];

const MOCK_CONTACTS = [
  { name: "Alice", timezone: "America/New_York" },
  { name: "Bob", timezone: "Europe/London" },
  { name: "Charlie", timezone: "Asia/Tokyo" },
  { name: "David", timezone: "America/Chicago" },
  { name: "Eve", timezone: "Asia/Dubai" },
];

interface ParticipantsScreenProps {
  coordinationId: string;
  onLoadParticipants: (coordinationId: string) => Promise<Participant[]>;
  onAddParticipant: (participant: Participant) => Promise<void>;
  onRemoveParticipant: (participantId: string) => Promise<void>;
  onNavigateToAvailability: () => void;
}

export const ParticipantsScreen: React.FC<ParticipantsScreenProps> = ({
  coordinationId,
  onLoadParticipants,
  onAddParticipant,
  onRemoveParticipant,
  onNavigateToAvailability,
}) => {
  const [participants, setParticipants] = useState<Participant[]>([]);
  const [loading, setLoading] = useState(false);
  const [newName, setNewName] = useState("");
  const [newTimezone, setNewTimezone] = useState("UTC");
  const [error, setError] = useState("");

  const loadParticipants = useCallback(async () => {
    try {
      setLoading(true);
      const loaded = await onLoadParticipants(coordinationId);
      setParticipants(loaded);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load participants");
    } finally {
      setLoading(false);
    }
  }, [coordinationId, onLoadParticipants]);

  useEffect(() => {
    loadParticipants();
  }, [loadParticipants]);

  const addParticipant = async (name: string, timezone: string) => {
    if (participants.length >= 5) {
      setError("Maximum 5 participants allowed");
      return;
    }

    try {
      const participant: Participant = {
        id: createId("part"),
        coordinationId,
        name: name.trim(),
        timezone,
        isHost: participants.length === 0,
      };

      await onAddParticipant(participant);
      setParticipants(prev => [...prev, participant]);
      setError("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to add participant");
    }
  };

  const handleAddManual = async () => {
    if (!newName.trim()) {
      setError("Please enter a name");
      return;
    }
    await addParticipant(newName, newTimezone);
    setNewName("");
  };

  const handleAddMock = async (contact: typeof MOCK_CONTACTS[0]) => {
    if (participants.some(p => p.name === contact.name)) {
      setError(`${contact.name} is already added`);
      return;
    }
    await addParticipant(contact.name, contact.timezone);
  };

  const handleRemove = (id: string) => {
    Alert.alert("Remove", "Remove this participant?", [
      { text: "Cancel" },
      {
        text: "Remove",
        onPress: async () => {
          try {
            await onRemoveParticipant(id);
            setParticipants(prev => prev.filter(p => p.id !== id));
          } catch (err) {
            setError(err instanceof Error ? err.message : "Failed to remove participant");
          }
        },
        style: "destructive",
      },
    ]);
  };

  if (loading && participants.length === 0) {
    return <LoadingState message="Loading participants..." />;
  }

  const canContinue = participants.length >= 2 && participants.length <= 5;

  return (
    <ScrollView style={styles.container}>
      <View style={styles.content}>
        <ScreenHeader title="Participants" subtitle="Guide 2–5 participants to find the best time" />

        {error ? <ErrorMessage message={error} /> : null}

        <View style={styles.section}>
          <SectionTitle title="Add Quick Contacts" />
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.mockScroll}>
            {MOCK_CONTACTS.map(contact => {
              const isAdded = participants.some(p => p.name === contact.name);
              // Format timezone string to be more compact for the chip
              const tzShort = contact.timezone.split("/").pop()?.replace("_", " ") || contact.timezone;
              return (
                <Chip
                  key={contact.name}
                  label={`${contact.name} (${tzShort})`}
                  selected={isAdded}
                  onPress={() => handleAddMock(contact)}
                />
              );
            })}
          </ScrollView>
        </View>

        <View style={styles.section}>
          <SectionTitle title="Add Custom Participant" />
          <LabeledInput
            label="Name"
            value={newName}
            onChangeText={setNewName}
            placeholder="e.g. Alice"
          />

          <Text style={styles.label}>Timezone</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.timezoneScroll}>
            {COMMON_TIMEZONES.map(tz => (
              <Chip
                key={tz}
                label={tz}
                selected={newTimezone === tz}
                onPress={() => setNewTimezone(tz)}
              />
            ))}
          </ScrollView>

          <Button title="Add Custom" onPress={handleAddManual} variant="secondary" style={styles.customAddButton} />
        </View>

        <View style={styles.section}>
          <SectionTitle title={`Participant List (${participants.length}/5)`} />
          {participants.length === 0 ? (
            <Text style={styles.emptyText}>No participants added yet. (Min 2 required)</Text>
          ) : (
            participants.map(p => (
              <ListItem
                key={p.id}
                title={p.name}
                subtitle={`${p.timezone}${p.isHost ? " (Host)" : ""}`}
                onDelete={p.isHost ? undefined : () => handleRemove(p.id)}
                style={p.isHost ? styles.customParticipant : undefined}
              />
            ))
          )}
          {participants.length === 1 && (
            <Text style={styles.hintText}>Add at least one more participant to continue.</Text>
          )}
        </View>

        <Button
          title="Continue to Availability"
          onPress={onNavigateToAvailability}
          disabled={!canContinue}
        />
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#0b0f14" },
  content: { padding: 20 },
  section: { marginBottom: 24 },
  label: { fontSize: 14, fontWeight: "600", marginBottom: 8, color: "#cbd5f5" },
  emptyText: { color: "#94a3b8", fontStyle: "italic", marginTop: 8 },
  hintText: { color: "#22c55e", fontSize: 12, marginTop: 8, fontWeight: "500" },
  customParticipant: { paddingTop: 8 },
  timezoneScroll: {
    marginHorizontal: -16,
    paddingHorizontal: 16,
    marginBottom: 16,
  },
  mockScroll: {
    marginHorizontal: -16,
    paddingHorizontal: 16,
    marginBottom: 8,
  },
  customAddButton: { marginBottom: 12 },
});
