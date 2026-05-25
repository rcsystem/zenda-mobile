function normalizarPermisos(usuario: any): string[] {
  const directos = Array.isArray(usuario?.permisos) ? usuario.permisos : [];
  const roles = Array.isArray(usuario?.roles) ? usuario.roles : [];

  return [...directos, ...roles]
    .map((p: any) => {
      if (typeof p === "string") return p;
      return p?.name ?? p?.nombre ?? p?.permission ?? "";
    })
    .filter(Boolean)
    .map((p: string) => String(p).toLowerCase());
}

export function puedeAutorizarPermisos(usuario: any): boolean {
  if (!usuario || typeof usuario !== "object") return false;

  const permisos = normalizarPermisos(usuario);

  if (
    permisos.includes("autorizar_permisos") ||
    permisos.includes("autoriza_permisos") ||
    permisos.includes("permisos.autorizar") ||
    permisos.includes("approve permissions")
  ) {
    return true;
  }

  if (
    usuario.es_autorizador === true ||
    usuario.puede_autorizar_permisos === true ||
    usuario.tiene_personas_a_cargo === true
  ) {
    return true;
  }

  const totalACargo = Number(
    usuario.total_personas_a_cargo ??
      usuario.total_personas_autoriza ??
      usuario.cantidad_personas_autoriza ??
      usuario.total_colaboradores ??
      0,
  );

  if (Number.isFinite(totalACargo) && totalACargo > 0) {
    return true;
  }

  const idRol = Number(usuario.id_rol ?? usuario.role_id ?? 0);
  return [1, 2, 3, 4].includes(idRol);
}

export function puedeAutorizarVacaciones(usuario: any): boolean {
  if (!usuario || typeof usuario !== "object") return false;

  const permisos = normalizarPermisos(usuario);

  if (
    permisos.includes("autorizar_vacaciones") ||
    permisos.includes("vacaciones.autorizar") ||
    permisos.includes("approve vacations") ||
    permisos.includes("approve absences")
  ) {
    return true;
  }

  if (usuario.puede_autorizar_vacaciones === true) return true;

  // En Zenda, normalmente quien autoriza permisos también puede tener equipo a cargo.
  return puedeAutorizarPermisos(usuario);
}

export function puedeAutorizarSolicitudes(usuario: any): boolean {
  return puedeAutorizarPermisos(usuario) || puedeAutorizarVacaciones(usuario);
}
