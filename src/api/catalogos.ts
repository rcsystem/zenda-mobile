import { clienteApi } from "./cliente";

export type TipoPermisoApi = {
  id: number;
  nombre: string;
};

export type TurnoApi = {
  id: number;
  nombre: string;
};

export async function listarTiposPermiso(signal?: AbortSignal): Promise<TipoPermisoApi[]> {
  const { data } = await clienteApi.get("/catalogos/tipos-permiso", {
    signal,
    timeout: 12000,
  });

  if (Array.isArray(data?.data)) return data.data as TipoPermisoApi[];
  if (Array.isArray(data)) return data as TipoPermisoApi[];
  return [];
}

export async function listarTurnos(typeEmploye: number, signal?: AbortSignal): Promise<TurnoApi[]> {
  if (!typeEmploye || Number(typeEmploye) <= 0) return [];

  const { data } = await clienteApi.get("/catalogos/horarios", {
    params: { typeEmploye: Number(typeEmploye) },
    signal,
    timeout: 12000,
  });

  if (Array.isArray(data?.data)) return data.data as TurnoApi[];
  if (Array.isArray(data)) return data as TurnoApi[];
  return [];
}
