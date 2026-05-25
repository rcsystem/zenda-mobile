import { useEffect } from "react";
import { NavigationContainer } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { StatusBar } from "expo-status-bar";
import { ActivityIndicator, View, Text } from "react-native";

import { navegacionRef } from "./navegacionRef";
import LoginScreen from "../screens/LoginScreen";
import MainTabs from "./MainTabs";
import { useAuth } from "../store/useAuth";
import { useNotificacionesPush } from "../hooks/useNotificacionesPush";
import { colores } from "../theme/theme";

const Stack = createNativeStackNavigator();

export default function AppNavigator() {
  const { usuario, cargarSesion, cargando } = useAuth();

  useNotificacionesPush();

  useEffect(() => {
    void cargarSesion();
  }, [cargarSesion]);

  if (cargando) {
    return (
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
        <ActivityIndicator size="large" color={colores.primario} />
        <Text style={{ marginTop: 10, color: colores.textoSecundario }}>Cargando sesión...</Text>
      </View>
    );
  }

  return (
    <NavigationContainer ref={navegacionRef}>
      <StatusBar style="light" backgroundColor={colores.primario} />

      <Stack.Navigator
        screenOptions={{
          headerStyle: { backgroundColor: colores.primario },
          headerTintColor: "#fff",
          headerTitleStyle: { fontWeight: "700" },
          headerShadowVisible: false,
        }}
      >
        {!usuario ? (
          <Stack.Screen name="Login" component={LoginScreen} options={{ headerShown: false }} />
        ) : (
          <Stack.Screen name="Main" component={MainTabs} options={{ headerShown: false }} />
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}
