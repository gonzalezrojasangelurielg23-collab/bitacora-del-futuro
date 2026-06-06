import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";

import api from "../../services/api";
import { getDeviceId } from "../../services/device";

export default function RegistroAlumno() {
  const [nombreCompleto, setNombreCompleto] = useState("");
  const [boleta, setBoleta] = useState("");
  const [carrera, setCarrera] = useState("");
  const [loading, setLoading] = useState(false);

  const guardarSesion = async (data, deviceId) => {
    await AsyncStorage.multiSet([
      ["token", String(data?.token || "")],
      ["rol", String(data?.rol || "alumno")],
      ["usuario", JSON.stringify(data?.alumno || data?.usuario || {})],
      ["device_id", deviceId],
    ]);
  };

  const continuar = async () => {
    const nombreLimpio = nombreCompleto.trim();
    const boletaLimpia = boleta.trim();
    const carreraLimpia = carrera.trim();

    if (!nombreLimpio) {
      Alert.alert("Datos incompletos", "Ingresa tu nombre completo.");
      return;
    }

    if (!boletaLimpia) {
      Alert.alert("Datos incompletos", "Ingresa tu boleta.");
      return;
    }

    try {
      setLoading(true);

      const deviceId = await getDeviceId();

      // Separar nombre completo en partes
      const partes = nombreLimpio.split(" ");
      const nombre = partes[0] || "";
      const apellidoPat = partes[1] || "";
      const apellidoMat = partes[2] || "";

      const response = await api.post("/auth/registro-alumno", {
        nombre,
        apellido_pat: apellidoPat,
        apellido_mat: apellidoMat,
        boleta: boletaLimpia,
        carrera: carreraLimpia || "Tronco Común",
        device_id: deviceId,
      });

      await guardarSesion(response.data.data, deviceId);

      router.replace("/(alumno)/home");
    } catch (error) {
      Alert.alert(
        "No se pudo continuar",
        error?.response?.data?.mensaje ||
          error?.response?.data?.message ||
          "Revisa tus datos e inténtalo nuevamente.",
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.screen}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.header}>
          <View style={styles.iconCircle}>
            <Ionicons name="person-add-outline" size={30} color="#FFFFFF" />
          </View>

          <Text style={styles.title}>Configura tu perfil</Text>
          <Text style={styles.subtitle}>
            Ingresa tus datos para vincular este dispositivo.
          </Text>
        </View>

        <View style={styles.card}>
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Nombre completo</Text>
            <View style={styles.inputBox}>
              <Ionicons name="person-outline" size={20} color="#7F8DAA" />
              <TextInput
                value={nombreCompleto}
                onChangeText={setNombreCompleto}
                placeholder="Juan Perez Lopez"
                placeholderTextColor="#56627D"
                style={styles.input}
                autoCapitalize="words"
              />
            </View>
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Boleta</Text>
            <View style={styles.inputBox}>
              <Ionicons name="id-card-outline" size={20} color="#7F8DAA" />
              <TextInput
                value={boleta}
                onChangeText={setBoleta}
                placeholder="20230001"
                placeholderTextColor="#56627D"
                style={styles.input}
                keyboardType="number-pad"
              />
            </View>
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>
              Carrera{" "}
              <Text style={styles.labelOptional}>
                (opcional — 1° y 2° semestre déjalo en blanco)
              </Text>
            </Text>
            <View style={styles.inputBox}>
              <Ionicons name="school-outline" size={20} color="#7F8DAA" />
              <TextInput
                value={carrera}
                onChangeText={setCarrera}
                placeholder="Tronco Común"
                placeholderTextColor="#56627D"
                style={styles.input}
                autoCapitalize="words"
              />
            </View>
          </View>

          <View style={styles.infoCard}>
            <View style={styles.infoIcon}>
              <Ionicons
                name="shield-checkmark-outline"
                size={20}
                color="#8EA8FF"
              />
            </View>
            <View style={styles.infoTextWrap}>
              <Text style={styles.infoTitle}>Seguridad del dispositivo</Text>
              <Text style={styles.infoText}>
                Tu boleta quedará vinculada a este celular. No podrás usar otra
                cuenta en este dispositivo.
              </Text>
            </View>
          </View>

          <Pressable
            style={({ pressed }) => [
              styles.primaryButton,
              pressed && styles.pressed,
              loading && styles.disabled,
            ]}
            onPress={continuar}
            disabled={loading}
          >
            <LinearGradient
              colors={["#2B6CFF", "#7A35FF"]}
              style={styles.gradientButton}
            >
              {loading ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <>
                  <Text style={styles.primaryButtonText}>Continuar</Text>
                  <Ionicons name="arrow-forward" size={20} color="#FFFFFF" />
                </>
              )}
            </LinearGradient>
          </Pressable>

          <Pressable
            style={styles.secondaryLink}
            onPress={() => router.push("/(auth)/login?rol=alumno")}
          >
            <Text style={styles.secondaryLinkText}>Ya tengo cuenta</Text>
          </Pressable>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#080B16" },
  content: { flexGrow: 1, justifyContent: "center", padding: 22 },
  header: { alignItems: "center", marginBottom: 24 },
  iconCircle: {
    width: 68,
    height: 68,
    borderRadius: 24,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#10162A",
    borderWidth: 1,
    borderColor: "#27304A",
    marginBottom: 18,
  },
  title: {
    color: "#FFFFFF",
    fontSize: 30,
    fontWeight: "800",
    textAlign: "center",
  },
  subtitle: {
    color: "#94A3BD",
    fontSize: 15,
    lineHeight: 22,
    textAlign: "center",
    marginTop: 8,
  },
  card: {
    backgroundColor: "#10162A",
    borderRadius: 24,
    padding: 18,
    borderWidth: 1,
    borderColor: "#202944",
  },
  inputGroup: { marginBottom: 16 },
  label: { color: "#DCE6FF", fontSize: 13, fontWeight: "700", marginBottom: 8 },
  labelOptional: { color: "#56627D", fontSize: 12, fontWeight: "400" },
  inputBox: {
    height: 54,
    borderRadius: 16,
    backgroundColor: "#171A2A",
    borderWidth: 1,
    borderColor: "#28314A",
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
    gap: 10,
  },
  input: { flex: 1, color: "#FFFFFF", fontSize: 15 },
  infoCard: {
    flexDirection: "row",
    gap: 12,
    backgroundColor: "#171A2A",
    borderRadius: 18,
    borderWidth: 1,
    borderColor: "#28314A",
    padding: 14,
    marginTop: 4,
    marginBottom: 18,
  },
  infoIcon: {
    width: 34,
    height: 34,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#20284A",
  },
  infoTextWrap: { flex: 1 },
  infoTitle: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "800",
    marginBottom: 4,
  },
  infoText: { color: "#94A3BD", fontSize: 13, lineHeight: 18 },
  primaryButton: { borderRadius: 18, overflow: "hidden" },
  gradientButton: {
    height: 56,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    gap: 10,
  },
  primaryButtonText: { color: "#FFFFFF", fontSize: 16, fontWeight: "800" },
  secondaryLink: { alignItems: "center", marginTop: 18, paddingVertical: 6 },
  secondaryLinkText: { color: "#8EA8FF", fontSize: 14, fontWeight: "700" },
  pressed: { opacity: 0.86 },
  disabled: { opacity: 0.75 },
});
