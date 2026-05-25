import * as Notifications from "expo-notifications";
import * as Device from "expo-device";
import Constants from "expo-constants";
import { Platform } from "react-native";
import { clienteApi } from "../api/cliente";

function obtenerProjectId(): string {
  const id1 = Constants.expoConfig?.extra?.eas?.projectId as string | undefined;
  const id2 = (Constants as any).easConfig?.projectId as string | undefined;
  const id3 = (Constants as any).manifest2?.extra?.expoClient?.eas?.projectId as string | undefined;

  const projectId = id1 ?? id2 ?? id3;

  if (!projectId) {
    throw new Error(
      "[push] No se encontró projectId en Constants. Revisa app.json > extra.eas.projectId y genera un nuevo build.",
    );
  }

  return projectId;
}

export async function registrarPushTokenEnApi(): Promise<string | null> {
  try {
    if (!Device.isDevice) {
      console.log("[push] Emulador — push no disponible");
      return null;
    }

    if (Platform.OS === "android") {
      await Notifications.setNotificationChannelAsync("default", {
        name: "Notificaciones Zenda",
        importance: Notifications.AndroidImportance.MAX,
        vibrationPattern: [0, 250, 250, 250],
        lightColor: "#A10606",
        sound: "default",
        enableVibrate: true,
        showBadge: true,
      });
    }

    const { status: existente } = await Notifications.getPermissionsAsync();
    let statusFinal = existente;
    if (existente !== "granted") {
      const { status } = await Notifications.requestPermissionsAsync();
      statusFinal = status;
    }
    if (statusFinal !== "granted") return null;

    const projectId = obtenerProjectId();
    const { data: expoToken } = await Notifications.getExpoPushTokenAsync({ projectId });
    if (!expoToken) return null;

    const deviceName =
      Device.modelName ??
      Device.deviceName ??
      `${Device.manufacturer ?? "unknown"}-${Device.modelId ?? "unknown"}`;

    await clienteApi.post("/push-token", {
      token: expoToken,
      platform: Platform.OS,
      device: deviceName,
      app: "zenda-mobile",
    });

    return expoToken;
  } catch (e: any) {
    console.log("[push] ERROR:", e?.message);
    console.log("[push] HTTP status:", e?.response?.status);
    console.log("[push] HTTP data:", JSON.stringify(e?.response?.data));
    return null;
  }
}
