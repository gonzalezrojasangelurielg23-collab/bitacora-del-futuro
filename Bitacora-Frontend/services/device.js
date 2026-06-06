import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Application from "expo-application";
import { Platform } from "react-native";

const DEVICE_FALLBACK_KEY = "device_id_fallback";

export async function getDeviceId() {
  try {
    if (Platform.OS === "android" && Application.androidId) {
      return Application.androidId;
    }

    if (Platform.OS === "ios") {
      const iosId = await Application.getIosIdForVendorAsync();
      if (iosId) return iosId;
    }

    let fallback = await AsyncStorage.getItem(DEVICE_FALLBACK_KEY);

    if (!fallback) {
      fallback = `fallback-${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;
      await AsyncStorage.setItem(DEVICE_FALLBACK_KEY, fallback);
    }

    return fallback;
  } catch {
    let fallback = await AsyncStorage.getItem(DEVICE_FALLBACK_KEY);

    if (!fallback) {
      fallback = `fallback-${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;
      await AsyncStorage.setItem(DEVICE_FALLBACK_KEY, fallback);
    }

    return fallback;
  }
}
