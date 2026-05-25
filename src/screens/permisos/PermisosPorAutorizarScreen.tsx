import { useCallback, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  Animated,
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

import Tarjeta from "../../components/ui/Tarjeta";
import EstadoBadge from "../../components/EstadoBadge";
import {
  aprobarPermiso,
  listarPermisosPorAutorizar,
  rechazarPermiso,
  type Permiso,
} from "../../api/permisos";
import { colores, espaciado, radios, sombras } from "../../theme/theme";

// ─── Helpers ─────────────────────────────────────────────────────────────────

const MOTIVO_MAX = 300;

function esFechaValida(valor: unknown): boolean {
  if (valor === null || valor === undefined) return false;
  const texto = String(valor).trim();
  return (
    texto !== "" && texto !== "0000-00-00" && texto !== "0000-00-00 00:00:00"
  );
}

function textoRango(item: Permiso): string {
  const tieneEntrada = esFechaValida(item.fecha_entrada);
  const tieneSalida = esFechaValida(item.fecha_salida);

  if (tieneEntrada && tieneSalida) {
    return `${item.fecha_salida ?? "-"} ${item.hora_salida ?? "-"} → ${item.fecha_entrada ?? "-"} ${item.hora_entrada ?? "-"}`;
  }
  if (tieneEntrada)
    return `${item.fecha_entrada ?? "-"} · ${item.hora_entrada ?? "-"}`;
  if (tieneSalida)
    return `${item.fecha_salida ?? "-"} · ${item.hora_salida ?? "-"}`;
  return item.fecha_creacion ?? "Sin fecha";
}

function mensajeError(error: any): string {
  return (
    error?.response?.data?.message ||
    error?.message ||
    "Ocurrió un error inesperado"
  );
}

// ─── Sub-componente: tarjeta individual con animación de salida ───────────────

type TarjetaPermisoProps = {
  item: Permiso;
  procesandoId: number | null;
  onAprobar: (id: number) => void;
  onRechazar: (item: Permiso) => void;
};

function TarjetaPermiso({
  item,
  procesandoId,
  onAprobar,
  onRechazar,
}: TarjetaPermisoProps) {
  const idEs = Number(item.id_es ?? 0);
  const procesando = procesandoId === idEs;
  const opacidad = useRef(new Animated.Value(1)).current;

  // La animación la dispara el padre al llamar onAprobar/onRechazar
  // (ver ejecutarAprobacion / confirmarRechazo donde seteamos procesandoId)

  return (
    <Animated.View style={{ opacity: opacidad }}>
      <Tarjeta style={styles.tarjeta}>
        {/* Encabezado */}
        <View style={styles.filaSuperior}>
          <View style={{ flex: 1 }}>
            <Text style={styles.nombre}>
              {item.nombre_solicitante || "Sin nombre"}
            </Text>
            <Text style={styles.detalleSecundario}>
              {item.departamento || "Sin departamento"}
              {item.num_nomina ? ` · Nómina ${item.num_nomina}` : ""}
            </Text>
          </View>
          <EstadoBadge estado={item.estatus || "Pendiente"} />
        </View>

        {/* Tipo de permiso */}
        <View style={styles.filaDato}>
          <Ionicons
            name="briefcase-outline"
            size={15}
            color={colores.textoSecundario}
          />
          <Text style={styles.textoDato}>{item.tipo_permiso || "Permiso"}</Text>
        </View>

        {/* Rango de fechas */}
        <View style={styles.filaDato}>
          <Ionicons
            name="calendar-outline"
            size={15}
            color={colores.textoSecundario}
          />
          <Text style={styles.textoDato}>{textoRango(item)}</Text>
        </View>

        {/* Observaciones */}
        {!!item.observaciones && (
          <View style={styles.observacionesBox}>
            <Ionicons
              name="chatbubble-ellipses-outline"
              size={14}
              color={colores.textoSecundario}
            />
            <Text style={styles.observaciones} numberOfLines={4}>
              {item.observaciones}
            </Text>
          </View>
        )}

        {/* Botones de acción */}
        <View style={styles.acciones}>
          <TouchableOpacity
            style={[
              styles.botonAccion,
              styles.botonRechazar,
              procesando && styles.botonDeshabilitado,
            ]}
            activeOpacity={0.85}
            disabled={procesando}
            onPress={() => onRechazar(item)}
          >
            <Ionicons name="close-outline" size={18} color={colores.error} />
            <Text style={[styles.textoBotonAccion, styles.textoRechazar]}>
              Rechazar
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.botonAccion,
              styles.botonAprobar,
              procesando && styles.botonDeshabilitado,
            ]}
            activeOpacity={0.85}
            disabled={procesando}
            onPress={() => onAprobar(idEs)}
          >
            {procesando ? (
              <ActivityIndicator size="small" color={colores.exito} />
            ) : (
              <Ionicons
                name="checkmark-outline"
                size={18}
                color={colores.exito}
              />
            )}
            <Text style={[styles.textoBotonAccion, styles.textoAprobar]}>
              Autorizar
            </Text>
          </TouchableOpacity>
        </View>
      </Tarjeta>
    </Animated.View>
  );
}

// ─── Sub-componente: Toast flotante ──────────────────────────────────────────

type ToastProps = {
  visible: boolean;
  tipo: "exito" | "error";
  mensaje: string;
};

function Toast({ visible, tipo, mensaje }: ToastProps) {
  if (!visible) return null;
  const esExito = tipo === "exito";
  return (
    <View
      style={[
        styles.toast,
        { backgroundColor: esExito ? colores.exitoSuave : colores.errorSuave },
      ]}
    >
      <Ionicons
        name={esExito ? "checkmark-circle-outline" : "alert-circle-outline"}
        size={18}
        color={esExito ? colores.exito : colores.error}
      />
      <Text
        style={[
          styles.toastTexto,
          { color: esExito ? colores.exito : colores.error },
        ]}
      >
        {mensaje}
      </Text>
    </View>
  );
}

// ─── Pantalla principal ───────────────────────────────────────────────────────

export default function PermisosPorAutorizarScreen() {
  const [permisos, setPermisos] = useState<Permiso[]>([]);
  const [cargando, setCargando] = useState(true);
  const [refrescando, setRefrescando] = useState(false);
  const [procesandoId, setProcesandoId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Modal rechazo
  const [modalVisible, setModalVisible] = useState(false);
  const [permisoSeleccionado, setPermisoSeleccionado] =
    useState<Permiso | null>(null);
  const [motivo, setMotivo] = useState("");

  // Toast
  const [toast, setToast] = useState<ToastProps>({
    visible: false,
    tipo: "exito",
    mensaje: "",
  });
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // ── Helpers ──────────────────────────────────────────────────────────────

  const mostrarToast = useCallback(
    (tipo: "exito" | "error", mensaje: string) => {
      if (toastTimer.current) clearTimeout(toastTimer.current);
      setToast({ visible: true, tipo, mensaje });
      toastTimer.current = setTimeout(
        () => setToast((p) => ({ ...p, visible: false })),
        3500,
      );
    },
    [],
  );

  const cargar = useCallback(async () => {
    try {
      setError(null);
      const respuesta = await listarPermisosPorAutorizar(1);
      setPermisos(Array.isArray(respuesta?.data) ? respuesta.data : []);
    } catch (e: any) {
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

  const totalPendientes = useMemo(() => permisos.length, [permisos]);

  // ── Acciones ─────────────────────────────────────────────────────────────

  const ejecutarAprobacion = async (idEs: number) => {
    try {
      setProcesandoId(idEs);
      setError(null);
      await aprobarPermiso(idEs);
      mostrarToast("exito", "✅ Permiso autorizado. Se notificó al empleado.");
      // Quitar el permiso de la lista localmente (UX más rápida)
      // Number() en ambos lados: el backend devuelve id_es como string en JSON
      setPermisos((prev) => prev.filter((p) => Number(p.id_es) !== idEs));
    } catch (e: any) {
      mostrarToast("error", mensajeError(e));
    } finally {
      setProcesandoId(null);
    }
  };

  const abrirModalRechazo = (permiso: Permiso) => {
    setPermisoSeleccionado(permiso);
    setMotivo("");
    setModalVisible(true);
  };

  const cerrarModal = () => {
    if (procesandoId) return;
    setModalVisible(false);
    setPermisoSeleccionado(null);
    setMotivo("");
  };

  const confirmarRechazo = async () => {
    const idEs = Number(permisoSeleccionado?.id_es ?? 0);
    const motivoLimpio = motivo.trim();
    if (!idEs) return;
    if (!motivoLimpio) {
      setError("Escribe un motivo para rechazar el permiso.");
      return;
    }

    try {
      setProcesandoId(idEs);
      setError(null);
      await rechazarPermiso(idEs, motivoLimpio);
      cerrarModal();
      mostrarToast("exito", "❌ Permiso rechazado. Se notificó al empleado.");
      // Number() en ambos lados: el backend devuelve id_es como string en JSON
      setPermisos((prev) => prev.filter((p) => Number(p.id_es) !== idEs));
    } catch (e: any) {
      mostrarToast("error", mensajeError(e));
    } finally {
      setProcesandoId(null);
    }
  };

  // ── Render ───────────────────────────────────────────────────────────────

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
      {/* Encabezado */}
      <View style={styles.encabezado}>
        <View style={styles.encabezadoFila}>
          <Text style={styles.titulo}>Por autorizar</Text>
          {totalPendientes > 0 && (
            <View style={styles.badge}>
              <Text style={styles.badgeTexto}>{totalPendientes}</Text>
            </View>
          )}
        </View>
        <Text style={styles.subtitulo}>
          Revisa las solicitudes pendientes de tu equipo. Al decidir, el
          empleado recibirá una notificación automática.
        </Text>
      </View>

      {/* Banner de error persistente */}
      {!!error && (
        <View style={styles.errorBox}>
          <Ionicons
            name="alert-circle-outline"
            size={16}
            color={colores.error}
          />
          <Text style={styles.errorTexto}>{error}</Text>
        </View>
      )}

      {/* Lista */}
      <FlatList
        data={permisos}
        keyExtractor={(item, index) => String(item.id_es ?? index)}
        contentContainerStyle={styles.contenidoLista}
        refreshControl={
          <RefreshControl refreshing={refrescando} onRefresh={refrescar} />
        }
        ListEmptyComponent={
          <Tarjeta style={styles.vacioTarjeta}>
            <Ionicons
              name="checkmark-done-circle-outline"
              size={36}
              color={colores.exito}
            />
            <Text style={styles.vacioTitulo}>Sin permisos pendientes</Text>
            <Text style={styles.vacioTexto}>
              Cuando tus colaboradores envíen solicitudes, aparecerán aquí.
            </Text>
          </Tarjeta>
        }
        renderItem={({ item }) => (
          <TarjetaPermiso
            item={item}
            procesandoId={procesandoId}
            onAprobar={(id) => void ejecutarAprobacion(id)}
            onRechazar={(p) => abrirModalRechazo(p)}
          />
        )}
      />

      {/* Toast flotante */}
      <Toast {...toast} />

      {/* Modal de rechazo */}
      <Modal
        visible={modalVisible}
        transparent
        animationType="slide"
        onRequestClose={cerrarModal}
      >
        <View style={styles.overlay}>
          <View style={styles.modal}>
            {/* Cabecera del modal */}
            <View style={styles.modalCabecera}>
              <View style={styles.modalIconoBg}>
                <Ionicons
                  name="close-circle-outline"
                  size={26}
                  color={colores.error}
                />
              </View>
              <Text style={styles.modalTitulo}>Rechazar permiso</Text>
            </View>

            <Text style={styles.modalSubtitulo}>
              El empleado{" "}
              <Text style={{ fontWeight: "800" }}>
                {permisoSeleccionado?.nombre_solicitante || "seleccionado"}
              </Text>{" "}
              recibirá una notificación con el motivo del rechazo.
            </Text>

            {/* Input de motivo */}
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
                editable={!procesandoId}
              />
              <Text style={styles.contador}>
                {motivo.length}/{MOTIVO_MAX}
              </Text>
            </View>

            {/* Botones */}
            <View style={styles.modalAcciones}>
              <TouchableOpacity
                style={[styles.botonModal, styles.botonModalSecundario]}
                onPress={cerrarModal}
                disabled={!!procesandoId}
              >
                <Text style={styles.textoModalSecundario}>Cancelar</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.botonModal,
                  styles.botonModalPrimario,
                  (!!procesandoId || !motivo.trim()) &&
                    styles.botonDeshabilitado,
                ]}
                onPress={() => void confirmarRechazo()}
                disabled={!!procesandoId || !motivo.trim()}
              >
                {procesandoId ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <>
                    <Ionicons name="close-outline" size={18} color="#FFFFFF" />
                    <Text style={styles.textoModalPrimario}>
                      Confirmar rechazo
                    </Text>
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

// ─── Estilos ──────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  raiz: { flex: 1, backgroundColor: colores.fondo },
  centro: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colores.fondo,
  },
  textoCargando: { marginTop: 10, color: colores.textoSecundario },

  // Encabezado
  encabezado: {
    paddingHorizontal: espaciado.md,
    paddingTop: espaciado.md,
    paddingBottom: espaciado.sm,
  },
  encabezadoFila: { flexDirection: "row", alignItems: "center", gap: 8 },
  titulo: { fontSize: 22, fontWeight: "800", color: colores.texto },
  badge: {
    backgroundColor: colores.primario,
    borderRadius: 99,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  badgeTexto: { color: "#FFF", fontWeight: "800", fontSize: 13 },
  subtitulo: { marginTop: 4, color: colores.textoSecundario, lineHeight: 20 },

  // Error banner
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

  // Lista
  contenidoLista: {
    paddingHorizontal: espaciado.md,
    paddingBottom: 100,
    paddingTop: espaciado.xs,
    flexGrow: 1,
  },

  // Tarjeta permiso
  tarjeta: { marginBottom: espaciado.sm },
  filaSuperior: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    gap: espaciado.sm,
  },
  nombre: { fontWeight: "800", fontSize: 16, color: colores.texto },
  detalleSecundario: { marginTop: 4, color: colores.textoSecundario },
  filaDato: {
    marginTop: 10,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  textoDato: { color: colores.texto, flex: 1 },
  observacionesBox: {
    marginTop: 12,
    flexDirection: "row",
    gap: 6,
    backgroundColor: colores.grisSuave,
    borderRadius: radios.sm,
    padding: 10,
  },
  observaciones: { color: colores.texto, lineHeight: 20, flex: 1 },

  // Aviso push
  avisPush: {
    marginTop: 10,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: colores.infoSuave,
    borderRadius: radios.sm,
    padding: 8,
  },
  avisPushTexto: { color: colores.info, fontSize: 12, flex: 1 },

  // Botones de acción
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
  botonAprobar: {
    backgroundColor: colores.exitoSuave,
    borderColor: "#BBF7D0",
  },
  botonRechazar: {
    backgroundColor: colores.errorSuave,
    borderColor: "#FECACA",
  },
  botonDeshabilitado: { opacity: 0.5 },
  textoBotonAccion: { fontWeight: "800", fontSize: 14 },
  textoAprobar: { color: colores.exito },
  textoRechazar: { color: colores.error },

  // Vacío
  vacioTarjeta: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: espaciado.xl,
    gap: espaciado.sm,
  },
  vacioTitulo: { fontSize: 17, fontWeight: "800", color: colores.texto },
  vacioTexto: {
    textAlign: "center",
    color: colores.textoSecundario,
    lineHeight: 20,
  },

  // Toast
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

  // Modal rechazo
  overlay: {
    flex: 1,
    backgroundColor: "rgba(17,24,39,0.5)",
    alignItems: "center",
    justifyContent: "flex-end",
    padding: 0,
  },
  modal: {
    width: "100%",
    backgroundColor: colores.superficie,
    borderTopLeftRadius: radios.xl,
    borderTopRightRadius: radios.xl,
    padding: espaciado.md,
    paddingBottom: 36,
    ...sombras.flotante,
  },
  modalCabecera: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginBottom: 10,
  },
  modalIconoBg: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colores.errorSuave,
    alignItems: "center",
    justifyContent: "center",
  },
  modalTitulo: { fontSize: 18, fontWeight: "800", color: colores.texto },
  modalSubtitulo: {
    color: colores.textoSecundario,
    lineHeight: 20,
    marginBottom: 14,
  },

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
  contador: {
    position: "absolute",
    bottom: 8,
    right: 12,
    fontSize: 11,
    color: colores.textoSecundario,
  },

  modalAcciones: {
    marginTop: 16,
    flexDirection: "row",
    gap: espaciado.sm,
  },
  botonModal: {
    flex: 1,
    height: 48,
    borderRadius: radios.md,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    gap: 6,
  },
  botonModalSecundario: {
    backgroundColor: colores.grisSuave,
    borderWidth: 1,
    borderColor: colores.borde,
  },
  textoModalSecundario: { fontWeight: "700", color: colores.texto },
  botonModalPrimario: { backgroundColor: colores.primario },
  textoModalPrimario: { fontWeight: "800", color: "#FFFFFF" },
});
