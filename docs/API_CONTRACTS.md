# Contratos HTTP de autenticación

| Operación | Entrada | Éxito |
| --- | --- | --- |
| POST /auth/register | email y password | 201 con id y email |
| POST /auth/login | email y password | 201 con accessToken y refreshToken |
| POST /auth/refresh | refreshToken vigente | 200 con par de tokens rotado |
| GET /auth/me | Bearer JWT de sesión vigente | 200 con id, email y role |
| POST /auth/logout | Bearer JWT de sesión vigente | 204, vence esa sesión |
| POST /auth/logout-all | Bearer JWT de sesión vigente | 204, vence las sesiones activas de la cuenta |
| POST /auth/password/forgot | email y locale opcional (`es` o `en`) | 202 vacío al aceptar, 503 si el envío está deshabilitado o se alcanzó el límite global de trabajo en curso |
| POST /auth/password/reset | token y password nueva | 204 después de consumir el token y revocar sesiones |

Los errores públicos tienen statusCode, code, message y requestId. Las cuotas devuelven 429 con Retry-After. Los passwords nuevos requieren al menos ocho caracteres y un máximo de 72 bytes UTF-8. El contrato se prepara para documentación OpenAPI y carece de una ruta Swagger pública.

El contrato legible por herramientas está en [auth.openapi.json](auth.openapi.json).

Los endpoints de eventos y fotos se retiraron. La recuperación requiere SMTP configurado y la migración de `PasswordReset`. Omitir `locale` conserva el contrato anterior y usa `MAIL_DEFAULT_LOCALE`. El 202 indica aceptación para procesamiento, incluso para correos desconocidos, y el cuerpo permanece vacío.
