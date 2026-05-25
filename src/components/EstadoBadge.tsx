import { StyleSheet, Text, View } from "react-native";
import { colores, radios } from "../theme/theme";

type Props = {
  estado: string;
};

export default function EstadoBadge({ estado }: Props) {
  let backgroundColor = colores.borde;
  let textColor = colores.texto;
  let label = estado || "Sin estado";

  switch (estado?.toUpperCase()) {
    case "PENDIENTE":
    case "PENDING":
      backgroundColor = colores.advertenciaSuave;
      textColor = colores.advertencia;
      label = "Pendiente";
      break;
    case "AUTORIZADO":
    case "AUTORIZADA":
    case "APPROVED":
      backgroundColor = colores.exitoSuave;
      textColor = colores.exito;
      label = "Autorizado";
      break;
    case "RECHAZADO":
    case "RECHAZADA":
    case "REJECTED":
      backgroundColor = colores.errorSuave;
      textColor = colores.error;
      label = "Rechazado";
      break;
    case "CANCELADO":
    case "CANCELADA":
    case "CANCELLED":
    case "CANCELED":
      backgroundColor = colores.borde;
      textColor = colores.textoSecundario;
      label = "Cancelado";
      break;
  }

  return (
    <View style={[styles.badge, { backgroundColor }]}> 
      <Text style={[styles.texto, { color: textColor }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    alignSelf: "flex-start",
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radios.pill,
  },
  texto: {
    fontWeight: "700",
    fontSize: 12,
  },
});
