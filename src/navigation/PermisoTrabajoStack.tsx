import { createNativeStackNavigator } from "@react-navigation/native-stack";
import PermisosListaScreen from "../screens/permisos/PermisosListaScreen";
import PermisoCrearScreen from "../screens/permisos/PermisoCrearScreen";
import { colores } from "../theme/theme";

export type PermisoStackParamList = {
  PermisosLista: undefined;
  PermisoCrear: undefined;
};

const Stack = createNativeStackNavigator<PermisoStackParamList>();

export default function PermisoTrabajoStack() {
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
        name="PermisosLista"
        component={PermisosListaScreen}
        options={{ title: "Permisos" }}
      />
      <Stack.Screen
        name="PermisoCrear"
        component={PermisoCrearScreen}
        options={{ title: "Crear permiso" }}
      />
    </Stack.Navigator>
  );
}
