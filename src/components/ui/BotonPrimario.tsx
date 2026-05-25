import { Text, TouchableOpacity, StyleSheet, ViewStyle } from "react-native";
import { colores, espaciado, radios } from "../../theme/theme";

type Props = {
  titulo: string;
  onPress: () => void;
  disabled?: boolean;
  style?: ViewStyle;
};

export default function BotonPrimario({ titulo, onPress, disabled, style }: Props) {
  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={disabled}
      activeOpacity={0.9}
      style={[styles.boton, disabled && styles.deshabilitado, style]}
    >
      <Text style={styles.texto}>{titulo}</Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  boton: {
    backgroundColor: colores.primario,
    borderRadius: radios.md,
    paddingVertical: espaciado.md,
    alignItems: "center",
  },
  deshabilitado: {
    opacity: 0.6,
  },
  texto: {
    color: "#FFFFFF",
    fontWeight: "700",
    fontSize: 15,
  },
});
