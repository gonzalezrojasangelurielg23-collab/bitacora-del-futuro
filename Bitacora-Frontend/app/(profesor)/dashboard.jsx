import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { LinearGradient } from "expo-linear-gradient";
import { router, useFocusEffect } from "expo-router";
import { useCallback, useEffect, useState } from "react";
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

export default function DashboardProfesor() {
  const [usuario, setUsuario] = useState(null);
  const [clasesActivas, setClasesActivas] = useState([]);
  const [historial, setHistorial] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [vistaActual, setVistaActual] = useState("inicio"); // inicio | historial | reportes

  const cargarUsuario = async () => {
    const raw = await AsyncStorage.getItem("usuario");
    setUsuario(raw ? JSON.parse(raw) : null);
  };

  const cargarClasesActivas = async () => {
    try {
      const response = await api.get("/clases/activas");
      const data =
        response.data?.data || response.data?.clases || response.data || [];
      setClasesActivas(Array.isArray(data) ? data : []);
    } catch (error) {
      Alert.alert(
        "Error",
        error.response?.data?.mensaje || "Error al obtener clases activas",
      );
    }
  };

  const cargarHistorial = async () => {
    try {
      const response = await api.get("/clases/historial");
      const data = response.data?.data || [];
      setHistorial(Array.isArray(data) ? data : []);
    } catch (error) {
      Alert.alert(
        "Error",
        error.response?.data?.mensaje || "Error al obtener historial",
      );
    }
  };

  const cargarEstadisticas = async () => {
    try {
      const response = await api.get("/clases/estadisticas");
      setStats(response.data?.data || null);
    } catch {}
  };

  const cargarTodo = async () => {
    try {
      setLoading(true);
      await cargarUsuario();
      await cargarClasesActivas();
    } finally {
      setLoading(false);
    }
  };

  const refrescar = async () => {
    try {
      setRefreshing(true);
      await cargarClasesActivas();
      if (vistaActual === "historial") await cargarHistorial();
      if (vistaActual === "reportes") await cargarEstadisticas();
    } finally {
      setRefreshing(false);
    }
  };

  useEffect(() => {
    cargarTodo();
  }, []);

  useFocusEffect(
    useCallback(() => {
      cargarClasesActivas();
    }, []),
  );

  const cerrarSesion = async () => {
    Alert.alert("Cerrar sesión", "¿Estás seguro que deseas salir?", [
      { text: "Cancelar", style: "cancel" },
      {
        text: "Salir",
        style: "destructive",
        onPress: async () => {
          await AsyncStorage.multiRemove(["token", "rol", "usuario"]);
          router.replace("/");
        },
      },
    ]);
  };

  const nombreProfesor = () => {
    if (!usuario) return "Profesor";
    return (
      usuario.nombre_completo ||
      [usuario.nombre, usuario.apellido_pat, usuario.apellido_mat]
        .filter(Boolean)
        .join(" ") ||
      "Profesor"
    );
  };

  const acciones = [
    {
      titulo: "Crear clase",
      icono: "add-circle-outline",
      onPress: () => router.push("/(profesor)/clase"),
    },
    {
      titulo: "Ver clases activas",
      icono: "radio-outline",
      onPress: () => {
        setVistaActual("inicio");
        refrescar();
      },
    },
    {
      titulo: "Historial",
      icono: "time-outline",
      onPress: async () => {
        setVistaActual("historial");
        await cargarHistorial();
      },
    },
    {
      titulo: "Reportes",
      icono: "document-text-outline",
      onPress: async () => {
        setVistaActual("reportes");
        await cargarEstadisticas();
      },
    },
  ];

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
          {/* Header */}
          <View style={styles.header}>
            <View style={styles.headerText}>
              <Text style={styles.kicker}>CECyT 12</Text>
              <Text style={styles.title}>Hola, {nombreProfesor()}</Text>
              <Text style={styles.subtitle}>
                Panel de control para clases y asistencia QR.
              </Text>
            </View>

            <TouchableOpacity
              style={styles.logoutButton}
              onPress={cerrarSesion}
            >
              <Ionicons name="log-out-outline" size={22} color="#FFFFFF" />
            </TouchableOpacity>
          </View>

          {/* Stats card */}
          <View style={styles.statsCard}>
            <View>
              <Text style={styles.statsLabel}>Clases activas</Text>
              <Text style={styles.statsValue}>{clasesActivas.length}</Text>
            </View>
            <LinearGradient
              colors={["#2B6CFF", "#7A35FF"]}
              style={styles.statsIcon}
            >
              <Ionicons name="qr-code-outline" size={28} color="#FFFFFF" />
            </LinearGradient>
          </View>

          {/* Grid de acciones */}
          <View style={styles.grid}>
            {acciones.map((item) => (
              <TouchableOpacity
                key={item.titulo}
                style={[
                  styles.actionCard,
                  vistaActual === item.titulo.toLowerCase().replace(" ", "_") &&
                    styles.actionCardActive,
                ]}
                onPress={item.onPress}
              >
                <View style={styles.actionIcon}>
                  <Ionicons name={item.icono} size={22} color="#9CB8FF" />
                </View>
                <Text style={styles.actionTitle}>{item.titulo}</Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* ── Vista: Clases activas ── */}
          {vistaActual === "inicio" && (
            <>
              <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>Clases activas</Text>
                <TouchableOpacity onPress={refrescar}>
                  <Ionicons name="refresh" size={21} color="#C8D2EA" />
                </TouchableOpacity>
              </View>

              {loading ? (
                <View style={styles.loadingBox}>
                  <ActivityIndicator color="#7A35FF" />
                  <Text style={styles.muted}>Cargando clases...</Text>
                </View>
              ) : clasesActivas.length === 0 ? (
                <View style={styles.emptyBox}>
                  <Ionicons name="albums-outline" size={34} color="#66708A" />
                  <Text style={styles.emptyTitle}>Sin clases activas</Text>
                  <Text style={styles.emptyText}>
                    Cuando abras una clase, aparecerá aquí.
                  </Text>
                </View>
              ) : (
                clasesActivas.map((clase) => (
                  <TouchableOpacity
                    key={String(clase.Id_Clase || clase.id || clase.id_clase)}
                    style={styles.classCard}
                    onPress={() =>
                      router.push({
                        pathname: "/(profesor)/clase",
                        params: {
                          id_clase:
                            clase.Id_Clase || clase.id || clase.id_clase,
                        },
                      })
                    }
                  >
                    <View style={styles.classIcon}>
                      <Ionicons
                        name="school-outline"
                        size={22}
                        color="#FFFFFF"
                      />
                    </View>
                    <View style={styles.classInfo}>
                      <Text style={styles.classTitle}>
                        {clase.Nombre_Mat ||
                          clase.nombre_mat ||
                          clase.Nombre ||
                          clase.nombre ||
                          "Clase activa"}
                      </Text>
                      <Text style={styles.classMeta}>
                        {clase.Grupo || clase.grupo || "Grupo"} ·{" "}
                        {clase.total_asistencias || 0} alumnos
                      </Text>
                    </View>
                    <Ionicons
                      name="chevron-forward"
                      size={20}
                      color="#8792B0"
                    />
                  </TouchableOpacity>
                ))
              )}
            </>
          )}

          {/* ── Vista: Historial ── */}
          {vistaActual === "historial" && (
            <>
              <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>Historial de clases</Text>
                <TouchableOpacity onPress={cargarHistorial}>
                  <Ionicons name="refresh" size={21} color="#C8D2EA" />
                </TouchableOpacity>
              </View>

              {historial.length === 0 ? (
                <View style={styles.emptyBox}>
                  <Ionicons name="time-outline" size={34} color="#66708A" />
                  <Text style={styles.emptyTitle}>Sin historial</Text>
                  <Text style={styles.emptyText}>
                    Las clases finalizadas aparecerán aquí.
                  </Text>
                </View>
              ) : (
                historial.map((clase) => (
                  <View
                    key={String(clase.Id_Clase || clase.id_clase)}
                    style={styles.classCard}
                  >
                    <View
                      style={[styles.classIcon, { backgroundColor: "#1A2438" }]}
                    >
                      <Ionicons
                        name="checkmark-done-outline"
                        size={22}
                        color="#6EE7B7"
                      />
                    </View>
                    <View style={styles.classInfo}>
                      <Text style={styles.classTitle}>
                        {clase.Nombre_Mat || clase.nombre_mat || "Clase"}
                      </Text>
                      <Text style={styles.classMeta}>
                        {clase.Grupo || clase.grupo} ·{" "}
                        {clase.total_asistencias || 0} asistencias
                      </Text>
                      <Text style={styles.classFecha}>
                        {clase.Iniciada_En
                          ? new Date(clase.Iniciada_En).toLocaleDateString(
                              "es-MX",
                              {
                                day: "2-digit",
                                month: "short",
                                year: "numeric",
                              },
                            )
                          : "Sin fecha"}
                      </Text>
                    </View>
                  </View>
                ))
              )}
            </>
          )}

          {/* ── Vista: Reportes / Estadísticas ── */}
          {vistaActual === "reportes" && (
            <>
              <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>Estadísticas</Text>
                <TouchableOpacity onPress={cargarEstadisticas}>
                  <Ionicons name="refresh" size={21} color="#C8D2EA" />
                </TouchableOpacity>
              </View>

              {!stats ? (
                <View style={styles.emptyBox}>
                  <Ionicons
                    name="bar-chart-outline"
                    size={34}
                    color="#66708A"
                  />
                  <Text style={styles.emptyTitle}>Sin datos</Text>
                  <Text style={styles.emptyText}>
                    Las estadísticas aparecerán aquí.
                  </Text>
                </View>
              ) : (
                <>
                  <View style={styles.reporteGrid}>
                    <View style={styles.reporteCard}>
                      <Ionicons
                        name="school-outline"
                        size={24}
                        color="#93C5FD"
                      />
                      <Text style={styles.reporteValue}>
                        {stats.total_clases || 0}
                      </Text>
                      <Text style={styles.reporteLabel}>Total clases</Text>
                    </View>
                    <View style={styles.reporteCard}>
                      <Ionicons
                        name="radio-outline"
                        size={24}
                        color="#6EE7B7"
                      />
                      <Text style={styles.reporteValue}>
                        {stats.clases_activas || 0}
                      </Text>
                      <Text style={styles.reporteLabel}>Activas</Text>
                    </View>
                    <View style={styles.reporteCard}>
                      <Ionicons
                        name="checkmark-done-outline"
                        size={24}
                        color="#FBBF24"
                      />
                      <Text style={styles.reporteValue}>
                        {stats.clases_finalizadas || 0}
                      </Text>
                      <Text style={styles.reporteLabel}>Finalizadas</Text>
                    </View>
                    <View style={styles.reporteCard}>
                      <Ionicons
                        name="people-outline"
                        size={24}
                        color="#C4B5FD"
                      />
                      <Text style={styles.reporteValue}>
                        {stats.alumnos_unicos || 0}
                      </Text>
                      <Text style={styles.reporteLabel}>Alumnos</Text>
                    </View>
                    <View style={styles.reporteCard}>
                      <Ionicons
                        name="analytics-outline"
                        size={24}
                        color="#F9A8D4"
                      />
                      <Text style={styles.reporteValue}>
                        {stats.total_asistencias || 0}
                      </Text>
                      <Text style={styles.reporteLabel}>Asistencias</Text>
                    </View>
                    <View style={styles.reporteCard}>
                      <Ionicons
                        name="trending-up-outline"
                        size={24}
                        color="#86EFAC"
                      />
                      <Text style={styles.reporteValue}>
                        {stats.promedio_asistencia_por_clase || 0}
                      </Text>
                      <Text style={styles.reporteLabel}>Promedio/clase</Text>
                    </View>
                  </View>
                </>
              )}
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
  header: { flexDirection: "row", justifyContent: "space-between", gap: 16 },
  headerText: { flex: 1 },
  kicker: { color: "#8792B0", fontSize: 13, fontWeight: "800" },
  title: { color: "#FFFFFF", fontSize: 28, fontWeight: "900", marginTop: 6 },
  subtitle: { color: "#9AA6C2", fontSize: 15, lineHeight: 21, marginTop: 8 },
  logoutButton: {
    width: 46,
    height: 46,
    borderRadius: 16,
    backgroundColor: "#171A2A",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
  },
  statsCard: {
    marginTop: 24,
    padding: 20,
    borderRadius: 24,
    backgroundColor: "#10162A",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  statsLabel: { color: "#9AA6C2", fontSize: 14, fontWeight: "700" },
  statsValue: { color: "#FFFFFF", fontSize: 42, fontWeight: "900" },
  statsIcon: {
    width: 58,
    height: 58,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 12, marginTop: 16 },
  actionCard: {
    width: "48%",
    minHeight: 122,
    padding: 16,
    borderRadius: 20,
    backgroundColor: "#171A2A",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
  },
  actionCardActive: {
    borderColor: "#2B6CFF",
    backgroundColor: "rgba(43,108,255,0.1)",
  },
  actionIcon: {
    width: 42,
    height: 42,
    borderRadius: 15,
    backgroundColor: "rgba(43,108,255,0.14)",
    alignItems: "center",
    justifyContent: "center",
  },
  actionTitle: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "800",
    marginTop: 14,
  },
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 26,
    marginBottom: 12,
  },
  sectionTitle: { color: "#FFFFFF", fontSize: 20, fontWeight: "900" },
  loadingBox: {
    minHeight: 120,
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
  classCard: {
    flexDirection: "row",
    alignItems: "center",
    padding: 16,
    borderRadius: 20,
    marginBottom: 12,
    backgroundColor: "#10162A",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
  },
  classIcon: {
    width: 46,
    height: 46,
    borderRadius: 16,
    backgroundColor: "#232D4B",
    alignItems: "center",
    justifyContent: "center",
  },
  classInfo: { flex: 1, marginLeft: 14 },
  classTitle: { color: "#FFFFFF", fontSize: 16, fontWeight: "800" },
  classMeta: { color: "#9AA6C2", fontSize: 13, marginTop: 4 },
  classFecha: { color: "#66708A", fontSize: 12, marginTop: 3 },
  reporteGrid: { flexDirection: "row", flexWrap: "wrap", gap: 12 },
  reporteCard: {
    width: "48%",
    padding: 16,
    borderRadius: 20,
    backgroundColor: "#10162A",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
    alignItems: "center",
  },
  reporteValue: {
    color: "#FFFFFF",
    fontSize: 28,
    fontWeight: "900",
    marginTop: 8,
  },
  reporteLabel: {
    color: "#9AA6C2",
    fontSize: 12,
    fontWeight: "700",
    marginTop: 4,
  },
});
