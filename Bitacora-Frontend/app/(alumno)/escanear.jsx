import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { CameraView, useCameraPermissions } from "expo-camera";
import { LinearGradient } from "expo-linear-gradient";
import * as Location from "expo-location";
import { router } from "expo-router";
import React, { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import api from "../../services/api";

export default function Escanear() {
  const [cameraPermission, requestCameraPermission] = useCameraPermissions();
  const [locationGranted, setLocationGranted] = useState(false);
  const [codigoManual, setCodigoManual] = useState("");
  const [scanned, setScanned] = useState(false);
  const [loading, setLoading] = useState(false);
  const procesando = useRef(false); // bloqueo inmediato para evitar lecturas múltiples

  useEffect(() => {
    const pedirPermisos = async () => {
      if (!cameraPermission?.granted) {
        await requestCameraPermission();
      }
      const location = await Location.requestForegroundPermissionsAsync();
      setLocationGranted(location.status === "granted");
    };
    pedirPermisos();
  }, []);

  const extraerDatosQR = (valor) => {
    const texto = String(valor || "").trim();
    if (!texto) return { codigo: "", id_clase: null, qr_token: null };

    try {
      const json = JSON.parse(texto);

      // Si el resultado no es un objeto, tratar como código directo
      if (typeof json !== "object" || json === null) {
        return { codigo: texto, id_clase: null, qr_token: null };
      }

      return {
        codigo: String(
          json.codigo || json.Codigo_Respaldo || json.codigo_respaldo || "",
        ).trim(),
        id_clase: json.id_clase || json.Id_Clase || null,
        qr_token: json.qr_token || json.QR_Token || null,
      };
    } catch {
      return { codigo: texto, id_clase: null, qr_token: null };
    }
  };

  const obtenerUbicacionActual = async () => {
    let permiso = await Location.getForegroundPermissionsAsync();
    if (permiso.status !== "granted") {
      permiso = await Location.requestForegroundPermissionsAsync();
    }

    const permitido = permiso.status === "granted";
    setLocationGranted(permitido);

    if (!permitido) {
      Alert.alert("Ubicación requerida", "Activa el permiso de ubicación.");
      return null;
    }

    return await Location.getCurrentPositionAsync({
      accuracy: Location.Accuracy.High,
    });
  };

  const registrarAsistencia = async (valorCodigo) => {
    if (loading) return;

    const { codigo, id_clase, qr_token } = extraerDatosQR(valorCodigo);

    // Acepta código de 6 dígitos (manual o QR)
    if (!/^\d{6}$/.test(codigo)) {
      Alert.alert(
        "Código inválido",
        "Ingresa un código de 6 dígitos o escanea un QR válido.",
      );
      setScanned(false);
      procesando.current = false;
      return;
    }

    try {
      setLoading(true);

      const usuarioRaw = await AsyncStorage.getItem("usuario");
      const deviceId = await AsyncStorage.getItem("device_id");
      const usuario = usuarioRaw ? JSON.parse(usuarioRaw) : null;

      if (!usuario?.boleta || !deviceId) {
        Alert.alert("Sesión incompleta", "Vuelve a iniciar sesión.");
        setScanned(false);
        procesando.current = false;
        return;
      }

      const ubicacion = await obtenerUbicacionActual();
      if (!ubicacion) {
        setScanned(false);
        procesando.current = false;
        return;
      }

      const payload = {
        codigo,
        boleta: usuario.boleta,
        device_id: deviceId,
        latitud: ubicacion.coords.latitude,
        longitud: ubicacion.coords.longitude,
      };

      const response = await api.post("/asistencias/registrar", payload);

      Alert.alert(
        "Asistencia registrada",
        response.data?.mensaje || "Tu asistencia fue registrada correctamente.",
      );

      setCodigoManual("");
      setScanned(false);
      procesando.current = false;
    } catch (error) {
      Alert.alert(
        "Error",
        error.response?.data?.mensaje || "Error de conexión",
      );
      setScanned(false);
      procesando.current = false;
    } finally {
      setLoading(false);
    }
  };

  const onBarcodeScanned = ({ data }) => {
    if (procesando.current || loading) return;
    procesando.current = true;
    setScanned(true);
    registrarAsistencia(data);
  };

  const registrarManual = () => {
    if (loading || codigoManual.length !== 6) return;
    procesando.current = true;
    setScanned(true);
    registrarAsistencia(codigoManual);
  };

  return (
    <LinearGradient colors={["#080B16", "#090B14"]} style={styles.bg}>
      <SafeAreaView style={styles.safe}>
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : undefined}
          style={styles.flex}
        >
          <ScrollView contentContainerStyle={styles.content}>
            <View style={styles.header}>
              <TouchableOpacity
                style={styles.backButton}
                onPress={() => router.replace("/(alumno)/home")}
              >
                <Ionicons name="chevron-back" size={24} color="#FFFFFF" />
              </TouchableOpacity>
              <View style={styles.headerText}>
                <Text style={styles.kicker}>Asistencia QR</Text>
                <Text style={styles.title}>Escanear asistencia</Text>
                <Text style={styles.subtitle}>
                  Apunta al QR de la clase o ingresa el código manual.
                </Text>
              </View>
            </View>

            <View style={styles.cameraCard}>
              {cameraPermission?.granted ? (
                <View style={{ flex: 1 }}>
                  <CameraView
                    style={StyleSheet.absoluteFillObject}
                    facing="back"
                    barcodeScannerSettings={{ barcodeTypes: ["qr"] }}
                    onBarcodeScanned={scanned ? undefined : onBarcodeScanned}
                  />
                  <View style={styles.scanOverlay}>
                    <View style={styles.scanBox} />
                  </View>
                </View>
              ) : (
                <View style={styles.permissionBox}>
                  <Ionicons name="camera-outline" size={48} color="#7A35FF" />
                  <Text style={styles.permissionTitle}>
                    Permiso de cámara requerido
                  </Text>
                  <TouchableOpacity
                    style={styles.secondaryButton}
                    onPress={requestCameraPermission}
                  >
                    <Text style={styles.secondaryButtonText}>
                      Permitir cámara
                    </Text>
                  </TouchableOpacity>
                </View>
              )}
            </View>

            <View style={styles.card}>
              <Text style={styles.cardTitle}>Código manual</Text>
              <Text style={styles.cardText}>
                Úsalo si no puedes escanear el QR.
              </Text>
              <TextInput
                value={codigoManual}
                onChangeText={(text) =>
                  setCodigoManual(text.replace(/\D/g, "").slice(0, 6))
                }
                placeholder="123456"
                placeholderTextColor="#66708A"
                keyboardType="number-pad"
                maxLength={6}
                style={styles.input}
                editable={!loading}
              />
              <TouchableOpacity
                style={[
                  styles.primaryButton,
                  (loading || codigoManual.length !== 6) && styles.disabled,
                ]}
                disabled={loading || codigoManual.length !== 6}
                onPress={registrarManual}
              >
                <LinearGradient
                  colors={["#2B6CFF", "#7A35FF"]}
                  style={styles.buttonGradient}
                >
                  {loading ? (
                    <ActivityIndicator color="#FFFFFF" />
                  ) : (
                    <Text style={styles.primaryText}>Registrar asistencia</Text>
                  )}
                </LinearGradient>
              </TouchableOpacity>
            </View>

            <View style={styles.row}>
              <TouchableOpacity
                style={styles.outlineButton}
                onPress={() => {
                  setScanned(false);
                  procesando.current = false;
                  setCodigoManual("");
                }}
              >
                <Ionicons name="scan-outline" size={18} color="#C8D2EA" />
                <Text style={styles.outlineText}>Volver a escanear</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.outlineButton}
                onPress={() => router.replace("/(alumno)/home")}
              >
                <Ionicons name="home-outline" size={18} color="#C8D2EA" />
                <Text style={styles.outlineText}>Home</Text>
              </TouchableOpacity>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  bg: { flex: 1 },
  safe: { flex: 1 },
  content: { padding: 20, paddingBottom: 34 },
  header: { flexDirection: "row", gap: 14, marginBottom: 22 },
  backButton: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: "#171A2A",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
  },
  headerText: { flex: 1 },
  kicker: { color: "#8792B0", fontSize: 13, fontWeight: "800" },
  title: { color: "#FFFFFF", fontSize: 30, fontWeight: "900", marginTop: 6 },
  subtitle: { color: "#9AA6C2", fontSize: 15, lineHeight: 21, marginTop: 8 },
  cameraCard: {
    height: 390,
    borderRadius: 24,
    overflow: "hidden",
    backgroundColor: "#10162A",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
  },
  scanOverlay: {
    ...StyleSheet.absoluteFillObject,
    alignItems: "center",
    justifyContent: "center",
  },
  scanBox: {
    width: 235,
    height: 235,
    borderWidth: 4,
    borderColor: "#FFFFFF",
    borderRadius: 24,
    backgroundColor: "transparent",
  },
  permissionBox: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
  },
  permissionTitle: {
    color: "#FFFFFF",
    fontSize: 18,
    fontWeight: "800",
    marginTop: 14,
  },
  card: {
    backgroundColor: "#10162A",
    borderRadius: 22,
    padding: 18,
    marginTop: 18,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
  },
  cardTitle: { color: "#FFFFFF", fontSize: 18, fontWeight: "800" },
  cardText: { color: "#9AA6C2", fontSize: 14, marginTop: 5 },
  input: {
    height: 56,
    borderRadius: 16,
    backgroundColor: "#171A2A",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.1)",
    color: "#FFFFFF",
    fontSize: 22,
    fontWeight: "900",
    textAlign: "center",
    marginTop: 16,
  },
  primaryButton: { borderRadius: 16, overflow: "hidden", marginTop: 14 },
  buttonGradient: {
    height: 54,
    alignItems: "center",
    justifyContent: "center",
  },
  primaryText: { color: "#FFFFFF", fontSize: 16, fontWeight: "900" },
  disabled: { opacity: 0.55 },
  secondaryButton: {
    marginTop: 18,
    backgroundColor: "#232D4B",
    paddingHorizontal: 18,
    height: 46,
    borderRadius: 15,
    justifyContent: "center",
  },
  secondaryButtonText: { color: "#FFFFFF", fontWeight: "800" },
  row: { flexDirection: "row", gap: 12, marginTop: 16 },
  outlineButton: {
    flex: 1,
    height: 50,
    borderRadius: 16,
    backgroundColor: "#171A2A",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    gap: 8,
  },
  outlineText: { color: "#C8D2EA", fontWeight: "800" },
});
