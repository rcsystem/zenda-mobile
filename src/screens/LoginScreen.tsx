import { useState } from "react";
import {
  View,
  Text,
  Image,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
} from "react-native";
import { useAuth } from "../store/useAuth";
import BotonPrimario from "../components/ui/BotonPrimario";
import { APP_NOMBRE, ZENDA_API_URL } from "../config/env";
import { colores, espaciado, radios, tipografia } from "../theme/theme";

export default function LoginScreen() {
  const { iniciarSesion, cargando, error } = useAuth();
  const [identificador, setIdentificador] = useState("");
  const [contrasena, setContrasena] = useState("");

  const entrar = async () => {
    await iniciarSesion(identificador.trim(), contrasena);
  };

  return (
    <KeyboardAvoidingView
      style={styles.raiz}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        <View style={styles.encabezado}>
          <Image source={require("../../assets/icon.png")} style={styles.logo} />
          <Text style={styles.titulo}>{APP_NOMBRE}</Text>
          <Text style={styles.subtitulo}>
            Accede para gestionar permisos, vacaciones y autorizaciones desde la plataforma Zenda.
          </Text>
        </View>

        <View style={styles.tarjeta}>
          <Text style={styles.label}>Correo o nómina</Text>
          <TextInput
            value={identificador}
            onChangeText={setIdentificador}
            autoCapitalize="none"
            placeholder="correo@empresa.com o nómina"
            placeholderTextColor={colores.textoSecundario}
            style={styles.input}
          />

          <Text style={styles.label}>Contraseña</Text>
          <TextInput
            value={contrasena}
            onChangeText={setContrasena}
            secureTextEntry
            placeholder="Ingresa tu contraseña"
            placeholderTextColor={colores.textoSecundario}
            style={styles.input}
          />

          {!!error && <Text style={styles.error}>{error}</Text>}

          <BotonPrimario
            titulo={cargando ? "Entrando..." : "Iniciar sesión"}
            onPress={entrar}
            disabled={cargando}
            style={styles.boton}
          />

          <Text style={styles.apiTexto}>API configurada: {ZENDA_API_URL.replace(/^https?:\/\//, "")}</Text>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  raiz: { flex: 1, backgroundColor: colores.fondo },
  scroll: { flexGrow: 1, justifyContent: "center", padding: espaciado.lg },
  encabezado: { alignItems: "center", marginBottom: espaciado.lg },
  logo: { width: 110, height: 110, resizeMode: "contain", marginBottom: espaciado.md },
  titulo: { fontSize: tipografia.titulo, fontWeight: "800", color: colores.primario },
  subtitulo: {
    marginTop: 8,
    fontSize: 14,
    color: colores.textoSecundario,
    textAlign: "center",
    lineHeight: 20,
    maxWidth: 330,
  },
  tarjeta: {
    backgroundColor: colores.superficie,
    borderWidth: 1,
    borderColor: colores.borde,
    borderRadius: radios.xl,
    padding: espaciado.lg,
  },
  label: { fontWeight: "700", color: colores.texto, marginBottom: 8, marginTop: 10 },
  input: {
    borderWidth: 1,
    borderColor: colores.borde,
    borderRadius: radios.md,
    backgroundColor: "#FFFFFF",
    paddingHorizontal: 14,
    paddingVertical: 12,
    color: colores.texto,
  },
  error: { color: colores.error, marginTop: 12, marginBottom: 4, fontWeight: "600" },
  boton: { marginTop: 18 },
  apiTexto: { marginTop: 12, color: colores.textoSecundario, fontSize: 11, textAlign: "center" },
});
