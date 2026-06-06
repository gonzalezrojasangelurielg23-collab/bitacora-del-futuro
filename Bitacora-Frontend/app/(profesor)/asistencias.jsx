import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import api from "../../services/api";

export default function AsistenciasProfesor() {
  const { id_clase } = useLocalSearchParams();

  const [asistencias, setAsistencias] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const classId = useMemo(() => {
    if (Array.isArray(id_clase)) return id_clase[0];
    return id_clase;
  }, [id_clase]);

  const normalizarLista = (payload) => {
    const data =
      payload?.data?.asistencias ||
      payload?.data ||
      payload?.asistencias ||
      payload;
    return Array.isArray(data) ? data : [];
  };

  const cargarAsistencias = async () => {
    if (!classId) {
      Alert.alert(
        "Asistencias",
        "No se encontró el identificador de la clase.",
      );
      setLoading(false);
      return;
    }

    try {
      const response = await api.get(`/asistencias/clase/${classId}`);
      setAsistencias(normalizarLista(response.data));
    } catch (error) {
      Alert.alert(
        "Error",
        error.response?.data?.mensaje ||
          error.response?.data?.message ||
          "Error al obtener asistencias",
      );
    } finally {
      setLoading(false);
    }
  };

  const refrescar = async () => {
    try {
      setRefreshing(true);
      await cargarAsistencias();
    } finally {
      setRefreshing(false);
    }
  };

  useEffect(() => {
    cargarAsistencias();
  }, [classId]);

  const resumen = useMemo(() => {
    const total = asistencias.length;

    const aTiempo = asistencias.filter((item) => {
      const estado = String(item.Estado || item.estado || "").toLowerCase();
      return estado.includes("tiempo") || estado === "presente";
    }).length;

    const tarde = asistencias.filter((item) => {
      const estado = String(item.Estado || item.estado || "").toLowerCase();
      return estado.includes("tarde");
    }).length;

    return { total, aTiempo, tarde };
  }, [asistencias]);

  const obtenerNombre = (item) => {
    return (
      item.nombre_completo ||
      item.Nombre_Completo ||
      [
        item.nombre || item.Nombre,
        item.apellido_pat || item.Apellido_Pat,
        item.apellido_mat || item.Apellido_Mat,
      ]
        .filter(Boolean)
        .join(" ") ||
      "Alumno"
    );
  };

  const obtenerEstado = (item) => {
    const estado = String(
      item.Estado || item.estado || "a tiempo",
    ).toLowerCase();
    return estado.includes("tarde") ? "tarde" : "a tiempo";
  };

  return (
    <LinearGradient colors={["#080B16", "#090B14"]} style={styles.bg}>
      <SafeAreaView style={styles.safe}>
        <ScrollView
          contentContainerStyle={styles.content}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={refrescar}
              tintColor="#7A35FF"
            />
          }
        >
          <View style={styles.header}>
            <TouchableOpacity
              style={styles.backButton}
              onPress={() => router.back()}
            >
              <Ionicons name="chevron-back" size={24} color="#FFFFFF" />
            </TouchableOpacity>

            <View style={styles.headerText}>
              <Text style={styles.kicker}>Reporte de clase</Text>
              <Text style={styles.title}>Asistencias</Text>
              <Text style={styles.subtitle}>
                Consulta alumnos registrados y su estado de llegada.
              </Text>
            </View>
          </View>

          <View style={styles.summaryRow}>
            <View style={styles.summaryCard}>
              <Text style={styles.summaryLabel}>Total</Text>
              <Text style={styles.summaryValue}>{resumen.total}</Text>
            </View>

            <View style={styles.summaryCard}>
              <Text style={styles.summaryLabel}>A tiempo</Text>
              <Text style={styles.summaryValue}>{resumen.aTiempo}</Text>
            </View>

            <View style={styles.summaryCard}>
              <Text style={styles.summaryLabel}>Tarde</Text>
              <Text style={styles.summaryValue}>{resumen.tarde}</Text>
            </View>
          </View>

          <View style={styles.actionsRow}>
            <TouchableOpacity style={styles.primaryButton} onPress={refrescar}>
              <LinearGradient
                colors={["#2B6CFF", "#7A35FF"]}
                style={styles.buttonGradient}
              >
                <Ionicons name="refresh" size={19} color="#FFFFFF" />
                <Text style={styles.primaryText}>Actualizar</Text>
              </LinearGradient>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.outlineButton}
              onPress={() => router.back()}
            >
              <Ionicons name="arrow-back" size={18} color="#C8D2EA" />
              <Text style={styles.outlineText}>Regresar</Text>
            </TouchableOpacity>
          </View>

          <Text style={styles.sectionTitle}>Lista de alumnos</Text>

          {loading ? (
            <View style={styles.loadingBox}>
              <ActivityIndicator color="#7A35FF" />
              <Text style={styles.muted}>Cargando asistencias...</Text>
            </View>
          ) : asistencias.length === 0 ? (
            <View style={styles.emptyBox}>
              <Ionicons name="people-outline" size={34} color="#66708A" />
              <Text style={styles.emptyTitle}>Sin registros</Text>
              <Text style={styles.emptyText}>
                Aún no hay asistencias registradas para esta clase.
              </Text>
            </View>
          ) : (
            asistencias.map((item, index) => {
              const estado = obtenerEstado(item);
              const esTarde = estado === "tarde";

              return (
                <View
                  key={String(
                    item.Id_Asistencia || item.id || `${item.boleta}-${index}`,
                  )}
                  style={styles.attendanceCard}
                >
                  <View style={styles.avatar}>
                    <Ionicons name="person-outline" size={20} color="#FFFFFF" />
                  </View>

                  <View style={styles.attendanceInfo}>
                    <Text style={styles.studentName}>
                      {obtenerNombre(item)}
                    </Text>
                    <Text style={styles.studentMeta}>
                      {item.boleta || item.Boleta || "Sin boleta"} ·{" "}
                      {item.Hora || item.hora || item.fecha_hora || "Sin hora"}
                    </Text>
                  </View>

                  <View
                    style={[
                      styles.statusPill,
                      esTarde ? styles.latePill : styles.onTimePill,
                    ]}
                  >
                    <Text
                      style={[
                        styles.statusText,
                        esTarde ? styles.lateText : styles.onTimeText,
                      ]}
                    >
                      {estado}
                    </Text>
                  </View>
                </View>
              );
            })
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
  summaryRow: { flexDirection: "row", gap: 10 },
  summaryCard: {
    flex: 1,
    padding: 15,
    borderRadius: 18,
    backgroundColor: "#10162A",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
  },
  summaryLabel: { color: "#9AA6C2", fontSize: 12, fontWeight: "800" },
  summaryValue: {
    color: "#FFFFFF",
    fontSize: 28,
    fontWeight: "900",
    marginTop: 6,
  },
  actionsRow: {
    flexDirection: "row",
    gap: 12,
    marginTop: 16,
    marginBottom: 24,
  },
  primaryButton: { flex: 1, borderRadius: 16, overflow: "hidden" },
  buttonGradient: {
    minHeight: 52,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    gap: 8,
  },
  primaryText: { color: "#FFFFFF", fontSize: 15, fontWeight: "900" },
  outlineButton: {
    flex: 1,
    minHeight: 52,
    borderRadius: 16,
    backgroundColor: "#171A2A",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    gap: 8,
  },
  outlineText: { color: "#C8D2EA", fontSize: 15, fontWeight: "800" },
  sectionTitle: {
    color: "#FFFFFF",
    fontSize: 20,
    fontWeight: "900",
    marginBottom: 12,
  },
  loadingBox: {
    minHeight: 180,
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
  },
  muted: { color: "#9AA6C2" },
  emptyBox: {
    padding: 24,
    borderRadius: 22,
    backgroundColor: "#10162A",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
  },
  emptyTitle: {
    color: "#FFFFFF",
    fontSize: 17,
    fontWeight: "800",
    marginTop: 12,
  },
  emptyText: { color: "#9AA6C2", textAlign: "center", marginTop: 6 },
  attendanceCard: {
    flexDirection: "row",
    alignItems: "center",
    padding: 15,
    borderRadius: 19,
    marginBottom: 11,
    backgroundColor: "#10162A",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
  },
  avatar: {
    width: 42,
    height: 42,
    borderRadius: 15,
    backgroundColor: "#232D4B",
    alignItems: "center",
    justifyContent: "center",
  },
  attendanceInfo: { flex: 1, marginLeft: 12 },
  studentName: { color: "#FFFFFF", fontSize: 15, fontWeight: "800" },
  studentMeta: { color: "#9AA6C2", fontSize: 13, marginTop: 4 },
  statusPill: {
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderWidth: 1,
  },
  onTimePill: {
    borderColor: "rgba(110,231,183,0.45)",
    backgroundColor: "rgba(110,231,183,0.1)",
  },
  latePill: {
    borderColor: "rgba(251,191,36,0.45)",
    backgroundColor: "rgba(251,191,36,0.1)",
  },
  statusText: { fontSize: 12, fontWeight: "900" },
  onTimeText: { color: "#6EE7B7" },
  lateText: { color: "#FBBF24" },
});
