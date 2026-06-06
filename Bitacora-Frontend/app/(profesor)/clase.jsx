import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import * as Location from "expo-location";
import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import QRCode from "react-native-qrcode-svg";
import { SafeAreaView } from "react-native-safe-area-context";
import api from "../../services/api";

export default function ClaseProfesor() {
  const { id_clase } = useLocalSearchParams();

  const [clase, setClase] = useState(null);
  const [loading, setLoading] = useState(Boolean(id_clase));
  const [actionLoading, setActionLoading] = useState(false);
  const [grupo, setGrupo] = useState("");
  const [materia, setMateria] = useState("");

  const classId = useMemo(() => {
    if (Array.isArray(id_clase)) return id_clase[0];
    return id_clase;
  }, [id_clase]);

  const esCrearClase = !classId;

  const obtenerIdClase = () => {
    return classId || clase?.Id_Clase || clase?.id || clase?.id_clase;
  };

  const normalizarClase = (payload) => {
    return payload?.data || payload?.clase || payload || null;
  };

  const cargarClase = async () => {
    if (!classId) return;
    try {
      setLoading(true);
      const response = await api.get(`/clases/${classId}`);
      const data = response.data?.data || null;
      setClase(data);
    } catch (error) {
      Alert.alert(
        "Error",
        error.response?.data?.mensaje ||
          "Error al obtener la información de la clase",
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    cargarClase();
  }, [classId]);

  const crearClase = async () => {
    if (!materia.trim() || !grupo.trim()) {
      Alert.alert("Datos incompletos", "Ingresa la materia y el grupo.");
      return;
    }

    try {
      setActionLoading(true);

      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") {
        Alert.alert(
          "Ubicación requerida",
          "Activa el permiso de ubicación para crear la clase.",
        );
        return;
      }

      const ubicacion = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.High,
      });

      const response = await api.post("/clases", {
        id_profesor_materia: 1,
        materia: materia.trim(),
        grupo: grupo.trim(),
        latitud: ubicacion.coords.latitude,
        longitud: ubicacion.coords.longitude,
        radio_metros: 100,
        duracion_ventana_segundos: 300,
      });

      const nuevaClase = normalizarClase(response.data?.data || response.data);
      setClase(nuevaClase);

      Alert.alert(
        "Clase creada",
        response.data?.mensaje || "La clase fue creada correctamente.",
      );
    } catch (error) {
      Alert.alert(
        "Error",
        error.response?.data?.mensaje || "Error al crear la clase",
      );
    } finally {
      setActionLoading(false);
    }
  };

  const ejecutarAccion = async (accion, titulo) => {
    const id = obtenerIdClase();
    if (!id) {
      Alert.alert("Clase", "No se encontró el identificador de la clase.");
      return;
    }

    try {
      setActionLoading(true);
      const response = await api.put(`/clases/${id}/${accion}`);
      const claseActualizada = normalizarClase(
        response.data?.data || response.data,
      );

      if (claseActualizada && claseActualizada.Id_Clase) {
        setClase(claseActualizada);
      } else {
        await cargarClase();
      }

      Alert.alert(
        titulo,
        response.data?.mensaje || "Operación realizada correctamente.",
      );
    } catch (error) {
      Alert.alert(
        "Error",
        error.response?.data?.mensaje || "Error al actualizar la clase",
      );
    } finally {
      setActionLoading(false);
    }
  };

  const estadoVisual = useMemo(() => {
    const permitir = clase?.Permitir_Asistencia ?? clase?.permitir_asistencia;
    const activa = clase?.Activa ?? clase?.activa;

    if (!activa) {
      return {
        texto: "Clase finalizada",
        icono: "checkmark-done-circle-outline",
        color: "#6EE7B7",
      };
    }
    if (permitir) {
      return {
        texto: "Ventana abierta",
        icono: "radio-outline",
        color: "#93C5FD",
      };
    }
    return {
      texto: "Ventana cerrada",
      icono: "lock-closed-outline",
      color: "#FBBF24",
    };
  }, [clase]);

  const codigo =
    clase?.Codigo_Respaldo || clase?.codigo_respaldo || "Sin código";
  const valorQR = codigo;

  return (
    <LinearGradient colors={["#080B16", "#090B14"]} style={styles.bg}>
      <SafeAreaView style={styles.safe}>
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.header}>
            <TouchableOpacity
              style={styles.backButton}
              onPress={() => router.back()}
            >
              <Ionicons name="chevron-back" size={24} color="#FFFFFF" />
            </TouchableOpacity>
            <View style={styles.headerText}>
              <Text style={styles.kicker}>
                {esCrearClase && !clase ? "Nueva sesión" : "Control de clase"}
              </Text>
              <Text style={styles.title}>
                {esCrearClase && !clase
                  ? "Crear clase"
                  : clase?.Nombre_Mat || clase?.nombre_mat || "Clase"}
              </Text>
              <Text style={styles.subtitle}>
                Administra la ventana de asistencia y el código QR.
              </Text>
            </View>
          </View>

          {loading ? (
            <View style={styles.loadingBox}>
              <ActivityIndicator color="#7A35FF" />
              <Text style={styles.muted}>Cargando clase...</Text>
            </View>
          ) : esCrearClase && !clase ? (
            <View style={styles.card}>
              <Text style={styles.sectionTitle}>Datos de la clase</Text>
              <TextInput
                value={materia}
                onChangeText={setMateria}
                placeholder="Materia (ej. Cálculo Diferencial)"
                placeholderTextColor="#66708A"
                style={styles.input}
              />
              <TextInput
                value={grupo}
                onChangeText={setGrupo}
                placeholder="Grupo (ej. 6IM14)"
                placeholderTextColor="#66708A"
                style={styles.input}
              />
              <View style={styles.infoCard}>
                <Ionicons name="location-outline" size={18} color="#8EA8FF" />
                <Text style={styles.infoText}>
                  Se usará tu ubicación actual como referencia del salón.
                </Text>
              </View>
              <TouchableOpacity
                style={[styles.primaryButton, actionLoading && styles.disabled]}
                onPress={crearClase}
                disabled={actionLoading}
              >
                <LinearGradient
                  colors={["#2B6CFF", "#7A35FF"]}
                  style={styles.buttonGradient}
                >
                  {actionLoading ? (
                    <ActivityIndicator color="#FFFFFF" />
                  ) : (
                    <>
                      <Ionicons
                        name="add-circle-outline"
                        size={20}
                        color="#FFFFFF"
                      />
                      <Text style={styles.primaryText}>Crear clase</Text>
                    </>
                  )}
                </LinearGradient>
              </TouchableOpacity>
            </View>
          ) : (
            <>
              <View style={styles.card}>
                <View style={styles.statusRow}>
                  <View style={styles.classInfo}>
                    <Text style={styles.sectionTitle}>
                      {clase?.Nombre_Mat || clase?.nombre_mat || "Clase activa"}
                    </Text>
                    <Text style={styles.sectionText}>
                      {clase?.Grupo || clase?.grupo || "Grupo no especificado"}
                    </Text>
                  </View>
                  <View
                    style={[
                      styles.statusPill,
                      { borderColor: estadoVisual.color },
                    ]}
                  >
                    <Ionicons
                      name={estadoVisual.icono}
                      size={16}
                      color={estadoVisual.color}
                    />
                    <Text
                      style={[styles.statusText, { color: estadoVisual.color }]}
                    >
                      {estadoVisual.texto}
                    </Text>
                  </View>
                </View>
              </View>

              <View style={styles.codeCard}>
                <Text style={styles.codeLabel}>Código QR de asistencia</Text>
                <View style={styles.qrBox}>
                  <QRCode
                    value={valorQR}
                    size={190}
                    backgroundColor="#FFFFFF"
                    color="#000000"
                  />
                </View>
                <Text selectable style={styles.codeText}>
                  {codigo}
                </Text>
                <Text style={styles.codeHint}>
                  Escanea este QR o usa el código de respaldo durante la clase.
                </Text>
              </View>

              <View style={styles.actions}>
                <TouchableOpacity
                  style={[
                    styles.actionButton,
                    actionLoading && styles.disabled,
                  ]}
                  onPress={() =>
                    ejecutarAccion("abrir-ventana", "Ventana abierta")
                  }
                  disabled={actionLoading}
                >
                  <Ionicons name="radio-outline" size={20} color="#FFFFFF" />
                  <Text style={styles.actionText}>Abrir ventana</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[
                    styles.actionButton,
                    actionLoading && styles.disabled,
                  ]}
                  onPress={() =>
                    ejecutarAccion("cerrar-ventana", "Ventana cerrada")
                  }
                  disabled={actionLoading}
                >
                  <Ionicons
                    name="lock-closed-outline"
                    size={20}
                    color="#FFFFFF"
                  />
                  <Text style={styles.actionText}>Cerrar ventana</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[
                    styles.dangerButton,
                    actionLoading && styles.disabled,
                  ]}
                  onPress={() =>
                    ejecutarAccion("finalizar", "Clase finalizada")
                  }
                  disabled={actionLoading}
                >
                  <Ionicons
                    name="checkmark-done-outline"
                    size={20}
                    color="#FFFFFF"
                  />
                  <Text style={styles.actionText}>Finalizar clase</Text>
                </TouchableOpacity>
              </View>

              <TouchableOpacity
                style={styles.primaryButton}
                onPress={() =>
                  router.push({
                    pathname: "/(profesor)/asistencias",
                    params: { id_clase: obtenerIdClase() },
                  })
                }
              >
                <LinearGradient
                  colors={["#2B6CFF", "#7A35FF"]}
                  style={styles.buttonGradient}
                >
                  <Ionicons name="people-outline" size={20} color="#FFFFFF" />
                  <Text style={styles.primaryText}>Ver asistencias</Text>
                </LinearGradient>
              </TouchableOpacity>
            </>
          )}
        </ScrollView>
      </SafeAreaView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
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
  loadingBox: {
    minHeight: 240,
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
  },
  muted: { color: "#9AA6C2" },
  card: {
    padding: 18,
    borderRadius: 22,
    backgroundColor: "#10162A",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
    marginBottom: 16,
  },
  sectionTitle: { color: "#FFFFFF", fontSize: 18, fontWeight: "900" },
  sectionText: { color: "#9AA6C2", fontSize: 14, marginTop: 5 },
  input: {
    height: 54,
    borderRadius: 16,
    backgroundColor: "#171A2A",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.1)",
    color: "#FFFFFF",
    fontSize: 16,
    paddingHorizontal: 16,
    marginTop: 14,
  },
  infoCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "#171A2A",
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "rgba(142,168,255,0.2)",
    padding: 12,
    marginTop: 14,
  },
  infoText: { color: "#8EA8FF", fontSize: 13, flex: 1 },
  primaryButton: { borderRadius: 17, overflow: "hidden", marginTop: 12 },
  buttonGradient: {
    minHeight: 56,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    gap: 8,
  },
  primaryText: { color: "#FFFFFF", fontSize: 16, fontWeight: "900" },
  disabled: { opacity: 0.55 },
  statusRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  classInfo: { flex: 1 },
  statusPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 7,
  },
  statusText: { fontSize: 12, fontWeight: "900" },
  codeCard: {
    minHeight: 360,
    borderRadius: 26,
    backgroundColor: "#171A2A",
    borderWidth: 1,
    borderColor: "rgba(122,53,255,0.35)",
    alignItems: "center",
    justifyContent: "center",
    padding: 22,
    marginBottom: 16,
  },
  codeLabel: { color: "#9AA6C2", fontSize: 13, fontWeight: "800" },
  qrBox: {
    width: 214,
    height: 214,
    borderRadius: 18,
    backgroundColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
    marginTop: 18,
  },
  codeText: {
    color: "#FFFFFF",
    fontSize: 24,
    fontWeight: "900",
    textAlign: "center",
    marginTop: 18,
  },
  codeHint: { color: "#8792B0", textAlign: "center", marginTop: 16 },
  actions: { gap: 12 },
  actionButton: {
    minHeight: 54,
    borderRadius: 17,
    backgroundColor: "#232D4B",
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    gap: 8,
  },
  dangerButton: {
    minHeight: 54,
    borderRadius: 17,
    backgroundColor: "#7F1D1D",
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    gap: 8,
  },
  actionText: { color: "#FFFFFF", fontSize: 15, fontWeight: "900" },
});
