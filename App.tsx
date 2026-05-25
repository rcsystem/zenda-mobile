import { useEffect } from "react";
import * as Notifications from "expo-notifications";
import AppNavigator from "./src/navigation/AppNavigator";

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

async function registrarCategorias() {
  try {
    await Notifications.setNotificationCategoryAsync("permiso_pendiente", [
      {
        identifier: "AUTORIZAR",
        buttonTitle: "✅ Autorizar",
        options: { opensAppToForeground: true },
      },
      {
        identifier: "RECHAZAR",
        buttonTitle: "❌ Rechazar",
        options: { opensAppToForeground: true },
      },
    ]);

    await Notifications.setNotificationCategoryAsync("vacacion_pendiente", [
      {
        identifier: "AUTORIZAR",
        buttonTitle: "✅ Autorizar",
        options: { opensAppToForeground: true },
      },
      {
        identifier: "RECHAZAR",
        buttonTitle: "❌ Rechazar",
        options: { opensAppToForeground: true },
      },
    ]);

    console.log("[push] Categorías Zenda registradas");
  } catch (e: any) {
    console.log("[push] Error al registrar categorías:", e?.message);
  }
}

export default function App() {
  useEffect(() => {
    void registrarCategorias();
  }, []);

  return <AppNavigator />;
}
