import { View, StyleSheet, ViewProps } from "react-native";
import { colores, espaciado, radios, sombras } from "../../theme/theme";

export default function Tarjeta(props: ViewProps) {
  return <View {...props} style={[styles.tarjeta, props.style]} />;
}

const styles = StyleSheet.create({
  tarjeta: {
    backgroundColor: colores.superficie,
    borderRadius: radios.lg,
    padding: espaciado.md,
    borderWidth: 1,
    borderColor: colores.borde,
    ...sombras.tarjeta,
  },
});
