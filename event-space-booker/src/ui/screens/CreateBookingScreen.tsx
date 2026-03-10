import React, { useState } from "react";
import { View, StyleSheet, ScrollView } from "react-native";
import { EventBooking } from "../../domain/models";
import { createId } from "../../utils/id";
import { Button } from "../components/Button";
import { ScreenHeader, SectionTitle } from "../components/Typography";
import { LabeledInput, Chip } from "../components/Form";
import { ErrorMessage } from "../components/Feedback";

interface CreateBookingScreenProps {
  onCreateBooking: (booking: EventBooking) => Promise<void>;
  initialBooking?: EventBooking | null;
}

export const CreateBookingScreen: React.FC<CreateBookingScreenProps> = ({
  onCreateBooking,
  initialBooking,
}) => {
  const [eventName, setEventName] = useState(initialBooking?.eventName || "");
  const [duration, setDuration] = useState(
    initialBooking?.eventDuration?.toString() || "2",
  );
  const [guestCount, setGuestCount] = useState(
    initialBooking?.guestCount?.toString() || "25",
  );
  const [catering, setCatering] = useState(initialBooking?.catering ?? false);
  const [equipment, setEquipment] = useState<string[]>(
    initialBooking?.equipment || [],
  );
  const [timezone, setTimezone] = useState(
    initialBooking?.timezone || "America/New_York",
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const durations = [
    { label: "1 hour", value: "1" },
    { label: "2 hours", value: "2" },
    { label: "4 hours", value: "4" },
    { label: "6 hours", value: "6" },
    { label: "8 hours", value: "8" },
  ];

  const equipmentOptions = [
    "projector",
    "sound_system",
    "microphone",
    "stage",
    "lighting",
    "screen",
    "wifi",
  ];

  const commonTimezones = [
    "America/New_York",
    "America/Chicago",
    "America/Denver",
    "America/Los_Angeles",
    "Europe/London",
    "Europe/Paris",
    "Asia/Tokyo",
    "America/Toronto",
  ];

  const handleCreate = async () => {
    setError("");

    if (!eventName.trim()) {
      setError("Please enter an event name");
      return;
    }

    setLoading(true);
    try {
      const now = new Date().toISOString();
      const booking: EventBooking = {
        id: initialBooking?.id || createId("booking"),
        eventName: eventName.trim(),
        eventDuration: parseInt(duration, 10),
        guestCount: parseInt(guestCount, 10),
        catering,
        equipment,
        timezone,
        status: initialBooking?.status || "draft",
        createdAt: initialBooking?.createdAt || now,
        updatedAt: now,
      };

      await onCreateBooking(booking);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to create event booking",
      );
    } finally {
      setLoading(false);
    }
  };

  const toggleEquipment = (item: string) => {
    setEquipment((prev) =>
      prev.includes(item) ? prev.filter((e) => e !== item) : [...prev, item],
    );
  };

  return (
    <ScrollView style={styles.container}>
      <View style={styles.content}>
        <ScreenHeader
          title={initialBooking ? "Edit Event Booking" : "Book Event Space"}
          subtitle="Tell us about your event to find the perfect venue"
        />

        {error ? <ErrorMessage message={error} /> : null}

        <LabeledInput
          label="Event Name"
          placeholder="e.g., Corporate Conference, Birthday Party"
          value={eventName}
          onChangeText={setEventName}
          editable={!loading}
        />

        <LabeledInput
          label="Expected Guest Count"
          placeholder="25"
          value={guestCount}
          onChangeText={setGuestCount}
          keyboardType="numeric"
          editable={!loading}
        />

        <View style={styles.section}>
          <SectionTitle title="Event Duration" />
          <View style={styles.durationRow}>
            {durations.map((d) => (
              <Chip
                key={d.value}
                label={d.label}
                selected={duration === d.value}
                onPress={() => setDuration(d.value)}
                style={styles.durationChip}
              />
            ))}
          </View>
        </View>

        <View style={styles.section}>
          <SectionTitle title="Required Equipment" />
          <View style={styles.equipmentGrid}>
            {equipmentOptions.map((item) => (
              <Chip
                key={item}
                label={item}
                selected={equipment.includes(item)}
                onPress={() => toggleEquipment(item)}
                style={styles.equipmentChip}
              />
            ))}
          </View>
        </View>

        <View style={styles.section}>
          <Chip
            label="Catering Required"
            selected={catering}
            onPress={() => setCatering(!catering)}
            style={styles.cateringChip}
          />
        </View>

        <View style={styles.section}>
          <SectionTitle title="Your Timezone" />
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={styles.timezoneScroll}
          >
            {commonTimezones.map((tz) => (
              <Chip
                key={tz}
                label={tz}
                selected={timezone === tz}
                onPress={() => setTimezone(tz)}
              />
            ))}
          </ScrollView>
        </View>

        <Button
          title={initialBooking ? "Update Booking" : "Find Venues"}
          onPress={handleCreate}
          loading={loading}
          style={styles.createButton}
        />
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#0b0f14",
  },
  content: {
    padding: 20,
    paddingTop: 40,
  },
  section: {
    marginBottom: 24,
  },
  durationRow: {
    flexDirection: "row",
    gap: 10,
  },
  durationChip: {
    flex: 1,
    marginRight: 0,
    alignItems: "center",
  },
  equipmentGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  equipmentChip: {
    marginRight: 0,
    marginBottom: 8,
  },
  cateringChip: {
    alignSelf: "flex-start",
    backgroundColor: "#1a2d1a",
    borderColor: "#2d5a2d",
  },
  timezoneScroll: {
    marginHorizontal: -20,
    paddingHorizontal: 20,
  },
  createButton: {
    marginTop: 20,
    backgroundColor: "#2d5a2d",
    borderColor: "#4a8f4a",
  },
});
