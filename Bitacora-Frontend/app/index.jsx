import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";

export default function Index() {
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    const revisarSesion = async () => {
      try {
        const token = await AsyncStorage.getItem("token");
        const rol = await AsyncStorage.getItem("rol");

        if (token && rol === "alumno") {
          router.replace("/(alumno)/home");
          return;
        }

        if (token && rol === "profesor") {
          router.replace("/(profesor)/dashboard");
          return;
        }
      } catch (error) {
        console.log("Error revisando sesión:", error);
      } finally {
        setChecking(false);
      }
    };

    revisarSesion();
  }, []);

  if (checking) {
    return (
      <View style={styles.loadingScreen}>
        <ActivityIndicator color="#7A35FF" size="large" />
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      <View style={styles.content}>
        <View style={styles.logoCircle}>
          <Ionicons name="school-outline" size={38} color="#FFFFFF" />
        </View>

        <Text style={styles.title}>Bienvenido</Text>
        <Text style={styles.subtitle}>
          Selecciona tu tipo de acceso para continuar.
        </Text>

        <View style={styles.actions}>
          <Pressable
            style={({ pressed }) => [
              styles.primaryButton,
              pressed && styles.pressed,
            ]}
            onPress={() => router.push("/(auth)/registro?rol=alumno")}
          >
            <LinearGradient
              colors={["#2B6CFF", "#7A35FF"]}
              style={styles.gradientButton}
            >
              <Ionicons name="person-outline" size={22} color="#FFFFFF" />
              <Text style={styles.primaryButtonText}>Soy Alumno</Text>
            </LinearGradient>
          </Pressable>

          <Pressable
            style={({ pressed }) => [
              styles.secondaryButton,
              pressed && styles.pressed,
            ]}
            onPress={() => router.push("/(auth)/login?rol=profesor")}
          >
            <Ionicons name="briefcase-outline" size={22} color="#8EA8FF" />
            <Text style={styles.secondaryButtonText}>Soy Maestro</Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  loadingScreen: {
    flex: 1,
    backgroundColor: "#080B16",
    alignItems: "center",
    justifyContent: "center",
  },
  screen: {
    flex: 1,
    backgroundColor: "#080B16",
  },
  content: {
    flex: 1,
    justifyContent: "center",
    padding: 24,
  },
  logoCircle: {
    width: 78,
    height: 78,
    borderRadius: 26,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#10162A",
    borderWidth: 1,
    borderColor: "#27304A",
    marginBottom: 24,
  },
  title: {
    color: "#FFFFFF",
    fontSize: 34,
    fontWeight: "900",
  },
  subtitle: {
    color: "#94A3BD",
    fontSize: 16,
    lineHeight: 23,
    marginTop: 8,
    maxWidth: 320,
  },
  actions: {
    marginTop: 34,
    gap: 14,
  },
  primaryButton: {
    borderRadius: 18,
    overflow: "hidden",
  },
  gradientButton: {
    height: 58,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    gap: 10,
  },
  primaryButtonText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "800",
  },
  secondaryButton: {
    height: 58,
    borderRadius: 18,
    backgroundColor: "#10162A",
    borderWidth: 1,
    borderColor: "#28314A",
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    gap: 10,
  },
  secondaryButtonText: {
    color: "#DCE6FF",
    fontSize: 16,
    fontWeight: "800",
  },
  pressed: {
    opacity: 0.86,
  },
});
