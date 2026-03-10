import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  Image,
  Alert,
  ScrollView,
  TouchableOpacity,
  KeyboardAvoidingView,
  TouchableWithoutFeedback,
  Keyboard,
  Platform,
} from "react-native";
import * as ImagePicker from "expo-image-picker";
import * as Location from "expo-location";
import {
  useAudioRecorder,
  RecordingPresets,
  setAudioModeAsync,
} from "expo-audio";
import {
  Camera,
  Mic,
  MapPin,
  Trash2,
  StopCircle,
  QrCode,
  Settings,
} from "lucide-react-native";
import { useRouter } from "expo-router";
import {
  processInspectionLog,
  processTextInput,
} from "../../src/services/openai";
import { usePermissions } from "../../src/hooks/usePermissions";
import { createId } from "../../src/utils/id";
import { Button } from "../../src/components/Button";
import { Badge } from "../../src/components/Badge";
import { InputField } from "../../src/components/InputField";

export default function EquipmentInspectionScreen() {
  const router = useRouter();
  const { camera, location, mic, requestCamera, requestLocation, requestMic } =
    usePermissions();

  const [photo, setPhoto] = useState<string | null>(null);
  const [qrCodeData, setQrCodeData] = useState<string | null>(null);
  const [locationData, setLocationData] =
    useState<Location.LocationObject | null>(null);
  const [locationError, setLocationError] = useState<string | null>(null);
  const audioRecorder = useAudioRecorder(RecordingPresets.HIGH_QUALITY);
  const [audioUri, setAudioUri] = useState<string | null>(null);
  const [textNote, setTextNote] = useState<string>("");
  const [isProcessing, setIsProcessing] = useState(false);
  const [isRecordingState, setIsRecordingState] = useState(false);

  // Capture photo function
  async function takePhoto() {
    if (camera !== "granted") {
      const granted = await requestCamera();
      if (!granted) {
        Alert.alert(
          "Permission Required",
          "Camera access is needed to capture equipment photos",
        );
        return;
      }
    }

    try {
      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.8,
        exif: false,
      });

      if (!result.canceled && result.assets[0]) {
        setPhoto(result.assets[0].uri);

        // Auto-capture location when photo is taken
        if (location === "granted") {
          await captureLocation();
        }
      }
    } catch (err) {
      Alert.alert(
        "Camera Error",
        "Camera is unavailable. Try picking from library instead?",
        [
          { text: "Cancel", style: "cancel" },
          { text: "Pick from Library", onPress: pickImage },
        ],
      );
    }
  }

  // Pick photo from gallery
  async function pickImage() {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [4, 3],
      quality: 0.8,
      exif: false,
    });

    if (!result.canceled && result.assets[0]) {
      setPhoto(result.assets[0].uri);
      await captureLocation();
    }
  }

  // Capture GPS location
  async function captureLocation() {
    if (location !== "granted") {
      const granted = await requestLocation();
      if (!granted) {
        setLocationError(
          "Location permission denied - inspection will proceed without GPS data",
        );
        return;
      }
    }

    try {
      const locationResult = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.High,
      });
      setLocationData(locationResult);
      setLocationError(null);
    } catch (error) {
      setLocationError("Unable to get location - check GPS settings");
    }
  }

  // Record voice note
  async function startRecording() {
    if (mic !== "granted") {
      const granted = await requestMic();
      if (!granted) {
        Alert.alert(
          "Permission Required",
          "Microphone access is needed for voice notes",
        );
        return;
      }
    }

    try {
      await setAudioModeAsync({
        allowsRecording: true,
        playsInSilentMode: true,
      });
      await audioRecorder.prepareToRecordAsync();
      await audioRecorder.record();
      setIsRecordingState(true);
    } catch (error) {
      console.error("[Audio] Failed to start recording", error);
      Alert.alert("Recording Error", "Failed to start audio recording");
    }
  }

  async function stopRecording() {
    try {
      await audioRecorder.stop();
      const uri = audioRecorder.uri;
      if (uri) {
        setAudioUri(uri);
      }
      setIsRecordingState(false);
    } catch (error) {
      console.error("[Audio] Failed to stop recording", error);
      Alert.alert("Recording Error", "Failed to stop audio recording");
      setIsRecordingState(false);
    }
  }

  // Scan QR Code (placeholder)
  async function scanQRCode() {
    if (camera !== "granted") {
      const granted = await requestCamera();
      if (!granted) return;
    }

    // Placeholder for QR code scanning - would integrate with expo-barcode-scanner
    Alert.prompt(
      "QR Scanner",
      "Please enter equipment serial number:",
      [
        {
          text: "Cancel",
          style: "cancel",
        },
        {
          text: "OK",
          onPress: (serialNumber?: string) => {
            if (serialNumber?.trim()) {
              setQrCodeData(serialNumber.trim());
            }
          },
        },
      ],
      "plain-text",
    );
  }

  // Clear current capture
  function reset() {
    setPhoto(null);
    setQrCodeData(null);
    setLocationData(null);
    setLocationError(null);
    setAudioUri(null);
    setTextNote("");
    setIsRecordingState(false);
  }

  // Process and submit inspection
  async function handleProcess() {
    if (!photo) {
      Alert.alert(
        "Photo Required",
        "Please capture a photo of the equipment first",
      );
      return;
    }

    if (!audioUri && !textNote.trim()) {
      Alert.alert(
        "Note Required",
        "Please record a voice note or enter text description",
      );
      return;
    }

    setIsProcessing(true);

    try {
      let inspectionData;

      if (audioUri) {
        // Process audio with optional QR code data
        inspectionData = await processInspectionLog(audioUri, qrCodeData);
      } else {
        // Process text only
        inspectionData = await processTextInput(textNote.trim());
      }

      // Navigate to review modal with inspection data
      const reportId = createId("inspection");

      router.push({
        pathname: "/modals/review",
        params: {
          id: reportId,
          photoUri: photo,
          audioUri: audioUri || "",
          transcript: textNote || "",
          qrCodeData: qrCodeData || "",
          lat: locationData?.coords.latitude.toString() || "",
          lng: locationData?.coords.longitude.toString() || "",
          accuracy: locationData?.coords.accuracy?.toString() || "",
          timestamp: new Date().toISOString(),
          initialInspection: JSON.stringify(inspectionData),
        },
      });
    } catch (error) {
      Alert.alert(
        "Processing Error",
        error instanceof Error
          ? error.message
          : "Failed to process inspection data",
      );
    } finally {
      setIsProcessing(false);
    }
  }

  const isRecording = audioRecorder.isRecording || isRecordingState;

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      enabled={true}
    >
      <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
        <ScrollView
          style={styles.flex}
          contentContainerStyle={styles.contentContainer}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.header}>
            <Text style={styles.title}> AI Inspector</Text>
            <Text style={styles.subtitle}>
              Capture equipment photo and inspection notes
            </Text>
          </View>

          {/* Photo Capture */}
          <TouchableOpacity
            style={[styles.photoBox, photo ? styles.photoBoxActive : null]}
            onPress={takePhoto}
          >
            {photo ? (
              <Image source={{ uri: photo }} style={styles.photoImage} />
            ) : (
              <View style={styles.photoPlaceholder}>
                <Camera size={48} color="#3b82f6" />
                <Text style={styles.photoPlaceholderText}>
                  Take Equipment Photo
                </Text>
              </View>
            )}
          </TouchableOpacity>

          {/* Action buttons for retake */}
          {photo && (
            <View style={styles.photoActions}>
              <Button
                title="Retake Photo"
                onPress={() => setPhoto(null)}
                variant="secondary"
              />
              <Button
                title="Pick from Gallery"
                onPress={pickImage}
                variant="secondary"
              />
            </View>
          )}

          {/* QR Code Section */}
          <TouchableOpacity
            style={[
              styles.qrSection,
              qrCodeData ? styles.qrSectionActive : null,
            ]}
            onPress={scanQRCode}
          >
            <View style={styles.qrContent}>
              <QrCode size={24} color={qrCodeData ? "#f59e0b" : "#94a3b8"} />
              <Text
                style={[styles.qrText, qrCodeData ? styles.qrTextActive : null]}
              >
                {qrCodeData
                  ? `Serial: ${qrCodeData}`
                  : "Scan QR Code (Optional)"}
              </Text>
            </View>
            {qrCodeData && (
              <TouchableOpacity
                onPress={() => setQrCodeData(null)}
                style={styles.qrClearButton}
              >
                <Text style={styles.qrClearText}>Clear</Text>
              </TouchableOpacity>
            )}
          </TouchableOpacity>

          {/* Location Info */}
          <View style={styles.infoRow}>
            <Badge
              label={
                locationData
                  ? "Location Captured"
                  : locationError || "Getting location..."
              }
              variant={
                locationData ? "success" : locationError ? "error" : "default"
              }
              icon={
                <MapPin
                  size={16}
                  color={
                    locationData
                      ? "#10b981"
                      : locationError
                        ? "#ef4444"
                        : "#94a3b8"
                  }
                />
              }
            />
          </View>

          {/* Recording Section */}
          <View style={styles.recordSection}>
            {isRecording ? (
              <Button
                title="Stop Recording..."
                onPress={stopRecording}
                variant="danger"
                icon={<StopCircle size={20} color="#fff" />}
                style={styles.recordButton}
              />
            ) : (
              <View style={styles.inputOptions}>
                <InputField
                  label="Type inspection notes:"
                  placeholder="Describe equipment condition, issues, observations..."
                  value={textNote}
                  onChangeText={setTextNote}
                  multiline
                  numberOfLines={4}
                  editable={!audioUri}
                  style={styles.textInput}
                />

                <Text style={styles.orText}>OR</Text>

                <Button
                  title={audioUri ? "Voice Recorded" : "Record Voice Notes"}
                  onPress={startRecording}
                  variant="secondary"
                  disabled={!!textNote.trim()}
                  icon={
                    <Mic
                      size={20}
                      color={
                        audioUri ? "#240404" : textNote ? "#94a3b8" : "#0b4094"
                      }
                    />
                  }
                  style={styles.recordButton}
                />
              </View>
            )}
          </View>

          {/* Submit Actions */}
          <View style={styles.actions}>
            <Button
              onPress={reset}
              variant="secondary"
              icon={<Trash2 size={20} color="#6b7280" />}
              style={styles.resetBtn}
            />

            <Button
              title="Generate Inspection Report"
              onPress={handleProcess}
              isLoading={isProcessing}
              disabled={!photo || (!audioUri && !textNote.trim())}
              icon={<Settings size={20} color="#fff" />}
              style={styles.processBtn}
            />
          </View>
        </ScrollView>
      </TouchableWithoutFeedback>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f8fafc",
  },
  flex: {
    flex: 1,
  },
  contentContainer: {
    padding: 16,
  },
  header: {
    paddingVertical: 24,
    alignItems: "center",
    paddingTop: 40,
  },
  title: {
    fontSize: 28,
    fontWeight: "700",
    color: "#1f2937",
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: "#6b7280",
    textAlign: "center",
    lineHeight: 22,
  },
  photoBox: {
    height: 200,
    backgroundColor: "#ffffff",
    borderRadius: 12,
    borderWidth: 2,
    borderColor: "#e5e7eb",
    borderStyle: "dashed",
    marginBottom: 16,
    justifyContent: "center",
    alignItems: "center",
    overflow: "hidden",
  },
  photoBoxActive: {
    borderColor: "#3b82f6",
    borderStyle: "solid",
  },
  photoImage: {
    width: "100%",
    height: "100%",
    borderRadius: 10,
  },
  photoPlaceholder: {
    alignItems: "center",
    gap: 12,
  },
  photoPlaceholderText: {
    fontSize: 16,
    color: "#6b7280",
    fontWeight: "500",
  },
  photoActions: {
    flexDirection: "row",
    gap: 12,
    marginBottom: 16,
    justifyContent: "center",
  },
  qrSection: {
    backgroundColor: "#ffffff",
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderWidth: 1,
    borderColor: "#e5e7eb",
  },
  qrSectionActive: {
    borderColor: "#f59e0b",
    backgroundColor: "#fffbeb",
  },
  qrContent: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    flex: 1,
  },
  qrText: {
    fontSize: 16,
    color: "#6b7280",
    fontWeight: "500",
  },
  qrTextActive: {
    color: "#d97706",
  },
  qrClearButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: "#f3f4f6",
    borderRadius: 6,
  },
  qrClearText: {
    fontSize: 14,
    color: "#6b7280",
  },
  infoRow: {
    marginBottom: 20,
    alignItems: "flex-start",
  },
  recordSection: {
    backgroundColor: "#ffffff",
    borderRadius: 12,
    padding: 20,
    marginBottom: 24,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  recordButton: {
    marginBottom: 16,
  },
  inputOptions: {
    gap: 16,
  },
  orText: {
    textAlign: "center",
    fontSize: 14,
    color: "#94a3b8",
    fontWeight: "500",
  },
  textInput: {
    minHeight: 100,
    textAlignVertical: "top",
  },
  actions: {
    flexDirection: "row",
    gap: 12,
    alignItems: "center",
  },
  resetBtn: {
    width: 56,
    height: 56,
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
    padding: 0,
  },
  processBtn: {
    flex: 1,
  },
});
