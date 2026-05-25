import { useEffect, useRef } from "react";
import * as Notifications from "expo-notifications";
import { navegar } from "../navigation/navegacionRef";

type TipoPush =
  | "permiso_creado"
  | "permiso_autorizado"
  | "permiso_rechazado"
  | "vacacion_creada"
  | "vacacion_autorizada"
  | "vacacion_rechazada";

type PushData = {
  tipo?: TipoPush;
  id?: number | string;
  id_es?: number | string;
  vacation_id?: number | string;
};

type AccionPrecargada = "AUTORIZAR" | "RECHAZAR" | null;

function resolverDestino(
  data: PushData,
  actionIdentifier: string,
): { pantalla: string; params?: Record<string, unknown> } | null {
  if (!data) return null;

  let accionPrecargada: AccionPrecargada = null;
  if (actionIdentifier === "AUTORIZAR") accionPrecargada = "AUTORIZAR";
  if (actionIdentifier === "RECHAZAR") accionPrecargada = "RECHAZAR";

  if (data.tipo === "permiso_creado") {
    return {
      pantalla: "Autorizar",
      params: {
        tab: "permisos",
        id: data.id_es !== undefined ? Number(data.id_es) : Number(data.id),
        accionPrecargada,
      },
    };
  }

  if (data.tipo === "vacacion_creada") {
    return {
      pantalla: "Autorizar",
      params: {
        tab: "vacaciones",
        id: data.vacation_id !== undefined ? Number(data.vacation_id) : Number(data.id),
        accionPrecargada,
      },
    };
  }

  if (data.tipo === "permiso_autorizado" || data.tipo === "permiso_rechazado") {
    return { pantalla: "Permisos" };
  }

  if (data.tipo === "vacacion_autorizada" || data.tipo === "vacacion_rechazada") {
    return { pantalla: "Vacaciones" };
  }

  return null;
}

export function useNotificacionesPush() {
  const notifListener = useRef<Notifications.Subscription | null>(null);
  const responseListener = useRef<Notifications.Subscription | null>(null);

  useEffect(() => {
    notifListener.current = Notifications.addNotificationReceivedListener((notif) => {
      console.log("[Push] foreground:", notif.request.content.title, notif.request.content.data);
    });

    responseListener.current = Notifications.addNotificationResponseReceivedListener((response) => {
      const data = response.notification.request.content.data as PushData;
      const accion = response.actionIdentifier;
      console.log("[Push] respuesta — acción:", accion, "data:", data);

      const destino = resolverDestino(data, accion);
      if (destino) navegar(destino.pantalla as never, (destino.params ?? {}) as never);
    });

    return () => {
      notifListener.current?.remove();
      responseListener.current?.remove();
    };
  }, []);
}
