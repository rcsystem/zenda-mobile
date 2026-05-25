import { useCallback, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  RefreshControl,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect } from "@react-navigation/native";

import EstadoBadge from "../../components/EstadoBadge";
import Tarjeta from "../../components/ui/Tarjeta";
import {
  listarVacaciones,
  obtenerDiasVacacion,
  obtenerEstadoVacacion,
  obtenerFechaFinVacacion,
  obtenerFechaInicioVacacion,
  obtenerMotivoVacacion,
  obtenerSaldoVacaciones,
  type SaldoVacaciones,
  type Vacacion,
} from "../../api/vacaciones";
import { colores, espaciado, radios, sombras } from "../../theme/theme";

function mensajeError(error: any) {
  return (
    error?.response?.data?.message ||
    error?.message ||
    "No se pudieron cargar vacaciones"
  );
}

function TarjetaSaldo({ saldo }: { saldo: SaldoVacaciones | null }) {
  if (!saldo) return null;

  return (
    <Tarjeta style={styles.tarjetaSaldo}>
      <View style={styles.saldoItemPrincipal}>
        <Text style={styles.saldoNumero}>{saldo.available_days}</Text>
        <Text style={styles.saldoEtiqueta}>días disponibles</Text>
      </View>

      <View style={styles.saldoGrid}>
        <View style={styles.saldoItem}>
          <Text style={styles.saldoMiniNumero}>{saldo.used_days}</Text>
          <Text style={styles.saldoMiniEtiqueta}>usados</Text>
        </View>
        <View style={styles.saldoItem}>
          <Text style={styles.saldoMiniNumero}>{saldo.pending_days}</Text>
          <Text style={styles.saldoMiniEtiqueta}>pendientes</Text>
        </View>
        <View style={styles.saldoItem}>
          <Text style={styles.saldoMiniNumero}>{saldo.total_days}</Text>
          <Text style={styles.saldoMiniEtiqueta}>totales</Text>
        </View>
      </View>
    </Tarjeta>
  );
}

export default function VacacionesListaScreen({ navigation }: any) {
  const [vacaciones, setVacaciones] = useState<Vacacion[]>([]);
  const [saldo, setSaldo] = useState<SaldoVacaciones | null>(null);
  const [cargando, setCargando] = useState(true);
  const [refrescando, setRefrescando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const cargar = useCallback(async () => {
    try {
      setError(null);
      const [resVacaciones, resSaldo] = await Promise.all([
        listarVacaciones(1),
        obtenerSaldoVacaciones().catch(() => null),
      ]);
      setVacaciones(Array.isArray(resVacaciones?.data) ? resVacaciones.data : []);
      setSaldo(resSaldo);
    } catch (e: any) {
      setError(mensajeError(e));
      setVacaciones([]);
    } finally {
      setCargando(false);
      setRefrescando(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void cargar();
    }, [cargar]),
  );

  const refrescar = async () => {
    setRefrescando(true);
    await cargar();
  };

  if (cargando) {
    return (
      <View style={styles.centro}>
        <ActivityIndicator size="large" color={colores.primario} />
        <Text style={styles.textoCargando}>Cargando vacaciones...</Text>
      </View>
    );
  }

  return (
    <View style={styles.raiz}>
      <FlatList
        data={vacaciones}
        keyExtractor={(item, index) => String(item.id ?? index)}
        refreshControl={<RefreshControl refreshing={refrescando} onRefresh={refrescar} />}
        contentContainerStyle={styles.contenidoLista}
        ListHeaderComponent={
          <View>
            <View style={styles.encabezado}>
              <Text style={styles.titulo}>Mis vacaciones</Text>
              <Text style={styles.subtitulo}>
                Consulta tu saldo, solicitudes y estatus de autorización.
              </Text>
            </View>

            <TarjetaSaldo saldo={saldo} />

            {!!error && <Text style={styles.error}>{error}</Text>}
          </View>
        }
        ListEmptyComponent={
          <Tarjeta style={styles.vacioTarjeta}>
            <Ionicons name="airplane-outline" size={30} color={colores.textoSecundario} />
            <Text style={styles.vacioTitulo}>Aún no hay solicitudes</Text>
            <Text style={styles.vacioTexto}>
              Cuando solicites vacaciones, aparecerán aquí con su estatus.
            </Text>
          </Tarjeta>
        }
        renderItem={({ item }) => {
          const dias = obtenerDiasVacacion(item);
          const motivo = obtenerMotivoVacacion(item);

          return (
            <Tarjeta style={styles.tarjeta}>
              <View style={styles.filaSuperior}>
                <Text style={styles.categoria}>Vacaciones</Text>
                <EstadoBadge estado={obtenerEstadoVacacion(item)} />
              </View>

              <View style={styles.filaDato}>
                <Ionicons name="calendar-outline" size={15} color={colores.textoSecundario} />
                <Text style={styles.textoDato}>
                  {obtenerFechaInicioVacacion(item)} → {obtenerFechaFinVacacion(item)}
                </Text>
              </View>

              <View style={styles.filaDato}>
                <Ionicons name="hourglass-outline" size={15} color={colores.textoSecundario} />
                <Text style={styles.textoDato}>{dias || "-"} días solicitados</Text>
              </View>

              {!!motivo && (
                <Text style={styles.observaciones} numberOfLines={3}>
                  {motivo}
                </Text>
              )}

              <Text style={styles.idTexto}>ID: {item.id ?? "-"}</Text>
            </Tarjeta>
          );
        }}
      />

      <TouchableOpacity
        onPress={() => navigation.navigate("VacacionCrear")}
        style={styles.botonFlotante}
        activeOpacity={0.9}
      >
        <Ionicons name="add" size={28} color="#FFFFFF" />
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  raiz: { flex: 1, backgroundColor: colores.fondo },
  centro: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colores.fondo,
  },
  textoCargando: { marginTop: 10, color: colores.textoSecundario },
  contenidoLista: {
    paddingHorizontal: espaciado.md,
    paddingBottom: 110,
    paddingTop: espaciado.md,
    flexGrow: 1,
  },
  encabezado: { paddingBottom: espaciado.sm },
  titulo: { fontSize: 22, fontWeight: "800", color: colores.texto },
  subtitulo: { marginTop: 4, color: colores.textoSecundario, lineHeight: 20 },
  error: { color: colores.error, marginBottom: espaciado.sm, fontWeight: "600" },
  tarjetaSaldo: { marginBottom: espaciado.md, gap: espaciado.md },
  saldoItemPrincipal: {
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colores.infoSuave,
    borderRadius: radios.lg,
    paddingVertical: espaciado.md,
  },
  saldoNumero: { fontSize: 34, fontWeight: "900", color: colores.info },
  saldoEtiqueta: { color: colores.info, fontWeight: "700" },
  saldoGrid: { flexDirection: "row", gap: espaciado.sm },
  saldoItem: {
    flex: 1,
    backgroundColor: colores.grisSuave,
    borderRadius: radios.md,
    padding: espaciado.sm,
    alignItems: "center",
  },
  saldoMiniNumero: { fontSize: 18, fontWeight: "900", color: colores.texto },
  saldoMiniEtiqueta: { fontSize: 12, color: colores.textoSecundario },
  tarjeta: { marginBottom: espaciado.sm },
  filaSuperior: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
  },
  categoria: { flex: 1, fontWeight: "800", fontSize: 16, color: colores.texto, marginRight: 8 },
  filaDato: { marginTop: 12, flexDirection: "row", alignItems: "center" },
  textoDato: { fontSize: 13, color: colores.texto, flex: 1, marginLeft: 8 },
  observaciones: { color: colores.textoSecundario, marginTop: 10, lineHeight: 20 },
  idTexto: { marginTop: 10, fontSize: 12, color: colores.textoSecundario },
  vacioTarjeta: { marginTop: 24, alignItems: "center", paddingVertical: 28 },
  vacioTitulo: { fontWeight: "800", fontSize: 16, color: colores.texto, marginTop: 10 },
  vacioTexto: { color: colores.textoSecundario, textAlign: "center", lineHeight: 20, marginTop: 8 },
  botonFlotante: {
    position: "absolute",
    bottom: 20,
    right: 20,
    width: 58,
    height: 58,
    borderRadius: radios.pill,
    backgroundColor: colores.primario,
    alignItems: "center",
    justifyContent: "center",
    ...sombras.flotante,
  },
});
