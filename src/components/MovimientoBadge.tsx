import { StyleSheet, Text, View } from "react-native";
import { colores, radios } from "../theme/theme";

export type Movimiento =
  | "ENTRADA"
  | "SALIDA"
  | "SALIDA_ENTRADA"
  | "INASISTENCIA"
  | "OTRO";

type Props = {
  movimiento: Movimiento;
};

export default function MovimientoBadge({ movimiento }: Props) {
  let bg = colores.borde;
  let fg = colores.texto;
  let label = "Otro";

  switch (movimiento) {
    case "ENTRADA":
      bg = "#DBFCEB";
      fg = "#15803D";
      label = "Entrada";
      break;
    case "SALIDA":
      bg = colores.infoSuave;
      fg = colores.info;
      label = "Salida";
      break;
    case "SALIDA_ENTRADA":
      bg = colores.moradoSuave;
      fg = colores.morado;
      label = "Salida → Entrada";
      break;
    case "INASISTENCIA":
      bg = colores.rosaSuave;
      fg = colores.rosa;
      label = "Inasistencia";
      break;
  }

  return (
    <View style={[styles.badge, { backgroundColor: bg }]}>
      <Text style={[styles.texto, { color: fg }]}>{label}</Text>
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
