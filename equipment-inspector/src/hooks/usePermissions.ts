import { useState, useEffect } from "react";
import * as ImagePicker from "expo-image-picker";
import * as Location from "expo-location";
import { AudioModule } from "expo-audio";

export type PermissionStatus = "granted" | "denied" | "undetermined";

export function usePermissions() {
  const [camera, setCamera] = useState<PermissionStatus>("undetermined");
  const [location, setLocation] = useState<PermissionStatus>("undetermined");
  const [mic, setMic] = useState<PermissionStatus>("undetermined");

  async function requestCamera() {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    setCamera(status as PermissionStatus);
    return status === "granted";
  }

  async function requestLocation() {
    const { status } = await Location.requestForegroundPermissionsAsync();
    setLocation(status as PermissionStatus);
    return status === "granted";
  }

  async function requestMic() {
    const { status } = await AudioModule.requestRecordingPermissionsAsync();
    setMic(status as PermissionStatus);
    return status === "granted";
  }

  async function requestAll() {
    await requestCamera();
    await requestLocation();
    await requestMic();
  }

  const updateStatuses = async () => {
    try {
      const { status: c } = await ImagePicker.getCameraPermissionsAsync();
      const { status: l } = await Location.getForegroundPermissionsAsync();
      const { status: m } = await AudioModule.getRecordingPermissionsAsync();

      setCamera(c as PermissionStatus);
      setLocation(l as PermissionStatus);
      setMic(m as PermissionStatus);
    } catch (err) {
      console.warn("Permission check failed", err);
    }
  };

  useEffect(() => {
    updateStatuses();
  }, []);

  return { 
    camera, 
    location, 
    mic, 
    requestAll, 
    requestCamera, 
    requestLocation, 
    requestMic, 
    refresh: updateStatuses 
  };
}
