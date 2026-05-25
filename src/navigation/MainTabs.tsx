import { TouchableOpacity } from "react-native";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { Ionicons } from "@expo/vector-icons";

import HomeScreen from "../screens/HomeScreen";
import { useAuth } from "../store/useAuth";
import { puedeAutorizarSolicitudes } from "../utils/permisosUsuario";
import PermisoTrabajoStack from "./PermisoTrabajoStack";
import VacacionesStack from "./VacacionesStack";
import AutorizacionesScreen from "../screens/autorizaciones/AutorizacionesScreen";
import { colores } from "../theme/theme";

const Tab = createBottomTabNavigator();

export default function MainTabs() {
  const { usuario, cerrarSesion } = useAuth();
  const mostrarAutorizar = puedeAutorizarSolicitudes(usuario);

  return (
    <Tab.Navigator
      screenOptions={{
        headerStyle: { backgroundColor: colores.primario },
        headerTintColor: "#fff",
        headerTitleStyle: { fontWeight: "700" },
        headerShadowVisible: false,
        tabBarActiveTintColor: colores.primario,
      }}
    >
      <Tab.Screen
        name="Home"
        component={HomeScreen}
        options={{
          title: "Inicio",
          headerRightContainerStyle: { paddingRight: 22 },
          headerRight: () => (
            <TouchableOpacity
              onPress={() => void cerrarSesion()}
              style={{ paddingHorizontal: 8, paddingVertical: 6 }}
            >
              <Ionicons name="log-out-outline" color="#fff" size={32} />
            </TouchableOpacity>
          ),
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="home" color={color} size={size} />
          ),
        }}
      />

      <Tab.Screen
        name="Permisos"
        component={PermisoTrabajoStack}
        options={{
          title: "Permisos",
          headerShown: false,
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="document-text" color={color} size={size} />
          ),
        }}
      />

      <Tab.Screen
        name="Vacaciones"
        component={VacacionesStack}
        options={{
          title: "Vacaciones",
          headerShown: false,
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="airplane" color={color} size={size} />
          ),
        }}
      />

      {mostrarAutorizar ? (
        <Tab.Screen
          name="Autorizar"
          component={AutorizacionesScreen}
          options={{
            title: "Autorizar",
            tabBarIcon: ({ color, size }) => (
              <Ionicons name="checkmark-circle-outline" color={color} size={size} />
            ),
          }}
        />
      ) : null}
    </Tab.Navigator>
  );
}
