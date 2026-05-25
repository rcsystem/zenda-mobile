/**
 * Capa API para permisos en Zenda Laravel.
 * El cliente Axios agrega el Bearer token automáticamente.
 */

import { clienteApi } from "./cliente";
import type { AxiosRequestConfig } from "axios";

export type EstadoPermiso = "pendiente" | "autorizado" | "rechazado" | string;

export type Permiso = {
  id?: number;
  id_es?: number;
  id_user?: number;
  user_id?: number;
  nombre_solicitante?: string;
  employee_name?: string;
  usuario_nombre?: string;
  name?: string;
  num_nomina?: string;
  payroll_number?: string;
  departamento?: string;
  department?: string;
  department_name?: string;
  tipo_permiso?: string;
  permission_type?: string;
  observaciones?: string;
  permiso_observaciones?: string;
  fecha_creacion?: string;
  created_at?: string;
  fecha_entrada?: string | null;
  hora_entrada?: string | null;
  fecha_salida?: string | null;
  hora_salida?: string | null;
  inasistencia_del?: string | null;
  inasistencia_al?: string | null;
  del?: string | null;
  al?: string | null;
  fecha_del?: string | null;
  fecha_al?: string | null;
  estatus?: EstadoPermiso;
  status?: EstadoPermiso;
  id_usuario_autoriza?: number;
  motivo_rechazo?: string | null;
  rejection_reason?: string | null;
  is_active?: boolean;
};

export type RespuestaPermisos = {
  data: Permiso[];
  meta: {
    page: number;
    limit: number;
    total: number;
    has_more: boolean;
  };
};

export type RespuestaAccion = {
  message: string;
  id?: number;
  id_es?: number;
};

function extraerLista(data: any): Permiso[] {
  if (Array.isArray(data?.data)) return data.data;
  if (Array.isArray(data?.data?.data)) return data.data.data;
  if (Array.isArray(data?.items)) return data.items;
  if (Array.isArray(data)) return data;
  return [];
}

function adaptarRespuesta(data: any, page: number): RespuestaPermisos {
  const lista = extraerLista(data);
  const metaOriginal = data?.meta ?? data?.data?.meta ?? {};

  return {
    data: lista,
    meta: {
      has_more: Boolean(metaOriginal?.has_more ?? metaOriginal?.next_page_url),
      page: Number(metaOriginal?.page ?? metaOriginal?.current_page ?? page),
      limit: Number(metaOriginal?.limit ?? metaOriginal?.per_page ?? 10),
      total: Number(metaOriginal?.total ?? lista.length),
    },
  };
}

export function obtenerIdPermiso(item: Permiso): number {
  return Number(item.id_es ?? item.id ?? 0);
}

export function obtenerEstadoPermiso(item: Permiso): string {
  return String(item.estatus ?? item.status ?? "pendiente");
}

export function obtenerNombreSolicitante(item: Permiso): string {
  return String(
    item.nombre_solicitante ??
      item.employee_name ??
      item.usuario_nombre ??
      item.name ??
      "Sin nombre",
  );
}

export function obtenerDepartamentoPermiso(item: Permiso): string {
  return String(item.departamento ?? item.department_name ?? item.department ?? "Sin departamento");
}

export function obtenerTipoPermiso(item: Permiso): string {
  return String(item.tipo_permiso ?? item.permission_type ?? "Permiso");
}

export function obtenerObservacionesPermiso(item: Permiso): string {
  return String(item.observaciones ?? item.permiso_observaciones ?? "");
}

/** Permisos del usuario autenticado. */
export async function listarPermisos(
  page: number,
  config?: AxiosRequestConfig,
): Promise<RespuestaPermisos> {
  const { data } = await clienteApi.get(`/permisos?page=${page}`, config);
  return adaptarRespuesta(data, page);
}

/** Permisos pendientes de autorizar. */
export async function listarPermisosPorAutorizar(
  page: number,
  config?: AxiosRequestConfig,
): Promise<RespuestaPermisos> {
  const { data } = await clienteApi.get(
    `/permisos/por-autorizar?page=${page}`,
    config,
  );
  return adaptarRespuesta(data, page);
}

export async function aprobarPermiso(
  idPermiso: number,
  config?: AxiosRequestConfig,
): Promise<RespuestaAccion> {
  const { data } = await clienteApi.post(
    `/permisos/aprobar/${idPermiso}`,
    {},
    config,
  );
  return data;
}

export async function rechazarPermiso(
  idPermiso: number,
  motivo: string,
  config?: AxiosRequestConfig,
): Promise<RespuestaAccion> {
  const { data } = await clienteApi.post(
    `/permisos/rechazar/${idPermiso}`,
    { motivo, reason: motivo, rejection_reason: motivo },
    config,
  );
  return data;
}

export async function cancelarPermiso(
  idPermiso: number,
  config?: AxiosRequestConfig,
): Promise<RespuestaAccion> {
  const { data } = await clienteApi.delete(`/permisos/${idPermiso}`, config);
  return data;
}

export async function crearPermiso(
  payload: Record<string, unknown>,
  config?: AxiosRequestConfig,
): Promise<RespuestaAccion> {
  const { data } = await clienteApi.post("/permisos", payload, config);
  return data;
}
