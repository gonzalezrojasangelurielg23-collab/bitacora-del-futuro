import AsyncStorage from "@react-native-async-storage/async-storage";
import { Stack, router } from "expo-router";
import { useEffect, useState } from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";

export default function ProfesorLayout() {
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const validarSesion = async () => {
      try {
        const token = await AsyncStorage.getItem("token");
        const rol = await AsyncStorage.getItem("rol");

        if (!token || rol !== "profesor") {
          router.replace("/");
          return;
        }
      } catch (error) {
        router.replace("/");
      } finally {
        setLoading(false);
      }
    };

    validarSesion();
  }, []);

  if (loading) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator size="large" color="#7A35FF" />
      </View>
    );
  }

  return <Stack screenOptions={{ headerShown: false }} />;
}

const styles = StyleSheet.create({
  loading: {
    flex: 1,
    backgroundColor: "#080B16",
    alignItems: "center",
    justifyContent: "center",
  },
});
