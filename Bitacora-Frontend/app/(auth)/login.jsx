import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { LinearGradient } from "expo-linear-gradient";
import { router, useLocalSearchParams } from "expo-router";
import { useMemo, useState } from "react";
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

export default function Login() {
  const params = useLocalSearchParams();
  const rol = useMemo(() => String(params?.rol || "profesor"), [params?.rol]);

  const esAlumno = rol === "alumno";

  const [correo, setCorreo] = useState("");
  const [boleta, setBoleta] = useState("");
  const [pin, setPin] = useState("");
  const [confirmarPin, setConfirmarPin] = useState("");
  const [profesorVerificado, setProfesorVerificado] = useState(null);
  const [requiereCrearPin, setRequiereCrearPin] = useState(false);
  const [loading, setLoading] = useState(false);

  const guardarSesion = async (data, deviceId) => {
    const rolSesion = data?.rol || (esAlumno ? "alumno" : "profesor");
    const usuario = data?.usuario || data?.alumno || data?.profesor || {};

    const items = [
      ["token", String(data?.token || "")],
      ["rol", String(rolSesion)],
      ["usuario", JSON.stringify(usuario)],
    ];

    if (deviceId) {
      items.push(["device_id", deviceId]);
    }

    await AsyncStorage.multiSet(items);
  };

  const loginAlumno = async () => {
    const boletaLimpia = boleta.trim();

    if (!boletaLimpia) {
      Alert.alert("Datos incompletos", "Ingresa tu boleta.");
      return;
    }

    try {
      setLoading(true);

      const deviceId = await getDeviceId();

      const response = await api.post("/auth/login-alumno", {
        boleta: boletaLimpia,
        device_id: deviceId,
      });

      await guardarSesion(response.data.data, deviceId);

      router.replace("/(alumno)/home");
    } catch (error) {
      Alert.alert(
        "No se pudo entrar",
        error?.response?.data?.mensaje ||
          error?.response?.data?.message ||
          "Verifica tu boleta e inténtalo nuevamente.",
      );
    } finally {
      setLoading(false);
    }
  };

  const verificarProfesor = async () => {
    const correoLimpio = correo.trim().toLowerCase();

    if (!correoLimpio) {
      Alert.alert("Datos incompletos", "Ingresa tu correo institucional.");
      return;
    }

    try {
      setLoading(true);

      const response = await api.post("/auth/verificar-profesor", {
        correo: correoLimpio,
      });

      setProfesorVerificado(response.data?.data || {});
      setRequiereCrearPin(Boolean(response.data?.requiere_crear_pin));
    } catch (error) {
      Alert.alert(
        "No se pudo verificar",
        error?.response?.data?.mensaje ||
          error?.response?.data?.message ||
          "Verifica tu correo e inténtalo nuevamente.",
      );
    } finally {
      setLoading(false);
    }
  };

  const crearPinProfesor = async () => {
    const correoLimpio = correo.trim().toLowerCase();

    if (!pin || pin.length < 4) {
      Alert.alert("PIN inválido", "Crea un PIN de al menos 4 dígitos.");
      return;
    }

    if (pin !== confirmarPin) {
      Alert.alert("PIN distinto", "Confirma el mismo PIN para continuar.");
      return;
    }

    try {
      setLoading(true);

      const response = await api.post("/auth/crear-pin-profesor", {
        correo: correoLimpio,
        pin,
        confirmar_pin: confirmarPin,
      });

      await guardarSesion(response.data.data);

      router.replace("/(profesor)/dashboard");
    } catch (error) {
      Alert.alert(
        "No se pudo crear el PIN",
        error?.response?.data?.mensaje ||
          error?.response?.data?.message ||
          "Inténtalo nuevamente.",
      );
    } finally {
      setLoading(false);
    }
  };

  const loginProfesor = async () => {
    const correoLimpio = correo.trim().toLowerCase();

    if (!pin) {
      Alert.alert("Datos incompletos", "Ingresa tu PIN.");
      return;
    }

    try {
      setLoading(true);

      const response = await api.post("/auth/login", {
        correo: correoLimpio,
        pin,
      });

      await guardarSesion(response.data.data);

      router.replace("/(profesor)/dashboard");
    } catch (error) {
      Alert.alert(
        "No se pudo entrar",
        error?.response?.data?.mensaje ||
          error?.response?.data?.message ||
          "Verifica tu PIN e inténtalo nuevamente.",
      );
    } finally {
      setLoading(false);
    }
  };

  const accionProfesor = () => {
    if (!profesorVerificado) {
      verificarProfesor();
      return;
    }

    if (requiereCrearPin) {
      crearPinProfesor();
      return;
    }

    loginProfesor();
  };

  const volverProfesor = () => {
    setProfesorVerificado(null);
    setRequiereCrearPin(false);
    setPin("");
    setConfirmarPin("");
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
            <Ionicons
              name={esAlumno ? "person-outline" : "briefcase-outline"}
              size={30}
              color="#FFFFFF"
            />
          </View>

          <Text style={styles.title}>
            {esAlumno
              ? "Acceso Alumno"
              : profesorVerificado
                ? requiereCrearPin
                  ? "Crea tu PIN"
                  : "Ingresa tu PIN"
                : "Acceso Maestro"}
          </Text>

          <Text style={styles.subtitle}>
            {esAlumno
              ? "Ingresa tu boleta para continuar."
              : profesorVerificado
                ? "Usa tu acceso seguro para entrar al panel."
                : "Verifica tu correo institucional para continuar."}
          </Text>
        </View>

        <View style={styles.card}>
          {esAlumno ? (
            <>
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

              <Pressable
                style={({ pressed }) => [
                  styles.primaryButton,
                  pressed && styles.pressed,
                  loading && styles.disabled,
                ]}
                onPress={loginAlumno}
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
                      <Text style={styles.primaryButtonText}>Entrar</Text>
                      <Ionicons
                        name="arrow-forward"
                        size={20}
                        color="#FFFFFF"
                      />
                    </>
                  )}
                </LinearGradient>
              </Pressable>

              <Pressable
                style={styles.secondaryLink}
                onPress={() => router.push("/(auth)/registro?rol=alumno")}
              >
                <Text style={styles.secondaryLinkText}>
                  Primera vez en la app
                </Text>
              </Pressable>
            </>
          ) : (
            <>
              <View style={styles.inputGroup}>
                <Text style={styles.label}>Correo institucional</Text>
                <View style={styles.inputBox}>
                  <Ionicons name="mail-outline" size={20} color="#7F8DAA" />
                  <TextInput
                    value={correo}
                    onChangeText={setCorreo}
                    placeholder="profesor@institucion.edu"
                    placeholderTextColor="#56627D"
                    style={styles.input}
                    autoCapitalize="none"
                    keyboardType="email-address"
                    editable={!profesorVerificado && !loading}
                  />
                </View>
              </View>

              {profesorVerificado ? (
                <>
                  <View style={styles.infoCard}>
                    <View style={styles.infoIcon}>
                      <Ionicons
                        name="checkmark-circle-outline"
                        size={20}
                        color="#8EA8FF"
                      />
                    </View>
                    <View style={styles.infoTextWrap}>
                      <Text style={styles.infoTitle}>Profesor verificado</Text>
                      <Text style={styles.infoText}>
                        Continúa con tu PIN para acceder al dashboard.
                      </Text>
                    </View>
                  </View>

                  <View style={styles.inputGroup}>
                    <Text style={styles.label}>
                      {requiereCrearPin ? "Crear PIN" : "PIN"}
                    </Text>
                    <View style={styles.inputBox}>
                      <Ionicons
                        name="lock-closed-outline"
                        size={20}
                        color="#7F8DAA"
                      />
                      <TextInput
                        value={pin}
                        onChangeText={setPin}
                        placeholder="••••"
                        placeholderTextColor="#56627D"
                        style={styles.input}
                        keyboardType="number-pad"
                        secureTextEntry
                        maxLength={8}
                      />
                    </View>
                  </View>

                  {requiereCrearPin ? (
                    <View style={styles.inputGroup}>
                      <Text style={styles.label}>Confirmar PIN</Text>
                      <View style={styles.inputBox}>
                        <Ionicons
                          name="shield-checkmark-outline"
                          size={20}
                          color="#7F8DAA"
                        />
                        <TextInput
                          value={confirmarPin}
                          onChangeText={setConfirmarPin}
                          placeholder="••••"
                          placeholderTextColor="#56627D"
                          style={styles.input}
                          keyboardType="number-pad"
                          secureTextEntry
                          maxLength={8}
                        />
                      </View>
                    </View>
                  ) : null}
                </>
              ) : null}

              <Pressable
                style={({ pressed }) => [
                  styles.primaryButton,
                  pressed && styles.pressed,
                  loading && styles.disabled,
                ]}
                onPress={accionProfesor}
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
                      <Text style={styles.primaryButtonText}>
                        {!profesorVerificado
                          ? "Verificar"
                          : requiereCrearPin
                            ? "Crear PIN"
                            : "Entrar"}
                      </Text>
                      <Ionicons
                        name="arrow-forward"
                        size={20}
                        color="#FFFFFF"
                      />
                    </>
                  )}
                </LinearGradient>
              </Pressable>

              {profesorVerificado ? (
                <Pressable
                  style={styles.secondaryLink}
                  onPress={volverProfesor}
                >
                  <Text style={styles.secondaryLinkText}>Usar otro correo</Text>
                </Pressable>
              ) : null}
            </>
          )}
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
    marginBottom: 16,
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
