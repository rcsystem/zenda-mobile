import axios, { AxiosError, InternalAxiosRequestConfig } from "axios";
import * as SecureStore from "expo-secure-store";
import { ZENDA_API_URL } from "../config/env";

const headersJson = {
  Accept: "application/json",
  "Content-Type": "application/json",
};

export const clienteApi = axios.create({
  baseURL: ZENDA_API_URL,
  timeout: 15000,
  headers: headersJson,
});

// Cliente sin interceptores para renovar token cuando el backend lo soporte.
const clienteRefresh = axios.create({
  baseURL: ZENDA_API_URL,
  timeout: 15000,
  headers: headersJson,
});

async function obtenerAccessToken() {
  return SecureStore.getItemAsync("access_token");
}

async function obtenerRefreshToken() {
  return SecureStore.getItemAsync("refresh_token");
}

async function limpiarSesionLocal() {
  await SecureStore.deleteItemAsync("access_token");
  await SecureStore.deleteItemAsync("refresh_token");
  await SecureStore.deleteItemAsync("expires_at");
}

async function guardarAccessToken(token: string, expiresIn?: number) {
  await SecureStore.setItemAsync("access_token", token);

  if (expiresIn && Number.isFinite(Number(expiresIn))) {
    await SecureStore.setItemAsync(
      "expires_at",
      String(Date.now() + Number(expiresIn) * 1000),
    );
  }
}

let refrescando = false;
let cola: Array<(token: string | null) => void> = [];

function resolverCola(token: string | null) {
  cola.forEach((cb) => cb(token));
  cola = [];
}

clienteApi.interceptors.request.use(
  async (config: InternalAxiosRequestConfig) => {
    const token = await obtenerAccessToken();
    if (token) config.headers.Authorization = `Bearer ${token}`;
    return config;
  },
);

clienteApi.interceptors.response.use(
  (resp) => resp,
  async (error: AxiosError<any>) => {
    const original = error.config as any;

    if (error.response?.status !== 401 || original?._reintento) {
      return Promise.reject(error);
    }

    original._reintento = true;

    if (refrescando) {
      return new Promise((resolve, reject) => {
        cola.push((token) => {
          if (!token) return reject(error);
          original.headers.Authorization = `Bearer ${token}`;
          resolve(clienteApi(original));
        });
      });
    }

    refrescando = true;

    try {
      const refreshToken = await obtenerRefreshToken();
      if (!refreshToken) throw new Error("Sin refresh token");

      const { data } = await clienteRefresh.post("/refresh", {
        refresh_token: refreshToken,
      });

      const nuevoToken = data?.access_token ?? data?.token;
      if (!nuevoToken) throw new Error("El backend no regresó token renovado");

      await guardarAccessToken(nuevoToken, data?.expires_in);

      resolverCola(nuevoToken);
      original.headers.Authorization = `Bearer ${nuevoToken}`;
      return clienteApi(original);
    } catch (e) {
      resolverCola(null);
      await limpiarSesionLocal();
      return Promise.reject(error);
    } finally {
      refrescando = false;
    }
  },
);
