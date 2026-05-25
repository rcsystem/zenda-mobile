import { createNativeStackNavigator } from "@react-navigation/native-stack";
import VacacionesListaScreen from "../screens/vacaciones/VacacionesListaScreen";
import VacacionCrearScreen from "../screens/vacaciones/VacacionCrearScreen";
import { colores } from "../theme/theme";

export type VacacionesStackParamList = {
  VacacionesLista: undefined;
  VacacionCrear: undefined;
};

const Stack = createNativeStackNavigator<VacacionesStackParamList>();

export default function VacacionesStack() {
  return (
    <Stack.Navigator
      screenOptions={{
        headerStyle: { backgroundColor: colores.primario },
        headerTintColor: "#fff",
        headerTitleStyle: { fontWeight: "700" },
        headerShadowVisible: false,
        contentStyle: { backgroundColor: colores.fondo },
      }}
    >
      <Stack.Screen
        name="VacacionesLista"
        component={VacacionesListaScreen}
        options={{ title: "Vacaciones" }}
      />
      <Stack.Screen
        name="VacacionCrear"
        component={VacacionCrearScreen}
        options={{ title: "Solicitar vacaciones" }}
      />
    </Stack.Navigator>
  );
}
