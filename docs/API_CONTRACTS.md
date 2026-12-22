# Contratos HTTP de autenticación

| Operación | Entrada | Éxito |
| --- | --- | --- |
| POST /auth/register | firstName, lastName, phone, email, password y preferencias opcionales | 201 con id, email, emailVerified false y EMAIL_VERIFICATION_REQUIRED |
| POST /auth/login | email y password | 201 con accessToken y refreshToken para cuentas verificadas activas. 403 EMAIL_NOT_VERIFIED después de validar credenciales |
| POST /auth/refresh | refreshToken vigente | 200 con par de tokens rotado |
| GET /auth/me | Bearer JWT de sesión vigente | 200 con id, email y role |
| POST /auth/logout | Bearer JWT de sesión vigente | 204, vence esa sesión |
| POST /auth/logout-all | Bearer JWT de sesión vigente | 204, vence las sesiones activas de la cuenta |
| POST /auth/password/forgot | email y locale opcional (`es` o `en`) | 202 vacío al aceptar, 503 si el envío está deshabilitado o se alcanzó el límite global de trabajo en curso |
| POST /auth/password/reset | token y password nueva | 204 después de consumir el token y revocar sesiones |

Los errores públicos tienen statusCode, code, message y requestId. Las cuotas devuelven 429 con Retry-After. Los passwords nuevos requieren al menos ocho caracteres y un máximo de 72 bytes UTF-8. El contrato se prepara para documentación OpenAPI y carece de una ruta Swagger pública.

El contrato legible por herramientas está en [auth.openapi.json](auth.openapi.json).

Los endpoints de eventos y fotos se retiraron. La recuperación requiere SMTP configurado y la migración de `PasswordReset`. Sin cabecera ni `locale` se usa español. El 202 indica aceptación para procesamiento, incluso para correos desconocidos, y el cuerpo permanece vacío.

## Gestión de usuarios v0.3.0

Verificar con POST /auth/email/verify y token de 64 caracteres hexadecimales. Devuelve 200. Reenviar con POST /auth/email/resend y email. Devuelve 202 genérico. El registro conserva 409 para un correo duplicado. La API valida cuerpos con lista de campos permitidos.

GET y PATCH /users/me devuelven perfil y preferencias personales. PATCH /users/me/password devuelve 204 y vence las sesiones. Los endpoints requieren Bearer válido. La edición directa de correo y la eliminación de cuenta quedan a cargo de soporte. El contrato de GET /auth/me permanece en id, email y role.

GET /locations/provinces, GET /locations/provinces/{id}/cantons y GET /locations/cantons/{id}/districts devuelven listas públicas de id, code y name. Las rutas de /users/me/addresses admiten GET y POST en la colección, GET, PATCH y DELETE por id y PATCH por id/default. El límite de direcciones devuelve 409. Una dirección ajena devuelve 404. El valor isDefault se acepta al crear. Para cambiarla se usa la ruta /default.

Consulta [OpenAPI](auth.openapi.json) y [Postman](USER_MANAGEMENT_POSTMAN.md) para campos, respuestas y ejemplos.

## Correo localizado · v0.4.0

POST /auth/register, /auth/email/resend y /auth/password/forgot aceptan Accept-Language. La tienda transmite es o en. Una selección simple en, sin distinguir mayúsculas y tras recortar espacios, elige inglés. Listas, regiones y valores desconocidos usan es. Sin cabecera se usa es salvo locale válido heredado en recuperación directa. Los enlaces /verify-email y /reset-password admiten un solo lang=en o lang=es. Si falta o es inválido se aplica la selección habitual. [Informe y evidencias](../../kowo-storefront/docs/EMAIL_LOCALIZATION_REPORT.md) · [Aceptación](../../kowo-storefront/docs/EMAIL_MANUAL_ACCEPTANCE.md).
