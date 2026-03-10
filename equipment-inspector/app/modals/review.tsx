import React, { useState } from "react";
import { View, Text, StyleSheet, ScrollView, Alert } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { StructuredLog, JobsiteEntry, Trade, Status } from "../../src/domain/models";
import { useJobsite } from "../../src/context/JobsiteContext";
import { Check, X } from "lucide-react-native";
import { InputField } from "../../src/components/InputField";
import { Chip } from "../../src/components/Chip";
import { Button } from "../../src/components/Button";

export default function ReviewModal() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const { saveEntry, sync } = useJobsite();
  
  const initialLog: StructuredLog = JSON.parse(params.initialLog as string);
  const [log, setLog] = useState<StructuredLog>(initialLog);
  const [isSaving, setIsSaving] = useState(false);

  async function handleSave() {
    setIsSaving(true);
    try {
      const entry: JobsiteEntry = {
        id: params.id as string,
        photoUri: params.photoUri as string,
        audioUri: params.audioUri as string,
        transcript: params.transcript as string,
        latitude: params.lat ? parseFloat(params.lat as string) : undefined,
        longitude: params.lng ? parseFloat(params.lng as string) : undefined,
        accuracy: params.accuracy ? parseFloat(params.accuracy as string) : undefined,
        timestamp: params.timestamp as string,
        structuredLog: log,
        syncStatus: "Pending",
      };

      await saveEntry(entry);
      
      // Attempt background sync
      sync().catch(console.error);

      router.dismissAll();
      router.replace("/(tabs)/entries");
    } catch (err) {
      Alert.alert("Error", "Failed to save entry.");
    } finally {
      setIsSaving(false);
    }
  }

  const trades: Trade[] = ["Electrical", "Mechanical", "GC", "Other"];
  const statuses: Status[] = ["Not Started", "In Progress", "Blocked", "Completed"];

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <InputField 
        label="Project Name"
        value={log.project || ""} 
        onChangeText={(v) => setLog({ ...log, project: v })}
        placeholder="Enter project name"
      />

      <InputField 
        label="Area / Location"
        value={log.area || ""} 
        onChangeText={(v) => setLog({ ...log, area: v })}
        placeholder="e.g. Floor 2, North Wing"
      />

      <View style={styles.section}>
        <Text style={styles.label}>Trade</Text>
        <View style={styles.chipRow}>
          {trades.map((t) => (
            <Chip 
              key={t} 
              label={t}
              isActive={log.trade === t}
              onPress={() => setLog({ ...log, trade: t })}
            />
          ))}
        </View>
      </View>

      <View style={styles.section}>
        <Text style={styles.label}>Status</Text>
        <View style={styles.chipRow}>
          {statuses.map((s) => (
            <Chip 
              key={s} 
              label={s}
              isActive={log.status === s}
              onPress={() => setLog({ ...log, status: s })}
            />
          ))}
        </View>
      </View>

      <InputField 
        label="Progress Summary"
        value={log.progress_summary} 
        onChangeText={(v) => setLog({ ...log, progress_summary: v })}
        multiline
      />

      <InputField 
        label={`Percent Complete (${log.percent_complete}%)`}
        value={log.percent_complete.toString()} 
        onChangeText={(v) => setLog({ ...log, percent_complete: parseInt(v) || 0 })}
        keyboardType="numeric"
      />

      <InputField 
        label="Risks"
        value={log.risks.join(", ")} 
        onChangeText={(v) => setLog({ ...log, risks: v.split(",").map(r => r.trim()) })}
        placeholder="Separated by commas"
        multiline
      />

      <View style={styles.actions}>
        <Button 
          title="Discard"
          variant="secondary"
          onPress={() => router.back()}
          icon={<X size={20} color="#94a3b8" />}
          style={styles.cancelBtn}
        />

        <Button 
          title="Submit Progress"
          onPress={handleSave}
          isLoading={isSaving}
          icon={<Check size={20} color="#fff" />}
          style={styles.saveBtn}
        />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#0f172a" },
  content: { padding: 20 },
  section: { marginBottom: 20 },
  label: { fontSize: 14, fontWeight: "600", color: "#94a3b8", marginBottom: 8 },
  chipRow: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  actions: { flexDirection: "row", gap: 12, marginTop: 20, marginBottom: 40 },
  cancelBtn: { flex: 1 },
  saveBtn: { flex: 2 },
});
