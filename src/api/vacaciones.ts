import { clienteApi } from "./cliente";
import type { AxiosRequestConfig } from "axios";

export type EstadoVacacion = "pending" | "approved" | "rejected" | "cancelled" | string;

export type Vacacion = {
  id: number;
  employee_id?: number;
  user_id?: number;
  employee_name?: string;
  nombre_solicitante?: string;
  user_name?: string;
  department_name?: string;
  departamento?: string;
  payroll_number?: string;
  num_nomina?: string;
  start_date?: string;
  end_date?: string;
  fecha_inicio?: string;
  fecha_fin?: string;
  requested_days?: number;
  days?: number;
  dias_solicitados?: number;
  status?: EstadoVacacion;
  estatus?: EstadoVacacion;
  reason?: string | null;
  motivo?: string | null;
  rejection_reason?: string | null;
  motivo_rechazo?: string | null;
  created_at?: string;
};

export type SaldoVacaciones = {
  available_days: number;
  used_days: number;
  pending_days: number;
  total_days: number;
};

export type RespuestaVacaciones = {
  data: Vacacion[];
  meta: {
    page: number;
    limit: number;
    total: number;
    has_more: boolean;
  };
};

export type PayloadCrearVacacion = {
  start_date: string;
  end_date: string;
  reason?: string;
};

function extraerLista(data: any): Vacacion[] {
  if (Array.isArray(data?.data)) return data.data;
  if (Array.isArray(data?.data?.data)) return data.data.data;
  if (Array.isArray(data?.items)) return data.items;
  if (Array.isArray(data)) return data;
  return [];
}

function adaptarRespuesta(data: any, page: number): RespuestaVacaciones {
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

export function obtenerEstadoVacacion(item: Vacacion): string {
  return String(item.status ?? item.estatus ?? "pending");
}

export function obtenerNombreVacacion(item: Vacacion): string {
  return String(
    item.employee_name ??
      item.nombre_solicitante ??
      item.user_name ??
      "Sin nombre",
  );
}

export function obtenerDepartamentoVacacion(item: Vacacion): string {
  return String(item.department_name ?? item.departamento ?? "Sin departamento");
}

export function obtenerFechaInicioVacacion(item: Vacacion): string {
  return String(item.start_date ?? item.fecha_inicio ?? "-");
}

export function obtenerFechaFinVacacion(item: Vacacion): string {
  return String(item.end_date ?? item.fecha_fin ?? "-");
}

export function obtenerDiasVacacion(item: Vacacion): number {
  return Number(item.requested_days ?? item.days ?? item.dias_solicitados ?? 0);
}

export function obtenerMotivoVacacion(item: Vacacion): string {
  return String(item.reason ?? item.motivo ?? "");
}

export async function listarVacaciones(
  page = 1,
  config?: AxiosRequestConfig,
): Promise<RespuestaVacaciones> {
  const { data } = await clienteApi.get(`/vacaciones?page=${page}`, config);
  return adaptarRespuesta(data, page);
}

export async function obtenerSaldoVacaciones(
  config?: AxiosRequestConfig,
): Promise<SaldoVacaciones | null> {
  const { data } = await clienteApi.get("/vacaciones/saldo", config);
  const saldo = data?.data ?? data;
  if (!saldo || typeof saldo !== "object") return null;

  return {
    available_days: Number(saldo.available_days ?? saldo.dias_disponibles ?? 0),
    used_days: Number(saldo.used_days ?? saldo.dias_usados ?? 0),
    pending_days: Number(saldo.pending_days ?? saldo.dias_pendientes ?? 0),
    total_days: Number(saldo.total_days ?? saldo.dias_totales ?? 0),
  };
}

export async function crearVacacion(
  payload: PayloadCrearVacacion,
  config?: AxiosRequestConfig,
) {
  const { data } = await clienteApi.post("/vacaciones", payload, config);
  return data;
}

export async function listarVacacionesPorAutorizar(
  page = 1,
  config?: AxiosRequestConfig,
): Promise<RespuestaVacaciones> {
  const { data } = await clienteApi.get(`/vacaciones/por-autorizar?page=${page}`, config);
  return adaptarRespuesta(data, page);
}

export async function aprobarVacacion(id: number, config?: AxiosRequestConfig) {
  const { data } = await clienteApi.post(`/vacaciones/aprobar/${id}`, {}, config);
  return data;
}

export async function rechazarVacacion(
  id: number,
  motivo: string,
  config?: AxiosRequestConfig,
) {
  const { data } = await clienteApi.post(
    `/vacaciones/rechazar/${id}`,
    { motivo, reason: motivo, rejection_reason: motivo },
    config,
  );
  return data;
}

export async function cancelarVacacion(id: number, config?: AxiosRequestConfig) {
  const { data } = await clienteApi.post(`/vacaciones/cancelar/${id}`, {}, config);
  return data;
}
