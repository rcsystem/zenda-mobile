import { create } from "zustand";
import {
  extraerRefreshTokenLogin,
  extraerTokenLogin,
  loginApi,
  meApi,
} from "../api/auth";
import { guardarItem, leerItem, borrarItem } from "../utils/almacenSeguro";
import { registrarPushTokenEnApi } from "../push/registroPush";

type EstadoAuth = {
  token: string | null;
  refreshToken: string | null;
  usuario: any | null;
  cargando: boolean;
  error: string | null;

  cargarSesion: () => Promise<void>;
  iniciarSesion: (identificador: string, contrasena: string) => Promise<void>;
  cerrarSesion: () => Promise<void>;
};

function normalizarPerfil(res: any) {
  const perfilBase = res?.usuario ?? res?.user ?? res?.data?.usuario ?? res?.data?.user ?? res?.data ?? res;

  return {
    ...(perfilBase || {}),
    permisos: res?.permisos ?? res?.data?.permisos ?? perfilBase?.permisos ?? [],
    roles: res?.roles ?? res?.data?.roles ?? perfilBase?.roles ?? [],
    es_autorizador: res?.es_autorizador ?? res?.data?.es_autorizador ?? perfilBase?.es_autorizador ?? false,
    total_colaboradores: res?.total_colaboradores ?? res?.data?.total_colaboradores ?? perfilBase?.total_colaboradores ?? 0,
    total_personas_a_cargo: res?.total_personas_a_cargo ?? res?.data?.total_personas_a_cargo ?? perfilBase?.total_personas_a_cargo ?? 0,
    puede_autorizar_permisos: res?.puede_autorizar_permisos ?? res?.data?.puede_autorizar_permisos ?? perfilBase?.puede_autorizar_permisos,
    puede_autorizar_vacaciones: res?.puede_autorizar_vacaciones ?? res?.data?.puede_autorizar_vacaciones ?? perfilBase?.puede_autorizar_vacaciones,
  };
}

async function registrarPushSinBloquear() {
  registrarPushTokenEnApi().catch((e) => {
    console.log("Push token falló (ignorado):", e?.message || e);
  });
}

export const useAuth = create<EstadoAuth>((set) => ({
  token: null,
  refreshToken: null,
  usuario: null,
  cargando: false,
  error: null,

  cargarSesion: async () => {
    try {
      set({ cargando: true, error: null });

      const token = await leerItem("access_token");
      const refreshToken = await leerItem("refresh_token");

      if (!token) {
        set({ token: null, refreshToken: refreshToken ?? null, usuario: null, cargando: false });
        return;
      }

      set({ token, refreshToken: refreshToken ?? null });

      const res = await meApi();
      set({ usuario: normalizarPerfil(res), cargando: false });
      await registrarPushSinBloquear();
    } catch (e: any) {
      await borrarItem("access_token");
      await borrarItem("refresh_token");
      set({
        token: null,
        refreshToken: null,
        usuario: null,
        cargando: false,
        error: e?.response?.data?.message || e?.message || "No se pudo cargar sesión",
      });
    }
  },

  iniciarSesion: async (identificador, contrasena) => {
    try {
      set({ cargando: true, error: null });

      const data = await loginApi(identificador, contrasena);
      const token = extraerTokenLogin(data);
      const refreshToken = extraerRefreshTokenLogin(data);

      if (!token) throw new Error("El backend no regresó access_token/token");

      await guardarItem("access_token", token);
      if (refreshToken) await guardarItem("refresh_token", refreshToken);

      set({ token, refreshToken });

      const res = await meApi();
      set({ usuario: normalizarPerfil(res), cargando: false });
      await registrarPushSinBloquear();
    } catch (e: any) {
      await borrarItem("access_token");
      await borrarItem("refresh_token");
      set({
        token: null,
        refreshToken: null,
        usuario: null,
        cargando: false,
        error: e?.response?.data?.message || e?.message || "No se pudo iniciar sesión",
      });
    }
  },

  cerrarSesion: async () => {
    set({ token: null, refreshToken: null, usuario: null, error: null, cargando: false });
    await borrarItem("access_token");
    await borrarItem("refresh_token");
  },
}));
