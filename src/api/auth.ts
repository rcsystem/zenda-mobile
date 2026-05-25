import { clienteApi } from "./cliente";

export type RespuestaLogin = {
  access_token?: string;
  token?: string;
  plainTextToken?: string;
  refresh_token?: string;
  expires_in?: number;
  user?: any;
  usuario?: any;
  data?: any;
};

export type RespuestaMe = {
  usuario?: any;
  user?: any;
  data?: any;
  permisos?: any;
  roles?: any;
  es_autorizador?: boolean;
  total_colaboradores?: number;
  total_personas_a_cargo?: number;
  puede_autorizar_permisos?: boolean;
  puede_autorizar_vacaciones?: boolean;
};

export function extraerTokenLogin(data: RespuestaLogin): string | null {
  return (
    data?.access_token ??
    data?.token ??
    data?.plainTextToken ??
    data?.data?.access_token ??
    data?.data?.token ??
    null
  );
}

export function extraerRefreshTokenLogin(data: RespuestaLogin): string | null {
  return data?.refresh_token ?? data?.data?.refresh_token ?? null;
}

export async function loginApi(identificador: string, contrasena: string) {
  const { data } = await clienteApi.post<RespuestaLogin>("/login", {
    identificador,
    contrasena,
    email: identificador,
    password: contrasena,
  });
  return data;
}

export async function meApi() {
  const { data } = await clienteApi.get<RespuestaMe>("/me");
  return data;
}
