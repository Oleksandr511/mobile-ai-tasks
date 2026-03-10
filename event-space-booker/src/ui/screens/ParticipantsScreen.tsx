import React, { useState, useEffect, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  FlatList,
  Alert,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Participant } from "../../domain/models";
import { createId } from "../../utils/id";
import { Button } from "../components/Button";
import { ScreenHeader, SectionTitle } from "../components/Typography";
import { LabeledInput } from "../components/Form";
import { ErrorMessage } from "../components/Feedback";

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
  const [newParticipantName, setNewParticipantName] = useState("");
  const [newParticipantEmail, setNewParticipantEmail] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadParticipants = useCallback(async () => {
    try {
      const loadedParticipants = await onLoadParticipants(coordinationId);
      setParticipants(loadedParticipants);
    } catch {
      setError("Failed to load participants");
    }
  }, [coordinationId, onLoadParticipants]);

  useEffect(() => {
    loadParticipants();
  }, [coordinationId, loadParticipants]);

  const handleAddParticipant = async () => {
    if (!newParticipantName.trim()) {
      setError("Please enter participant name");
      return;
    }

    if (!newParticipantEmail.trim() || !isValidEmail(newParticipantEmail)) {
      setError("Please enter a valid email address");
      return;
    }

    // Check for duplicate emails
    if (
      participants.some(
        (p) => p.email.toLowerCase() === newParticipantEmail.toLowerCase(),
      )
    ) {
      setError("Participant with this email already added");
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const newParticipant: Participant = {
        id: createId(),
        coordinationId,
        name: newParticipantName.trim(),
        email: newParticipantEmail.trim().toLowerCase(),
        createdAt: new Date().toISOString(),
      };

      await onAddParticipant(newParticipant);
      setNewParticipantName("");
      setNewParticipantEmail("");
      await loadParticipants();
    } catch {
      setError("Failed to add participant");
    } finally {
      setIsLoading(false);
    }
  };

  const handleRemoveParticipant = (participant: Participant) => {
    Alert.alert(
      "Remove Participant",
      `Remove ${participant.name} from this meeting?`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Remove",
          style: "destructive",
          onPress: async () => {
            try {
              await onRemoveParticipant(participant.id);
              await loadParticipants();
            } catch {
              setError("Failed to remove participant");
            }
          },
        },
      ],
    );
  };

  const isValidEmail = (email: string) => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  };

  const canProceed = participants.length >= 2 && participants.length <= 5;

  const renderParticipant = ({ item }: { item: Participant }) => (
    <View style={styles.participantCard}>
      <View style={styles.participantInfo}>
        <Ionicons name="person-circle-outline" size={24} color="#6b7280" />
        <View style={styles.participantDetails}>
          <Text style={styles.participantName}>{item.name}</Text>
          <Text style={styles.participantEmail}>{item.email}</Text>
        </View>
      </View>
      <TouchableOpacity
        style={styles.removeButton}
        onPress={() => handleRemoveParticipant(item)}
      >
        <Ionicons name="close-circle" size={24} color="#ef4444" />
      </TouchableOpacity>
    </View>
  );

  return (
    <ScrollView style={styles.container}>
      <View style={styles.content}>
        <ScreenHeader title="Add Participants" />
        <Text style={styles.subtitle}>
          Add 2-5 people to coordinate meeting time
        </Text>

        <View style={styles.addSection}>
          <SectionTitle title="Add New Participant" />

          <LabeledInput
            label="Name"
            value={newParticipantName}
            onChangeText={setNewParticipantName}
            placeholder="John Doe"
          />

          <LabeledInput
            label="Email"
            value={newParticipantEmail}
            onChangeText={setNewParticipantEmail}
            placeholder="john@example.com"
            keyboardType="email-address"
            autoCapitalize="none"
          />

          <Button
            title="Add Participant"
            onPress={handleAddParticipant}
            loading={isLoading}
            disabled={isLoading}
            style={styles.addButton}
          />
        </View>

        {error && <ErrorMessage message={error} />}

        <View style={styles.participantsSection}>
          <SectionTitle title={`Participants (${participants.length}/5)`} />

          {participants.length === 0 ? (
            <View style={styles.emptyState}>
              <Ionicons name="people-outline" size={48} color="#9ca3af" />
              <Text style={styles.emptyText}>No participants added yet</Text>
            </View>
          ) : (
            <FlatList
              data={participants}
              renderItem={renderParticipant}
              keyExtractor={(item) => item.id}
              scrollEnabled={false}
              style={styles.participantsList}
            />
          )}
        </View>

        <View style={styles.bottomSection}>
          {!canProceed && (
            <Text style={styles.requirement}>
              {participants.length < 2
                ? "Add at least 2 participants to continue"
                : "Maximum 5 participants allowed"}
            </Text>
          )}

          <Button
            title="Collect Availability"
            onPress={onNavigateToAvailability}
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
  addButton: {
    marginTop: 16,
  },
  participantsSection: {
    marginBottom: 24,
  },
  participantsList: {
    marginTop: 12,
  },
  participantCard: {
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
  participantInfo: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
  },
  participantDetails: {
    marginLeft: 12,
    flex: 1,
  },
  participantName: {
    fontSize: 16,
    fontWeight: "600",
    color: "#1f2937",
  },
  participantEmail: {
    fontSize: 14,
    color: "#6b7280",
    marginTop: 2,
  },
  removeButton: {
    padding: 4,
  },
  emptyState: {
    alignItems: "center",
    padding: 24,
    marginTop: 12,
  },
  emptyText: {
    fontSize: 16,
    color: "#9ca3af",
    marginTop: 8,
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
    backgroundColor: "#10b981",
  },
  disabledButton: {
    backgroundColor: "#9ca3af",
  },
});
