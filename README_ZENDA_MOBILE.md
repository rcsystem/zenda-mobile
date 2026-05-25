# Zenda Mobile — Permisos y Vacaciones

Base móvil Expo/React Native preparada para conectarse a la API Laravel de Zenda.

## Qué incluye

- Login con Bearer token guardado en `expo-secure-store`.
- Cliente Axios centralizado en `src/api/cliente.ts`.
- URL de API configurable con `EXPO_PUBLIC_ZENDA_API_URL`.
- Módulo móvil de permisos:
  - Mis permisos.
  - Crear permiso.
  - Cancelación lógica desde móvil mediante `DELETE /api/permisos/{id}`.
- Módulo móvil de vacaciones:
  - Mis vacaciones.
  - Saldo de vacaciones.
  - Crear solicitud.
- Pantalla unificada de autorización:
  - Permisos pendientes.
  - Vacaciones pendientes.
  - Aprobar/rechazar con motivo.
- Registro de push token en `/api/push-token`.
- Categorías push con acciones para permisos y vacaciones.

## Configuración de API

Copia `.env.example` a `.env` y ajusta la URL:

```bash
cp .env.example .env
```

Ejemplo local/LAN:

```bash
EXPO_PUBLIC_ZENDA_API_URL=http://10.10.100.8:81/api
```

Ejemplo producción:

```bash
EXPO_PUBLIC_ZENDA_API_URL=https://zenda.tudominio.com/api
```

Después ejecuta:

```bash
npm install
npm run android
```

## Endpoints esperados en Zenda Laravel

### Auth

- `POST /api/login`
- `GET /api/me`
- Opcional: `POST /api/refresh`

El login puede regresar `access_token`, `token` o `plainTextToken`. La app normaliza cualquiera de esas respuestas.

### Permisos

- `GET /api/permisos`
- `POST /api/permisos`
- `GET /api/permisos/por-autorizar`
- `POST /api/permisos/aprobar/{id}`
- `POST /api/permisos/rechazar/{id}`
- `DELETE /api/permisos/{id}` para eliminación lógica

### Vacaciones

- `GET /api/vacaciones`
- `POST /api/vacaciones`
- `GET /api/vacaciones/saldo`
- `GET /api/vacaciones/por-autorizar`
- `POST /api/vacaciones/aprobar/{id}`
- `POST /api/vacaciones/rechazar/{id}`
- `POST /api/vacaciones/cancelar/{id}`

### Push

- `POST /api/push-token`

Payload enviado por la app:

```json
{
  "token": "ExponentPushToken[...]",
  "platform": "android",
  "device": "modelo",
  "app": "zenda-mobile"
}
```

## Notas importantes

El `name` y `slug` ya están como Zenda, pero el paquete Android se dejó como `com.rcsystem.sieapp` porque el `google-services.json` actual pertenece a ese package. Si cambias el package a `com.sisuti.zenda`, debes generar un nuevo `google-services.json` en Firebase/EAS para que push funcione correctamente.

La app no se conecta a Epicor. La conexión correcta es:

```txt
Zenda Mobile → API Laravel Zenda → BD / reglas / notificaciones / integraciones futuras
```
