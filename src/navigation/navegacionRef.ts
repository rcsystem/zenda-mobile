import { createNavigationContainerRef } from "@react-navigation/native";

export const navegacionRef = createNavigationContainerRef();

export function navegar(nombrePantalla: string, params?: Record<string, unknown>) {
  if (navegacionRef.isReady()) {
    (navegacionRef as any).navigate(nombrePantalla, params);
  }
}
