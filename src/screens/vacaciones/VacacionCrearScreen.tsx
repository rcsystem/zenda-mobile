import { useCallback, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import DateTimePicker from "@react-native-community/datetimepicker";
import { Ionicons } from "@expo/vector-icons";

import { crearVacacion } from "../../api/vacaciones";
import { colores, espaciado, radios, sombras } from "../../theme/theme";

function ymd(fecha: Date) {
  return `${fecha.getFullYear()}-${String(fecha.getMonth() + 1).padStart(2, "0")}-${String(fecha.getDate()).padStart(2, "0")}`;
}

function diferenciaDias(inicio: Date, fin: Date) {
  const uno = new Date(inicio.getFullYear(), inicio.getMonth(), inicio.getDate());
  const dos = new Date(fin.getFullYear(), fin.getMonth(), fin.getDate());
  const ms = dos.getTime() - uno.getTime();
  return Math.floor(ms / 86400000) + 1;
}

export default function VacacionCrearScreen({ navigation }: any) {
  const insets = useSafeAreaInsets();
  const [fechaInicio, setFechaInicio] = useState(new Date());
  const [fechaFin, setFechaFin] = useState(new Date());
  const [motivo, setMotivo] = useState("");
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [picker, setPicker] = useState<"inicio" | "fin" | null>(null);

  const dias = diferenciaDias(fechaInicio, fechaFin);

  function validar() {
    if (dias <= 0) return "La fecha final no puede ser menor a la fecha inicial.";
    if (dias > 30) return "La solicitud no puede exceder 30 días en una sola captura.";
    return null;
  }

  const enviar = useCallback(async () => {
    const msg = validar();
    if (msg) {
      setError(msg);
      return;
    }

    try {
      setCargando(true);
      setError(null);
      await crearVacacion({
        start_date: ymd(fechaInicio),
        end_date: ymd(fechaFin),
        reason: motivo.trim() || undefined,
      });

      Alert.alert(
        "Solicitud enviada",
        "Tu solicitud de vacaciones fue enviada correctamente.",
        [{ text: "OK", onPress: () => navigation.goBack() }],
      );
    } catch (e: any) {
      setError(e?.response?.data?.message || "No se pudo crear la solicitud de vacaciones.");
    } finally {
      setCargando(false);
    }
  }, [fechaInicio, fechaFin, motivo, navigation, dias]);

  const onChangePicker = (_: any, seleccion?: Date) => {
    if (Platform.OS !== "ios") setPicker(null);
    if (!seleccion) return;
    if (picker === "inicio") {
      setFechaInicio(seleccion);
      if (seleccion > fechaFin) setFechaFin(seleccion);
    }
    if (picker === "fin") setFechaFin(seleccion);
  };

  return (
    <SafeAreaView edges={["bottom"]} style={styles.raiz}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        keyboardVerticalOffset={Platform.OS === "ios" ? 90 : 0}
      >
        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{
            padding: espaciado.md,
            paddingBottom: 80 + insets.bottom,
          }}
        >
          <Text style={styles.titulo}>Solicitar vacaciones</Text>
          <Text style={styles.subtitulo}>
            Selecciona el rango de días. Recursos Humanos y tu líder verán la solicitud en Zenda.
          </Text>

          <View style={styles.resumenDias}>
            <Text style={styles.resumenNumero}>{Math.max(dias, 0)}</Text>
            <Text style={styles.resumenTexto}>días solicitados</Text>
          </View>

          <Text style={styles.label}>Fecha inicial</Text>
          <TouchableOpacity onPress={() => setPicker("inicio")} style={styles.botonFecha}>
            <Ionicons name="calendar-outline" size={18} color={colores.textoSecundario} />
            <Text style={styles.botonFechaTexto}>{ymd(fechaInicio)}</Text>
          </TouchableOpacity>

          <Text style={styles.label}>Fecha final</Text>
          <TouchableOpacity onPress={() => setPicker("fin")} style={styles.botonFecha}>
            <Ionicons name="calendar-outline" size={18} color={colores.textoSecundario} />
            <Text style={styles.botonFechaTexto}>{ymd(fechaFin)}</Text>
          </TouchableOpacity>

          <Text style={styles.label}>Comentario / motivo</Text>
          <TextInput
            value={motivo}
            onChangeText={setMotivo}
            multiline
            placeholder="Opcional: agrega un comentario para tu autorizador…"
            placeholderTextColor={colores.textoSecundario}
            style={styles.textarea}
          />

          {!!error && (
            <View style={styles.errorBox}>
              <Ionicons name="alert-circle-outline" size={16} color={colores.error} />
              <Text style={styles.errorTexto}>{error}</Text>
            </View>
          )}

          <TouchableOpacity
            disabled={cargando}
            onPress={() => void enviar()}
            style={[styles.botonEnviar, cargando && styles.botonDisabled]}
            activeOpacity={0.85}
          >
            {cargando ? <ActivityIndicator color="#fff" /> : <Text style={styles.botonTexto}>Enviar solicitud</Text>}
          </TouchableOpacity>

          {picker && (
            <DateTimePicker
              value={picker === "inicio" ? fechaInicio : fechaFin}
              mode="date"
              display="default"
              onChange={onChangePicker}
            />
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  raiz: { flex: 1, backgroundColor: colores.fondo },
  titulo: { fontSize: 22, fontWeight: "800", color: colores.texto, marginBottom: 6 },
  subtitulo: { color: colores.textoSecundario, lineHeight: 20, marginBottom: espaciado.md },
  resumenDias: {
    backgroundColor: colores.infoSuave,
    borderRadius: radios.lg,
    padding: espaciado.md,
    alignItems: "center",
    marginBottom: espaciado.md,
    borderWidth: 1,
    borderColor: "#BFDBFE",
  },
  resumenNumero: { fontSize: 34, fontWeight: "900", color: colores.info },
  resumenTexto: { fontWeight: "700", color: colores.info },
  label: { fontWeight: "700", color: colores.texto, marginBottom: 8, marginTop: 10 },
  botonFecha: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: colores.borde,
    borderRadius: radios.md,
    padding: 14,
    ...sombras.tarjeta,
  },
  botonFechaTexto: { color: colores.texto, fontSize: 15 },
  textarea: {
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: colores.borde,
    borderRadius: radios.md,
    padding: 14,
    minHeight: 120,
    textAlignVertical: "top",
    fontSize: 15,
    color: colores.texto,
    ...sombras.tarjeta,
  },
  errorBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: colores.errorSuave,
    borderRadius: radios.md,
    padding: 12,
    marginTop: 12,
    borderWidth: 1,
    borderColor: "#FECACA",
  },
  errorTexto: { color: colores.error, fontWeight: "600", flex: 1 },
  botonEnviar: {
    marginTop: 18,
    padding: 16,
    borderRadius: radios.md,
    alignItems: "center",
    backgroundColor: colores.primario,
    ...sombras.flotante,
  },
  botonDisabled: { opacity: 0.5 },
  botonTexto: { color: "#fff", fontWeight: "800", fontSize: 16 },
});
