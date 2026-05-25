import { StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useAuth } from "../store/useAuth";
import { puedeAutorizarSolicitudes } from "../utils/permisosUsuario";
import Tarjeta from "../components/ui/Tarjeta";
import { APP_DESCRIPCION, APP_NOMBRE, ZENDA_API_URL } from "../config/env";
import { colores, espaciado, tipografia } from "../theme/theme";

export default function HomeScreen() {
  const { usuario } = useAuth();
  const nombreCompleto = `${usuario?.name ?? usuario?.nombre ?? "Usuario"} ${usuario?.surname ?? usuario?.apellidos ?? ""}`.trim();
  const correo = usuario?.email || usuario?.correo || "Sin correo disponible";
  const empresa = usuario?.company || usuario?.company_name || usuario?.empresa || "Zenda";
  const esAutorizador = puedeAutorizarSolicitudes(usuario);

  return (
    <View style={styles.raiz}>
      <View style={styles.encabezado}>
        <Text style={styles.saludo}>Bienvenido a {APP_NOMBRE}</Text>
        <Text style={styles.nombre}>{nombreCompleto}</Text>
        <Text style={styles.descripcion}>
          {APP_DESCRIPCION}: crea solicitudes, revisa estatus y autoriza desde tu celular.
        </Text>
      </View>

      <Tarjeta style={styles.tarjetaPrincipal}>
        <View style={styles.filaIcono}>
          <View style={styles.iconoCaja}>
            <Ionicons name="person-outline" size={20} color={colores.primario} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.tarjetaTitulo}>Perfil</Text>
            <Text style={styles.tarjetaTexto}>{correo}</Text>
            <Text style={styles.tarjetaSecundario}>{empresa}</Text>
          </View>
        </View>
      </Tarjeta>

      <Tarjeta>
        <View style={styles.filaIconoCompacta}>
          <Ionicons name="document-text-outline" size={20} color={colores.primario} />
          <Text style={styles.tarjetaTitulo}>Permisos</Text>
        </View>
        <Text style={styles.tarjetaTexto}>
          Captura entradas, salidas o permisos de ausencia y consulta si fueron autorizados o rechazados.
        </Text>
      </Tarjeta>

      <Tarjeta>
        <View style={styles.filaIconoCompacta}>
          <Ionicons name="airplane-outline" size={20} color={colores.primario} />
          <Text style={styles.tarjetaTitulo}>Vacaciones</Text>
        </View>
        <Text style={styles.tarjetaTexto}>
          Solicita vacaciones y revisa tu saldo disponible conforme a la política configurada en Zenda.
        </Text>
      </Tarjeta>

      {esAutorizador ? (
        <Tarjeta>
          <View style={styles.filaIconoCompacta}>
            <Ionicons name="checkmark-circle-outline" size={20} color={colores.exito} />
            <Text style={styles.tarjetaTitulo}>Autorizador</Text>
          </View>
          <Text style={styles.tarjetaTexto}>
            Tienes acceso a la pestaña Autorizar para aprobar o rechazar permisos y vacaciones de tu equipo.
          </Text>
        </Tarjeta>
      ) : null}

      <Text style={styles.apiTexto}>API: {apiCorta(ZENDA_API_URL)}</Text>
    </View>
  );
}

function apiCorta(url: string) {
  return url.replace(/^https?:\/\//, "");
}

const styles = StyleSheet.create({
  raiz: {
    flex: 1,
    backgroundColor: colores.fondo,
    padding: espaciado.md,
    gap: espaciado.md,
  },
  encabezado: { marginTop: espaciado.sm },
  saludo: { fontSize: 14, color: colores.textoSecundario, marginBottom: 6 },
  nombre: { fontSize: tipografia.subtitulo, fontWeight: "800", color: colores.texto },
  descripcion: { marginTop: 6, color: colores.textoSecundario, lineHeight: 20 },
  tarjetaPrincipal: { marginTop: espaciado.xs },
  filaIcono: { flexDirection: "row", alignItems: "center", gap: espaciado.md },
  filaIconoCompacta: { flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 6 },
  iconoCaja: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#FDECEC",
  },
  tarjetaTitulo: { fontSize: 16, fontWeight: "800", color: colores.texto },
  tarjetaTexto: { color: colores.texto, lineHeight: 20 },
  tarjetaSecundario: { marginTop: 4, color: colores.textoSecundario },
  apiTexto: { marginTop: "auto", color: colores.textoSecundario, fontSize: 11, textAlign: "center" },
});
