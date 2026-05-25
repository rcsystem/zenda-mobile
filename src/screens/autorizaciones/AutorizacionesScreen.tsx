import { useCallback, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Modal,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect } from "@react-navigation/native";

import EstadoBadge from "../../components/EstadoBadge";
import Tarjeta from "../../components/ui/Tarjeta";
import {
  aprobarPermiso,
  listarPermisosPorAutorizar,
  obtenerDepartamentoPermiso,
  obtenerEstadoPermiso,
  obtenerIdPermiso,
  obtenerNombreSolicitante,
  obtenerObservacionesPermiso,
  obtenerTipoPermiso,
  rechazarPermiso,
  type Permiso,
} from "../../api/permisos";
import {
  aprobarVacacion,
  listarVacacionesPorAutorizar,
  obtenerDepartamentoVacacion,
  obtenerDiasVacacion,
  obtenerEstadoVacacion,
  obtenerFechaFinVacacion,
  obtenerFechaInicioVacacion,
  obtenerMotivoVacacion,
  obtenerNombreVacacion,
  rechazarVacacion,
  type Vacacion,
} from "../../api/vacaciones";
import { colores, espaciado, radios, sombras } from "../../theme/theme";

type TipoSolicitud = "permisos" | "vacaciones";

type RechazoPendiente =
  | { tipo: "permisos"; item: Permiso }
  | { tipo: "vacaciones"; item: Vacacion }
  | null;

const MOTIVO_MAX = 300;

function mensajeError(error: any): string {
  return (
    error?.response?.data?.message ||
    error?.message ||
    "Ocurrió un error inesperado"
  );
}

function esFechaValida(valor: unknown): boolean {
  if (valor === null || valor === undefined) return false;
  const texto = String(valor).trim();
  return texto !== "" && texto !== "0000-00-00" && texto !== "0000-00-00 00:00:00";
}

function textoRangoPermiso(item: Permiso): string {
  const tieneEntrada = esFechaValida(item.fecha_entrada);
  const tieneSalida = esFechaValida(item.fecha_salida);

  if (tieneEntrada && tieneSalida) {
    return `${item.fecha_salida ?? "-"} ${item.hora_salida ?? "-"} → ${item.fecha_entrada ?? "-"} ${item.hora_entrada ?? "-"}`;
  }
  if (tieneEntrada) return `${item.fecha_entrada ?? "-"} · ${item.hora_entrada ?? "-"}`;
  if (tieneSalida) return `${item.fecha_salida ?? "-"} · ${item.hora_salida ?? "-"}`;

  const del = item.inasistencia_del ?? item.del ?? item.fecha_del;
  const al = item.inasistencia_al ?? item.al ?? item.fecha_al;
  if (esFechaValida(del) && esFechaValida(al)) return `Del ${del} al ${al}`;

  return item.fecha_creacion ?? item.created_at ?? "Sin fecha";
}

function Toast({ visible, tipo, mensaje }: { visible: boolean; tipo: "exito" | "error"; mensaje: string }) {
  if (!visible) return null;
  const esExito = tipo === "exito";
  return (
    <View style={[styles.toast, { backgroundColor: esExito ? colores.exitoSuave : colores.errorSuave }]}> 
      <Ionicons
        name={esExito ? "checkmark-circle-outline" : "alert-circle-outline"}
        size={18}
        color={esExito ? colores.exito : colores.error}
      />
      <Text style={[styles.toastTexto, { color: esExito ? colores.exito : colores.error }]}>
        {mensaje}
      </Text>
    </View>
  );
}

export default function AutorizacionesScreen() {
  const [tab, setTab] = useState<TipoSolicitud>("permisos");
  const [permisos, setPermisos] = useState<Permiso[]>([]);
  const [vacaciones, setVacaciones] = useState<Vacacion[]>([]);
  const [cargando, setCargando] = useState(true);
  const [refrescando, setRefrescando] = useState(false);
  const [procesando, setProcesando] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [rechazo, setRechazo] = useState<RechazoPendiente>(null);
  const [motivo, setMotivo] = useState("");
  const [toast, setToast] = useState({ visible: false, tipo: "exito" as "exito" | "error", mensaje: "" });
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const totalPermisos = useMemo(() => permisos.length, [permisos]);
  const totalVacaciones = useMemo(() => vacaciones.length, [vacaciones]);
  const totalActual = tab === "permisos" ? totalPermisos : totalVacaciones;

  const mostrarToast = useCallback((tipo: "exito" | "error", mensaje: string) => {
    if (toastTimer.current) clearTimeout(toastTimer.current);
    setToast({ visible: true, tipo, mensaje });
    toastTimer.current = setTimeout(() => setToast((p) => ({ ...p, visible: false })), 3500);
  }, []);

  const cargar = useCallback(async () => {
    try {
      setError(null);
      const [resPermisos, resVacaciones] = await Promise.all([
        listarPermisosPorAutorizar(1).catch((e) => {
          console.log("No se cargaron permisos por autorizar:", mensajeError(e));
          return { data: [], meta: { page: 1, limit: 10, total: 0, has_more: false } };
        }),
        listarVacacionesPorAutorizar(1).catch((e) => {
          console.log("No se cargaron vacaciones por autorizar:", mensajeError(e));
          return { data: [], meta: { page: 1, limit: 10, total: 0, has_more: false } };
        }),
      ]);

      setPermisos(Array.isArray(resPermisos.data) ? resPermisos.data : []);
      setVacaciones(Array.isArray(resVacaciones.data) ? resVacaciones.data : []);
    } catch (e: any) {
      setError(mensajeError(e));
      setPermisos([]);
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

  const aprobar = async (tipo: TipoSolicitud, item: Permiso | Vacacion) => {
    const id = tipo === "permisos" ? obtenerIdPermiso(item as Permiso) : Number((item as Vacacion).id);
    if (!id) return;

    try {
      setProcesando(`${tipo}-${id}`);
      setError(null);

      if (tipo === "permisos") {
        await aprobarPermiso(id);
        setPermisos((prev) => prev.filter((p) => obtenerIdPermiso(p) !== id));
        mostrarToast("exito", "Permiso autorizado. Se notificó al empleado.");
      } else {
        await aprobarVacacion(id);
        setVacaciones((prev) => prev.filter((v) => Number(v.id) !== id));
        mostrarToast("exito", "Vacaciones autorizadas. Se notificó al empleado.");
      }
    } catch (e: any) {
      mostrarToast("error", mensajeError(e));
    } finally {
      setProcesando(null);
    }
  };

  const abrirRechazo = (tipo: TipoSolicitud, item: Permiso | Vacacion) => {
    setRechazo({ tipo, item } as RechazoPendiente);
    setMotivo("");
  };

  const cerrarRechazo = () => {
    if (procesando) return;
    setRechazo(null);
    setMotivo("");
  };

  const confirmarRechazo = async () => {
    if (!rechazo) return;
    const id = rechazo.tipo === "permisos" ? obtenerIdPermiso(rechazo.item as Permiso) : Number((rechazo.item as Vacacion).id);
    const motivoLimpio = motivo.trim();

    if (!id) return;
    if (!motivoLimpio) {
      setError("Escribe un motivo para rechazar la solicitud.");
      return;
    }

    try {
      setProcesando(`${rechazo.tipo}-${id}`);
      setError(null);

      if (rechazo.tipo === "permisos") {
        await rechazarPermiso(id, motivoLimpio);
        setPermisos((prev) => prev.filter((p) => obtenerIdPermiso(p) !== id));
        mostrarToast("exito", "Permiso rechazado. Se notificó al empleado.");
      } else {
        await rechazarVacacion(id, motivoLimpio);
        setVacaciones((prev) => prev.filter((v) => Number(v.id) !== id));
        mostrarToast("exito", "Vacaciones rechazadas. Se notificó al empleado.");
      }

      cerrarRechazo();
    } catch (e: any) {
      mostrarToast("error", mensajeError(e));
    } finally {
      setProcesando(null);
    }
  };

  if (cargando) {
    return (
      <View style={styles.centro}>
        <ActivityIndicator size="large" color={colores.primario} />
        <Text style={styles.textoCargando}>Cargando solicitudes...</Text>
      </View>
    );
  }

  const datos = tab === "permisos" ? permisos : vacaciones;

  return (
    <View style={styles.raiz}>
      <View style={styles.encabezado}>
        <View style={styles.encabezadoFila}>
          <Text style={styles.titulo}>Por autorizar</Text>
          {totalActual > 0 && (
            <View style={styles.badge}>
              <Text style={styles.badgeTexto}>{totalActual}</Text>
            </View>
          )}
        </View>
        <Text style={styles.subtitulo}>
          Revisa permisos y vacaciones pendientes de tu equipo.
        </Text>

        <View style={styles.segmento}>
          <TouchableOpacity
            onPress={() => setTab("permisos")}
            style={[styles.segmentoBoton, tab === "permisos" && styles.segmentoActivo]}
          >
            <Text style={[styles.segmentoTexto, tab === "permisos" && styles.segmentoTextoActivo]}>
              Permisos {totalPermisos ? `(${totalPermisos})` : ""}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => setTab("vacaciones")}
            style={[styles.segmentoBoton, tab === "vacaciones" && styles.segmentoActivo]}
          >
            <Text style={[styles.segmentoTexto, tab === "vacaciones" && styles.segmentoTextoActivo]}>
              Vacaciones {totalVacaciones ? `(${totalVacaciones})` : ""}
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {!!error && (
        <View style={styles.errorBox}>
          <Ionicons name="alert-circle-outline" size={16} color={colores.error} />
          <Text style={styles.errorTexto}>{error}</Text>
        </View>
      )}

      <FlatList
        data={datos as any[]}
        keyExtractor={(item, index) => String(tab === "permisos" ? obtenerIdPermiso(item) || index : item.id ?? index)}
        contentContainerStyle={styles.contenidoLista}
        refreshControl={<RefreshControl refreshing={refrescando} onRefresh={refrescar} />}
        ListEmptyComponent={
          <Tarjeta style={styles.vacioTarjeta}>
            <Ionicons name="checkmark-done-circle-outline" size={36} color={colores.exito} />
            <Text style={styles.vacioTitulo}>Sin solicitudes pendientes</Text>
            <Text style={styles.vacioTexto}>
              Cuando tu equipo envíe solicitudes, aparecerán aquí.
            </Text>
          </Tarjeta>
        }
        renderItem={({ item }) => {
          const esPermiso = tab === "permisos";
          const id = esPermiso ? obtenerIdPermiso(item as Permiso) : Number((item as Vacacion).id);
          const claveProcesando = `${tab}-${id}`;
          const estaProcesando = procesando === claveProcesando;
          const nombre = esPermiso ? obtenerNombreSolicitante(item as Permiso) : obtenerNombreVacacion(item as Vacacion);
          const departamento = esPermiso ? obtenerDepartamentoPermiso(item as Permiso) : obtenerDepartamentoVacacion(item as Vacacion);
          const estado = esPermiso ? obtenerEstadoPermiso(item as Permiso) : obtenerEstadoVacacion(item as Vacacion);
          const titulo = esPermiso ? obtenerTipoPermiso(item as Permiso) : "Vacaciones";
          const rango = esPermiso
            ? textoRangoPermiso(item as Permiso)
            : `${obtenerFechaInicioVacacion(item as Vacacion)} → ${obtenerFechaFinVacacion(item as Vacacion)}`;
          const comentario = esPermiso ? obtenerObservacionesPermiso(item as Permiso) : obtenerMotivoVacacion(item as Vacacion);
          const diasVacaciones = !esPermiso ? obtenerDiasVacacion(item as Vacacion) : null;

          return (
            <Tarjeta style={styles.tarjeta}>
              <View style={styles.filaSuperior}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.nombre}>{nombre}</Text>
                  <Text style={styles.detalleSecundario}>{departamento}</Text>
                </View>
                <EstadoBadge estado={estado} />
              </View>

              <View style={styles.filaDato}>
                <Ionicons name={esPermiso ? "briefcase-outline" : "airplane-outline"} size={15} color={colores.textoSecundario} />
                <Text style={styles.textoDato}>{titulo}</Text>
              </View>

              <View style={styles.filaDato}>
                <Ionicons name="calendar-outline" size={15} color={colores.textoSecundario} />
                <Text style={styles.textoDato}>{rango}</Text>
              </View>

              {diasVacaciones !== null && (
                <View style={styles.filaDato}>
                  <Ionicons name="hourglass-outline" size={15} color={colores.textoSecundario} />
                  <Text style={styles.textoDato}>{diasVacaciones || "-"} días solicitados</Text>
                </View>
              )}

              {!!comentario && (
                <View style={styles.observacionesBox}>
                  <Ionicons name="chatbubble-ellipses-outline" size={14} color={colores.textoSecundario} />
                  <Text style={styles.observaciones} numberOfLines={4}>{comentario}</Text>
                </View>
              )}

              <View style={styles.acciones}>
                <TouchableOpacity
                  style={[styles.botonAccion, styles.botonRechazar, estaProcesando && styles.botonDeshabilitado]}
                  activeOpacity={0.85}
                  disabled={estaProcesando}
                  onPress={() => abrirRechazo(tab, item)}
                >
                  <Ionicons name="close-outline" size={18} color={colores.error} />
                  <Text style={[styles.textoBotonAccion, styles.textoRechazar]}>Rechazar</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.botonAccion, styles.botonAprobar, estaProcesando && styles.botonDeshabilitado]}
                  activeOpacity={0.85}
                  disabled={estaProcesando}
                  onPress={() => void aprobar(tab, item)}
                >
                  {estaProcesando ? (
                    <ActivityIndicator size="small" color={colores.exito} />
                  ) : (
                    <Ionicons name="checkmark-outline" size={18} color={colores.exito} />
                  )}
                  <Text style={[styles.textoBotonAccion, styles.textoAprobar]}>Autorizar</Text>
                </TouchableOpacity>
              </View>
            </Tarjeta>
          );
        }}
      />

      <Toast {...toast} />

      <Modal visible={!!rechazo} transparent animationType="slide" onRequestClose={cerrarRechazo}>
        <View style={styles.overlay}>
          <View style={styles.modal}>
            <View style={styles.modalCabecera}>
              <View style={styles.modalIconoBg}>
                <Ionicons name="close-circle-outline" size={26} color={colores.error} />
              </View>
              <Text style={styles.modalTitulo}>
                Rechazar {rechazo?.tipo === "vacaciones" ? "vacaciones" : "permiso"}
              </Text>
            </View>

            <Text style={styles.modalSubtitulo}>
              El empleado recibirá una notificación con el motivo del rechazo.
            </Text>

            <View style={styles.inputContainer}>
              <TextInput
                style={styles.input}
                placeholder="Describe el motivo del rechazo…"
                placeholderTextColor={colores.textoSecundario}
                value={motivo}
                onChangeText={(t) => setMotivo(t.slice(0, MOTIVO_MAX))}
                multiline
                numberOfLines={5}
                textAlignVertical="top"
                editable={!procesando}
              />
              <Text style={styles.contador}>{motivo.length}/{MOTIVO_MAX}</Text>
            </View>

            <View style={styles.modalAcciones}>
              <TouchableOpacity
                style={[styles.botonModal, styles.botonModalSecundario]}
                onPress={cerrarRechazo}
                disabled={!!procesando}
              >
                <Text style={styles.textoModalSecundario}>Cancelar</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.botonModal, styles.botonModalPrimario, (!!procesando || !motivo.trim()) && styles.botonDeshabilitado]}
                onPress={() => void confirmarRechazo()}
                disabled={!!procesando || !motivo.trim()}
              >
                {procesando ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <>
                    <Ionicons name="close-outline" size={18} color="#FFFFFF" />
                    <Text style={styles.textoModalPrimario}>Confirmar rechazo</Text>
                  </>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  raiz: { flex: 1, backgroundColor: colores.fondo },
  centro: { flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: colores.fondo },
  textoCargando: { marginTop: 10, color: colores.textoSecundario },
  encabezado: { paddingHorizontal: espaciado.md, paddingTop: espaciado.md, paddingBottom: espaciado.sm },
  encabezadoFila: { flexDirection: "row", alignItems: "center", gap: 8 },
  titulo: { fontSize: 22, fontWeight: "800", color: colores.texto },
  badge: { backgroundColor: colores.primario, borderRadius: 99, paddingHorizontal: 8, paddingVertical: 2 },
  badgeTexto: { color: "#FFF", fontWeight: "800", fontSize: 13 },
  subtitulo: { marginTop: 4, color: colores.textoSecundario, lineHeight: 20 },
  segmento: {
    flexDirection: "row",
    backgroundColor: colores.borde,
    borderRadius: radios.pill,
    padding: 4,
    marginTop: espaciado.md,
  },
  segmentoBoton: { flex: 1, paddingVertical: 9, alignItems: "center", borderRadius: radios.pill },
  segmentoActivo: { backgroundColor: colores.superficie, ...sombras.tarjeta },
  segmentoTexto: { color: colores.textoSecundario, fontWeight: "800" },
  segmentoTextoActivo: { color: colores.primario },
  errorBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginHorizontal: espaciado.md,
    marginBottom: espaciado.sm,
    backgroundColor: colores.errorSuave,
    borderRadius: radios.md,
    padding: espaciado.sm,
    borderWidth: 1,
    borderColor: "#FECACA",
  },
  errorTexto: { color: colores.error, flex: 1, fontWeight: "600" },
  contenidoLista: { paddingHorizontal: espaciado.md, paddingBottom: 100, paddingTop: espaciado.xs, flexGrow: 1 },
  tarjeta: { marginBottom: espaciado.sm },
  filaSuperior: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", gap: espaciado.sm },
  nombre: { fontWeight: "800", fontSize: 16, color: colores.texto },
  detalleSecundario: { marginTop: 4, color: colores.textoSecundario },
  filaDato: { marginTop: 10, flexDirection: "row", alignItems: "center", gap: 8 },
  textoDato: { color: colores.texto, flex: 1 },
  observacionesBox: { marginTop: 12, flexDirection: "row", gap: 6, backgroundColor: colores.grisSuave, borderRadius: radios.sm, padding: 10 },
  observaciones: { color: colores.texto, lineHeight: 20, flex: 1 },
  acciones: { marginTop: 14, flexDirection: "row", gap: espaciado.sm },
  botonAccion: {
    flex: 1,
    height: 44,
    borderRadius: radios.md,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    gap: 6,
    borderWidth: 1,
  },
  botonAprobar: { backgroundColor: colores.exitoSuave, borderColor: "#BBF7D0" },
  botonRechazar: { backgroundColor: colores.errorSuave, borderColor: "#FECACA" },
  botonDeshabilitado: { opacity: 0.5 },
  textoBotonAccion: { fontWeight: "800", fontSize: 14 },
  textoAprobar: { color: colores.exito },
  textoRechazar: { color: colores.error },
  vacioTarjeta: { alignItems: "center", justifyContent: "center", paddingVertical: espaciado.xl, gap: espaciado.sm },
  vacioTitulo: { fontSize: 17, fontWeight: "800", color: colores.texto },
  vacioTexto: { textAlign: "center", color: colores.textoSecundario, lineHeight: 20 },
  toast: {
    position: "absolute",
    bottom: 30,
    left: espaciado.md,
    right: espaciado.md,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    padding: 14,
    borderRadius: radios.md,
    ...sombras.flotante,
  },
  toastTexto: { flex: 1, fontWeight: "700", fontSize: 14 },
  overlay: { flex: 1, backgroundColor: "rgba(17,24,39,0.5)", alignItems: "center", justifyContent: "flex-end" },
  modal: {
    width: "100%",
    backgroundColor: colores.superficie,
    borderTopLeftRadius: radios.xl,
    borderTopRightRadius: radios.xl,
    padding: espaciado.md,
    paddingBottom: 36,
    ...sombras.flotante,
  },
  modalCabecera: { flexDirection: "row", alignItems: "center", gap: 10, marginBottom: 10 },
  modalIconoBg: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colores.errorSuave,
    alignItems: "center",
    justifyContent: "center",
  },
  modalTitulo: { fontSize: 18, fontWeight: "800", color: colores.texto },
  modalSubtitulo: { color: colores.textoSecundario, lineHeight: 20, marginBottom: 14 },
  inputContainer: { position: "relative" },
  input: {
    minHeight: 120,
    borderWidth: 1,
    borderColor: colores.borde,
    borderRadius: radios.md,
    padding: 12,
    paddingBottom: 28,
    color: colores.texto,
    backgroundColor: colores.grisSuave,
    fontSize: 15,
    lineHeight: 22,
  },
  contador: { position: "absolute", bottom: 8, right: 12, fontSize: 11, color: colores.textoSecundario },
  modalAcciones: { marginTop: 16, flexDirection: "row", gap: espaciado.sm },
  botonModal: { flex: 1, height: 48, borderRadius: radios.md, alignItems: "center", justifyContent: "center", flexDirection: "row", gap: 6 },
  botonModalSecundario: { backgroundColor: colores.grisSuave, borderWidth: 1, borderColor: colores.borde },
  textoModalSecundario: { fontWeight: "700", color: colores.texto },
  botonModalPrimario: { backgroundColor: colores.primario },
  textoModalPrimario: { fontWeight: "800", color: "#FFFFFF" },
});
