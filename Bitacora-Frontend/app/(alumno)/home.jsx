import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { LinearGradient } from "expo-linear-gradient";
import * as Location from "expo-location";
import { router } from "expo-router";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import api from "../../services/api";
import { getDeviceId } from "../../services/device";

export default function AlumnoHome() {
  const [usuario, setUsuario] = useState(null);
  const [modalVisible, setModalVisible] = useState(false);
  const [manualCode, setManualCode] = useState("");
  const [howOpen, setHowOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [stats, setStats] = useState({
    total_registros: 0,
    a_tiempo: 0,
    tarde: 0,
    porcentaje_asistencia: 0,
  });
  const [historial, setHistorial] = useState([]);

  useEffect(() => {
    const loadDatos = async () => {
      try {
        const usuarioGuardado = await AsyncStorage.getItem("usuario");
        if (usuarioGuardado) {
          const u = JSON.parse(usuarioGuardado);
          setUsuario(u);
          cargarStats(u.boleta);
          cargarHistorial(u.boleta);
        }
      } catch (error) {
        setUsuario(null);
      }
    };
    loadDatos();
  }, []);

  const cargarStats = async (boleta) => {
    try {
      const response = await api.get(`/asistencias/dashboard/${boleta}`);
      if (response.data?.data) setStats(response.data.data);
    } catch {}
  };

  const cargarHistorial = async (boleta) => {
    try {
      const response = await api.get(`/asistencias/historial/${boleta}`);
      if (response.data?.data) setHistorial(response.data.data.slice(0, 5));
    } catch {}
  };

  const getNombreAlumno = () => {
    if (!usuario) return "Alumno";
    const nombreCompleto = [
      usuario.nombre,
      usuario.apellido_pat,
      usuario.apellido_mat,
    ]
      .filter(Boolean)
      .join(" ");
    return (
      usuario.nombre_completo || nombreCompleto || usuario.nombre || "Alumno"
    );
  };

  const getBoleta = () => usuario?.boleta || "Sin boleta";

  const openManualModal = () => {
    setManualCode("");
    setModalVisible(true);
  };

  const closeManualModal = () => {
    setManualCode("");
    setModalVisible(false);
  };

  const handleManualCodeSubmit = async () => {
    if (manualCode.length !== 6) {
      Alert.alert("Código inválido", "Ingresa un código de 6 dígitos.");
      return;
    }

    try {
      setLoading(true);

      // Pedir permiso de ubicación
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") {
        Alert.alert("Ubicación requerida", "Activa el permiso de ubicación.");
        return;
      }

      // Obtener ubicación
      const ubicacion = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.High,
      });

      const deviceId = await getDeviceId();
      const boleta = usuario?.boleta;

      if (!boleta || !deviceId) {
        Alert.alert("Sesión incompleta", "Vuelve a iniciar sesión.");
        return;
      }

      const response = await api.post("/asistencias/registrar", {
        codigo: manualCode,
        boleta,
        device_id: deviceId,
        latitud: ubicacion.coords.latitude,
        longitud: ubicacion.coords.longitude,
      });

      Alert.alert(
        "✅ Asistencia registrada",
        response.data?.mensaje || "Tu asistencia fue registrada correctamente.",
      );

      closeManualModal();

      // Recargar stats e historial
      cargarStats(boleta);
      cargarHistorial(boleta);
    } catch (error) {
      Alert.alert(
        "Error",
        error.response?.data?.mensaje ||
          error.response?.data?.message ||
          "Error al registrar asistencia",
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <LinearGradient colors={["#080B16", "#090B14"]} style={styles.background}>
      <SafeAreaView style={styles.safeArea}>
        <ScrollView
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.header}>
            <View style={styles.headerTop}>
              <View style={styles.headerText}>
                <Text style={styles.kicker}>CECyT 12</Text>
                <Text style={styles.title}>Hola, {getNombreAlumno()}</Text>
                <Text style={styles.subtitle}>
                  Registra tu asistencia escaneando el código QR de tu clase.
                </Text>
              </View>

              <View style={styles.connectionBadge}>
                <View style={styles.connectionDot} />
                <Text style={styles.connectionText}>Conectado</Text>
              </View>
            </View>
          </View>

          <View style={styles.studentCard}>
            <View style={styles.studentIcon}>
              <Ionicons name="person-outline" size={24} color="#FFFFFF" />
            </View>
            <View style={styles.studentInfo}>
              <Text style={styles.studentLabel}>Boleta</Text>
              <Text style={styles.studentValue}>{getBoleta()}</Text>
            </View>
          </View>

          <View style={styles.scanSection}>
            <TouchableOpacity
              activeOpacity={0.86}
              style={styles.scanButtonShadow}
              onPress={() => router.push("/(alumno)/escanear")}
            >
              <LinearGradient
                colors={["#2B6CFF", "#7A35FF"]}
                style={styles.scanButton}
              >
                <Ionicons name="qr-code-outline" size={56} color="#FFFFFF" />
              </LinearGradient>
            </TouchableOpacity>

            <Text style={styles.scanTitle}>Escanear QR</Text>
            <Text style={styles.scanSubtitle}>
              Toca el botón para registrar tu asistencia.
            </Text>

            <TouchableOpacity
              activeOpacity={0.86}
              style={styles.manualButton}
              onPress={openManualModal}
            >
              <Ionicons name="keypad-outline" size={20} color="#9CB8FF" />
              <Text style={styles.manualButtonText}>
                Ingresar código de clase
              </Text>
            </TouchableOpacity>
          </View>

          <View style={styles.statsCard}>
            <View style={styles.statItem}>
              <Ionicons
                name="checkmark-circle-outline"
                size={24}
                color="#6EE7B7"
              />
              <Text style={styles.statValue}>{stats.a_tiempo || 0}</Text>
              <Text style={styles.statLabel}>Presentes</Text>
            </View>

            <View style={styles.statDivider} />

            <View style={styles.statItem}>
              <Ionicons name="time-outline" size={24} color="#FBBF24" />
              <Text style={styles.statValue}>{stats.tarde || 0}</Text>
              <Text style={styles.statLabel}>Tarde</Text>
            </View>

            <View style={styles.statDivider} />

            <View style={styles.statItem}>
              <Ionicons name="analytics-outline" size={24} color="#93C5FD" />
              <Text style={styles.statValue}>
                {stats.porcentaje_asistencia || 0}%
              </Text>
              <Text style={styles.statLabel}>Asistencia</Text>
            </View>
          </View>

          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Actividad reciente</Text>
          </View>

          {historial.length === 0 ? (
            <View style={styles.emptyCard}>
              <Ionicons name="time-outline" size={34} color="#66708A" />
              <Text style={styles.emptyTitle}>Sin actividad reciente</Text>
              <Text style={styles.emptyText}>
                Tus registros de asistencia aparecerán en esta sección.
              </Text>
            </View>
          ) : (
            historial.map((item, index) => (
              <View key={index} style={styles.historialCard}>
                <View style={styles.historialIcon}>
                  <Ionicons name="school-outline" size={20} color="#FFFFFF" />
                </View>
                <View style={styles.historialInfo}>
                  <Text style={styles.historialMateria}>
                    {item.Nombre_Mat || item.nombre_mat || "Clase"}
                  </Text>
                  <Text style={styles.historialFecha}>
                    {item.Registrada_En
                      ? new Date(item.Registrada_En).toLocaleDateString(
                          "es-MX",
                          {
                            day: "2-digit",
                            month: "short",
                            hour: "2-digit",
                            minute: "2-digit",
                          },
                        )
                      : "Sin fecha"}
                  </Text>
                </View>
                <View
                  style={[
                    styles.historialPill,
                    item.Tarde ? styles.tardePill : styles.aTiempoPill,
                  ]}
                >
                  <Text
                    style={[
                      styles.historialPillText,
                      item.Tarde ? styles.tardeText : styles.aTiempoText,
                    ]}
                  >
                    {item.Tarde ? "Tarde" : "A tiempo"}
                  </Text>
                </View>
              </View>
            ))
          )}

          <TouchableOpacity
            activeOpacity={0.86}
            style={styles.howCard}
            onPress={() => setHowOpen((value) => !value)}
          >
            <View style={styles.howHeader}>
              <Text style={styles.howTitle}>¿Cómo funciona?</Text>
              <Ionicons
                name={howOpen ? "chevron-up-outline" : "chevron-down-outline"}
                size={22}
                color="#C8D2EA"
              />
            </View>

            {howOpen && (
              <View style={styles.stepsContainer}>
                <View style={styles.stepRow}>
                  <View style={styles.stepNumber}>
                    <Text style={styles.stepNumberText}>1</Text>
                  </View>
                  <Text style={styles.stepText}>Maestro abre la clase</Text>
                </View>
                <View style={styles.stepRow}>
                  <View style={styles.stepNumber}>
                    <Text style={styles.stepNumberText}>2</Text>
                  </View>
                  <Text style={styles.stepText}>Toca el botón y escanea</Text>
                </View>
                <View style={styles.stepRow}>
                  <View style={styles.stepNumber}>
                    <Text style={styles.stepNumberText}>3</Text>
                  </View>
                  <Text style={styles.stepText}>
                    La app valida tu ubicación
                  </Text>
                </View>
              </View>
            )}
          </TouchableOpacity>
        </ScrollView>

        <Modal
          visible={modalVisible}
          transparent
          animationType="fade"
          onRequestClose={closeManualModal}
        >
          <View style={styles.modalOverlay}>
            <View style={styles.modalCard}>
              <View style={styles.modalHeader}>
                <View style={styles.modalTitleBlock}>
                  <Text style={styles.modalTitle}>Código de clase</Text>
                  <Text style={styles.modalSubtitle}>
                    Ingresa el código de 6 dígitos que mostró el profesor.
                  </Text>
                </View>
                <TouchableOpacity
                  style={styles.modalClose}
                  onPress={closeManualModal}
                >
                  <Ionicons name="close" size={22} color="#FFFFFF" />
                </TouchableOpacity>
              </View>

              <TextInput
                value={manualCode}
                onChangeText={(text) =>
                  setManualCode(text.replace(/\D/g, "").slice(0, 6))
                }
                placeholder="123456"
                placeholderTextColor="#66708A"
                keyboardType="number-pad"
                maxLength={6}
                style={styles.codeInput}
              />

              <TouchableOpacity
                activeOpacity={0.86}
                style={[
                  styles.modalButton,
                  (manualCode.length !== 6 || loading) && styles.disabledButton,
                ]}
                disabled={manualCode.length !== 6 || loading}
                onPress={handleManualCodeSubmit}
              >
                <LinearGradient
                  colors={["#2B6CFF", "#7A35FF"]}
                  style={styles.modalButtonGradient}
                >
                  {loading ? (
                    <ActivityIndicator color="#FFFFFF" />
                  ) : (
                    <Text style={styles.modalButtonText}>
                      Registrar asistencia
                    </Text>
                  )}
                </LinearGradient>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>
      </SafeAreaView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  background: { flex: 1 },
  safeArea: { flex: 1 },
  content: { padding: 20, paddingBottom: 34 },
  header: { marginBottom: 18 },
  headerTop: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: 14,
  },
  headerText: { flex: 1 },
  kicker: {
    color: "#8792B0",
    fontSize: 13,
    fontWeight: "800",
    textTransform: "uppercase",
  },
  title: { color: "#FFFFFF", fontSize: 30, fontWeight: "900", marginTop: 6 },
  subtitle: { color: "#9AA6C2", fontSize: 15, lineHeight: 21, marginTop: 10 },
  connectionBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    backgroundColor: "#10162A",
    borderWidth: 1,
    borderColor: "rgba(110,231,183,0.22)",
    paddingHorizontal: 11,
    paddingVertical: 8,
    borderRadius: 999,
  },
  connectionDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: "#22C55E",
  },
  connectionText: { color: "#C8F7D1", fontSize: 12, fontWeight: "800" },
  studentCard: {
    backgroundColor: "#10162A",
    borderRadius: 22,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
    padding: 16,
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 24,
  },
  studentIcon: {
    width: 48,
    height: 48,
    borderRadius: 17,
    backgroundColor: "#232D4B",
    alignItems: "center",
    justifyContent: "center",
  },
  studentInfo: { marginLeft: 14, flex: 1 },
  studentLabel: { color: "#9AA6C2", fontSize: 13, fontWeight: "700" },
  studentValue: {
    color: "#FFFFFF",
    fontSize: 18,
    fontWeight: "900",
    marginTop: 3,
  },
  scanSection: { alignItems: "center", marginBottom: 22 },
  scanButtonShadow: {
    borderRadius: 999,
    shadowColor: "#7A35FF",
    shadowOpacity: 0.35,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 10 },
    elevation: 10,
  },
  scanButton: {
    width: 148,
    height: 148,
    borderRadius: 74,
    alignItems: "center",
    justifyContent: "center",
  },
  scanTitle: {
    color: "#FFFFFF",
    fontSize: 24,
    fontWeight: "900",
    marginTop: 18,
  },
  scanSubtitle: {
    color: "#9AA6C2",
    fontSize: 14,
    textAlign: "center",
    marginTop: 6,
  },
  manualButton: {
    marginTop: 16,
    minHeight: 48,
    paddingHorizontal: 18,
    borderRadius: 16,
    backgroundColor: "#10162A",
    borderWidth: 1,
    borderColor: "rgba(122,53,255,0.55)",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  manualButtonText: { color: "#C8D2EA", fontSize: 15, fontWeight: "800" },
  statsCard: {
    backgroundColor: "#10162A",
    borderRadius: 22,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
    padding: 16,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 24,
  },
  statItem: { flex: 1, alignItems: "center" },
  statValue: {
    color: "#FFFFFF",
    fontSize: 22,
    fontWeight: "900",
    marginTop: 6,
  },
  statLabel: {
    color: "#8792B0",
    fontSize: 12,
    fontWeight: "700",
    marginTop: 4,
  },
  statDivider: {
    width: 1,
    height: 44,
    backgroundColor: "rgba(255,255,255,0.08)",
  },
  sectionHeader: { marginBottom: 12 },
  sectionTitle: { color: "#FFFFFF", fontSize: 20, fontWeight: "900" },
  emptyCard: {
    backgroundColor: "#10162A",
    borderRadius: 22,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
    padding: 22,
    alignItems: "center",
    marginBottom: 16,
  },
  emptyTitle: {
    color: "#FFFFFF",
    fontSize: 17,
    fontWeight: "800",
    marginTop: 12,
  },
  emptyText: {
    color: "#9AA6C2",
    fontSize: 14,
    textAlign: "center",
    lineHeight: 20,
    marginTop: 6,
  },
  historialCard: {
    flexDirection: "row",
    alignItems: "center",
    padding: 14,
    borderRadius: 18,
    marginBottom: 10,
    backgroundColor: "#10162A",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
  },
  historialIcon: {
    width: 40,
    height: 40,
    borderRadius: 14,
    backgroundColor: "#232D4B",
    alignItems: "center",
    justifyContent: "center",
  },
  historialInfo: { flex: 1, marginLeft: 12 },
  historialMateria: { color: "#FFFFFF", fontSize: 14, fontWeight: "800" },
  historialFecha: { color: "#9AA6C2", fontSize: 12, marginTop: 3 },
  historialPill: {
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderWidth: 1,
  },
  aTiempoPill: {
    borderColor: "rgba(110,231,183,0.45)",
    backgroundColor: "rgba(110,231,183,0.1)",
  },
  tardePill: {
    borderColor: "rgba(251,191,36,0.45)",
    backgroundColor: "rgba(251,191,36,0.1)",
  },
  historialPillText: { fontSize: 11, fontWeight: "900" },
  aTiempoText: { color: "#6EE7B7" },
  tardeText: { color: "#FBBF24" },
  howCard: {
    backgroundColor: "#171A2A",
    borderRadius: 22,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
    padding: 18,
  },
  howHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  howTitle: { color: "#FFFFFF", fontSize: 18, fontWeight: "900" },
  stepsContainer: { marginTop: 18, gap: 14 },
  stepRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  stepNumber: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: "rgba(43,108,255,0.18)",
    borderWidth: 1,
    borderColor: "rgba(122,53,255,0.45)",
    alignItems: "center",
    justifyContent: "center",
  },
  stepNumberText: { color: "#FFFFFF", fontSize: 13, fontWeight: "900" },
  stepText: { color: "#C8D2EA", fontSize: 14, fontWeight: "700", flex: 1 },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.72)",
    alignItems: "center",
    justifyContent: "center",
    padding: 20,
  },
  modalCard: {
    width: "100%",
    backgroundColor: "#10162A",
    borderRadius: 24,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.1)",
    padding: 20,
  },
  modalHeader: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: 14,
  },
  modalTitleBlock: { flex: 1 },
  modalTitle: { color: "#FFFFFF", fontSize: 22, fontWeight: "900" },
  modalSubtitle: {
    color: "#9AA6C2",
    fontSize: 14,
    lineHeight: 20,
    marginTop: 7,
  },
  modalClose: {
    width: 38,
    height: 38,
    borderRadius: 14,
    backgroundColor: "#171A2A",
    alignItems: "center",
    justifyContent: "center",
  },
  codeInput: {
    height: 58,
    borderRadius: 17,
    backgroundColor: "#171A2A",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.1)",
    color: "#FFFFFF",
    fontSize: 24,
    fontWeight: "900",
    textAlign: "center",
    marginTop: 22,
  },
  modalButton: { borderRadius: 17, overflow: "hidden", marginTop: 16 },
  disabledButton: { opacity: 0.55 },
  modalButtonGradient: {
    minHeight: 54,
    alignItems: "center",
    justifyContent: "center",
  },
  modalButtonText: { color: "#FFFFFF", fontSize: 16, fontWeight: "900" },
});
