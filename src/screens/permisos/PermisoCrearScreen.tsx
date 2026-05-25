/**
 * src/screens/permisos/PermisoCrearScreen.tsx
 * Reemplaza todos los Picker nativos por SelectModal (bottom-sheet personalizado).
 */

import { useCallback, useEffect, useRef, useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Platform,
  ScrollView,
  KeyboardAvoidingView,
  ActivityIndicator,
  Alert,
  StyleSheet,
} from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import DateTimePicker from "@react-native-community/datetimepicker";
import { Ionicons } from "@expo/vector-icons";
import { clienteApi } from "../../api/cliente";
import { useAuth } from "../../store/useAuth";
import { listarTiposPermiso, listarTurnos } from "../../api/catalogos";
import { colores, radios, sombras } from "../../theme/theme";
import SelectModal, { type OpcionSelect } from "../../components/ui/SelectModal";

type Movimiento = "ENTRADA" | "SALIDA" | "SALIDA_ENTRADA";

// ─── Helpers fecha/hora ───────────────────────────────────────────────────────
function ymd(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
}
function hi(d: Date) {
  return `${String(d.getHours()).padStart(2,"0")}:${String(d.getMinutes()).padStart(2,"0")}:00`;
}
function dmy(d: Date) {
  return `${String(d.getDate()).padStart(2,"0")}/${String(d.getMonth()+1).padStart(2,"0")}/${d.getFullYear()}`;
}

function extraerTypeOfEmployee(u: any): number {
  const n = Number(u?.type_of_employee ?? u?.typeEmploye ?? 0);
  return Number.isFinite(n) && n > 0 ? n : 0;
}

// Opciones fijas para Movimiento y Goce de sueldo
const OPCIONES_MOVIMIENTO: OpcionSelect[] = [
  { value: "SALIDA",          label: "Salida" },
  { value: "ENTRADA",         label: "Entrada" },
  { value: "SALIDA_ENTRADA",  label: "Salida → Entrada" },
];
const OPCIONES_GOCE: OpcionSelect[] = [
  { value: "SI", label: "Sí" },
  { value: "NO", label: "No" },
];

// ─── Pantalla ─────────────────────────────────────────────────────────────────
export default function PermisoCrearScreen({ navigation }: any) {
  const { usuario } = useAuth();
  const insets      = useSafeAreaInsets();
  const scrollRef   = useRef<ScrollView>(null);
  const typeOfEmployee = extraerTypeOfEmployee(usuario);

  // ── Tipos de permiso ──────────────────────────────────────────────────────
  const [tipos,         setTipos]         = useState<OpcionSelect[]>([]);
  const [cargandoTipos, setCargandoTipos] = useState(true);
  const [errorTipos,    setErrorTipos]    = useState<string | null>(null);
  const [tipoPermiso,   setTipoPermiso]   = useState<number>(0);

  useEffect(() => {
    const ctrl = new AbortController();
    (async () => {
      try {
        setCargandoTipos(true);
        setErrorTipos(null);
        const lista = await listarTiposPermiso(ctrl.signal);
        const opciones: OpcionSelect[] = lista.map((t) => ({ value: t.id, label: t.nombre }));
        setTipos(opciones);
        if (opciones.length > 0) setTipoPermiso(opciones[0].value as number);
      } catch {
        setErrorTipos("No se pudieron cargar los tipos de permiso.");
      } finally {
        setCargandoTipos(false);
      }
    })();
    return () => ctrl.abort();
  }, []);

  // ── Turnos ────────────────────────────────────────────────────────────────
  const [turnos,         setTurnos]         = useState<OpcionSelect[]>([]);
  const [cargandoTurnos, setCargandoTurnos] = useState(false);
  const [errorTurnos,    setErrorTurnos]    = useState<string | null>(null);
  const [turnoId,        setTurnoId]        = useState<number>(0);

  const cargarTurnos = useCallback(async () => {
    if (!typeOfEmployee) {
      setErrorTurnos("No se detectó tu tipo de empleado.");
      return;
    }
    try {
      setCargandoTurnos(true);
      setErrorTurnos(null);
      const lista = await listarTurnos(typeOfEmployee);
      const opciones: OpcionSelect[] = lista.map((t: any) => ({ value: t.id, label: t.nombre }));
      setTurnos(opciones);
      setTurnoId(0);
      if (opciones.length === 0) setErrorTurnos("No hay turnos para tu tipo de empleado.");
    } catch {
      setErrorTurnos("No se pudieron cargar los turnos.");
    } finally {
      setCargandoTurnos(false);
    }
  }, [typeOfEmployee]);

  useEffect(() => { void cargarTurnos(); }, [cargarTurnos]);

  // ── Formulario ────────────────────────────────────────────────────────────
  const [movimiento,    setMovimiento]    = useState<Movimiento>("SALIDA");
  const [goceSueldo,    setGoceSueldo]    = useState<"SI" | "NO">("SI");
  const [observaciones, setObservaciones] = useState("");
  const [fechaEntrada,  setFechaEntrada]  = useState(new Date());
  const [horaEntrada,   setHoraEntrada]   = useState(new Date());
  const [fechaSalida,   setFechaSalida]   = useState(new Date());
  const [horaSalida,    setHoraSalida]    = useState(new Date());

  const [picker, setPicker] = useState<{
    tipo: "fechaEntrada"|"horaEntrada"|"fechaSalida"|"horaSalida"|null;
    mode?: "date"|"time";
  }>({ tipo: null });

  const [cargando, setCargando] = useState(false);
  const [error,    setError]    = useState<string | null>(null);

  // ── Validación ────────────────────────────────────────────────────────────
  function validar(): string | null {
    if (!tipoPermiso)                       return "Selecciona el tipo de permiso.";
    if (!turnoId)                           return "Selecciona el turno.";
    if (observaciones.trim().length < 5)   return "El motivo debe tener al menos 5 caracteres.";
    return null;
  }

  // ── Envío ─────────────────────────────────────────────────────────────────
  const enviar = useCallback(async () => {
    const msg = validar();
    if (msg) { setError(msg); return; }
    setCargando(true);
    setError(null);
    try {
      const payload: Record<string, any> = {
        tipo_permiso:          tipoPermiso,
        turno:                 turnoId,
        goce_sueldo:           goceSueldo,
        permiso_observaciones: observaciones.trim(),
      };
      if (movimiento === "SALIDA" || movimiento === "SALIDA_ENTRADA") {
        payload.permiso_autoriza_salida = hi(horaSalida);
        payload.permiso_dia_salida      = dmy(fechaSalida);
      }
      if (movimiento === "ENTRADA" || movimiento === "SALIDA_ENTRADA") {
        payload.permiso_autoriza_entrada = hi(horaEntrada);
        payload.permiso_dia_entrada      = dmy(fechaEntrada);
      }
      await clienteApi.post("/permisos", payload);
      Alert.alert(
        "Permiso creado",
        "Tu solicitud fue enviada correctamente.",
        [{ text: "OK", onPress: () => navigation.goBack() }]
      );
    } catch (e: any) {
      setError(e?.response?.data?.message || "No se pudo crear el permiso.");
    } finally {
      setCargando(false);
    }
  }, [tipoPermiso, turnoId, goceSueldo, observaciones, movimiento,
      horaEntrada, fechaEntrada, horaSalida, fechaSalida, navigation]);

  const mostrarPicker = (tipo: any, mode: "date"|"time") => setPicker({ tipo, mode });
  const cerrarPicker  = () => setPicker({ tipo: null });
  const onChangePicker = (_: any, sel?: Date) => {
    if (Platform.OS !== "ios") cerrarPicker();
    if (!sel) return;
    if (picker.tipo === "fechaEntrada") setFechaEntrada(sel);
    if (picker.tipo === "horaEntrada")  setHoraEntrada(sel);
    if (picker.tipo === "fechaSalida")  setFechaSalida(sel);
    if (picker.tipo === "horaSalida")   setHoraSalida(sel);
  };

  const puedeCrear = !cargando && !cargandoTipos && !cargandoTurnos
                     && tipos.length > 0 && turnos.length > 0;

  // ─── Render ───────────────────────────────────────────────────────────────
  return (
    <SafeAreaView edges={["bottom"]} style={{ flex: 1, backgroundColor: colores.fondo }}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        keyboardVerticalOffset={Platform.OS === "ios" ? 90 : 0}
      >
        <ScrollView
          ref={scrollRef}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{
            paddingHorizontal: 16,
            paddingTop: 16,
            paddingBottom: 80 + insets.bottom,
          }}
        >
          <Text style={s.titulo}>Nuevo Permiso</Text>

          {/* Sin tipo de empleado */}
          {!typeOfEmployee && (
            <View style={s.alertaBox}>
              <Text style={s.alertaTexto}>
                ⚠️ No se detectó tu tipo de empleado. Cierra sesión y vuelve a entrar.
              </Text>
            </View>
          )}

          {/* ── Tipo de permiso ── */}
          <SelectModal
            label="Tipo de permiso"
            opciones={tipos}
            valorSeleccionado={tipoPermiso}
            onSeleccionar={(v) => setTipoPermiso(v as number)}
            placeholder="Selecciona el tipo de permiso"
            cargando={cargandoTipos}
            error={errorTipos}
            onReintentar={() => {
              const ctrl = new AbortController();
              setCargandoTipos(true);
              setErrorTipos(null);
              listarTiposPermiso(ctrl.signal)
                .then((l) => {
                  const ops = l.map((t) => ({ value: t.id, label: t.nombre }));
                  setTipos(ops);
                  if (ops.length > 0 && !tipoPermiso) setTipoPermiso(ops[0].value as number);
                })
                .catch(() => setErrorTipos("No se pudieron cargar los tipos."))
                .finally(() => setCargandoTipos(false));
            }}
          />

          {/* ── Turno ── */}
          <SelectModal
            label="Turno"
            opciones={turnos}
            valorSeleccionado={turnoId}
            onSeleccionar={(v) => setTurnoId(v as number)}
            placeholder="Selecciona tu turno"
            cargando={cargandoTurnos}
            error={errorTurnos}
            onReintentar={cargarTurnos}
            disabled={!typeOfEmployee}
          />

          {/* ── Movimiento ── */}
          <SelectModal
            label="Movimiento"
            opciones={OPCIONES_MOVIMIENTO}
            valorSeleccionado={movimiento}
            onSeleccionar={(v) => setMovimiento(v as Movimiento)}
            placeholder="Selecciona el movimiento"
          />

          {/* ── Goce de sueldo ── */}
          <SelectModal
            label="Goce de sueldo"
            opciones={OPCIONES_GOCE}
            valorSeleccionado={goceSueldo}
            onSeleccionar={(v) => setGoceSueldo(v as "SI"|"NO")}
            placeholder="Selecciona"
          />

          {/* ── Fechas/horas ── */}
          <View style={{ gap: 10, marginBottom: 14 }}>
            {(movimiento === "SALIDA" || movimiento === "SALIDA_ENTRADA") && (
              <>
                <Text style={s.sectionLabel}>Salida</Text>
                <TouchableOpacity onPress={() => mostrarPicker("fechaSalida","date")} style={s.botonFecha}>
                  <Ionicons name="calendar-outline" size={18} color={colores.textoSecundario} />
                  <Text style={s.botonFechaTexto}>Fecha: {ymd(fechaSalida)}</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={() => mostrarPicker("horaSalida","time")} style={s.botonFecha}>
                  <Ionicons name="time-outline" size={18} color={colores.textoSecundario} />
                  <Text style={s.botonFechaTexto}>Hora: {hi(horaSalida)}</Text>
                </TouchableOpacity>
              </>
            )}
            {(movimiento === "ENTRADA" || movimiento === "SALIDA_ENTRADA") && (
              <>
                <Text style={s.sectionLabel}>Entrada</Text>
                <TouchableOpacity onPress={() => mostrarPicker("fechaEntrada","date")} style={s.botonFecha}>
                  <Ionicons name="calendar-outline" size={18} color={colores.textoSecundario} />
                  <Text style={s.botonFechaTexto}>Fecha: {ymd(fechaEntrada)}</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={() => mostrarPicker("horaEntrada","time")} style={s.botonFecha}>
                  <Ionicons name="time-outline" size={18} color={colores.textoSecundario} />
                  <Text style={s.botonFechaTexto}>Hora: {hi(horaEntrada)}</Text>
                </TouchableOpacity>
              </>
            )}
          </View>

          {/* ── Observaciones ── */}
          <Text style={s.sectionLabel}>Motivo / Observaciones</Text>
          <TextInput
            value={observaciones}
            onChangeText={setObservaciones}
            multiline
            placeholder="Describe el motivo (mínimo 5 caracteres)…"
            placeholderTextColor="#9CA3AF"
            style={s.textarea}
            onFocus={() => setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 250)}
          />
          <Text style={s.contador}>{observaciones.trim().length} caracteres</Text>

          {/* ── Error ── */}
          {!!error && (
            <View style={s.errorBox}>
              <Ionicons name="alert-circle-outline" size={16} color={colores.error} />
              <Text style={s.errorTexto}>{error}</Text>
            </View>
          )}

          {/* ── Botón enviar ── */}
          <TouchableOpacity
            disabled={!puedeCrear}
            onPress={() => void enviar()}
            style={[s.botonEnviar, !puedeCrear && s.botonDisabled]}
            activeOpacity={0.85}
          >
            {cargando
              ? <ActivityIndicator color="#fff" />
              : <Text style={s.botonTexto}>Crear Permiso</Text>
            }
          </TouchableOpacity>

          {/* ── DateTimePicker ── */}
          {picker.tipo && (
            <DateTimePicker
              value={
                picker.tipo === "fechaEntrada" ? fechaEntrada
                : picker.tipo === "horaEntrada"  ? horaEntrada
                : picker.tipo === "fechaSalida"  ? fechaSalida
                : horaSalida
              }
              mode={picker.mode}
              is24Hour
              display="default"
              onChange={onChangePicker}
            />
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

// ─── Estilos ──────────────────────────────────────────────────────────────────
const s = StyleSheet.create({
  titulo:       { fontSize: 20, fontWeight: "800", color: "#111827", marginBottom: 16 },
  sectionLabel: { fontWeight: "700", color: "#111827", marginBottom: 6, fontSize: 14 },
  alertaBox:    { backgroundColor: "#FEF3C7", borderRadius: 10, padding: 12, marginBottom: 14, borderWidth: 1, borderColor: "#FCD34D" },
  alertaTexto:  { color: "#92400E", fontWeight: "600" },
  botonFecha: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#D1D5DB",
    borderRadius: radios.md,
    padding: 14,
    ...sombras.tarjeta,
  },
  botonFechaTexto: { color: "#111827", fontSize: 15 },
  textarea: {
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#D1D5DB",
    borderRadius: radios.md,
    padding: 14,
    minHeight: 120,
    textAlignVertical: "top",
    fontSize: 15,
    color: "#111827",
    ...sombras.tarjeta,
  },
  contador:    { fontSize: 11, color: "#6B7280", textAlign: "right", marginTop: 4, marginBottom: 8 },
  errorBox:    { flexDirection: "row", alignItems: "center", gap: 8, backgroundColor: "#FEE2E2", borderRadius: 10, padding: 12, marginTop: 8, borderWidth: 1, borderColor: "#FECACA" },
  errorTexto:  { color: "#991B1B", fontWeight: "600", flex: 1 },
  botonEnviar: { marginTop: 16, padding: 16, borderRadius: radios.md, alignItems: "center", backgroundColor: colores.primario, ...sombras.flotante },
  botonDisabled: { opacity: 0.5 },
  botonTexto:  { color: "#fff", fontWeight: "800", fontSize: 16 },
});
