/**
 * src/components/ui/SelectModal.tsx
 * ─────────────────────────────────────────────────────────────────────────────
 * Reemplaza al Picker nativo de Android que se ve pequeño y poco profesional.
 * Muestra un bottom-sheet con lista de opciones que cubre la pantalla,
 * igual que hacen apps como Uber, Rappi, etc.
 *
 * Uso:
 *   <SelectModal
 *     label="Turno"
 *     opciones={turnos}          // [{ value, label }]
 *     valorSeleccionado={turnoId}
 *     onSeleccionar={(v) => setTurnoId(v)}
 *     placeholder="Selecciona un turno"
 *     cargando={cargandoTurnos}
 *     error={errorTurnos}
 *     onReintentar={cargarTurnos}
 *   />
 * ─────────────────────────────────────────────────────────────────────────────
 */

import { useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Modal,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { colores, radios, sombras } from "../../theme/theme";

export type OpcionSelect = {
  value: number | string;
  label: string;
};

type Props = {
  label: string;
  opciones: OpcionSelect[];
  valorSeleccionado: number | string;
  onSeleccionar: (value: number | string) => void;
  placeholder?: string;
  cargando?: boolean;
  error?: string | null;
  onReintentar?: () => void;
  disabled?: boolean;
};

export default function SelectModal({
  label,
  opciones,
  valorSeleccionado,
  onSeleccionar,
  placeholder = "Selecciona una opción",
  cargando = false,
  error = null,
  onReintentar,
  disabled = false,
}: Props) {
  const [abierto, setAbierto] = useState(false);
  const insets = useSafeAreaInsets();

  const etiquetaSeleccionada =
    opciones.find((o) => o.value === valorSeleccionado)?.label ?? null;

  const estaDeshabilitado = disabled || cargando || !!error;

  return (
    <View style={s.contenedor}>
      {/* ── Etiqueta ── */}
      <Text style={s.label}>{label}</Text>

      {/* ── Estado de carga ── */}
      {cargando && (
        <View style={s.estadoFila}>
          <ActivityIndicator size="small" color={colores.primario} />
          <Text style={s.estadoTexto}>Cargando {label.toLowerCase()}…</Text>
        </View>
      )}

      {/* ── Error con reintento ── */}
      {!cargando && !!error && (
        <TouchableOpacity
          style={s.errorBox}
          onPress={onReintentar}
          activeOpacity={0.75}
        >
          <Ionicons name="refresh-outline" size={16} color={colores.error} />
          <Text style={s.errorTexto}>{error} Toca para reintentar.</Text>
        </TouchableOpacity>
      )}

      {/* ── Botón disparador ── */}
      <TouchableOpacity
        style={[s.disparador, estaDeshabilitado && s.disparadorDisabled]}
        onPress={() => !estaDeshabilitado && setAbierto(true)}
        activeOpacity={0.75}
        disabled={estaDeshabilitado}
      >
        <Text
          style={[
            s.disparadorTexto,
            !etiquetaSeleccionada && s.disparadorPlaceholder,
          ]}
          numberOfLines={1}
        >
          {etiquetaSeleccionada ?? placeholder}
        </Text>
        {cargando
          ? <ActivityIndicator size="small" color={colores.textoSecundario} />
          : <Ionicons name="chevron-down" size={20} color={colores.textoSecundario} />
        }
      </TouchableOpacity>

      {/* ── Modal de selección ── */}
      <Modal
        visible={abierto}
        transparent
        animationType="slide"
        statusBarTranslucent
        onRequestClose={() => setAbierto(false)}
      >
        {/* Fondo oscuro — toca para cerrar */}
        <TouchableOpacity
          style={s.overlay}
          activeOpacity={1}
          onPress={() => setAbierto(false)}
        />

        {/* Sheet */}
        <View style={[s.sheet, { paddingBottom: insets.bottom + 8 }]}>
          {/* Manija */}
          <View style={s.manija} />

          {/* Título */}
          <View style={s.sheetCabecera}>
            <Text style={s.sheetTitulo}>{label}</Text>
            <TouchableOpacity onPress={() => setAbierto(false)} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
              <Ionicons name="close" size={24} color={colores.texto} />
            </TouchableOpacity>
          </View>

          {/* Lista de opciones */}
          <FlatList
            data={opciones}
            keyExtractor={(item) => String(item.value)}
            showsVerticalScrollIndicator={false}
            bounces={false}
            style={s.lista}
            renderItem={({ item, index }) => {
              const seleccionado = item.value === valorSeleccionado;
              return (
                <TouchableOpacity
                  style={[
                    s.opcion,
                    seleccionado && s.opcionSeleccionada,
                    index < opciones.length - 1 && s.opcionBorde,
                  ]}
                  activeOpacity={0.65}
                  onPress={() => {
                    onSeleccionar(item.value);
                    setAbierto(false);
                  }}
                >
                  <Text
                    style={[
                      s.opcionTexto,
                      seleccionado && s.opcionTextoSeleccionado,
                    ]}
                  >
                    {item.label}
                  </Text>
                  {seleccionado && (
                    <Ionicons
                      name="checkmark-circle"
                      size={22}
                      color={colores.primario}
                    />
                  )}
                </TouchableOpacity>
              );
            }}
            ListEmptyComponent={
              <View style={s.vacio}>
                <Text style={s.vacioTexto}>Sin opciones disponibles</Text>
              </View>
            }
          />
        </View>
      </Modal>
    </View>
  );
}

const s = StyleSheet.create({
  contenedor: { marginBottom: 14 },

  // Etiqueta
  label: { fontWeight: "700", color: "#111827", marginBottom: 6, fontSize: 14 },

  // Estado carga / error
  estadoFila:  { flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 8 },
  estadoTexto: { color: colores.textoSecundario, fontSize: 13 },
  errorBox:    { flexDirection: "row", alignItems: "center", gap: 8, backgroundColor: colores.errorSuave, borderRadius: radios.md, padding: 10, marginBottom: 8, borderWidth: 1, borderColor: "#FECACA" },
  errorTexto:  { color: colores.error, fontWeight: "600", flex: 1, fontSize: 13 },

  // Botón disparador (parece un input)
  disparador: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#D1D5DB",
    borderRadius: radios.md,
    paddingHorizontal: 14,
    paddingVertical: 14,
    ...sombras.tarjeta,
  },
  disparadorDisabled:      { opacity: 0.55 },
  disparadorTexto:         { fontSize: 15, color: "#111827", flex: 1, marginRight: 8 },
  disparadorPlaceholder:   { color: "#9CA3AF" },

  // Fondo oscuro
  overlay: {
    position: "absolute",
    top: 0, left: 0, right: 0, bottom: 0,
    backgroundColor: "rgba(0,0,0,0.45)",
  },

  // Sheet
  sheet: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: "#FFFFFF",
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: "75%",
    ...sombras.flotante,
  },
  manija: {
    width: 40,
    height: 4,
    backgroundColor: "#D1D5DB",
    borderRadius: 99,
    alignSelf: "center",
    marginTop: 10,
    marginBottom: 4,
  },
  sheetCabecera: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: "#F3F4F6",
  },
  sheetTitulo: { fontSize: 17, fontWeight: "800", color: "#111827" },

  // Lista
  lista: { paddingHorizontal: 8 },

  // Opción individual
  opcion: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 14,
    paddingVertical: 16,
    borderRadius: radios.md,
    marginVertical: 2,
  },
  opcionBorde:             {},
  opcionSeleccionada:      { backgroundColor: "#FFF1F1" },
  opcionTexto:             { fontSize: 15, color: "#111827", flex: 1 },
  opcionTextoSeleccionado: { fontWeight: "800", color: colores.primario },

  // Vacío
  vacio:      { padding: 24, alignItems: "center" },
  vacioTexto: { color: colores.textoSecundario },
});
