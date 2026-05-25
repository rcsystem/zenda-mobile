import { useCallback, useEffect, useState } from "react";
import {
  View,
  Text,
  FlatList,
  ActivityIndicator,
  TouchableOpacity,
  RefreshControl,
  StyleSheet,
  Alert,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect } from "@react-navigation/native";

import EstadoBadge from "../../components/EstadoBadge";
import MovimientoBadge, { Movimiento } from "../../components/MovimientoBadge";
import Tarjeta from "../../components/ui/Tarjeta";
import {
  cancelarPermiso,
  listarPermisos,
  obtenerEstadoPermiso,
  obtenerIdPermiso,
  obtenerObservacionesPermiso,
  obtenerTipoPermiso,
} from "../../api/permisos";
import { colores, espaciado, radios, sombras } from "../../theme/theme";

type PermisoItem = {
  id_es?: number;
  id?: number;
  tipo_permiso?: string;
  estatus?: string;
  observaciones?: string;
  inasistencia_del?: string | null;
  inasistencia_al?: string | null;
  del?: string | null;
  al?: string | null;
  fecha_del?: string | null;
  fecha_al?: string | null;
  fecha_entrada?: string | null;
  hora_entrada?: string | null;
  fecha_salida?: string | null;
  hora_salida?: string | null;
};

function esFechaValida(valor: unknown): boolean {
  if (valor === null || valor === undefined) return false;
  const texto = String(valor).trim();
  if (!texto) return false;
  return texto !== "0000-00-00" && texto !== "0000-00-00 00:00:00";
}

function inferirMovimiento(item: PermisoItem): Movimiento {
  const del = item.inasistencia_del ?? item.del ?? item.fecha_del ?? null;
  const al = item.inasistencia_al ?? item.al ?? item.fecha_al ?? null;

  if (esFechaValida(del) && esFechaValida(al)) return "INASISTENCIA";

  const tieneEntrada = esFechaValida(item.fecha_entrada);
  const tieneSalida = esFechaValida(item.fecha_salida);

  if (tieneEntrada && tieneSalida) return "SALIDA_ENTRADA";
  if (tieneEntrada) return "ENTRADA";
  if (tieneSalida) return "SALIDA";

  return "OTRO";
}

function textoFechas(item: PermisoItem): string {
  const movimiento = inferirMovimiento(item);

  if (movimiento === "INASISTENCIA") {
    const del = item.inasistencia_del ?? item.del ?? item.fecha_del ?? "-";
    const al = item.inasistencia_al ?? item.al ?? item.fecha_al ?? "-";
    return `Del ${del} al ${al}`;
  }

  if (movimiento === "ENTRADA") {
    return `${item.fecha_entrada ?? "-"} · ${item.hora_entrada ?? "-"}`;
  }

  if (movimiento === "SALIDA") {
    return `${item.fecha_salida ?? "-"} · ${item.hora_salida ?? "-"}`;
  }

  if (movimiento === "SALIDA_ENTRADA") {
    return `${item.fecha_salida ?? "-"} ${item.hora_salida ?? "-"} → ${item.fecha_entrada ?? "-"} ${item.hora_entrada ?? "-"}`;
  }

  return "Sin fecha";
}

function mensajeError(error: any) {
  return (
    error?.response?.data?.message ||
    error?.message ||
    "No se pudieron cargar permisos"
  );
}

export default function PermisosListaScreen({ navigation }: any) {
  const [permisos, setPermisos] = useState<PermisoItem[]>([]);
  const [cargando, setCargando] = useState(true);
  const [refrescando, setRefrescando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const cargar = useCallback(async () => {
    try {
      setError(null);
      const res = await listarPermisos(1);
      const lista = Array.isArray(res?.data) ? res.data : [];
      setPermisos(lista);
    } catch (e: any) {
      console.log(
        "Error al cargar permisos:",
        e?.response?.data || e?.message || e,
      );
      setError(mensajeError(e));
      setPermisos([]);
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

  const confirmarCancelacion = (item: PermisoItem) => {
    const id = Number(item.id_es ?? item.id ?? 0);
    if (!id) return;

    Alert.alert(
      "Cancelar permiso",
      "La solicitud se ocultará del sistema móvil y quedará conservada en Zenda como eliminación lógica.",
      [
        { text: "No", style: "cancel" },
        {
          text: "Sí, cancelar",
          style: "destructive",
          onPress: async () => {
            try {
              await cancelarPermiso(id);
              setPermisos((prev) => prev.filter((p) => Number(p.id_es ?? p.id) !== id));
            } catch (e: any) {
              Alert.alert("No se pudo cancelar", mensajeError(e));
            }
          },
        },
      ],
    );
  };

  if (cargando) {
    return (
      <View style={styles.centro}>
        <ActivityIndicator size="large" color={colores.primario} />
        <Text style={styles.textoCargando}>Cargando permisos...</Text>
      </View>
    );
  }

  return (
    <View style={styles.raiz}>
      <View style={styles.encabezado}>
        <Text style={styles.titulo}>Mis permisos</Text>
        <Text style={styles.subtitulo}>
          Consulta el detalle y el estatus de tus solicitudes.
        </Text>
      </View>

      {!!error && <Text style={styles.error}>{error}</Text>}

      <FlatList
        data={permisos}
        keyExtractor={(item, index) => String(item.id_es ?? item.id ?? index)}
        contentContainerStyle={styles.contenidoLista}
        refreshControl={
          <RefreshControl refreshing={refrescando} onRefresh={refrescar} />
        }
        ListEmptyComponent={
          <Tarjeta style={styles.vacioTarjeta}>
            <Ionicons
              name="document-text-outline"
              size={28}
              color={colores.textoSecundario}
            />
            <Text style={styles.vacioTitulo}>Aún no hay permisos</Text>
            <Text style={styles.vacioTexto}>
              Cuando generes una solicitud, aparecerá aquí con su estatus.
            </Text>
          </Tarjeta>
        }
        renderItem={({ item }) => {
          const movimiento = inferirMovimiento(item);
          const fechas = textoFechas(item);
          const categoria = obtenerTipoPermiso(item as any).trim() || "Permiso";
          const estado = obtenerEstadoPermiso(item as any);
          const id = obtenerIdPermiso(item as any);
          const puedeCancelar = estado.toLowerCase() === "pendiente" || estado.toLowerCase() === "pending";

          return (
            <Tarjeta style={styles.tarjeta}>
              <View style={styles.filaSuperior}>
                <Text style={styles.categoria}>{categoria}</Text>
                <EstadoBadge estado={estado} />
              </View>

              <View style={styles.filaBadges}>
                <MovimientoBadge movimiento={movimiento} />
              </View>

              {!!obtenerObservacionesPermiso(item as any) && (
                <Text style={styles.observaciones} numberOfLines={3}>
                  {obtenerObservacionesPermiso(item as any)}
                </Text>
              )}

              <View style={styles.filaDato}>
                <Ionicons
                  name="calendar-outline"
                  size={15}
                  color={colores.textoSecundario}
                />
                <Text style={styles.textoDato}>{fechas}</Text>
              </View>

              <Text style={styles.idTexto}>
                ID: {id || "-"}
              </Text>

              {puedeCancelar && (
                <TouchableOpacity
                  onPress={() => confirmarCancelacion(item)}
                  style={styles.botonCancelar}
                  activeOpacity={0.85}
                >
                  <Ionicons name="trash-outline" size={15} color={colores.error} />
                  <Text style={styles.botonCancelarTexto}>Cancelar solicitud</Text>
                </TouchableOpacity>
              )}
            </Tarjeta>
          );
        }}
      />

      <TouchableOpacity
        onPress={() => navigation.navigate("PermisoCrear")}
        style={styles.botonFlotante}
        activeOpacity={0.9}
      >
        <Ionicons name="add" size={28} color="#FFFFFF" />
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  raiz: {
    flex: 1,
    backgroundColor: colores.fondo,
  },
  centro: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colores.fondo,
  },
  textoCargando: {
    marginTop: 10,
    color: colores.textoSecundario,
  },
  encabezado: {
    paddingHorizontal: espaciado.md,
    paddingTop: espaciado.md,
    paddingBottom: espaciado.sm,
  },
  titulo: {
    fontSize: 22,
    fontWeight: "800",
    color: colores.texto,
  },
  subtitulo: {
    marginTop: 4,
    color: colores.textoSecundario,
  },
  error: {
    color: colores.error,
    paddingHorizontal: espaciado.md,
    paddingBottom: espaciado.sm,
    fontWeight: "600",
  },
  contenidoLista: {
    paddingHorizontal: espaciado.md,
    paddingBottom: 110,
    paddingTop: espaciado.xs,
    flexGrow: 1,
  },
  tarjeta: {
    marginBottom: espaciado.sm,
  },
  filaSuperior: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
  },
  categoria: {
    flex: 1,
    fontWeight: "800",
    fontSize: 16,
    color: colores.texto,
    marginRight: 8,
  },
  filaBadges: {
    marginTop: 10,
    flexDirection: "row",
    alignItems: "center",
  },
  observaciones: {
    color: colores.textoSecundario,
    marginTop: 10,
    lineHeight: 20,
  },
  filaDato: {
    marginTop: 12,
    flexDirection: "row",
    alignItems: "center",
  },
  textoDato: {
    fontSize: 13,
    color: colores.texto,
    flex: 1,
    marginLeft: 8,
  },
  idTexto: {
    marginTop: 10,
    fontSize: 12,
    color: colores.textoSecundario,
  },
  botonCancelar: {
    marginTop: 10,
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: radios.md,
    backgroundColor: colores.errorSuave,
    borderWidth: 1,
    borderColor: "#FECACA",
  },
  botonCancelarTexto: {
    color: colores.error,
    fontWeight: "800",
    fontSize: 12,
  },
  vacioTarjeta: {
    marginTop: 40,
    alignItems: "center",
    paddingVertical: 28,
  },
  vacioTitulo: {
    fontWeight: "800",
    fontSize: 16,
    color: colores.texto,
    marginTop: 10,
  },
  vacioTexto: {
    color: colores.textoSecundario,
    textAlign: "center",
    lineHeight: 20,
    marginTop: 8,
  },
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
