import React, { useState } from "react";
import { View, StyleSheet, ScrollView } from "react-native";
import { Coordination } from "../../domain/models";
import { createId } from "../../utils/id";
import { Button } from "../components/Button";
import { ScreenHeader, SectionTitle } from "../components/Typography";
import { LabeledInput, Chip } from "../components/Form";
import { ErrorMessage } from "../components/Feedback";

interface CreateCoordinationScreenProps {
  onCreateCoordination: (coordination: Coordination) => Promise<void>;
  initialCoordination?: Coordination | null;
}

export const CreateCoordinationScreen: React.FC<
  CreateCoordinationScreenProps
> = ({ onCreateCoordination, initialCoordination }) => {
  const [title, setTitle] = useState(initialCoordination?.title || "");
  const [duration, setDuration] = useState(
    initialCoordination?.duration?.toString() || "60",
  );
  const [timezone, setTimezone] = useState(
    initialCoordination?.timezone || "America/New_York",
  );
  const [error, setError] = useState<string | null>(null);
  const [isCreating, setIsCreating] = useState(false);

  // Duration options matching the test requirements
  const durationOptions = [
    { label: "15 min", value: "15" },
    { label: "30 min", value: "30" },
    { label: "60 min", value: "60" },
  ];

  // Common timezone options
  const timezoneOptions = [
    "America/New_York",
    "America/Chicago",
    "America/Denver",
    "America/Los_Angeles",
    "Europe/London",
    "Europe/Paris",
    "Asia/Tokyo",
    "Australia/Sydney",
  ];

  const handleSubmit = async () => {
    setError(null);

    if (!title.trim()) {
      setError("Please enter a meeting title");
      return;
    }

    if (!duration || parseInt(duration) < 15) {
      setError("Please select a valid duration");
      return;
    }

    setIsCreating(true);

    try {
      const coordination: Coordination = {
        id: initialCoordination?.id || createId(),
        title: title.trim(),
        duration: parseInt(duration),
        timezone,
        status: "draft",
        createdAt: initialCoordination?.createdAt || new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      await onCreateCoordination(coordination);
    } catch {
      setError("Failed to create coordination. Please try again.");
    } finally {
      setIsCreating(false);
    }
  };

  return (
    <ScrollView style={styles.container}>
      <View style={styles.content}>
        <ScreenHeader title="Create Meeting Coordination" />

        <View style={styles.section}>
          <SectionTitle title="Meeting Details" />

          <LabeledInput
            label="Meeting Title"
            value={title}
            onChangeText={setTitle}
            placeholder="e.g., Team Standup, Client Review"
          />

          <View style={styles.fieldGroup}>
            <SectionTitle title="Duration" />
            <View style={styles.chipContainer}>
              {durationOptions.map((option) => (
                <Chip
                  key={option.value}
                  label={option.label}
                  selected={duration === option.value}
                  onPress={() => setDuration(option.value)}
                />
              ))}
            </View>
          </View>

          <View style={styles.fieldGroup}>
            <SectionTitle title="Timezone" />
            <View style={styles.timezoneContainer}>
              {timezoneOptions.map((tz) => (
                <Chip
                  key={tz}
                  label={tz}
                  selected={timezone === tz}
                  onPress={() => setTimezone(tz)}
                  style={styles.timezoneChip}
                />
              ))}
            </View>
          </View>
        </View>

        {error && <ErrorMessage message={error} />}

        <View style={styles.buttonContainer}>
          <Button
            title={
              initialCoordination
                ? "Update Coordination"
                : "Create Coordination"
            }
            onPress={handleSubmit}
            loading={isCreating}
            disabled={isCreating}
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
  section: {
    marginBottom: 24,
  },
  fieldGroup: {
    marginTop: 16,
  },
  chipContainer: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginTop: 8,
  },
  timezoneContainer: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginTop: 8,
  },
  timezoneChip: {
    minWidth: 120,
  },
  buttonContainer: {
    marginTop: 32,
    marginBottom: 16,
  },
});
