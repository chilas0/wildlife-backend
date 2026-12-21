# Aceptación de gestión de usuarios en Postman

Aplica el historial revisado y carga el catálogo en una base aislada. Inicia Mailpit con `docker compose -f compose.mail.yaml up -d --wait`. Configura SMTP local y la URL de verificación en el entorno del backend. Inicia la API con `npm.cmd run start:dev` y abre el buzón en `http://127.0.0.1:8025`.

Define `baseUrl=http://localhost:3000`, `emailA`, `emailB`, `password` y `newPassword` como valores de prueba en el entorno privado de Postman. Guarda los valores temporales `verifyToken`, `resetToken`, `accessA`, `accessB`, `refreshA` y los IDs de las respuestas en variables privadas. Usa `Authorization: Bearer {{accessA}}` en las rutas de A y cambia a `{{accessB}}` para B. Envía JSON con `Content-Type: application/json`.

| Paso | Solicitud relativa a {{baseUrl}} | Resultado |
| --- | --- | --- |
| 1 | POST /auth/register con el JSON de registro | 201, id, email, emailVerified false y EMAIL_VERIFICATION_REQUIRED |
| 2 | Abre Mailpit y localiza el correo de A | Asunto en español, enlace y versión de texto |
| 3 | POST /auth/login con el JSON de login | 403 EMAIL_NOT_VERIFIED |
| 4 | Copia solo el parámetro token del enlace a verifyToken | El enlace apunta al destino definido por EMAIL_VERIFICATION_URL |
| 5 | POST /auth/email/verify con `{"token":"{{verifyToken}}"}` | 200 EMAIL_VERIFIED_SUCCESSFULLY |
| 6 | Repite el POST anterior | 400 INVALID_REQUEST |
| 7 | Repite el login y guarda accessA y refreshA | 201 |
| 8 | GET /users/me | 200, perfil completo y sin datos de sesión |
| 9 | PATCH /users/me con `{"preferredCurrency":"USD"}` | 200, idioma ES y moneda USD |
| 10 | PATCH /users/me con `{"email":"change@example.test"}` | 400 |
| 11 | GET /locations/provinces. Guarda el id elegido en provinceId | 200 |
| 12 | GET /locations/provinces/{{provinceId}}/cantons. Guarda cantonId | 200 |
| 13 | GET /locations/cantons/{{cantonId}}/districts. Guarda districtId | 200 |
| 14 | POST /users/me/addresses dos veces con el JSON de dirección. Guarda addressA y addressB | 201, la primera es predeterminada |
| 15 | PATCH /users/me/addresses/{{addressB}}/default | 200, isDefault true en B |
| 16 | DELETE /users/me/addresses/{{addressB}}, luego GET /users/me/addresses | 204 y 200. A vuelve a ser predeterminada |
| 17 | Agrega nueve direcciones más, luego intenta agregar otra | Nueve 201 y un 409 |
| 18 | Repite registro, verificación y login para emailB. Consulta, modifica y elimina addressA con accessB | 404 en los tres intentos |
| 19 | PATCH /users/me/password con `{"currentPassword":"{{password}}","newPassword":"{{newPassword}}"}` | 204 |
| 20 | GET /auth/me con accessA y POST /auth/refresh con `{"refreshToken":"{{refreshA}}"}`. Repite login con newPassword | 401, 401 y 201 |
| 21 | POST /auth/password/forgot con `{"email":"{{emailA}}"}`, copia resetToken de Mailpit y POST /auth/password/reset con `{"token":"{{resetToken}}","password":"{{password}}"}` | 202 y 204. Login vuelve a aceptar password |
| 22 | Usa una cuenta sin verificar creada antes de la migración. POST /auth/email/resend con su correo, verifica por POST, entra y consulta perfil. Envía nombres y teléfono juntos por PATCH | 202, 200, 201, profileCompleted false en GET y true después de PATCH |
| 23 | Ejecuta el procedimiento de operador con una cuenta ADMIN sintética y un caso de soporte de prueba | Una fila de auditoría, rol ADMIN conservado y sesiones previas vencidas |

### Registro

```json
{"firstName":"Ana","lastName":"Pérez","phone":"+50688888888","email":"{{emailA}}","password":"{{password}}"}
```

### Login

```json
{"email":"{{emailA}}","password":"{{password}}"}
```

Dirección. Mantén districtId como número después de sustituir la variable en Postman.

```text
{"label":"Casa","recipientName":"Ana Pérez","phone":"+50688888888","districtId":{{districtId}},"addressLine":"Dirección sintética","postalCode":"01001"}
```

Para probar reenvíos de cuentas recién registradas, deja transcurrir 60 segundos desde la última emisión. Para verificar el límite por IP, haz seis solicitudes de reenvío en una ventana nueva de 60 segundos. Las primeras cinco devuelven 202 con el cuerpo genérico y la sexta devuelve 429. El procedimiento administrativo está en [USER_MANAGEMENT_RELEASE.md](USER_MANAGEMENT_RELEASE.md).
